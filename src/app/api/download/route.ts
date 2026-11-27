import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { updateDB } from "@/lib/db";
import { jstStamp } from "@/lib/format";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || "";
  const videoId = req.nextUrl.searchParams.get("video") || "";
  const file = path.join(process.cwd(), "public", "media", "sample.mp4");
  if (!fs.existsSync(file)) {
    return NextResponse.json({ error: "映像ファイルの準備ができていません。" }, { status: 404 });
  }

  let filename = "video";
  let allowed = false;
  await updateDB((db) => {
    const order = db.orders.find((item) => item.token === token);
    const video = order?.items.find((item) => item.videoId === videoId);
    if (!order || !video) return;
    allowed = true;
    filename = video.title;
    if (!video.downloadedAt) video.downloadedAt = jstStamp();
  });
  if (!allowed) {
    return NextResponse.json({ error: "ダウンロードできる購入が見つかりません。" }, { status: 404 });
  }

  const data = fs.readFileSync(file);
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}.mp4`,
      "Cache-Control": "no-store",
    },
  });
}
