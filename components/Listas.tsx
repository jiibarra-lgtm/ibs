"use client";

/**
 * Favoritos, vistos recientemente, comparador y buscador global.
 * Se guardan en el navegador del visitante (sin cuenta), y se sincronizan entre pestañas.
 */
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buscar, norm, type ItemBusqueda } from "@/lib/buscar";
import { track } from "@/lib/seo/track";
import { waLink } from "@/lib/site";

/* ───────── íconos (trazos estilo Lucide) ───────── */
const P: Record<string, string> = {
  heart: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z",
  scale: "m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Zm-14 0 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Zm5 5h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2",
  search: "m21 21-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z",
  x: "M18 6 6 18M6 6l12 12",
  clock: "M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z",
  arrow: "M5 12h14m-7-7 7 7-7 7",
  factory: "M2 20V9l5 3V9l5 3V9l5 3V4h4v16Zm5-4h1m3 0h1m3 0h1",
  tag: "M12.6 2.6 21 11a2 2 0 0 1 0 2.8L13.8 21a2 2 0 0 1-2.8 0L2.6 12.6A2 2 0 0 1 2 11.2V4a2 2 0 0 1 2-2h7.2a2 2 0 0 1 1.4.6ZM7.5 7.5h.01",
  flame: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.6 1.5 2.8 2.5 2.8Z",
  msg: "M7.9 20A9 9 0 1 0 4 16.1L2 22Z",
};
export function Ico({ n, s = 18, fill = false }: { n: keyof typeof P; s?: number; fill?: boolean }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
}

/* ───────── listas en el navegador ───────── */
type Clave = "favoritos" | "comparar" | "vistos" | "busquedas";
const KEY = (k: Clave) => `ibarra-${k}`;
const LIMITES: Record<Clave, number> = { favoritos: 200, comparar: 4, vistos: 12, busquedas: 6 };
const cache: Partial<Record<Clave, string[]>> = {};
const subs = new Set<() => void>();

function leer(k: Clave): string[] {
  if (cache[k]) return cache[k]!;
  try { const v = JSON.parse(localStorage.getItem(KEY(k)) || "[]"); cache[k] = Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, LIMITES[k]) : []; }
  catch { cache[k] = []; }
  return cache[k]!;
}
function escribir(k: Clave, v: string[]) {
  cache[k] = v.slice(0, LIMITES[k]);
  try { localStorage.setItem(KEY(k), JSON.stringify(cache[k])); } catch {}
  subs.forEach((f) => f());
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    const k = (["favoritos", "comparar", "vistos", "busquedas"] as Clave[]).find((x) => KEY(x) === e.key);
    if (k) { delete cache[k]; subs.forEach((f) => f()); }
  });
}
const VACIO: string[] = [];
export function useLista(k: Clave) {
  const lista = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => leer(k), () => VACIO);
  const alternar = useCallback((slug: string) => { const l = leer(k); escribir(k, l.includes(slug) ? l.filter((x) => x !== slug) : [slug, ...l]); }, [k]);
  const sumar = useCallback((v: string) => { const l = leer(k).filter((x) => x !== v); escribir(k, [v, ...l]); }, [k]);
  const quitar = useCallback((v: string) => escribir(k, leer(k).filter((x) => x !== v)), [k]);
  const vaciar = useCallback(() => escribir(k, []), [k]);
  return { lista, alternar, sumar, quitar, vaciar, tiene: (s: string) => lista.includes(s) };
}

/* ───────── índice del catálogo (se baja una sola vez) ───────── */
type Indice = { items: ItemBusqueda[]; categorias: { slug: string; nombre: string; icono?: string }[] };
let indiceP: Promise<Indice> | null = null;
export function cargarIndice() {
  if (!indiceP) indiceP = fetch("/indice-productos.json").then((r) => r.json() as Promise<Indice>).catch(() => { indiceP = null; return { items: [], categorias: [] }; });
  return indiceP;
}
export function useIndice(activo = true) {
  const [ix, setIx] = useState<Indice | null>(null);
  useEffect(() => { if (activo) cargarIndice().then(setIx); }, [activo]);
  return ix;
}

/* ───────── botones ───────── */
export function FavButton({ slug, nombre, className = "" }: { slug: string; nombre: string; className?: string }) {
  const { tiene, alternar } = useLista("favoritos");
  const on = tiene(slug);
  return (
    <button type="button" className={`ic-btn fav ${on ? "on" : ""} ${className}`} aria-pressed={on} aria-label={on ? `Quitar ${nombre} de favoritos` : `Guardar ${nombre} en favoritos`} title={on ? "Quitar de favoritos" : "Guardar en favoritos"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); alternar(slug); if (!on) track("agregar_favorito", { producto: slug }); }}>
      <Ico n="heart" fill={on} />
    </button>
  );
}

