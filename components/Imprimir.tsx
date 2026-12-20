"use client";
import Link from "next/link";
export default function Imprimir({ producto }: { producto: string }) {
  return (
    <div className="pv-actions no-print" style={{ marginBottom: 16 }}>
      <button className="btn btn-primary" onClick={() => window.print()}>⬇ Descargar / imprimir PDF</button>
      <Link className="btn btn-outline" href="/productos">Volver al catálogo</Link>
      <span className="note">Ficha de {producto}</span>
    </div>
  );
}
