"use client";

import { useEffect, useState } from "react";
import { Bars } from "@/components/Bars";
import { KpiCard } from "@/components/KpiCard";
import { Pill } from "@/components/Pill";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { api, partnerTokenKey, saveCsv } from "@/lib/client";
import { formatDate, formatDateTime, formatYen, pct } from "@/lib/format";
import type { PartnerDashboard } from "@/lib/types";

const accounts = [
  { label: "茶寮 桜庵", loginId: "sakura", password: "sakura1234" },
  { label: "道具屋 浪花", loginId: "naniwa", password: "naniwa1234" },
  { label: "金箔工房 箔音", loginId: "hakune", password: "hakune1234" },
];

export function PartnerClient() {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<PartnerDashboard | null>(null);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(partnerTokenKey);
    setToken(saved);
    setReady(true);
    if (!saved) return;
    api<PartnerDashboard>("/api/partner", saved)
      .then(setData)
      .catch(() => {
        sessionStorage.removeItem(partnerTokenKey);
        setToken(null);
      });
  }, []);

  async function enter(id: string, pass: string) {
    setError("");
    setBusy(true);
    try {
      const result = await api<{ token: string }>("/api/auth", null, {
        method: "POST",
        body: JSON.stringify({ role: "partner", loginId: id, password: pass }),
      });
      sessionStorage.setItem(partnerTokenKey, result.token);
      setToken(result.token);
      setData(await api<PartnerDashboard>("/api/partner", result.token));
    } catch (reason) {
      sessionStorage.removeItem(partnerTokenKey);
      setToken(null);
      setError(reason instanceof Error ? reason.message : "ログインできませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (token) await api("/api/logout", token, { method: "POST" }).catch(() => undefined);
    sessionStorage.removeItem(partnerTokenKey);
    setToken(null);
    setData(null);
  }

  return (
    <>
      <SiteHeader active="partner">
        {data ? (
          <button className="btn btn-secondary btn-small" type="button" onClick={logout}>
            ログアウト
          </button>
        ) : null}
      </SiteHeader>
      <main id="main" className="page">
        {!ready || (token && !data && !error) ? (
          <div className="wrap login-wrap">
            <p className="muted">読み込んでいます。</p>
          </div>
        ) : null}

        {ready && !token && !data ? (
          <div className="wrap login-wrap">
            <section className="card login-card">
              <p className="eyebrow">取引先</p>
              <h1 style={{ margin: "6px 0 8px", fontSize: 28 }}>店舗の確認画面</h1>
              <p className="muted">アクセス数、ダウンロード数、売上、入金予定日を確認できます。</p>
              <form
                className="stack"
                style={{ marginTop: 18 }}
                onSubmit={(event) => {
                  event.preventDefault();
                  void enter(loginId, password);
                }}
              >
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
                  {accounts.map((account) => (
                    <button key={account.loginId} type="button" onClick={() => enter(account.loginId, account.password)}>
                      {account.label}で入る
                      <small>
                        ID {account.loginId}　パスワード {account.password}
                      </small>
                    </button>
                  ))}
                </div>
                <p className="help">試作のため、パスワードを簡単にしています。</p>
              </div>
            </section>
          </div>
        ) : null}

        {data ? <Dashboard data={data} token={token || ""} /> : null}
      </main>
      <SiteFooter />
    </>
  );
}

function Dashboard({ data, token }: { data: PartnerDashboard; token: string }) {
  const [csvError, setCsvError] = useState("");
  const next = data.kpi.nextPayout;
  return (
    <div className="wrap stack">
      <header className="page-head">
        <p className="eyebrow">取引先画面</p>
        <h1>{data.partner.name}</h1>
        <p className="lead">
          {data.partner.area}　{data.partner.category}　担当 {data.partner.contact}
          {data.partner.status === "paused" ? "　このQRはいま停止中です。" : ""}
        </p>
      </header>
      <div className="callout">
        売上は一度、運営が受け取ります。販売手数料 {pct(data.fees.salesFeeRate)} と決済手数料 {pct(data.fees.paymentFeeRate)} を差し引き、残額を入金予定日にお支払いします。締めは毎月末、お支払いは翌月末です。
      </div>
      <section className="kpi-grid" aria-label="主要な数字">
        <KpiCard label="アクセス数" value={data.kpi.totalViews.toLocaleString("ja-JP")} sub={`今月 ${data.kpi.monthViews.toLocaleString("ja-JP")}`} />
        <KpiCard label="ダウンロード数" value={data.kpi.totalDownloads.toLocaleString("ja-JP")} sub={`今月 ${data.kpi.monthDownloads.toLocaleString("ja-JP")}`} />
        <KpiCard label="売上" value={formatYen(data.kpi.totalSales)} sub={`今月 ${formatYen(data.kpi.monthSales)}`} />
        <KpiCard compact label="入金予定日" value={next ? formatDate(next.date) : "未定"} sub={next ? `${next.statusLabel} ${formatYen(next.amount)}` : "予定はまだありません"} />
      </section>
      <section className="split">
        <article className="card">
          <div className="toolbar">
            <h3>日次の売上</h3>
            <span className="muted">直近14日</span>
          </div>
          <Bars series={data.series} />
        </article>
        <article className="card poster-mini">
          <h3>店内に掲示するQR</h3>
          <img src={`/api/qr/${data.partner.code}?size=480`} width={160} height={160} alt={`${data.partner.name}のQRコード`} />
          <p className="muted">{data.partner.intro}</p>
          <a className="btn btn-primary btn-small" href={`/poster/${data.partner.code}`}>
            ポスターを開く
          </a>
          <a className="text-link" href={`/s/${data.partner.code}`}>
            お客様の画面を見る
          </a>
        </article>
      </section>
      <article className="card">
        <h3>動画ごとの実績</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>動画</th>
                <th className="right">価格</th>
                <th className="right">販売</th>
                <th className="right">DL</th>
                <th className="right">売上</th>
              </tr>
            </thead>
            <tbody>
              {data.videos.map((video) => (
                <tr key={video.id}>
                  <td>
                    {video.title}
                    {!video.published ? <span style={{ marginLeft: 8 }}><Pill>非公開</Pill></span> : null}
                  </td>
                  <td className="right num">{formatYen(video.price)}</td>
                  <td className="right num">{video.sold.toLocaleString("ja-JP")}</td>
                  <td className="right num">{video.downloads.toLocaleString("ja-JP")}</td>
                  <td className="right num">{formatYen(video.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <article className="card">
        <div className="toolbar">
          <h3>入金の予定</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>対象期間</th>
                <th className="right">売上</th>
                <th className="right">販売手数料</th>
                <th className="right">決済手数料</th>
                <th className="right">お支払額</th>
                <th>入金予定日</th>
                <th>状態</th>
              </tr>
            </thead>
            <tbody>
              {data.payouts.map((row) => (
                <tr key={row.payoutDate}>
                  <td>{row.periodLabel}</td>
                  <td className="right num">{formatYen(row.sales)}</td>
                  <td className="right num">{formatYen(row.salesFee)}</td>
                  <td className="right num">{formatYen(row.paymentFee)}</td>
                  <td className="right num">{formatYen(row.net)}</td>
                  <td>{formatDate(row.payoutDate)}</td>
                  <td><Pill>{row.statusLabel}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <article className="card">
        <div className="toolbar">
          <div>
            <h3>最近の購入</h3>
            <p className="help">直近30件です。メールアドレスは運営だけが確認できます。</p>
          </div>
          <button
            className="btn btn-secondary btn-small"
            type="button"
            onClick={() => {
              setCsvError("");
              saveCsv("/api/export", token, "結映_売上明細.csv").catch((reason) => {
                setCsvError(reason instanceof Error ? reason.message : "CSVを保存できませんでした。");
              });
            }}
          >
            売上明細をCSVで保存
          </button>
        </div>
        {csvError ? <p className="alert">{csvError}</p> : null}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>日時</th>
                <th>注文番号</th>
                <th>内容</th>
                <th>購入者</th>
                <th className="right">売上</th>
                <th className="right">お支払額</th>
                <th>入金予定日</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <td>{formatDateTime(order.paidAt)}</td>
                  <td className="num">{order.id}</td>
                  <td>{order.titles}</td>
                  <td>{order.buyerName}</td>
                  <td className="right num">{formatYen(order.amount)}</td>
                  <td className="right num">{formatYen(order.net)}</td>
                  <td>{formatDate(order.payoutDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </div>
  );
}
