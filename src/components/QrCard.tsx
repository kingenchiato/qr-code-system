export function QrCard({
  code,
  name,
  area,
  category,
}: {
  code: string;
  name: string;
  area: string;
  category: string;
}) {
  return (
    <article className="qr-card card">
      <img src={`/api/qr/${code}?size=640`} width={180} height={180} alt={`${name}のQRコード`} />
      <p className="eyebrow">{category}</p>
      <h3>{name}</h3>
      <p className="muted">{area}</p>
      <a className="btn btn-primary" href={`/s/${code}`}>
        この店舗で体験
      </a>
      <a className="text-link" href={`/poster/${code}`}>
        掲示用ポスター
      </a>
    </article>
  );
}
