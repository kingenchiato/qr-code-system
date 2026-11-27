export function formatYen(n: number) {
  return `¥${new Intl.NumberFormat("ja-JP").format(n)}`;
}

export function formatDate(iso: string) {
  const day = iso.slice(0, 10);
  const [y, m, d] = day.split("-");
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function formatDateTime(iso: string) {
  const day = formatDate(iso);
  const time = iso.slice(11, 16);
  return `${day} ${time}`;
}

export function formatMd(iso: string) {
  const day = iso.slice(0, 10);
  return `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
}

export function pct(rate: number) {
  const n = Math.round(rate * 1000) / 10;
  return Number.isInteger(n) ? `${n}%` : `${n.toFixed(1)}%`;
}

export function jstDay(date = new Date()) {
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
}

export function jstStamp(date = new Date()) {
  const s = date.toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" });
  return s.replace(" ", "T") + "+09:00";
}

export function payMethodLabel(method: "card" | "code") {
  return method === "card" ? "クレジットカード" : "コード決済";
}
