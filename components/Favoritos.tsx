"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";
import { CompareButton, FavButton, useIndice, useLista } from "./Listas";
import type { ItemBusqueda } from "@/lib/buscar";

function Mini({ p }: { p: ItemBusqueda }) {
  const { add, has } = useCart();
  return (
    <article className="fv-card">
      <div className="card-tools"><FavButton slug={p.slug} nombre={p.nombre} /><CompareButton slug={p.slug} nombre={p.nombre} /></div>
      <Link href={`/producto/${p.slug}`} className="fv-img"><img src={p.imagen} alt={p.nombre} loading="lazy" /></Link>
      <div className="fv-body">
        <small>{p.categoriaNombre}</small>
        <Link href={`/producto/${p.slug}`}><b>{p.nombre}</b></Link>
        <button className={`btn btn-primary btn-sm ${has(p.slug) ? "added" : ""}`} onClick={() => add({ slug: p.slug, nombre: p.nombre, imagen: p.imagen, precio: p.precio })}>{has(p.slug) ? "✓ En la cotización" : "+ Cotizar"}</button>
      </div>
    </article>
  );
}

export default function Favoritos() {
  const favs = useLista("favoritos");
  const vistos = useLista("vistos");
  const ix = useIndice(true);
  const { add, setOpen } = useCart();
  if (!ix) return <p className="result-meta">Cargando…</p>;
  const por = (l: string[]) => l.map((s) => ix.items.find((p) => p.slug === s)).filter(Boolean) as ItemBusqueda[];
  const f = por(favs.lista), v = por(vistos.lista.filter((s) => !favs.lista.includes(s)));
  return (
    <div className="fv">
      <div className="fv-head">
        <h2 className="section-title" style={{ fontSize: "1.5rem" }}>Guardados ({f.length})</h2>
        {f.length > 0 && <button className="btn btn-primary btn-sm" onClick={() => { f.forEach((p) => add({ slug: p.slug, nombre: p.nombre, imagen: p.imagen, precio: p.precio })); setOpen(true); }}>Sumar todos a la cotización</button>}
      </div>
      {f.length ? <div className="fv-grid">{f.map((p) => <Mini key={p.slug} p={p} />)}</div> : (
        <div className="empty"><p><b>Todavía no guardaste productos.</b> Tocá el corazón en cualquier producto para tenerlo a mano acá.</p><Link className="btn btn-primary btn-sm" href="/productos">Ver catálogo</Link></div>
      )}
      {v.length > 0 && (
        <>
          <div className="fv-head" style={{ marginTop: 40 }}>
            <h2 className="section-title" style={{ fontSize: "1.5rem" }}>Vistos recientemente</h2>
            <button className="btn btn-sm" style={{ color: "var(--teal)" }} onClick={vistos.vaciar}>Borrar historial</button>
          </div>
          <div className="fv-grid">{v.map((p) => <Mini key={p.slug} p={p} />)}</div>
        </>
      )}
    </div>
  );
}
