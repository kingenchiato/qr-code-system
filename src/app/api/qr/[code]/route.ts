import QRCode from "qrcode";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code)) {
    return NextResponse.json({ error: "QRコードを作成できません。" }, { status: 400 });
  }
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const url = `${proto}://${host}/s/${code}`;
  const ecc = req.nextUrl.searchParams.get("ecc") === "H" ? "H" : "M";
  const requested = Number(req.nextUrl.searchParams.get("size") || 720);
  const width = Number.isFinite(requested) ? Math.min(1200, Math.max(180, requested)) : 720;
  const png = await QRCode.toBuffer(url, {
    width,
    margin: ecc === "H" ? 2 : 1,
    errorCorrectionLevel: ecc,
    color: { dark: "#10233A", light: "#FFFFFF" },
  });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
