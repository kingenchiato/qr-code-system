/** 月末締め、翌月末払い。11月の売上は12月31日がお振込予定日。 */
export function payoutDateFor(paidAt: string) {
  const y = Number(paidAt.slice(0, 4));
  const m = Number(paidAt.slice(5, 7));
  const last = new Date(Date.UTC(y, m + 1, 0));
  const yy = last.getUTCFullYear();
  const mm = String(last.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(last.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function periodLabel(payoutDate: string) {
  const y = Number(payoutDate.slice(0, 4));
  const m = Number(payoutDate.slice(5, 7));
  const pm = m === 1 ? 12 : m - 1;
  const py = m === 1 ? y - 1 : y;
  const last = new Date(Date.UTC(py, pm, 0)).getUTCDate();
  return `${py}年${pm}月1日〜${pm}月${last}日`;
}

/** 円未満は四捨五入。料率は購入時点のものを注文に残す。 */
export function quote(amount: number, salesFeeRate: number, paymentFeeRate: number) {
  const salesFee = Math.round(amount * salesFeeRate);
  const paymentFee = Math.round(amount * paymentFeeRate);
  const net = amount - salesFee - paymentFee;
  return { salesFee, paymentFee, net };
}

export function payoutStatus(payoutDate: string, today: string) {
  if (payoutDate < today) return { status: "paid" as const, statusLabel: "支払済" };
  if (payoutDate === today) return { status: "scheduled" as const, statusLabel: "本日入金予定" };
  return { status: "scheduled" as const, statusLabel: "入金予定" };
}
