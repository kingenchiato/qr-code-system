function cell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(rows: (string | number)[][]) {
  const body = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  return `\uFEFF${body}`;
}
