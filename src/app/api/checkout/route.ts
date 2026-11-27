import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { updateDB, videoVisible } from "@/lib/db";
import { jstStamp } from "@/lib/format";
import { payoutDateFor, quote } from "@/lib/money";
import type { PayMethod, Video } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const code = String(body?.code || "");
  const videoIds = Array.isArray(body?.videoIds) ? [...new Set(body.videoIds.map(String))] : [];
  const buyerName = String(body?.buyerName || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const payMethod: PayMethod | null = body?.payMethod === "code" || body?.payMethod === "card" ? body.payMethod : null;

  if (!buyerName || buyerName.length > 40) {
    return NextResponse.json({ error: "お名前を40文字以内で入力してください。" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "メールアドレスの形式を確認してください。" }, { status: 400 });
  }
  if (!payMethod) {
    return NextResponse.json({ error: "お支払い方法を選択してください。" }, { status: 400 });
  }
  if (videoIds.length === 0 || videoIds.length > 10) {
    return NextResponse.json({ error: "動画を1本以上、10本以内で選択してください。" }, { status: 400 });
  }
  if (payMethod === "card") {
    const card = String(body?.card || "").replace(/\s+/g, "");
    const exp = String(body?.exp || "").trim();
    const cvc = String(body?.cvc || "").trim();
    if (!/^\d{16}$/.test(card)) {
      return NextResponse.json(
        { error: "カード番号は16桁で入力してください。デモでは 4242 4242 4242 4242 が使えます。" },
        { status: 400 },
      );
    }
    if (!/^\d{2}\/\d{2}$/.test(exp)) {
      return NextResponse.json({ error: "有効期限は MM/YY の形式で入力してください。" }, { status: 400 });
    }
    if (!/^\d{3}$/.test(cvc)) {
      return NextResponse.json({ error: "セキュリティコードは3桁で入力してください。" }, { status: 400 });
    }
  }

  try {
    const order = await updateDB((db) => {
      const partner = db.partners.find((item) => item.code === code && item.status === "active");
      if (!partner) throw new Error("このQRコードは現在ご利用いただけません。");
      const picked = videoIds.map((id) => db.videos.find((video) => video.id === id && videoVisible(video, partner.id)));
      if (picked.some((video) => !video)) throw new Error("選択した動画に、現在購入できないものが含まれています。");
      const videos = picked.filter((video): video is Video => Boolean(video));
      const amount = videos.reduce((sum, video) => sum + video.price, 0);
      const fees = quote(amount, db.settings.salesFeeRate, db.settings.paymentFeeRate);
      if (fees.net < 0) throw new Error("手数料の設定を確認してください。");
      db.counters.order += 1;
      const paidAt = jstStamp();
      const created = {
        id: `YB${paidAt.slice(0, 10).replaceAll("-", "")}-${String(db.counters.order).padStart(4, "0")}`,
        partnerId: partner.id,
        buyerName,
        email,
        items: videos.map((video) => ({
          videoId: video.id,
          title: video.title,
          price: video.price,
          downloadedAt: null,
        })),
        amount,
        salesFee: fees.salesFee,
        paymentFee: fees.paymentFee,
        net: fees.net,
        salesFeeRate: db.settings.salesFeeRate,
        paymentFeeRate: db.settings.paymentFeeRate,
        payMethod,
        paidAt,
        payoutDate: payoutDateFor(paidAt),
        token: crypto.randomBytes(18).toString("hex"),
      };
      db.orders.push(created);
      return {
        id: created.id,
        paidAt: created.paidAt,
        amount: created.amount,
        payMethod: created.payMethod,
        partnerName: partner.name,
        token: created.token,
        items: created.items.map(({ videoId, title, price }) => ({ videoId, title, price })),
      };
    });
    return NextResponse.json({ order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "決済を完了できませんでした。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
