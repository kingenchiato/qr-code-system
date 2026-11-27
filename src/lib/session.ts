import type { NextRequest } from "next/server";
import type { DB, Session } from "./types";

export function bearer(req: NextRequest) {
  const header = req.headers.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

export function findSession(db: DB, token: string): Session | null {
  if (!token) return null;
  const session = db.sessions.find((item) => item.token === token);
  if (!session) return null;
  const age = Date.now() - new Date(session.createdAt).getTime();
  if (age > 7 * 24 * 60 * 60 * 1000) return null;
  return session;
}
