"use client";

export function PrintButton() {
  return (
    <p className="no-print" style={{ textAlign: "center", marginBottom: 16 }}>
      <button className="btn btn-primary" type="button" onClick={() => window.print()}>
        このポスターを印刷
      </button>
    </p>
  );
}
