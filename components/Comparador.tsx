"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useCart, fmt } from "./CartProvider";
import { useIndice, useLista } from "./Listas";
import { ATR_LABEL, atrValor, atributos, type Atributos, type ItemBusqueda } from "@/lib/buscar";
import { maxEscala, ofertaPara } from "@/lib/promos";
import { track } from "@/lib/seo/track";

export default function Comparador() {
  const { lista, quitar, vaciar } = useLista("comparar");
  const ix = useIndice(true);
  const { add, has, setOpen } = useCart();
  const items = useMemo(() => (ix ? (lista.map((s) => ix.items.find((p) => p.slug === s)).filter(Boolean) as ItemBusqueda[]) : []), [ix, lista]);
  useEffect(() => { if (items.length >= 2) track("comparar_productos", { tipo: items.map((p) => p.slug).join(",") }); }, [items]);

  if (!ix) return <p className="result-meta">Cargando…</p>;
  if (items.length < 2) return (
    <div className="empty">
      <p><b>{items.length ? "Elegí al menos un producto más para comparar." : "Todavía no elegiste productos para comparar."}</b> Tocá el ícono de la balanza en las tarjetas o en la ficha del producto.</p>
      <Link className="btn btn-primary btn-sm" href={items[0] ? `/productos/${items[0].categoria}` : "/productos"}>{items[0] ? `Ver más de ${items[0].categoriaNombre}` : "Ver catálogo"}</Link>
    </div>
  );

  const atrs = items.map((p) => atributos(p));
  const claves = (Object.keys(ATR_LABEL) as (keyof Atributos)[]).filter((k) => atrs.some((a) => a[k] !== undefined));
  const mezcla = new Set(items.map((p) => p.categoria)).size > 1;
  const conPrecio = items.some((p) => typeof p.precio === "number");
  const distinto = (vals: (string | undefined)[]) => new Set(vals.map((v) => v ?? "—")).size > 1;

  const filas: { label: string; vals: (string | undefined)[] }[] = [
    { label: "Categoría", vals: items.map((p) => p.categoriaNombre) },
    ...(conPrecio ? [{ label: "Precio de lista", vals: items.map((p) => (typeof p.precio === "number" ? fmt(p.precio) : "Consultar")) }] : []),
    ...claves.map((k) => ({ label: ATR_LABEL[k], vals: atrs.map((a) => (a[k] !== undefined ? atrValor(k, a[k]) : undefined)) })),
    ...(conPrecio && claves.includes("litros") ? [{ label: "Precio por litro", vals: items.map((p, i) => (typeof p.precio === "number" && atrs[i].litros ? fmt(p.precio / atrs[i].litros!) : undefined)) }] : []),
    ...(conPrecio && claves.includes("unidades") ? [{ label: "Precio por unidad", vals: items.map((p, i) => (typeof p.precio === "number" && atrs[i].unidades ? fmt(p.precio / atrs[i].unidades!) : undefined)) }] : []),
    { label: "Fabricación propia", vals: items.map((p) => (p.fabricacionPropia ? "Sí" : "No")) },
    { label: "Descuento por cantidad", vals: items.map((p) => `hasta −${Math.max(maxEscala, ofertaPara(p.slug))}%`) },
  ];

  return (
    <div className="cmp">
      {mezcla && <p className="cmp-warn">Estás comparando productos de categorías distintas: no son equivalentes entre sí.</p>}
      <div className="cmp-scroll">
        <table className="cmp-table">
          <thead>
            <tr>
              <th scope="col"><button className="btn btn-sm" style={{ color: "var(--teal)" }} onClick={vaciar}>Vaciar</button></th>
              {items.map((p) => (
                <th key={p.slug} scope="col">
                  <button className="cmp-rm" onClick={() => quitar(p.slug)} aria-label={`Quitar ${p.nombre}`}>✕</button>
                  <Link href={`/producto/${p.slug}`}><img src={p.imagen} alt="" /><b>{p.nombre}</b></Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.label} className={distinto(f.vals) ? "dif" : ""}>
                <th scope="row">{f.label}</th>
                {f.vals.map((v, i) => <td key={i}>{v ?? <span className="cmp-na">—</span>}</td>)}
              </tr>
            ))}
            <tr className="cmp-desc">
              <th scope="row">Descripción</th>
              {items.map((p) => <td key={p.slug}>{p.descripcion}</td>)}
            </tr>
            <tr>
              <th scope="row"></th>
              {items.map((p) => (
                <td key={p.slug}>
                  <button className={`btn btn-primary btn-sm btn-block ${has(p.slug) ? "added" : ""}`} onClick={() => { add({ slug: p.slug, nombre: p.nombre, imagen: p.imagen, precio: p.precio, unidad: p.unidad }); setOpen(true); }}>
                    {has(p.slug) ? "✓ En la cotización" : "+ Cotizar"}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="note">Las filas resaltadas muestran diferencias. Los datos salen de cada ficha; si falta alguno, aparece “—”.</p>
    </div>
  );
}
