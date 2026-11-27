import { formatDate, formatMd, formatYen } from "@/lib/format";
import type { DayPoint } from "@/lib/types";

export function Bars({ series }: { series: DayPoint[] }) {
  const max = Math.max(...series.map((item) => item.sales), 1);
  const total = series.reduce((sum, item) => sum + item.sales, 0);
  return (
    <div>
      <div className="bars" role="img" aria-label={`直近14日の売上合計 ${formatYen(total)}`}>
        {series.map((item, index) => (
          <div key={item.date} className="bar-col" title={`${formatDate(item.date)} 売上 ${formatYen(item.sales)} アクセス ${item.views} DL ${item.downloads}`}>
            <div className="bar-track">
              <div className="bar-fill" style={{ height: item.sales === 0 ? "0%" : `${Math.max(8, (item.sales / max) * 100)}%` }} />
            </div>
            <span className="bar-label">{index % 2 === 0 ? formatMd(item.date).replace("/", "\n") : ""}</span>
          </div>
        ))}
      </div>
      <p className="help">棒グラフは売上です。棒に触れると、その日のアクセス数とダウンロード数も見られます。</p>
    </div>
  );
}
