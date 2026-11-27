import { QrCard } from "@/components/QrCard";
import { KpiCard } from "@/components/KpiCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { readDB } from "@/lib/db";
import { formatDate, formatYen, pct } from "@/lib/format";
import { partnerDashboard } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDB();
  const sample = db.partners[0];
  const dash = partnerDashboard(db, sample.id);
  const stores = db.partners;
  const featured = db.videos.filter((video) => video.published && (video.allStores || video.partnerIds.includes(sample.id))).slice(0, 3);
  const salesFee = pct(db.settings.salesFeeRate);
  const paymentFee = pct(db.settings.paymentFeeRate);

  return (
    <>
      <SiteHeader active="home" />
      <main id="main">
        <div className="wrap">
          <section className="hero">
            <div>
              <p className="eyebrow">店頭のQRから、動画を届ける</p>
              <h1>読み取って、選んで、その場で受け取れる。</h1>
              <p className="hero-copy">
                取引先ごとに専用のQRコードを発行し、店内へ掲示します。興味を持ったお客様が読み取ると、動画を選んでお支払いでき、すぐにダウンロードできます。売上は一度運営が受け取り、手数料を差し引いた残額を、入金予定日に取引先へお支払いします。
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#demo">
                  デモのQRを見る
                </a>
                <a className="btn btn-secondary" href="/partner">
                  取引先の画面
                </a>
              </div>
              <p className="help">この試作の決済はデモです。実際の請求は発生しません。</p>
            </div>
            <aside className="card hero-panel">
              <div className="hero-panel-top">
                <img src={`/api/qr/${sample.code}?size=480`} width={148} height={148} alt={`${sample.name}のQRコード`} />
                <div>
                  <p className="eyebrow">{sample.category}</p>
                  <h2 style={{ margin: "4px 0" }}>{sample.name}</h2>
                  <p className="muted">{sample.area}</p>
                  <p style={{ marginTop: 10 }}>
                    <a className="btn btn-primary btn-small" href={`/s/${sample.code}`}>
                      読み取りを体験
                    </a>
                  </p>
                </div>
              </div>
              <ul className="mini-list">
                {featured.map((video) => (
                  <li key={video.id}>
                    <span>{video.title}</span>
                    <span className="num">{formatYen(video.price)}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </section>

          <section className="facts" aria-label="仕組みの要点">
            <article>
              <strong>店舗ごとのQR</strong>
              <span>取引先につき一つ。店内に掲示します。</span>
            </article>
            <article>
              <strong>その場でダウンロード</strong>
              <span>興味のある動画だけ、税込価格で購入できます。</span>
            </article>
            <article>
              <strong>手数料を差し引く</strong>
              <span>販売手数料 {salesFee}、決済手数料 {paymentFee} が初期値です。</span>
            </article>
            <article>
              <strong>いつでも確認</strong>
              <span>アクセス、ダウンロード、売上、入金予定日を365日見られます。</span>
            </article>
          </section>

          <section className="section">
            <p className="eyebrow">ご依頼の流れ</p>
            <h2>五つの手順を、一つの仕組みにしています</h2>
            <ol className="steps">
              <li>
                <span className="step-no">1</span>
                <h3>専用QRを発行</h3>
                <p>運営画面から、取引先ごとのQRコードを作ります。</p>
              </li>
              <li>
                <span className="step-no">2</span>
                <h3>店内に掲示</h3>
                <p>印刷用のポスターに、同じQRを載せています。</p>
              </li>
              <li>
                <span className="step-no">3</span>
                <h3>お客様が読み取る</h3>
                <p>開いた回数が、その店舗のアクセス数になります。</p>
              </li>
              <li>
                <span className="step-no">4</span>
                <h3>選んで受け取る</h3>
                <p>決済のあと、その場で動画をダウンロードできます。</p>
              </li>
              <li>
                <span className="step-no">5</span>
                <h3>残額をお支払い</h3>
                <p>月末締めで、翌月末がお振込の予定日です。</p>
              </li>
            </ol>
          </section>

          <section className="section" id="demo">
            <p className="eyebrow">テスト用QR</p>
            <h2>三つの店舗で、実際に試せます</h2>
            <p className="lead">カメラで読み取るか、「この店舗で体験」からお客様の画面を開いてください。購入すると、取引先の数字と運営の入金予定に反映されます。今のアドレスが localhost のときは、別のスマートフォンからは開けません。同じネットワークで試す場合は、パソコンのIPアドレスでこのページを開いてから読み取ってください。</p>
            <div className="qr-grid">
              {stores.map((store) => (
                <QrCard key={store.id} code={store.code} name={store.name} area={store.area} category={store.category} />
              ))}
            </div>
          </section>

          {dash ? (
            <section className="section">
              <p className="eyebrow">取引先が見る数字</p>
              <h2>{sample.name}のいま</h2>
              <p className="lead">試作データです。ログイン後の画面と同じ集計を、ここに出しています。</p>
              <div className="kpi-grid" style={{ marginTop: 18 }}>
                <KpiCard label="アクセス数" value={dash.kpi.totalViews.toLocaleString("ja-JP")} sub={`今月 ${dash.kpi.monthViews.toLocaleString("ja-JP")}`} />
                <KpiCard label="ダウンロード数" value={dash.kpi.totalDownloads.toLocaleString("ja-JP")} sub={`今月 ${dash.kpi.monthDownloads.toLocaleString("ja-JP")}`} />
                <KpiCard label="売上" value={formatYen(dash.kpi.totalSales)} sub={`今月 ${formatYen(dash.kpi.monthSales)}`} />
                <KpiCard
                  compact
                  label="入金予定日"
                  value={dash.kpi.nextPayout ? formatDate(dash.kpi.nextPayout.date) : "未定"}
                  sub={dash.kpi.nextPayout ? `${dash.kpi.nextPayout.statusLabel} ${formatYen(dash.kpi.nextPayout.amount)}` : "予定はまだありません"}
                />
              </div>
            </section>
          ) : null}

          <section className="section">
            <p className="eyebrow">画面は三つ</p>
            <h2>見る人ごとに、入口を分けています</h2>
            <div className="entry-grid">
              <article className="card entry">
                <p className="eyebrow">お客様</p>
                <h2>店頭の画面</h2>
                <p>動画を選び、デモ決済をして、ダウンロードします。</p>
                <a className="btn btn-primary" href="/s/kyoto-sakura">
                  桜庵で体験
                </a>
              </article>
              <article className="card entry">
                <p className="eyebrow">取引先</p>
                <h2>店舗の確認画面</h2>
                <p>IDとパスワードで、数字と入金予定をいつでも確認します。</p>
                <a className="btn btn-primary" href="/partner">
                  取引先ログイン
                </a>
              </article>
              <article className="card entry">
                <p className="eyebrow">運営</p>
                <h2>発行と入金の画面</h2>
                <p>QRの発行、手数料、全店の売上と支払予定を扱います。</p>
                <a className="btn btn-primary" href="/admin">
                  運営ログイン
                </a>
              </article>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
