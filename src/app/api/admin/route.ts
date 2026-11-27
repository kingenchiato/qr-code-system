import { NextRequest, NextResponse } from "next/server";
import { readDB, updateDB } from "@/lib/db";
import { jstStamp } from "@/lib/format";
import { bearer, findSession } from "@/lib/session";
import { adminDashboard } from "@/lib/stats";
import type { PartnerStatus } from "@/lib/types";

async function requireAdmin(req: NextRequest) {
  const db = await readDB();
  const session = findSession(db, bearer(req));
  if (!session || session.role !== "admin") return null;
  return db;
}

export async function GET(req: NextRequest) {
  const db = await requireAdmin(req);
  if (!db) return NextResponse.json({ error: "ログインの有効期限が切れました。もう一度入り直してください。" }, { status: 401 });
  return NextResponse.json(adminDashboard(db));
}

function clean(value: unknown, max: number) {
  return String(value || "").trim().slice(0, max);
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "ログインの有効期限が切れました。もう一度入り直してください。" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");

  try {
    let current: Awaited<ReturnType<typeof readDB>> | null = null;
    const result = await updateDB((db) => {
      current = db;
      if (action === "createPartner") {
        const name = clean(body.name, 40);
        const area = clean(body.area, 40);
        const category = clean(body.category, 20);
        const intro = clean(body.intro, 120);
        const contact = clean(body.contact, 30);
        const loginId = clean(body.loginId, 24);
        const password = String(body.password || "");
        const code = clean(body.code, 32);
        if (!name || !area || !category || !intro || !contact) throw new Error("店舗の情報をすべて入力してください。");
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code)) throw new Error("店舗コードは半角英数字とハイフンで入力してください。");
        if (!/^[a-z0-9]{3,24}$/.test(loginId)) throw new Error("ログインIDは半角英数字3文字以上にしてください。");
        if (password.length < 8) throw new Error("パスワードは8文字以上にしてください。");
        if (db.partners.some((item) => item.code === code)) throw new Error("この店舗コードは既に使われています。");
        if (db.partners.some((item) => item.loginId === loginId) || db.admin.loginId === loginId) {
          throw new Error("このログインIDは既に使われています。");
        }
        const id = `p_${code.replaceAll("-", "_")}`;
        db.partners.push({
          id,
          code,
          name,
          area,
          category,
          intro,
          contact,
          loginId,
          password,
          status: "active",
          createdAt: jstStamp(),
        });
        db.views[id] = {};
        return { createdCode: code, createdLoginId: loginId };
      }

      if (action === "setPartnerStatus") {
        const partner = db.partners.find((item) => item.id === body.partnerId);
        const status: PartnerStatus | null = body.status === "active" || body.status === "paused" ? body.status : null;
        if (!partner || !status) throw new Error("取引先を更新できませんでした。");
        partner.status = status;
        return {};
      }

      if (action === "createVideo") {
        const title = clean(body.title, 40);
        const description = clean(body.description, 160);
        const duration = clean(body.duration, 8);
        const price = Number(body.price);
        const allStores = Boolean(body.allStores);
        const rawIds: unknown[] = Array.isArray(body.partnerIds) ? body.partnerIds : [];
        const partnerIds = rawIds.map((id) => String(id));
        if (!title || !description) throw new Error("動画のタイトルと説明を入力してください。");
        if (!/^\d{1,2}:\d{2}$/.test(duration)) throw new Error("時間は 4:20 のような形式で入力してください。");
        if (!Number.isInteger(price) || price < 100 || price > 50000) throw new Error("価格は100円から50,000円の整数で入力してください。");
        const known = partnerIds.filter((id) => db.partners.some((item) => item.id === id));
        if (!allStores && known.length === 0) throw new Error("掲載する店舗を選ぶか、全店に掲載してください。");
        db.videos.push({
          id: `v_${Date.now().toString(36)}`,
          title,
          description,
          duration,
          price,
          partnerIds: allStores ? [] : known,
          allStores,
          tone: db.videos.length % 5,
          published: true,
          createdAt: jstStamp(),
        });
        return {};
      }

      if (action === "setVideoPublished") {
        const video = db.videos.find((item) => item.id === body.videoId);
        if (!video || typeof body.published !== "boolean") throw new Error("動画を更新できませんでした。");
        video.published = body.published;
        return {};
      }

      if (action === "updateSettings") {
        const salesFeeRate = Number(body.salesFeeRate);
        const paymentFeeRate = Number(body.paymentFeeRate);
        if (!Number.isFinite(salesFeeRate) || !Number.isFinite(paymentFeeRate)) throw new Error("手数料は数値で入力してください。");
        if (salesFeeRate < 0 || salesFeeRate > 0.5 || paymentFeeRate < 0 || paymentFeeRate > 0.1) {
          throw new Error("販売手数料は0〜50%、決済手数料は0〜10%の範囲にしてください。");
        }
        if (salesFeeRate + paymentFeeRate >= 0.8) throw new Error("手数料の合計は80%未満にしてください。");
        db.settings.salesFeeRate = Math.round(salesFeeRate * 10000) / 10000;
        db.settings.paymentFeeRate = Math.round(paymentFeeRate * 10000) / 10000;
        return {};
      }

      throw new Error("操作を確認できませんでした。");
    });
    const dashboard = adminDashboard(current ?? (await readDB()));
    return NextResponse.json({ ...result, dashboard });
  } catch (error) {
    const message = error instanceof Error ? error.message : "保存できませんでした。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
