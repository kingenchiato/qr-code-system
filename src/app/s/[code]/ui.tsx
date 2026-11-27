"use client";

import { useEffect, useState } from "react";
import { FilmPoster } from "@/components/FilmPoster";
import { api } from "@/lib/client";
import { formatDateTime, formatYen, payMethodLabel } from "@/lib/format";
import type { PayMethod, Storefront } from "@/lib/types";

type Item = { videoId: string; title: string; price: number };
type OrderView = {
  id: string;
  paidAt: string;
  amount: number;
  payMethod: PayMethod;
  partnerName: string;
  token: string;
  items: Item[];
};

export function StoreClient({ store }: { store: Storefront }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<"browse" | "pay" | "done" | "recover">("browse");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState<PayMethod>("card");
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [exp, setExp] = useState("12/28");
  const [cvc, setCvc] = useState("123");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderView | null>(null);
  const [found, setFound] = useState<OrderView[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    if (store.status !== "active") return;
    const key = `yuibae.view.${store.code}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void fetch("/api/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: store.code }),
    });
  }, [store.code, store.status]);

  const chosen = store.videos.filter((video) => selected.includes(video.id));
  const total = chosen.reduce((sum, video) => sum + video.price, 0);

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function pay() {
    setError("");
    if (!name.trim()) return setError("お名前を入力してください。");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("メールアドレスの形式を確認してください。");
    setBusy(true);
    try {
      const result = await api<{ order: OrderView }>("/api/checkout", null, {
        method: "POST",
        body: JSON.stringify({
          code: store.code,
          videoIds: selected,
          buyerName: name,
          email,
          payMethod: method,
          card,
          exp,
          cvc,
        }),
      });
      setOrder(result.order);
      setMode("done");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "決済を完了できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function recover() {
    setError("");
    setBusy(true);
    try {
      const result = await api<{ orders: OrderView[] }>("/api/recover", null, {
        method: "POST",
        body: JSON.stringify({ code: store.code, email }),
      });
      setFound(result.orders);
      if (result.orders.length === 0) setError("このメールアドレスの購入は見つかりませんでした。");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "確認できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="guest-stage">
      <div>
        <div className="guest-caption">
          <span>お客様の画面</span>
          <a href="/">結映のトップへ</a>
        </div>
        <section className="guest-phone" aria-label={`${store.name}の動画`}>
          <div className="guest-bar">
            <a href="/">結映</a>
            <span className="muted">{store.area}</span>
          </div>

          {store.status !== "active" ? (
            <div className="store-head" style={{ paddingBottom: 28 }}>
              <p className="eyebrow">一時停止中</p>
              <h1>{store.name}</h1>
              <hr className="gold-rule" />
              <p>このQRコードは、いまご利用いただけません。店舗の方にお声がけください。</p>
            </div>
          ) : null}

          {store.status === "active" && mode === "browse" ? (
            <>
              <header className="store-head">
                <p className="eyebrow">{store.category}</p>
                <h1>{store.name}</h1>
                <hr className="gold-rule" />
                <p>{store.intro}</p>
              </header>
              <div className="guest-body">
                {store.videos.map((video) => {
                  const on = selected.includes(video.id);
                  return (
                    <button key={video.id} type="button" className={on ? "vcard on" : "vcard"} aria-pressed={on} onClick={() => toggle(video.id)}>
                      <FilmPoster tone={video.tone} duration={video.duration} />
                      <h2>{video.title}</h2>
                      <p>{video.description}</p>
                      <div className="vcard-foot">
                        <span className="price num">{formatYen(video.price)}</span>
                        <span className="pick">{on ? "選択中" : "選択する"}</span>
                      </div>
                    </button>
                  );
                })}
                <p className="help">表示価格は消費税込です。興味のあるものだけ選べます。</p>
                <button className="back-link" type="button" onClick={() => { setMode("recover"); setError(""); setFound([]); }}>
                  購入済みの方はこちら
                </button>
                <a className="help" href="/legal">特定商取引法に基づく表記</a>
                <div className="dock">
                  <div>
                    <div className="muted" style={{ fontSize: 12 }}>選択 {chosen.length}本</div>
                    <div className="dock-total num">{formatYen(total)}</div>
                  </div>
                  <button className="btn btn-primary" type="button" disabled={chosen.length === 0} onClick={() => { setMode("pay"); setError(""); }}>
                    購入へ進む
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {mode === "pay" ? (
            <div className="guest-body">
              <button className="back-link" type="button" onClick={() => setMode("browse")}>
                動画一覧へ戻る
              </button>
              <header className="store-head" style={{ paddingLeft: 4, paddingRight: 4 }}>
                <p className="eyebrow">お支払い</p>
                <h1 style={{ fontSize: 28 }}>{store.name}</h1>
              </header>
              {chosen.map((video) => (
                <div className="line-row" key={video.id}>
                  <span>{video.title}</span>
                  <span className="num">{formatYen(video.price)}</span>
                </div>
              ))}
              <div className="total-row">
                <span>合計（税込）</span>
                <span className="num">{formatYen(total)}</span>
              </div>
              <label className="field">
                <span>お名前</span>
                <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="山田 花" />
              </label>
              <label className="field">
                <span>メールアドレス</span>
                <input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" inputMode="email" placeholder="guest@example.com" />
              </label>
              <p className="help">再ダウンロードの案内に使います。</p>
              <div className="pay-options" role="radiogroup" aria-label="お支払い方法">
                {(["card", "code"] as const).map((item) => (
                  <label key={item} className={method === item ? "pay-opt on" : "pay-opt"}>
                    <input type="radio" name="pay" checked={method === item} onChange={() => setMethod(item)} />
                    {item === "card" ? "クレジットカード" : "コード決済"}
                  </label>
                ))}
              </div>
              {method === "card" ? (
                <div className="stack">
                  <label className="field">
                    <span>カード番号</span>
                    <input value={card} onChange={(event) => setCard(event.target.value)} inputMode="numeric" autoComplete="cc-number" />
                  </label>
                  <div className="form-grid">
                    <label className="field">
                      <span>有効期限</span>
                      <input value={exp} onChange={(event) => setExp(event.target.value)} placeholder="MM/YY" autoComplete="cc-exp" />
                    </label>
                    <label className="field">
                      <span>セキュリティコード</span>
                      <input value={cvc} onChange={(event) => setCvc(event.target.value)} inputMode="numeric" autoComplete="cc-csc" />
                    </label>
                  </div>
                </div>
              ) : (
                <p className="callout">コード決済の画面に進んだ想定です。下のボタンで、支払い完了まで進めます。</p>
              )}
              {error ? <p className="alert">{error}</p> : null}
              <button className="btn btn-primary btn-block" type="button" disabled={busy} onClick={pay}>
                {busy ? "決済しています…" : "お支払いを確定する"}
              </button>
              <p className="help">この試作では、実際の請求は発生しません。デモ用のカード番号が最初から入っています。</p>
            </div>
          ) : null}

          {mode === "done" && order ? (
            <div className="guest-body">
              <header className="store-head" style={{ paddingLeft: 4 }}>
                <p className="eyebrow">完了</p>
                <h1 style={{ fontSize: 28 }}>お支払いが完了しました</h1>
                <hr className="gold-rule" />
                <p>{order.partnerName}の動画を、ダウンロードできます。</p>
              </header>
              <div className="receipt-row"><span className="muted">注文番号</span><span className="num">{order.id}</span></div>
              <div className="receipt-row"><span className="muted">日時</span><span>{formatDateTime(order.paidAt)}</span></div>
              <div className="receipt-row"><span className="muted">お支払い方法</span><span>{payMethodLabel(order.payMethod)}（デモ）</span></div>
              {order.items.map((item) => (
                <article key={item.videoId} className="card" style={{ boxShadow: "none" }}>
                  <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>{item.title}</h2>
                  <p className="num">{formatYen(item.price)}</p>
                  {playing === item.videoId ? (
                    <>
                      <video src="/media/sample.mp4" controls playsInline preload="metadata" />
                      <p className="help">試作のため、どの作品も同じサンプル映像を再生しています。</p>
                    </>
                  ) : null}
                  <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => setPlaying(item.videoId)}>
                      再生する
                    </button>
                    <a className="btn btn-primary btn-small" href={`/api/download?token=${order.token}&video=${item.videoId}`}>
                      ダウンロード
                    </a>
                  </div>
                </article>
              ))}
              <div className="total-row"><span>合計（税込）</span><span className="num">{formatYen(order.amount)}</span></div>
              <button className="btn btn-secondary" type="button" onClick={() => { setMode("browse"); setSelected([]); setOrder(null); }}>
                動画一覧へ戻る
              </button>
            </div>
          ) : null}

          {mode === "recover" ? (
            <div className="guest-body">
              <button className="back-link" type="button" onClick={() => setMode("browse")}>
                動画一覧へ戻る
              </button>
              <header className="store-head" style={{ paddingLeft: 4 }}>
                <p className="eyebrow">再ダウンロード</p>
                <h1 style={{ fontSize: 28 }}>購入済みの動画</h1>
              </header>
              <label className="field">
                <span>購入時のメールアドレス</span>
                <input value={email} onChange={(event) => setEmail(event.target.value)} inputMode="email" placeholder="sato@example.com" />
              </label>
              <p className="help">試作データでは、sato@example.com で過去の購入を確認できます。</p>
              {error ? <p className="alert">{error}</p> : null}
              <button className="btn btn-primary" type="button" disabled={busy} onClick={recover}>
                {busy ? "確認しています…" : "購入を確認する"}
              </button>
              {found.map((item) => (
                <article key={item.id} className="card" style={{ boxShadow: "none" }}>
                  <p className="muted">{item.id}</p>
                  <p>{formatDateTime(item.paidAt)}</p>
                  {item.items.map((video) => (
                    <div key={video.videoId} className="line-row">
                      <span>{video.title}</span>
                      <a href={`/api/download?token=${item.token}&video=${video.videoId}`}>ダウンロード</a>
                    </div>
                  ))}
                </article>
              ))}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