export function CompareButton({ slug, nombre, className = "", conTexto = false }: { slug: string; nombre: string; className?: string; conTexto?: boolean }) {
  const { tiene, alternar, lista } = useLista("comparar");
  const on = tiene(slug);
  const lleno = !on && lista.length >= LIMITES.comparar;
  return (
    <button type="button" className={`ic-btn cmp ${on ? "on" : ""} ${conTexto ? "con-texto" : ""} ${className}`} aria-pressed={on} disabled={lleno}
      aria-label={on ? `Quitar ${nombre} del comparador` : `Comparar ${nombre}`} title={lleno ? "Ya tenés 4 productos para comparar" : on ? "Quitar del comparador" : "Comparar"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); alternar(slug); }}>
      <Ico n="scale" />{conTexto && <span>{on ? "En el comparador" : "Comparar"}</span>}
    </button>
  );
}

/** Registra la ficha como vista. */
export function MarcarVisto({ slug }: { slug: string }) {
  const { sumar } = useLista("vistos");
  useEffect(() => { sumar(slug); }, [slug, sumar]);
  return null;
}

/** Barra flotante del comparador (abajo a la izquierda, para no pisar WhatsApp). */
export function CompareTray() {
  const { lista, quitar, vaciar } = useLista("comparar");
  const ix = useIndice(lista.length > 0);
  const path = usePathname();
  if (!lista.length || path.startsWith("/comparar") || path.startsWith("/admin")) return null;
  const items = lista.map((s) => ix?.items.find((p) => p.slug === s)).filter(Boolean) as ItemBusqueda[];
  return (
    <div className="cmp-tray no-print" role="region" aria-label="Comparador">
      <div className="cmp-thumbs">
        {items.map((p) => (
          <span key={p.slug} className="cmp-th">
            <img src={p.imagen} alt="" />
            <button onClick={() => quitar(p.slug)} aria-label={`Quitar ${p.nombre}`}><Ico n="x" s={12} /></button>
          </span>
        ))}
      </div>
      <Link className="btn btn-primary btn-sm" href="/comparar" aria-disabled={lista.length < 2} onClick={(e) => { if (lista.length < 2) e.preventDefault(); }}>
        {lista.length < 2 ? "Elegí otro para comparar" : `Comparar (${lista.length})`}
      </Link>
      <button className="cmp-clear" onClick={vaciar} aria-label="Vaciar comparador"><Ico n="x" s={14} /></button>
    </div>
  );
}

