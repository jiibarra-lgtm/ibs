"use client";

import { useEffect, useMemo, useState } from "react";
import type { Categoria, Producto } from "@/lib/catalog";
import ProductCard from "./ProductCard";
import { waLink } from "@/lib/site";
import { atrValor, atributos, buscar, norm, type Atributos, type ItemBusqueda } from "@/lib/buscar";
import { ofertaPara } from "@/lib/promos";
import { track } from "@/lib/seo/track";

type Orden = "recomendados" | "az" | "za" | "descuento" | "fabrica";
const ORDENES: { v: Orden; l: string }[] = [
  { v: "recomendados", l: "Recomendados" },
  { v: "descuento", l: "Mayor descuento" },
  { v: "fabrica", l: "Fabricación propia primero" },
  { v: "az", l: "Nombre A–Z" },
  { v: "za", l: "Nombre Z–A" },
];
const FACETAS: (keyof Atributos)[] = ["medida", "litros", "color", "material"];
/** Filtros que tienen sentido en cada categoría (no se muestran atributos irrelevantes). */
const FACETAS_POR_CAT: Record<string, (keyof Atributos)[]> = {
  papeles: ["medida", "color"],
  "bolsas-de-residuos": ["medida", "color", "material"],
  "bolsas-de-obito": ["medida", "color"],
  dispensers: ["material", "color"],
  limpieza: ["litros"],
  "limpieza-institucional": ["litros", "color"],
  higiene: ["litros"],
  descartables: ["material", "color"],
  "cestos-de-residuos": ["litros", "color"],
  "carros-de-limpieza": ["litros"],
};
const facetasDe = (cat: string) => FACETAS_POR_CAT[cat] ?? FACETAS;
const FACETA_LABEL: Record<string, string> = { medida: "Medida", litros: "Presentación", color: "Color", material: "Material" };

