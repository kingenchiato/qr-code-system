import type { Metadata } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = { title: "特定商取引法に基づく表記" };

export default function LegalPage() {
  return (
    <>
      <SiteHeader />
      <main className="wrap legal" id="main">
        <p className="eyebrow">ご案内</p>
        <h1>特定商取引法に基づく表記</h1>
        <p>このページは試作のための見本です。実在の事業者情報ではありません。</p>
        <dl>
          <dt>販売事業者</dt>
          <dd>株式会社結映（デモ）</dd>
          <dt>運営責任者</dt>
          <dd>結映 運営</dd>
          <dt>所在地</dt>
          <dd>東京都千代田区（デモ）</dd>
          <dt>電話番号</dt>
          <dd>03-0000-0000（デモ）</dd>
          <dt>メールアドレス</dt>
          <dd>demo@yuibae.example</dd>
          <dt>販売価格</dt>
          <dd>各動画のページに税込価格を表示します。</dd>
          <dt>商品代金以外の必要料金</dt>
          <dd>通信料はお客様のご負担です。決済手数料を別途いただくことはありません。</dd>
          <dt>お支払い方法</dt>
          <dd>クレジットカード、コード決済（この試作ではデモ決済です）。</dd>
          <dt>引き渡し時期</dt>
          <dd>お支払い完了後、ただちにダウンロードできます。</dd>
          <dt>返品について</dt>
          <dd>デジタルコンテンツの性質上、購入後の返品・返金はできません。この試作では実際の請求は発生しません。</dd>
        </dl>
        <h2>個人情報の取り扱い</h2>
        <p>
          購入時のお名前とメールアドレスは、ダウンロードの再案内と売上の確認に使います。メールアドレスは運営画面でのみ表示し、取引先の画面には出しません。
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
