import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="center-page wrap" id="main">
        <div>
          <p className="eyebrow">404</p>
          <h1>ページが見つかりません</h1>
          <p className="muted">アドレスをご確認いただくか、トップへお戻りください。</p>
          <p style={{ marginTop: 18 }}>
            <a className="btn btn-primary" href="/">
              トップへ
            </a>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
