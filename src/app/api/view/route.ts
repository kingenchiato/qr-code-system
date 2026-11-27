import { NextRequest, NextResponse } from "next/server";
import { updateDB } from "@/lib/db";
import { jstDay } from "@/lib/format";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const code = String(body?.code || "");
  await updateDB((db) => {
    const partner = db.partners.find((item) => item.code === code && item.status === "active");
    if (!partner) return;
    const day = jstDay();
    db.views[partner.id] = db.views[partner.id] || {};
    db.views[partner.id][day] = (db.views[partner.id][day] || 0) + 1;
  });
  return NextResponse.json({ ok: true });
}
