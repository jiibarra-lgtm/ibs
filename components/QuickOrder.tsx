"use client";

import { useState } from "react";
import type { Producto } from "@/lib/catalog";
import { norm, parseLinea, rank } from "@/lib/matcher";
import { useCart } from "./CartProvider";
import { track } from "@/lib/seo/track";

type Estado = "ok" | "duda" | "no";
type Row = { original: string; cantidad: number | null; unidad: string | null; medida: string | null; slug: string; opciones: string[]; estado: Estado };
const CONSULTA = "__consulta";
const EJEMPLO = `20 cajas toallas intercaladas blancas 20x36
lavandina concentrada x 10
papel higiénico jumbo - 12
6 alcohol en gel 5 litros
guantes industriales	24
bolsas de consorcio 50`;
const medidaDe = (s: string) => { const m = s.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/); return m ? `${m[1].replace(",", ".")}x${m[2].replace(",", ".")}` : null; };

export default function QuickOrder({ productos }: { productos: Producto[] }) {
  const { addMany, setOpen } = useCart();
  const [txt, setTxt] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [aviso, setAviso] = useState("");
  const by = Object.fromEntries(productos.map((p) => [p.slug, p]));
  const upd = (i: number, c: Partial<Row>) => setRows((rs) => rs && rs.map((x, j) => (j === i ? { ...x, ...c } : x)));

  function detectar(texto = txt) {
    const out: Row[] = [];
    texto.split(/\r?\n/).slice(0, 300).forEach((l) => {
      const L = parseLinea(l);
      if (!L) return;
      const r = rank(L.texto, productos);
      const top = r[0];
      // Si escribió una medida y el producto tiene otra, no es seguro.
      const medidaOk = !L.medida || !top || !medidaDe(top.p.nombre) || medidaDe(top.p.nombre) === L.medida;
      const seguro = !!top && top.score >= 0.75 && (!r[1] || top.score - r[1].score > 0.12) && medidaOk;
      const estado: Estado = seguro ? "ok" : top && top.score >= 0.45 ? "duda" : "no";
      out.push({ original: L.original, cantidad: L.cantidad, unidad: L.unidad, medida: L.medida, slug: seguro ? top.p.slug : estado === "no" ? CONSULTA : "", opciones: r.slice(0, 4).map((x) => x.p.slug), estado });
    });
    setRows(out);
    track("carga_rapida", { tipo: "detectar",  renglones: out.length, reconocidos: out.filter((x) => x.estado === "ok").length, dudas: out.filter((x) => x.estado === "duda").length });
  }

  function leerArchivo(f: File) {
    setAviso("");
    if (!/\.(txt|csv|tsv)$/i.test(f.name) || f.size > 200_000) { setAviso("Subí un archivo .txt o .csv de hasta 200 KB."); return; }
    const fr = new FileReader();
    fr.onload = () => { const t = String(fr.result); setTxt(t); detectar(t); };
    fr.readAsText(f);
  }

  const pendientes = rows ? rows.filter((r) => !r.slug || !r.cantidad).length : 0;
  const repetidos = rows ? new Set(rows.map((r) => r.slug).filter((s, i, a) => s && s !== CONSULTA && a.indexOf(s) !== i)) : new Set<string>();

  function textoFinal() {
    return (rows ?? []).map((r) => {
      const p = by[r.slug];
      return `${r.cantidad ?? "?"}${r.unidad ? ` ${r.unidad}${(r.cantidad ?? 0) > 1 ? (r.unidad.endsWith("n") ? "es" : "s") : ""}` : ""} x ${p ? p.nombre : `${r.original} (a consultar)`}`;
    }).join("\n");
  }
  function descargar() {
    const csv = "\uFEFF" + ["Cantidad;Unidad;Producto;Texto original", ...(rows ?? []).map((r) => [r.cantidad ?? "", r.unidad ?? "", by[r.slug]?.nombre ?? "A consultar", `"${r.original.replace(/"/g, '""')}"`].join(";"))].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "lista-revisada-ibarra.csv"; a.click();
  }

  function agregar() {
    if (!rows || pendientes) return;
    const ok = rows.filter((r) => (r.cantidad ?? 0) > 0);
    const list = ok.map((r) => {
      const p = by[r.slug];
      return p
        ? { slug: p.slug, nombre: p.nombre, imagen: p.imagenes[0], precio: p.precio, unidad: p.unidadVenta ?? r.unidad ?? undefined }
        : { slug: `libre-${norm(r.original).replace(/ /g, "-").slice(0, 40)}`, nombre: `${r.original} (a consultar)`, imagen: "/img/marca/isotipo.png" };
    });
    addMany(list, ok.map((r) => r.cantidad as number));
    setOpen(true);
  }

  const encontrados = rows?.filter((r) => r.slug && r.slug !== CONSULTA).length ?? 0;

  return (
    <div className="qo">
      <div className="qo-in reveal">
        <div className="qo-h">
          <b>1. Pegá tu lista</b>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-sm btn-ghost" style={{ color: "var(--teal)" }} onClick={() => { setTxt(EJEMPLO); detectar(EJEMPLO); }}>Probar con un ejemplo</button>
            <label className="btn btn-sm btn-ghost" style={{ color: "var(--teal)", cursor: "pointer" }}>Subir .txt / .csv<input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" hidden onChange={(e) => e.target.files?.[0] && leerArchivo(e.target.files[0])} /></label>
          </div>
        </div>
        <textarea rows={9} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={"Un producto por renglón, con su cantidad. Por ejemplo:\n20 toallas intercaladas\nlavandina x 10\npapel jumbo - 12"} />
        <p className="note">Funciona con “20 cajas de toallas”, “toallas x 20”, “toallas - 20” o dos columnas copiadas de Excel. Las medidas (20x36, 80×110) se respetan: no se toman como cantidad.</p>
        {aviso && <p className="qo-aviso" role="alert">{aviso}</p>}
        <button className="btn btn-primary btn-lg btn-shine" disabled={!txt.trim()} onClick={() => detectar()}>Detectar productos</button>
      </div>

      {rows && (
        <div className="qo-out reveal in">
          <div className="qo-h"><b>2. Revisá</b><span className="note">{encontrados} de {rows.length} renglones reconocidos</span></div>
          {rows.map((r, i) => {
            const p = by[r.slug];
            const cls = r.slug === CONSULTA ? "no" : !r.slug ? "maybe" : r.estado === "ok" ? "ok" : "ok";
            return (
              <div key={i} className={`qo-row ${cls}`}>
                <span className="qo-st" aria-hidden>{r.slug === CONSULTA ? "!" : !r.slug ? "?" : "✓"}</span>
                <input type="number" min={1} inputMode="numeric" value={r.cantidad ?? ""} placeholder="Cant." aria-label={`Cantidad para ${r.original}`}
                  className={!r.cantidad ? "qo-falta" : ""} onChange={(e) => upd(i, { cantidad: e.target.value ? Math.max(1, Math.floor(+e.target.value)) : null })} />
                <div className="qo-main">
                  <select value={r.slug} aria-label={`Producto para ${r.original}`} onChange={(e) => upd(i, { slug: e.target.value })}>
                    <option value="" disabled>{r.estado === "duda" ? "Elegí una opción…" : "Elegí un producto…"}</option>
                    {r.opciones.length > 0 && <optgroup label="Sugeridos">{r.opciones.map((s) => <option key={s} value={s}>{by[s].nombre}</option>)}</optgroup>}
                    <option value={CONSULTA}>— No está en el catálogo: lo consultamos —</option>
                    <optgroup label="Todos los productos">{productos.filter((x) => !r.opciones.includes(x.slug)).map((x) => <option key={x.slug} value={x.slug}>{x.nombre}</option>)}</optgroup>
                  </select>
                  <small>
                    Escribiste: “{r.original}”{r.unidad ? ` · ${r.unidad}` : ""}{r.medida ? ` · medida ${r.medida}` : ""}
                    {!r.slug && <b className="qo-need"> · Elegí cuál es</b>}
                    {!r.cantidad && <b className="qo-need"> · Completá la cantidad</b>}
                    {r.slug && repetidos.has(r.slug) && <b className="qo-need"> · Este producto aparece más de una vez: se suman las cantidades</b>}
                  </small>
                </div>
                {p ? <img src={p.imagenes[0]} alt="" /> : <span className="qo-ph">?</span>}
              </div>
            );
          })}
          <div className="qo-legend"><span><i className="ok" />Listo</span><span><i className="maybe" />Elegí una opción</span><span><i className="no" />Lo consultamos aparte</span></div>
          <div className="qo-tools">
            <button className="btn btn-sm btn-outline" onClick={() => { navigator.clipboard?.writeText(textoFinal()); setAviso("Lista copiada."); }}>Copiar lista revisada</button>
            <button className="btn btn-sm btn-outline" onClick={descargar}>Descargar CSV</button>
          </div>
          <button className="btn btn-primary btn-lg btn-block btn-shine qo-cta" disabled={pendientes > 0} onClick={agregar}>
            {pendientes > 0 ? `Revisá ${pendientes} ${pendientes > 1 ? "renglones" : "renglón"} para continuar` : "3. Agregar todo a la cotización"}
          </button>
        </div>
      )}
    </div>
  );
}
