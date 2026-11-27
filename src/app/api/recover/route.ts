import { NextRequest, NextResponse } from "next/server";
import { readDB } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const code = String(body?.code || "");
  const email = String(body?.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "メールアドレスの形式を確認してください。" }, { status: 400 });
  }
  const db = await readDB();
  const partner = db.partners.find((item) => item.code === code);
  if (!partner) return NextResponse.json({ error: "店舗が見つかりません。" }, { status: 404 });
  const orders = db.orders
    .filter((order) => order.partnerId === partner.id && order.email === email)
    .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
    .slice(0, 8)
    .map((order) => ({
      id: order.id,
      paidAt: order.paidAt,
      amount: order.amount,
      token: order.token,
      items: order.items.map((item) => ({ videoId: item.videoId, title: item.title, price: item.price })),
    }));
  return NextResponse.json({ orders });
}
