import { NextRequest, NextResponse } from "next/server";
import { toCsv } from "@/lib/csv";
import { readDB } from "@/lib/db";
import { formatDate, formatDateTime, jstDay } from "@/lib/format";
import { bearer, findSession } from "@/lib/session";
import { orderRows } from "@/lib/stats";

export async function GET(req: NextRequest) {
  const db = await readDB();
  const session = findSession(db, bearer(req));
  if (!session) {
    return NextResponse.json({ error: "ログインの有効期限が切れました。もう一度入り直してください。" }, { status: 401 });
  }
  const partnerId = session.role === "partner" ? session.partnerId || undefined : undefined;
  if (session.role === "partner" && !partnerId) {
    return NextResponse.json({ error: "取引先が見つかりません。" }, { status: 404 });
  }
  const rows = orderRows(db, partnerId);
  const header =
    session.role === "admin"
      ? ["注文番号", "購入日時", "取引先", "購入者", "メール", "内容", "売上", "販売手数料", "決済手数料", "お支払額", "入金予定日", "状態", "支払方法"]
      : ["注文番号", "購入日時", "購入者", "内容", "売上", "販売手数料", "決済手数料", "お支払額", "入金予定日", "状態", "支払方法"];
  const body = rows.map((row) =>
    session.role === "admin"
      ? [row.id, formatDateTime(row.paidAt), row.partnerName, row.buyerName, row.email, row.titles, row.amount, row.salesFee, row.paymentFee, row.net, formatDate(row.payoutDate), row.statusLabel, row.payMethodLabel]
      : [row.id, formatDateTime(row.paidAt), row.buyerName, row.titles, row.amount, row.salesFee, row.paymentFee, row.net, formatDate(row.payoutDate), row.statusLabel, row.payMethodLabel],
  );
  const today = jstDay();
  const filename = session.role === "admin" ? `結映_全店売上明細_${today}.csv` : `結映_売上明細_${today}.csv`;
  return new NextResponse(toCsv([header, ...body]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "no-store",
    },
  });
}