/* ───────── buscador global ───────── */
export function SearchBox({ onClose, autoFocus = false }: { onClose?: () => void; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [sel, setSel] = useState(-1);
  const [pedir, setPedir] = useState(autoFocus);
  const ix = useIndice(pedir);
  const recientes = useLista("busquedas");
  const caja = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus]);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f);
  }, []);

  const res = useMemo(() => (ix && norm(q).length >= 2 ? buscar(ix.items, q, 6) : []), [ix, q]);
  const cats = useMemo(() => (ix && norm(q).length >= 2 ? ix.categorias.filter((c) => norm(c.nombre).includes(norm(q)) || res.some((r) => r.categoria === c.slug)).slice(0, 3) : []), [ix, q, res]);
  const sinRes = ix && norm(q).length >= 3 && res.length === 0;
  const registrado = useRef("");
  useEffect(() => {
    if (!sinRes) return;
    const t = setTimeout(() => { if (registrado.current !== q) { registrado.current = q; track("busqueda_sin_resultados", { tipo: q.slice(0, 60) }); } }, 1200);
    return () => clearTimeout(t);
  }, [sinRes, q]);

  const ir = (href: string) => { setAbierto(false); setQ(""); onClose?.(); router.push(href); };
  const enviar = () => {
    const t = q.trim();
    if (sel >= 0 && res[sel]) { recientes.sumar(t); return ir(`/producto/${res[sel].slug}`); }
    if (!t) return;
    recientes.sumar(t); track("busqueda", { tipo: t.slice(0, 60) });
    ir(`/productos?q=${encodeURIComponent(t)}`);
  };

  return (
    <div className="gsearch" ref={caja}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <span className="gsearch-ic"><Ico n="search" /></span>
        <input ref={input} type="search" value={q} placeholder="Buscar productos: toallas, bolsas, lavandina…" aria-label="Buscar productos"
          aria-expanded={abierto} aria-controls="gsearch-list" autoComplete="off" enterKeyHint="search"
          onFocus={() => { setPedir(true); setAbierto(true); }}
          onChange={(e) => { setQ(e.target.value); setSel(-1); setAbierto(true); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, res.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, -1)); }
            if (e.key === "Escape") { setAbierto(false); onClose?.(); }
          }} />
        {q && <button type="button" className="gsearch-x" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Borrar búsqueda"><Ico n="x" s={16} /></button>}
      </form>
      {abierto && (
        <div className="gsearch-pop" id="gsearch-list" role="listbox">
          {norm(q).length < 2 ? (
            <>
              {recientes.lista.length > 0 && (
                <div className="gs-sec">
                  <div className="gs-h"><span>Búsquedas recientes</span><button onClick={recientes.vaciar}>Borrar</button></div>
                  {recientes.lista.map((r) => <button key={r} className="gs-rec" onClick={() => { setQ(r); input.current?.focus(); }}><Ico n="clock" s={15} /> {r}</button>)}
                </div>
              )}
              <div className="gs-sec">
                <div className="gs-h"><span>Categorías</span></div>
                <div className="gs-cats">{(ix?.categorias ?? []).map((c) => <button key={c.slug} onClick={() => ir(`/productos/${c.slug}`)}>{c.nombre}</button>)}</div>
              </div>
            </>
          ) : !ix ? (
            <p className="gs-empty">Buscando…</p>
          ) : res.length ? (
            <>
              {res.map((p, i) => (
                <button key={p.slug} role="option" aria-selected={sel === i} className={`gs-item ${sel === i ? "on" : ""}`} onMouseEnter={() => setSel(i)} onClick={() => { recientes.sumar(q.trim()); ir(`/producto/${p.slug}`); }}>
                  <img src={p.imagen} alt="" />
                  <span><b>{p.nombre}</b><small>{p.categoriaNombre}{p.fabricacionPropia ? " · Fabricación propia" : ""}</small></span>
                </button>
              ))}
              {cats.length > 0 && <div className="gs-cats gs-cats--inline">{cats.map((c) => <button key={c.slug} onClick={() => ir(`/productos/${c.slug}`)}>Ver {c.nombre}</button>)}</div>}
              <button className="gs-all" onClick={enviar}>Ver todos los resultados de “{q.trim()}” <Ico n="arrow" s={15} /></button>
            </>
          ) : (
            <div className="gs-empty">
              <p><b>No encontramos “{q.trim()}”.</b> Puede que lo tengamos igual: consultanos.</p>
              <a className="btn btn-wa btn-sm" href={waLink(`Hola! Busco: ${q.trim()}`)} target="_blank" rel="noopener">💬 Consultar por WhatsApp</a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────── pedidos hechos y listas guardadas (objetos) ───────── */
export type PedidoGuardado = { token: string; numero: string; fecha: string };
export type ListaGuardada = { id: string; nombre: string; fecha: string; items: { slug: string; cantidad: number }[] };
type ClaveObj = "pedidos" | "listas";
const objSubs = new Set<() => void>();
const objCache: Partial<Record<ClaveObj, unknown[]>> = {};
function leerObj<T>(k: ClaveObj): T[] {
  if (objCache[k]) return objCache[k] as T[];
  try { const v = JSON.parse(localStorage.getItem(`ibarra-${k}`) || "[]"); objCache[k] = Array.isArray(v) ? v.slice(0, 30) : []; } catch { objCache[k] = []; }
  return objCache[k] as T[];
}
function escribirObj<T>(k: ClaveObj, v: T[]) {
  objCache[k] = v.slice(0, 30);
  try { localStorage.setItem(`ibarra-${k}`, JSON.stringify(objCache[k])); } catch {}
  objSubs.forEach((f) => f());
}
const VACIO_OBJ: never[] = [];
export function useObjetos<T extends { [k: string]: unknown }>(k: ClaveObj) {
  const lista = useSyncExternalStore((f) => { objSubs.add(f); return () => objSubs.delete(f); }, () => leerObj<T>(k), () => VACIO_OBJ as T[]);
  return {
    lista,
    poner: (item: T, clave: keyof T) => escribirObj(k, [item, ...leerObj<T>(k).filter((x) => x[clave] !== item[clave])]),
    quitar: (clave: keyof T, valor: unknown) => escribirObj(k, leerObj<T>(k).filter((x) => x[clave] !== valor)),
    vaciar: () => escribirObj(k, []),
  };
}
