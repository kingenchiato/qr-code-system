import { NextRequest, NextResponse } from "next/server";
import { updateDB } from "@/lib/db";
import { bearer } from "@/lib/session";

export async function POST(req: NextRequest) {
  const token = bearer(req);
  await updateDB((db) => {
    db.sessions = db.sessions.filter((item) => item.token !== token);
  });
  return NextResponse.json({ ok: true });
}
