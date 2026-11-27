import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { readDB, updateDB } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const role = body?.role === "admin" || body?.role === "partner" ? body.role : null;
  const loginId = String(body?.loginId || "").trim();
  const password = String(body?.password || "");
  if (!role || !loginId || !password) {
    return NextResponse.json({ error: "ログインIDとパスワードを入力してください。" }, { status: 400 });
  }

  const db = await readDB();
  let partnerId: string | null = null;
  let name = "";
  if (role === "admin") {
    if (db.admin.loginId !== loginId || db.admin.password !== password) {
      return NextResponse.json({ error: "ログインIDまたはパスワードが違います。" }, { status: 401 });
    }
    name = db.admin.name;
  } else {
    const partner = db.partners.find((item) => item.loginId === loginId && item.password === password);
    if (!partner) {
      return NextResponse.json({ error: "ログインIDまたはパスワードが違います。" }, { status: 401 });
    }
    partnerId = partner.id;
    name = partner.name;
  }

  const token = crypto.randomBytes(24).toString("hex");
  await updateDB((draft) => {
    draft.sessions = draft.sessions.filter((item) => Date.now() - new Date(item.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000);
    draft.sessions.push({ token, role, partnerId, createdAt: new Date().toISOString() });
  });
  return NextResponse.json({ token, role, name, partnerId });
}
