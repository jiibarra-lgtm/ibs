"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ESTADOS_PEDIDO, MEDIOS_PAGO, ZONAS_ENTREGA, verPedido, type Pedido } from "@/lib/pedidos";
import { site, waLink } from "@/lib/site";
import { fmt } from "./CartProvider";
import { useObjetos, type PedidoGuardado } from "./Listas";
import { track } from "@/lib/seo/track";

const fecha = (s: string) => new Date(s).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });

export default function PedidoVista({ token }: { token: string }) {
  const [p, setP] = useState<Pedido | null | undefined>(undefined);
  const [err, setErr] = useState("");
  const mis = useObjetos<PedidoGuardado>("pedidos");
  useEffect(() => { if (p) mis.poner({ token: p.token, numero: p.numero, fecha: p.created_at }, "token"); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [p?.token]);
  useEffect(() => {
    if (!/^[0-9a-f-]{36}$/i.test(token)) { setP(null); return; }
    verPedido(token).then(setP).catch((e) => setErr(e.message));
  }, [token]);

  if (err) return <div className="empty"><p><b>No pudimos cargar el pedido.</b> {err}</p></div>;
  if (p === undefined) return <p className="result-meta">Cargando tu pedido…</p>;
  if (!p) return <div className="empty"><p><b>No encontramos este pedido.</b> Revisá el enlace o escribinos por WhatsApp.</p><Link className="btn btn-primary btn-sm" href="/">Ir al inicio</Link></div>;

  const msg = `Hola ${site.name}! Hice el pedido ${p.numero} en la web. ¿Me confirman precio y fecha de entrega?`;
  const medio = MEDIOS_PAGO[p.pago_medio as keyof typeof MEDIOS_PAGO]?.label ?? p.pago_medio;
  const zona = ZONAS_ENTREGA[p.entrega.zona as keyof typeof ZONAS_ENTREGA]?.label ?? p.entrega.zona;

  return (
    <div className="pv">
      <div className="pv-ok no-print">
        <span className="pv-check">✓</span>
        <div>
          <h1>¡Recibimos tu pedido {p.numero}!</h1>
          <p>Te escribimos para confirmar precio con los descuentos aplicados, stock y día de entrega. No se cobra nada hasta que lo confirmes.</p>
        </div>
      </div>
      <div className="pv-actions no-print">
        <a className="btn btn-wa btn-shine" href={waLink(msg)} target="_blank" rel="noopener">💬 Avisar por WhatsApp</a>
        <button className="btn btn-outline" onClick={() => { track("descargar_presupuesto"); window.print(); }}>⬇ Descargar presupuesto (PDF)</button>
        <button className="btn btn-sm" style={{ color: "var(--teal)" }} onClick={() => navigator.clipboard?.writeText(location.href)}>🔗 Copiar enlace del pedido</button>
      </div>

      <article className="pv-doc">
        <header className="pv-doc-h">
          <div className="pv-brand"><img src="/img/marca/isotipo.webp" alt="" width={40} height={48} /><div><b>{site.name}</b><small>Fabricantes y distribuidores · {site.address.locality}, CABA</small><small>{site.phoneDisplay} · {site.email}{site.cuit ? ` · CUIT ${site.cuit}` : ""}</small></div></div>
          <div className="pv-num"><small>Presupuesto / pedido</small><b>{p.numero}</b><small>Fecha: {fecha(p.created_at)}</small><span className="pv-estado">{ESTADOS_PEDIDO[p.estado] ?? p.estado}</span></div>
        </header>
        {!p.precios_confirmados && <p className="pv-pend">Presupuesto pendiente de confirmación: los precios finales, con los descuentos por cantidad, se confirman antes de la entrega.</p>}
        <div className="pv-grid">
          <div><h3>Cliente</h3><p>{p.cliente.empresa && <><b>{p.cliente.empresa}</b><br /></>}{p.cliente.nombre}<br />{p.cliente.email} · {p.cliente.telefono}{p.cliente.cuit && <><br />CUIT {p.cliente.cuit}</>}<br />{p.cliente.condicion_iva}{p.cliente.factura && ` · Factura ${p.cliente.factura}`}</p></div>
          <div><h3>Entrega</h3><p>{zona}<br />{p.entrega.direccion}{p.entrega.localidad && `, ${p.entrega.localidad}`}{p.entrega.cp && ` (${p.entrega.cp})`}{p.entrega.horario && <><br />{p.entrega.horario}</>}</p></div>
          <div><h3>Pago</h3><p>{medio}<br />Estado: {p.pago_estado === "pagado" ? "Pagado" : "Pendiente"}</p></div>
        </div>
        <table className="pv-table">
          <thead><tr><th>Producto</th><th>SKU</th><th className="r">Cant.</th><th className="r">Precio unit.</th><th className="r">Subtotal</th></tr></thead>
          <tbody>
            {p.items.map((i) => (
              <tr key={i.slug}><td>{i.nombre}{i.disponibilidad !== "disponible" && <small> · {i.disponibilidad === "sin_stock" ? "sin stock" : "a confirmar stock"}</small>}</td><td>{i.sku ?? "—"}</td><td className="r">{i.cantidad}</td>
                <td className="r">{i.precio_unit != null ? fmt(i.precio_unit) : "A confirmar"}</td><td className="r">{i.precio_unit != null ? fmt(i.precio_unit * i.cantidad) : "—"}</td></tr>
            ))}
          </tbody>
          <tfoot>
            {p.descuento != null && <tr><td colSpan={4} className="r">Descuentos</td><td className="r">−{fmt(p.descuento)}</td></tr>}
            {p.envio != null && <tr><td colSpan={4} className="r">Envío</td><td className="r">{p.envio ? fmt(p.envio) : "Sin cargo"}</td></tr>}
            <tr className="pv-tot"><td colSpan={4} className="r">Total</td><td className="r">{p.total != null ? fmt(p.total) : "A confirmar"}</td></tr>
          </tfoot>
        </table>
        {(p.cupon || p.programado || p.observaciones) && (
          <div className="pv-notes">
            {p.cupon && <p><b>Cupón:</b> {p.cupon}</p>}
            {p.programado && <p><b>Pedido programado:</b> {p.programado}</p>}
            {p.observaciones && <p><b>Observaciones:</b> {p.observaciones}</p>}
          </div>
        )}
        <footer className="pv-foot">Precios en pesos argentinos. Condiciones de entrega: reparto propio en CABA y GBA en 24–48 hs hábiles; otras zonas a convenir. {site.url.replace("https://", "")}</footer>
      </article>
    </div>
  );
}
