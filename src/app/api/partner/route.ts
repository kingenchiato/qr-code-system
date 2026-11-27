import { NextRequest, NextResponse } from "next/server";
import { readDB } from "@/lib/db";
import { bearer, findSession } from "@/lib/session";
import { partnerDashboard } from "@/lib/stats";

export async function GET(req: NextRequest) {
  const db = await readDB();
  const session = findSession(db, bearer(req));
  if (!session || session.role !== "partner" || !session.partnerId) {
    return NextResponse.json({ error: "ログインの有効期限が切れました。もう一度入り直してください。" }, { status: 401 });
  }
  const dashboard = partnerDashboard(db, session.partnerId);
  if (!dashboard) return NextResponse.json({ error: "取引先が見つかりません。" }, { status: 404 });
  return NextResponse.json(dashboard);
}
