export function KpiCard({ label, value, sub, compact }: { label: string; value: string; sub?: string; compact?: boolean }) {
  return (
    <article className="kpi">
      <p className="kpi-label">{label}</p>
      <p className={compact ? "kpi-value num compact" : "kpi-value num"}>{value}</p>
      {sub ? <p className="kpi-sub">{sub}</p> : null}
    </article>
  );
}