export default function CatalogBrowser({ productos, categorias, inicial = "todos" }: {
  productos: Producto[]; categorias: Categoria[]; inicial?: string;
}) {
  const [cat, setCat] = useState(inicial);
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState<Orden>("recomendados");
  const [soloFab, setSoloFab] = useState(false);
  const [soloOferta, setSoloOferta] = useState(false);
  const [atr, setAtr] = useState<Partial<Record<keyof Atributos, string>>>({});
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const u = new URLSearchParams(location.search);
    const v = u.get("q"); if (v) setQ(v.slice(0, 60));
    const o = u.get("orden"); if (o) setOrden(o as Orden);
  }, []);
  // Conserva búsqueda y orden en la URL (volver atrás no pierde el estado). No cambia la URL canónica.
  useEffect(() => {
    const u = new URL(location.href);
    q.trim() ? u.searchParams.set("q", q.trim()) : u.searchParams.delete("q");
    orden !== "recomendados" ? u.searchParams.set("orden", orden) : u.searchParams.delete("orden");
    if (u.href !== location.href) history.replaceState(history.state, "", u.href);
  }, [q, orden]);
  useEffect(() => { setAtr({}); }, [cat]);

  const nombres = useMemo(() => Object.fromEntries(categorias.map((c) => [c.slug, c.nombre])), [categorias]);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    productos.forEach((p) => (m[p.categoria] = (m[p.categoria] || 0) + 1));
    return m;
  }, [productos]);
  const info = useMemo(() => new Map(productos.map((p) => [p.slug, { atr: atributos(p), off: ofertaPara(p.slug) }])), [productos]);
  const items: (ItemBusqueda & { p: Producto })[] = useMemo(() => productos.map((p) => ({
    p, slug: p.slug, nombre: p.nombre, descripcion: p.descripcion, categoria: p.categoria, categoriaNombre: nombres[p.categoria] ?? "",
    imagen: p.imagenes[0], detalle: p.detalle, usos: p.usos, subcategoria: p.subcategoria, fabricacionPropia: p.fabricacionPropia,
    sku: p.sku, marca: p.marca, presentacion: p.presentacion,
  })), [productos, nombres]);

  // 1) búsqueda + categoría
  const base = useMemo(() => {
    const enCat = items.filter((x) => cat === "todos" || x.categoria === cat);
    return norm(q).length >= 2 ? buscar(enCat, q, 500) : enCat;
  }, [items, cat, q]);

  // 2) facetas disponibles según lo que queda
  const facetas = useMemo(() => {
    const out: { k: keyof Atributos; vals: [string, number][] }[] = [];
    for (const k of facetasDe(cat)) {
      const m = new Map<string, number>();
      base.forEach((x) => { const v = info.get(x.slug)!.atr[k]; if (v !== undefined) { const s = atrValor(k, v); m.set(s, (m.get(s) ?? 0) + 1); } });
      if (m.size >= 2) out.push({ k, vals: [...m.entries()].sort((a, b) => a[0].localeCompare(b[0], "es", { numeric: true })) });
    }
    return out;
  }, [base, info, cat]);

  // 3) filtros + orden
  const lista = useMemo(() => {
    let l = base.filter((x) => {
      const i = info.get(x.slug)!;
      if (soloFab && !x.fabricacionPropia) return false;
      if (soloOferta && !i.off) return false;
      for (const [k, v] of Object.entries(atr)) { const a = i.atr[k as keyof Atributos]; if (v && (a === undefined || atrValor(k as keyof Atributos, a) !== v)) return false; }
      return true;
    });
    const cmp = (a: string, b: string) => a.localeCompare(b, "es", { numeric: true });
    if (orden === "az") l = [...l].sort((a, b) => cmp(a.nombre, b.nombre));
    if (orden === "za") l = [...l].sort((a, b) => cmp(b.nombre, a.nombre));
    if (orden === "descuento") l = [...l].sort((a, b) => info.get(b.slug)!.off - info.get(a.slug)!.off);
    if (orden === "fabrica") l = [...l].sort((a, b) => Number(!!b.fabricacionPropia) - Number(!!a.fabricacionPropia));
    return l;
  }, [base, info, soloFab, soloOferta, atr, orden]);

  useEffect(() => {
    if (norm(q).length < 3 || lista.length) return;
    const t = setTimeout(() => track("busqueda_sin_resultados", { tipo: q.slice(0, 60) }), 1500);
    return () => clearTimeout(t);
  }, [q, lista.length]);

  const opciones = [{ slug: "todos", nombre: "Todos" }, ...categorias];
  const activos = [
    ...(soloFab ? [{ l: "Fabricación propia", x: () => setSoloFab(false) }] : []),
    ...(soloOferta ? [{ l: "En oferta", x: () => setSoloOferta(false) }] : []),
    ...Object.entries(atr).filter(([, v]) => v).map(([k, v]) => ({ l: `${FACETA_LABEL[k]}: ${v}`, x: () => setAtr((a) => ({ ...a, [k]: undefined })) })),
  ];
  const limpiar = () => { setSoloFab(false); setSoloOferta(false); setAtr({}); };
  const hayOfertas = productos.some((p) => ofertaPara(p.slug) > 0);

  const panel = (
    <>
      <h4>Categorías</h4>
      {opciones.map((c) => (
        <button key={c.slug} className={cat === c.slug ? "on" : ""} onClick={() => { setCat(c.slug); setDrawer(false); }}>
          {c.nombre} <small>{c.slug === "todos" ? productos.length : counts[c.slug] || 0}</small>
        </button>
      ))}
      <h4 style={{ marginTop: 18 }}>Filtrar</h4>
      <label className="fl-check"><input type="checkbox" checked={soloFab} onChange={(e) => setSoloFab(e.target.checked)} /> Fabricación propia</label>
      {hayOfertas && <label className="fl-check"><input type="checkbox" checked={soloOferta} onChange={(e) => setSoloOferta(e.target.checked)} /> En oferta este mes</label>}
      {facetas.map((f) => (
        <div key={f.k} className="fl-group">
          <h5>{FACETA_LABEL[f.k]}</h5>
          <div className="fl-opts">
            {f.vals.map(([v, n]) => (
              <button key={v} className={atr[f.k] === v ? "on" : ""} aria-pressed={atr[f.k] === v} onClick={() => setAtr((a) => ({ ...a, [f.k]: a[f.k] === v ? undefined : v }))}>{v} <small>{n}</small></button>
            ))}
          </div>
        </div>
      ))}
    </>
  );

  return (
    <div className="catalog">
      <aside className="filters" aria-label="Filtros">{panel}</aside>
      <div>
        <div className="search">
          <span aria-hidden>🔍</span>
          <input type="search" placeholder="Buscar: lavandina, toallas, dispenser…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar productos" />
          {q && <button className="btn btn-sm" onClick={() => setQ("")}>Limpiar</button>}
        </div>
        <div className="chips" role="tablist">
          {opciones.map((c) => (
            <button key={c.slug} className={cat === c.slug ? "on" : ""} onClick={() => setCat(c.slug)}>{c.nombre}</button>
          ))}
        </div>
        <div className="cat-bar">
          <p className="result-meta" style={{ margin: 0 }}>{lista.length} {lista.length === 1 ? "producto" : "productos"}</p>
          <button className="btn btn-sm fl-open" onClick={() => setDrawer(true)}>Filtros{activos.length ? ` (${activos.length})` : ""}</button>
          <label className="cat-sort">Ordenar
            <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>{ORDENES.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
          </label>
        </div>
        {activos.length > 0 && (
          <div className="fl-active">
            {activos.map((a) => <button key={a.l} onClick={a.x}>{a.l} ✕</button>)}
            <button className="fl-clear" onClick={limpiar}>Limpiar filtros</button>
          </div>
        )}
        {lista.length ? (
          <div className="grid">
            {lista.map((x) => <ProductCard key={x.slug} p={x.p} categoriaNombre={nombres[x.categoria]} />)}
          </div>
        ) : (
          <div className="empty">
            <p><b>{q ? `No encontramos “${q}” en el catálogo online.` : "No hay productos con esos filtros."}</b></p>
            <p style={{ margin: "6px 0 16px" }}>Trabajamos con muchos más productos de los que están publicados.</p>
            {activos.length > 0 && <button className="btn btn-sm" style={{ marginRight: 8 }} onClick={limpiar}>Limpiar filtros</button>}
            <a className="btn btn-wa" href={waLink(`Hola! Busco: ${q || "un producto"}`)} target="_blank" rel="noopener">Consultar por WhatsApp</a>
          </div>
        )}
      </div>
      {drawer && (
        <div className="fl-drawer" role="dialog" aria-modal="true" aria-label="Filtros" onClick={() => setDrawer(false)}>
          <div className="fl-sheet filters" onClick={(e) => e.stopPropagation()}>
            <div className="fl-sheet-h"><b>Filtros</b><button onClick={() => setDrawer(false)} aria-label="Cerrar">✕</button></div>
            {panel}
            <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => setDrawer(false)}>Ver {lista.length} productos</button>
          </div>
        </div>
      )}
    </div>
  );
}
