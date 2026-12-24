"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";
import { CompareButton, FavButton, useIndice, useLista, useObjetos, type ListaGuardada, type PedidoGuardado } from "./Listas";
import { verPedido } from "@/lib/pedidos";
import { track } from "@/lib/seo/track";
import { useState } from "react";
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
        <button className={`btn btn-primary btn-sm ${has(p.slug) ? "added" : ""}`} onClick={() => add({ slug: p.slug, nombre: p.nombre, imagen: p.imagen, precio: p.precio, unidad: p.unidad })}>{has(p.slug) ? "✓ En la cotización" : "+ Cotizar"}</button>
      </div>
    </article>
  );
}

export default function Favoritos() {
  const favs = useLista("favoritos");
  const vistos = useLista("vistos");
  const ix = useIndice(true);
  const { add, setOpen, addMany, toast } = useCart();
  const pedidos = useObjetos<PedidoGuardado>("pedidos");
  const listas = useObjetos<ListaGuardada>("listas");
  const [cargando, setCargando] = useState("");
  if (!ix) return <p className="result-meta">Cargando…</p>;
  const cargarItems = (its: { slug: string; cantidad: number }[]) => {
    const ok = its.map((i) => ({ i, p: ix.items.find((x) => x.slug === i.slug) })).filter((x) => x.p);
    if (!ok.length) { toast("Esos productos ya no están en el catálogo"); return; }
    addMany(ok.map(({ p }) => ({ slug: p!.slug, nombre: p!.nombre, imagen: p!.imagen, precio: p!.precio, unidad: p!.unidad })), ok.map(({ i }) => i.cantidad));
    if (ok.length < its.length) toast(`Se cargaron ${ok.length} de ${its.length} productos (el resto ya no está publicado)`);
    setOpen(true);
  };
  async function volverAPedir(t: string) {
    setCargando(t);
    try { const p = await verPedido(t); if (p) { cargarItems(p.items); track("volver_a_pedir"); } else toast("No encontramos ese pedido"); }
    catch { toast("No se pudo cargar el pedido"); }
    setCargando("");
  }
  const por = (l: string[]) => l.map((s) => ix.items.find((p) => p.slug === s)).filter(Boolean) as ItemBusqueda[];
  const f = por(favs.lista), v = por(vistos.lista.filter((s) => !favs.lista.includes(s)));
  return (
    <div className="fv">
      <div className="fv-head">
        <h2 className="section-title" style={{ fontSize: "1.5rem" }}>Guardados ({f.length})</h2>
        {f.length > 0 && <button className="btn btn-primary btn-sm" onClick={() => { f.forEach((p) => add({ slug: p.slug, nombre: p.nombre, imagen: p.imagen, precio: p.precio, unidad: p.unidad })); setOpen(true); }}>Sumar todos a la cotización</button>}
      </div>
      {f.length ? <div className="fv-grid">{f.map((p) => <Mini key={p.slug} p={p} />)}</div> : (
        <div className="empty"><p><b>Todavía no guardaste productos.</b> Tocá el corazón en cualquier producto para tenerlo a mano acá.</p><Link className="btn btn-primary btn-sm" href="/productos">Ver catálogo</Link></div>
      )}
      {(pedidos.lista.length > 0 || listas.lista.length > 0) && (
        <div className="fv-cols" style={{ marginTop: 40 }}>
          {pedidos.lista.length > 0 && (
            <div className="fv-box">
              <h2 className="section-title" style={{ fontSize: "1.3rem" }}>Mis pedidos</h2>
              <ul>{pedidos.lista.map((x) => (
                <li key={x.token}>
                  <span><b>{x.numero}</b><small>{new Date(x.fecha).toLocaleDateString("es-AR")}</small></span>
                  <Link className="btn btn-sm btn-outline" href={`/pedido/${x.token}`}>Ver</Link>
                  <button className="btn btn-sm btn-primary" disabled={cargando === x.token} onClick={() => volverAPedir(x.token)}>{cargando === x.token ? "Cargando…" : "Volver a pedir"}</button>
                </li>
              ))}</ul>
            </div>
          )}
          {listas.lista.length > 0 && (
            <div className="fv-box">
              <h2 className="section-title" style={{ fontSize: "1.3rem" }}>Listas guardadas</h2>
              <ul>{listas.lista.map((l) => (
                <li key={l.id}>
                  <span><b>{l.nombre}</b><small>{l.items.length} productos · {new Date(l.fecha).toLocaleDateString("es-AR")}</small></span>
                  <button className="btn btn-sm btn-primary" onClick={() => cargarItems(l.items)}>Cargar</button>
                  <button className="btn btn-sm" style={{ color: "var(--muted)" }} onClick={() => listas.quitar("id", l.id)} aria-label={`Borrar ${l.nombre}`}>✕</button>
                </li>
              ))}</ul>
            </div>
          )}
        </div>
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
