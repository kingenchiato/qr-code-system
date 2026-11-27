import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { readDB } from "@/lib/db";
import { formatYen } from "@/lib/format";
import { storefrontFor } from "@/lib/stats";
import { PrintButton } from "./print";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const store = storefrontFor(await readDB(), code);
  return { title: store ? `${store.name}の掲示` : "掲示" };
}

export default async function PosterPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const db = await readDB();
  const store = storefrontFor(db, code);
  if (!store) notFound();

  return (
    <>
      <div className="no-print">
        <SiteHeader />
      </div>
      <main className="poster-page" id="main">
        <PrintButton />
        <article className="poster-sheet">
          <p className="eyebrow">スマートフォンで読み取れます</p>
          <hr className="gold-rule" />
          <h1>{store.name}</h1>
          <p>{store.intro}</p>
          <img src={`/api/qr/${store.code}?ecc=H&size=900`} width={320} height={320} alt={`${store.name}のQRコード`} />
          <ol className="poster-steps">
            <li>1. 読み取る</li>
            <li>2. 選ぶ</li>
            <li>3. ダウンロード</li>
          </ol>
          <div className="poster-videos">
            {store.videos.map((video) => (
              <div className="line-row" key={video.id}>
                <span>
                  {video.title}
                  <span className="muted">　{video.duration}</span>
                </span>
                <span className="num">{formatYen(video.price)}</span>
              </div>
            ))}
          </div>
          <p className="help">表示価格は消費税込です。</p>
          <footer className="poster-foot">
            <div>結映</div>
            <div>{db.settings.companyName}</div>
          </footer>
        </article>
      </main>
    </>
  );
}
