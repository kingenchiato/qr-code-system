"use client";

import { useEffect, useMemo, useState } from "react";
import { Bars } from "@/components/Bars";
import { KpiCard } from "@/components/KpiCard";
import { Pill } from "@/components/Pill";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { adminTokenKey, api, saveCsv } from "@/lib/client";
import { formatDate, formatDateTime, formatYen, pct } from "@/lib/format";
import { quote } from "@/lib/money";
import type { AdminDashboard } from "@/lib/types";

type Created = { code: string; loginId: string; password: string; name: string };

export function AdminClient() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(adminTokenKey);
    setToken(saved);
    setReady(true);
    if (!saved) return;
    api<AdminDashboard>("/api/admin", saved)
      .then(setData)
      .catch(() => {
        sessionStorage.removeItem(adminTokenKey);
        setToken(null);
      });
  }, []);

  async function enter(id = loginId, pass = password) {
    setError("");
    setBusy(true);
    try {
      const result = await api<{ token: string }>("/api/auth", null, {
        method: "POST",
        body: JSON.stringify({ role: "admin", loginId: id, password: pass }),
      });
      sessionStorage.setItem(adminTokenKey, result.token);
      setToken(result.token);
      setData(await api<AdminDashboard>("/api/admin", result.token));
    } catch (reason) {
      sessionStorage.removeItem(adminTokenKey);
      setToken(null);
      setError(reason instanceof Error ? reason.message : "ログインできませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (token) await api("/api/logout", token, { method: "POST" }).catch(() => undefined);
    sessionStorage.removeItem(adminTokenKey);
    setToken(null);
    setData(null);
  }

  return (
    <>
      <SiteHeader active="admin">
        {data ? (
          <button className="btn btn-secondary btn-small" type="button" onClick={logout}>
            ログアウト
          </button>
        ) : null}
      </SiteHeader>
      <main id="main" className="page">
        {!ready || (token && !data && !error) ? (
          <div className="wrap login-wrap"><p className="muted">読み込んでいます。</p></div>
        ) : null}
        {ready && !token && !data ? (
          <div className="wrap login-wrap">
            <section className="card login-card">
              <p className="eyebrow">運営</p>
              <h1 style={{ margin: "6px 0 8px", fontSize: 28 }}>発行と入金の画面</h1>
              <p className="muted">QRコードの発行、手数料、全店の売上と支払予定を扱います。</p>
              <form className="stack" style={{ marginTop: 18 }} onSubmit={(event) => { event.preventDefault(); void enter(); }}>
                <label className="field">
                  <span>ログインID</span>
                  <input value={loginId} onChange={(event) => setLoginId(event.target.value)} autoComplete="username" />
                </label>
                <label className="field">
                  <span>パスワード</span>
                  <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
                </label>
                {error ? <p className="alert">{error}</p> : null}
                <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
                  {busy ? "確認しています…" : "ログイン"}
                </button>
              </form>
              <div style={{ marginTop: 22 }}>
                <p className="eyebrow">試作アカウント</p>
                <div className="demo-list">
                  <button type="button" onClick={() => enter("admin", "admin1234")}>
                    運営で入る
                    <small>ID admin　パスワード admin1234</small>
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : null}
        {data && token ? <Dashboard data={data} token={token} onChange={setData} /> : null}
      </main>
      <SiteFooter />
    </>
  );
}

function Dashboard({ data, token, onChange }: { data: AdminDashboard; token: string; onChange: (next: AdminDashboard) => void }) {
  const [salesInput, setSalesInput] = useState(String(Math.round(data.fees.salesFeeRate * 1000) / 10));
  const [payInput, setPayInput] = useState(String(Math.round(data.fees.paymentFeeRate * 1000) / 10));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [partnerForm, setPartnerForm] = useState({
    name: "", area: "", category: "", intro: "", contact: "", loginId: "", password: "", code: "",
  });
  const [videoForm, setVideoForm] = useState({
    title: "", description: "", duration: "", price: "", allStores: true, partnerIds: [] as string[],
  });

  useEffect(() => {
    setSalesInput(String(Math.round(data.fees.salesFeeRate * 1000) / 10));
    setPayInput(String(Math.round(data.fees.paymentFeeRate * 1000) / 10));
  }, [data.fees.salesFeeRate, data.fees.paymentFeeRate]);

  const preview = useMemo(() => {
    const sales = Number(salesInput) / 100;
    const pay = Number(payInput) / 100;
    if (!Number.isFinite(sales) || !Number.isFinite(pay)) return null;
    return quote(1000, sales, pay);
  }, [salesInput, payInput]);

  async function send(body: Record<string, unknown>, ok: string) {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await api<{ dashboard: AdminDashboard; createdCode?: string; createdLoginId?: string }>("/api/admin", token, {
        method: "POST",
        body: JSON.stringify(body),
      });
      onChange(result.dashboard);
      setMessage(ok);
      return result;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "保存できませんでした。");
      return null;
    } finally {
      setBusy(false);
    }
  }

  const next = data.kpi.nextPayout;
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="eyebrow">{data.companyName}</p>
        <h1>運営の画面</h1>
        <p className="lead">取引先のQRを発行し、全店の売上から手数料を引いた残額を、入金予定日ごとに確認します。</p>
      </header>
      <nav className="section-nav" aria-label="運営画面の節">
        <a href="#overview">概要</a>
        <a href="#fees">手数料</a>
        <a href="#payout">入金</a>
        <a href="#partners">取引先</a>
        <a href="#videos">動画</a>
        <a href="#ideas">ご提案</a>
      </nav>
      {message ? <p className="success">{message}</p> : null}
      {error ? <p className="alert" style={{ marginTop: 12 }}>{error}</p> : null}

      <section id="overview" className="stack" style={{ marginTop: 8 }}>
        <div className="kpi-grid">
          <KpiCard label="今月のアクセス" value={data.kpi.monthViews.toLocaleString("ja-JP")} sub={`累計 ${data.kpi.totalViews.toLocaleString("ja-JP")}`} />
          <KpiCard label="今月のダウンロード" value={data.kpi.monthDownloads.toLocaleString("ja-JP")} sub={`累計 ${data.kpi.totalDownloads.toLocaleString("ja-JP")}`} />
          <KpiCard label="今月の売上" value={formatYen(data.kpi.monthSales)} sub={`手数料 ${formatYen(data.kpi.monthFees)}`} />
          <KpiCard compact label="次の入金予定日" value={next ? formatDate(next.date) : "未定"} sub={next ? `全店合計 ${formatYen(next.amount)}` : "予定はまだありません"} />
        </div>
        <article className="card">
          <div className="toolbar">
            <h3>全店の日次売上</h3>
            <span className="muted">公開中の取引先 {data.kpi.activePartners}件　直近14日</span>
          </div>
          <Bars series={data.series} />
        </article>
      </section>

      <section id="fees" className="section split">
        <article className="card">
          <h3>手数料</h3>
          <p className="muted">売上は一度、運営が受け取ります。そこから二つの手数料を引き、残額を取引先へお支払いします。料率を変えても、過去の注文は購入時の料率のままです。</p>
          <form
            className="form-grid"
            style={{ marginTop: 16 }}
            onSubmit={(event) => {
              event.preventDefault();
              void send(
                { action: "updateSettings", salesFeeRate: Number(salesInput) / 100, paymentFeeRate: Number(payInput) / 100 },
                "手数料を保存しました。",
              );
            }}
          >
            <label className="field">
              <span>販売手数料（%）</span>
              <input value={salesInput} onChange={(event) => setSalesInput(event.target.value)} inputMode="decimal" />
            </label>
            <label className="field">
              <span>決済手数料（%）</span>
              <input value={payInput} onChange={(event) => setPayInput(event.target.value)} inputMode="decimal" />
            </label>
            <div className="span-2">
              <button className="btn btn-primary" type="submit" disabled={busy}>保存する</button>
            </div>
          </form>
          {preview ? (
            <p className="callout" style={{ marginTop: 16 }}>
              この料率で税込1,000円売れた場合、販売手数料 {formatYen(preview.salesFee)}、決済手数料 {formatYen(preview.paymentFee)}、取引先へのお支払額は {formatYen(preview.net)} です。
            </p>
          ) : null}
        </article>
        <article className="card">
          <h3>いまの料率</h3>
          <p>販売手数料 <strong>{pct(data.fees.salesFeeRate)}</strong></p>
          <p>決済手数料 <strong>{pct(data.fees.paymentFeeRate)}</strong></p>
          <p className="help">店舗ごとに料率を変えることは、次の段階で加えられます。まずは全店共通で始めています。</p>
        </article>
      </section>

      <section id="payout" className="section card">
        <div className="toolbar">
          <div>
            <h3>入金の予定</h3>
            <p className="help">毎月末で締め、翌月末がお振込予定日です。予定日を過ぎた行は支払済と表示します。</p>
          </div>
          <button className="btn btn-secondary btn-small" type="button" onClick={() => saveCsv("/api/export", token, "結映_全店売上明細.csv").catch((reason) => setError(reason instanceof Error ? reason.message : "CSVを保存できませんでした。"))}>
            全店の明細をCSVで保存
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>取引先</th>
                <th>対象期間</th>
                <th className="right">売上</th>
                <th className="right">手数料</th>
                <th className="right">お支払額</th>
                <th>入金予定日</th>
                <th>状態</th>
              </tr>
            </thead>
            <tbody>
              {data.payouts.map((row) => (
                <tr key={`${row.partnerId}-${row.payoutDate}`}>
                  <td>{row.partnerName}</td>
                  <td>{row.periodLabel}</td>
                  <td className="right num">{formatYen(row.sales)}</td>
                  <td className="right num">{formatYen(row.salesFee + row.paymentFee)}</td>
                  <td className="right num">{formatYen(row.net)}</td>
                  <td>{formatDate(row.payoutDate)}</td>
                  <td><Pill>{row.statusLabel}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="partners" className="section split">
        <article className="card">
          <h3>取引先</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>店舗</th>
                  <th>ログインID</th>
                  <th className="right">今月の売上</th>
                  <th>状態</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.partners.map((partner) => (
                  <tr key={partner.id}>
                    <td>
                      <div>{partner.name}</div>
                      <div className="help" style={{ marginTop: 0 }}>{partner.area}</div>
                    </td>
                    <td className="num">{partner.loginId}</td>
                    <td className="right num">{formatYen(partner.monthSales)}</td>
                    <td><Pill>{partner.status === "active" ? "公開中" : "停止中"}</Pill></td>
                    <td>
                      <button
                        className="btn btn-secondary btn-small"
                        type="button"
                        disabled={busy}
                        onClick={() => void send(
                          { action: "setPartnerStatus", partnerId: partner.id, status: partner.status === "active" ? "paused" : "active" },
                          partner.status === "active" ? `${partner.name}のQRを停止しました。` : `${partner.name}のQRを再開しました。`,
                        )}
                      >
                        {partner.status === "active" ? "停止" : "再開"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <h3>QRコードを発行</h3>
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              void (async () => {
                const result = await send({ action: "createPartner", ...partnerForm }, `${partnerForm.name}のQRコードを発行しました。`);
                if (result?.createdCode) {
                  setCreated({ code: result.createdCode, loginId: result.createdLoginId || partnerForm.loginId, password: partnerForm.password, name: partnerForm.name });
                  setPartnerForm({ name: "", area: "", category: "", intro: "", contact: "", loginId: "", password: "", code: "" });
                }
              })();
            }}
          >
            <label className="field"><span>店舗名</span><input value={partnerForm.name} onChange={(event) => setPartnerForm({ ...partnerForm, name: event.target.value })} /></label>
            <label className="field"><span>エリア</span><input value={partnerForm.area} onChange={(event) => setPartnerForm({ ...partnerForm, area: event.target.value })} placeholder="京都市東山区" /></label>
            <label className="field"><span>業種</span><input value={partnerForm.category} onChange={(event) => setPartnerForm({ ...partnerForm, category: event.target.value })} placeholder="茶房" /></label>
            <label className="field"><span>ご担当者</span><input value={partnerForm.contact} onChange={(event) => setPartnerForm({ ...partnerForm, contact: event.target.value })} /></label>
            <label className="field span-2"><span>店舗の紹介文</span><input value={partnerForm.intro} onChange={(event) => setPartnerForm({ ...partnerForm, intro: event.target.value })} /></label>
            <label className="field"><span>店舗コード</span><input value={partnerForm.code} onChange={(event) => setPartnerForm({ ...partnerForm, code: event.target.value })} placeholder="tokyo-mise" /></label>
            <label className="field"><span>ログインID</span><input value={partnerForm.loginId} onChange={(event) => setPartnerForm({ ...partnerForm, loginId: event.target.value })} placeholder="tokyo" /></label>
            <label className="field span-2"><span>初期パスワード</span><input value={partnerForm.password} onChange={(event) => setPartnerForm({ ...partnerForm, password: event.target.value })} /></label>
            <div className="span-2">
              <button className="btn btn-primary" type="submit" disabled={busy}>発行する</button>
              <p className="help">店舗コードは半角英数字です。QRのアドレスに使います。</p>
            </div>
          </form>
          {created ? (
            <div className="callout" style={{ marginTop: 16 }}>
              <strong>{created.name}</strong> のQRを発行しました。ログインIDは {created.loginId}、パスワードは {created.password} です。
              <div className="poster-mini" style={{ marginTop: 10 }}>
                <img src={`/api/qr/${created.code}?size=480`} width={140} height={140} alt="発行したQRコード" />
                <a className="btn btn-secondary btn-small" href={`/poster/${created.code}`}>ポスターを開く</a>
              </div>
            </div>
          ) : null}
        </article>
      </section>

      <section id="videos" className="section split">
        <article className="card">
          <h3>動画</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>タイトル</th>
                  <th>掲載</th>
                  <th className="right">価格</th>
                  <th className="right">販売</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.videos.map((video) => (
                  <tr key={video.id}>
                    <td>
                      {video.title}
                      <div className="help" style={{ marginTop: 0 }}>{video.storeNames}</div>
                    </td>
                    <td><Pill>{video.published ? "公開中" : "非公開"}</Pill></td>
                    <td className="right num">{formatYen(video.price)}</td>
                    <td className="right num">{video.sold.toLocaleString("ja-JP")}</td>
                    <td>
                      <button
                        className="btn btn-secondary btn-small"
                        type="button"
                        disabled={busy}
                        onClick={() => void send(
                          { action: "setVideoPublished", videoId: video.id, published: !video.published },
                          video.published ? `${video.title}を非公開にしました。` : `${video.title}を公開しました。`,
                        )}
                      >
                        {video.published ? "非公開" : "公開"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <h3>動画を追加</h3>
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              void (async () => {
                const result = await send({
                  action: "createVideo",
                  ...videoForm,
                  price: Number(videoForm.price),
                }, `${videoForm.title}を追加しました。`);
                if (result) setVideoForm({ title: "", description: "", duration: "", price: "", allStores: true, partnerIds: [] });
              })();
            }}
          >
            <label className="field"><span>タイトル</span><input value={videoForm.title} onChange={(event) => setVideoForm({ ...videoForm, title: event.target.value })} /></label>
            <label className="field"><span>説明</span><textarea value={videoForm.description} onChange={(event) => setVideoForm({ ...videoForm, description: event.target.value })} /></label>
            <div className="form-grid">
              <label className="field"><span>時間</span><input value={videoForm.duration} onChange={(event) => setVideoForm({ ...videoForm, duration: event.target.value })} placeholder="4:20" /></label>
              <label className="field"><span>価格（税込）</span><input value={videoForm.price} onChange={(event) => setVideoForm({ ...videoForm, price: event.target.value })} inputMode="numeric" placeholder="800" /></label>
            </div>
            <label className="check-row">
              <input type="checkbox" checked={videoForm.allStores} onChange={(event) => setVideoForm({ ...videoForm, allStores: event.target.checked })} />
              全店に掲載する
            </label>
            {!videoForm.allStores ? (
              <div className="check-row">
                {data.partners.map((partner) => (
                  <label key={partner.id}>
                    <input
                      type="checkbox"
                      checked={videoForm.partnerIds.includes(partner.id)}
                      onChange={(event) => {
                        const partnerIds = event.target.checked
                          ? [...videoForm.partnerIds, partner.id]
                          : videoForm.partnerIds.filter((id) => id !== partner.id);
                        setVideoForm({ ...videoForm, partnerIds });
                      }}
                    />
                    {partner.name}
                  </label>
                ))}
              </div>
            ) : null}
            <button className="btn btn-primary" type="submit" disabled={busy}>追加する</button>
          </form>
        </article>
      </section>

      <section id="ideas" className="section">
        <p className="eyebrow">次にご相談できること</p>
        <h2 className="block-title">今は入れず、先に置いてある提案です</h2>
        <div className="ideas">
          <article>
            <h3>言葉を切り替える</h3>
            <p>訪日のお客様が、英語・中国語・韓国語でも同じ動画を買えるようにします。</p>
          </article>
          <article>
            <h3>店舗で映像を追加する</h3>
            <p>取引先ご自身が、動画と価格を登録できるようにします。今は運営だけが追加できます。</p>
          </article>
          <article>
            <h3>入金の前にお知らせする</h3>
            <p>入金予定日の数日前に、明細をメールでお送りします。</p>
          </article>
          <article>
            <h3>店頭だけの価格</h3>
            <p>セット販売や、その店舗だけで有効な価格を設けられます。</p>
          </article>
          <article>
            <h3>再生期限という渡し方</h3>
            <p>ダウンロードに加え、何日かだけ見られる渡し方も選べます。</p>
          </article>
          <article>
            <h3>振込の確認</h3>
            <p>明細のCSVは保存できます。次は、銀行振込の結果と突き合わせて支払済を確定します。</p>
          </article>
        </div>
      </section>

      <section className="section card">
        <h3>最近の購入</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>日時</th>
                <th>取引先</th>
                <th>内容</th>
                <th>購入者</th>
                <th className="right">売上</th>
                <th>入金予定日</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <td>{formatDateTime(order.paidAt)}</td>
                  <td>{order.partnerName}</td>
                  <td>{order.titles}</td>
                  <td>
                    {order.buyerName}
                    <div className="help" style={{ marginTop: 0 }}>{order.email}</div>
                  </td>
                  <td className="right num">{formatYen(order.amount)}</td>
                  <td>{formatDate(order.payoutDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
