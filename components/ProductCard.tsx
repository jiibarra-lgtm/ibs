"use client";

import Link from "next/link";
import type { Producto } from "@/lib/catalog";
import { useCart, fmt } from "./CartProvider";
import { waLink } from "@/lib/site";
import { maxEscala as maxOff, ofertaPara } from "@/lib/promos";
import { flyToCart } from "./Shop";
import { CompareButton, FavButton, Ico } from "./Listas";

export default function ProductCard({ p, categoriaNombre }: { p: Producto; categoriaNombre?: string }) {
  const { add, has } = useCart();
  const inCart = has(p.slug);
  const mes = ofertaPara(p.slug);
  return (
    <article className="card">
      <div className="card-tools no-print"><FavButton slug={p.slug} nombre={p.nombre} /><CompareButton slug={p.slug} nombre={p.nombre} /></div>
      <Link href={`/producto/${p.slug}`} className="card-img" aria-label={p.nombre}>
        <div className="card-badges">
          {mes > 0 && <span className="b b-hot"><Ico n="flame" s={12} /> −{mes}% este mes</span>}
          {p.badge && <span className="b b-gold">{p.badge}</span>}
          {p.fabricacionPropia && <span className="b b-fab"><Ico n="factory" s={12} /> Fabricación propia</span>}
        </div>
        <img src={p.imagenes[0]} alt={p.nombre} loading="lazy" width={300} height={300} />
      </Link>
      <div className="card-body">
        {categoriaNombre && <span className="card-cat">{categoriaNombre}</span>}
        {p.disponibilidad === "sin_stock" && <span className="card-stock no">Sin stock</span>}
        {p.disponibilidad === "consultar" && <span className="card-stock">Consultar stock</span>}
        <h3><Link href={`/producto/${p.slug}`}>{p.nombre}</Link></h3>
        <p>{p.descripcion}</p>
        {p.presentacion && <p className="card-pres">{p.presentacion}</p>}
        {typeof p.precio === "number"
          ? <div className="card-price"><b>{fmt(p.precio)}</b><span>hasta −{Math.max(maxOff, mes)}% por cantidad</span></div>
          : <div className="card-vol"><Ico n="tag" s={14} /> Hasta <b>−{Math.max(maxOff, mes)}%</b> por cantidad</div>}
        <div className="card-actions no-print">
          <button className={`btn btn-primary ${inCart ? "added" : ""}`}
            onClick={(e) => { flyToCart(e.currentTarget.closest(".card")?.querySelector("img") ?? null); add({ slug: p.slug, nombre: p.nombre, imagen: p.imagenes[0], precio: p.precio, unidad: p.unidadVenta }); }}>
            {inCart ? "✓ Sumar otro" : "+ Cotizar"}
          </button>
          <a className="btn btn-ghost" style={{ color: "var(--teal)", flex: "0 0 auto" }} aria-label={`Consultar ${p.nombre} por WhatsApp`}
            href={waLink(`Hola! Quiero consultar por: ${p.nombre}`)} target="_blank" rel="noopener"><Ico n="msg" s={17} /></a>
        </div>
      </div>
    </article>
  );
}
