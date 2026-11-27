export function Pill({ children }: { children: string }) {
  const kind =
    children === "支払済" ? "ok" : children === "公開中" ? "on" : children === "停止中" || children === "非公開" ? "off" : "wait";
  return <span className={`pill pill-${kind}`}>{children}</span>;
}
