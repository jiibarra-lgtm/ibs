"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCart, fmt, FRECUENCIAS, MOMENTOS } from "./CartProvider";
import { crearPedido, MEDIOS_PAGO, ZONAS_ENTREGA } from "@/lib/pedidos";
import { envioGratis } from "@/lib/promos";
import { site, waLink } from "@/lib/site";
import { track } from "@/lib/seo/track";

type Datos = { nombre: string; empresa?: string; tipo?: string; email: string; telefono: string; cuit: string; factura: "A" | "B"; condicion_iva: string };
type Entrega = { zona: keyof typeof ZONAS_ENTREGA | ""; direccion: string; localidad: string; provincia: string; cp: string; horario: string };
const PASOS = ["Tus datos", "Entrega", "Pago", "Revisión"];
const GUARDADO = "ibarra-checkout";

export default function Checkout() {
  const router = useRouter();
  const { lines, count, cupon, programado, totales, clear } = useCart();
  const [paso, setPaso] = useState(0);
  const [d, setD] = useState<Datos>({ nombre: "", email: "", telefono: "", cuit: "", factura: "B", condicion_iva: "Consumidor final" });
  const [e, setE] = useState<Entrega>({ zona: "", direccion: "", localidad: "", provincia: "", cp: "", horario: "" });
  const [pago, setPago] = useState<keyof typeof MEDIOS_PAGO | "">("");
  const [obs, setObs] = useState("");
  const [err, setErr] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const [envio, setEnvio] = useState<{ estado: "" | "cargando" | "ok" | "no"; total?: number; motivo?: string }>({ estado: "" });
  async function cotizarEnvio() {
    setEnvio({ estado: "cargando" });
    try {
      const r = await fetch("/api/envio/cotizar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cp: e.cp, items: lines.filter((l) => !l.kit).map((l) => ({ slug: l.slug, cantidad: l.cantidad })), valor: totales.conPrecio ? totales.neto : 0 }) });
      const j = await r.json();
      setEnvio(j.disponible ? { estado: "ok", total: j.total } : { estado: "no", motivo: j.motivo });
      track("cotizar_envio", { tipo: j.disponible ? "ok" : "no" });
    } catch { setEnvio({ estado: "no", motivo: "No pudimos cotizar ahora. Te pasamos el costo antes de confirmar." }); }
  }

  // recordar los datos del comprador en este dispositivo (para la próxima compra)
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(GUARDADO) || "null"); if (g?.d) setD((x) => ({ ...x, ...g.d })); if (g?.e) setE((x) => ({ ...x, ...g.e })); } catch {} setListo(true); }, []);
  useEffect(() => { if (listo) try { localStorage.setItem(GUARDADO, JSON.stringify({ d, e })); } catch {} }, [d, e, listo]);
  useEffect(() => { track("inicio_checkout"); }, []);

  const idem = useMemo(() => {
    const firma = JSON.stringify(lines.map((l) => [l.slug, l.cantidad]));
    try {
      const g = JSON.parse(sessionStorage.getItem("ibarra-idem") || "null");
      if (g?.firma === firma) return g.idem as string;
      const nuevo = crypto.randomUUID();
      sessionStorage.setItem("ibarra-idem", JSON.stringify({ firma, idem: nuevo }));
      return nuevo;
    } catch { return crypto.randomUUID(); }
  }, [lines]);

  const validar = (p: number): string => {
    if (p === 0) {
      if (d.nombre.trim().length < 2) return "Completá tu nombre o razón social.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim())) return "Revisá el email.";
      if (d.telefono.replace(/\D/g, "").length < 8) return "Revisá el teléfono (con código de área).";
      if (d.cuit && d.cuit.replace(/\D/g, "").length !== 11) return "El CUIT tiene que tener 11 números.";
      if (d.factura === "A" && !d.cuit) return "Para factura A necesitamos el CUIT.";
    }
    if (p === 1) {
      if (!e.zona) return "Elegí la zona de entrega.";
      if (e.direccion.trim().length < 4) return "Completá la dirección de entrega.";
      if (!e.localidad.trim()) return "Completá la localidad o barrio.";
    }
    if (p === 2 && !pago) return "Elegí un medio de pago.";
    return "";
  };
  const seguir = () => { const m = validar(paso); setErr(m); if (!m) { setPaso(paso + 1); window.scrollTo({ top: 0, behavior: "smooth" }); } };

  async function confirmar() {
    for (let i = 0; i < 3; i++) { const m = validar(i); if (m) { setErr(m); setPaso(i); return; } }
    setEnviando(true); setErr("");
    try {
      const r = await crearPedido({
        idem, pago_medio: pago,
        observaciones: [obs.trim(), envio.estado === "ok" ? `Envío cotizado con Andreani en la web: ${fmt(envio.total!)} (CP ${e.cp})` : ""].filter(Boolean).join("\n") || null, cupon: cupon?.code ?? null,
        programado: programado.activo ? `${FRECUENCIAS[programado.frecuencia]} · ${MOMENTOS[programado.momento]}` : null,
        cliente: { ...d, tipo: d.tipo ?? "empresa", empresa: (d.tipo ?? "empresa") === "consumidor" ? undefined : d.empresa, provincia: undefined },
        entrega: { ...e, provincia: e.zona === "caba" ? "CABA" : e.zona === "otra" ? e.provincia : "Buenos Aires" },
        items: lines.filter((l) => !l.kit).map((l) => ({ slug: l.slug, cantidad: l.cantidad })),
      });
      track("pedido_enviado", { tipo: pago });
      try { sessionStorage.removeItem("ibarra-idem"); } catch {}
      clear();
      router.push(`/pedido/${r.token}`);
    } catch (x) {
      setErr((x as Error).message); setEnviando(false);
    }
  }

  const kits = lines.filter((l) => l.kit);
  if (!listo) return <p className="result-meta">Cargando…</p>;
  if (!count) return (
    <div className="empty">
      <p><b>Tu pedido está vacío.</b> Agregá productos desde el catálogo o pegá tu lista en la carga rápida.</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <Link className="btn btn-primary btn-sm" href="/productos">Ver catálogo</Link>
        <Link className="btn btn-sm btn-outline" href="/carga-rapida">Carga rápida</Link>
      </div>
    </div>
  );

  return (
    <div className="co">
      <div className="co-main">
        <ol className="co-steps" aria-label="Pasos">
          {PASOS.map((p, i) => (
            <li key={p} className={i === paso ? "on" : i < paso ? "ok" : ""}>
              <button onClick={() => { if (i < paso) setPaso(i); }} disabled={i > paso}><span>{i < paso ? "✓" : i + 1}</span>{p}</button>
            </li>
          ))}
        </ol>

        {paso === 0 && (
          <fieldset className="co-card">
            <legend>Tus datos</legend>
            <div className="field">
              <label>Comprás como</label>
              <div className="co-seg co-seg--4">{([["empresa", "Empresa"], ["institucion", "Institución"], ["revendedor", "Revendedor"], ["consumidor", "Particular"]] as const).map(([k, v]) => (
                <button key={k} type="button" className={(d.tipo ?? "empresa") === k ? "on" : ""} onClick={() => setD({ ...d, tipo: k })}>{v}</button>
              ))}</div>
            </div>
            <div className="form-row">
              <div className="field"><label htmlFor="co-n">Nombre y apellido *</label><input id="co-n" autoComplete="name" value={d.nombre} onChange={(x) => setD({ ...d, nombre: x.target.value })} /></div>
              {(d.tipo ?? "empresa") !== "consumidor" && <div className="field"><label htmlFor="co-rs">Razón social</label><input id="co-rs" autoComplete="organization" value={d.empresa ?? ""} onChange={(x) => setD({ ...d, empresa: x.target.value })} /></div>}
            </div>
            <div className="form-row">
              <div className="field"><label htmlFor="co-e">Email *</label><input id="co-e" type="email" inputMode="email" autoComplete="email" value={d.email} onChange={(x) => setD({ ...d, email: x.target.value })} /></div>
              <div className="field"><label htmlFor="co-t">Teléfono / WhatsApp *</label><input id="co-t" type="tel" inputMode="tel" autoComplete="tel" placeholder="11 4444 5555" value={d.telefono} onChange={(x) => setD({ ...d, telefono: x.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>Factura</label>
                <div className="co-seg">{(["B", "A"] as const).map((f) => <button key={f} type="button" className={d.factura === f ? "on" : ""} onClick={() => setD({ ...d, factura: f, condicion_iva: f === "A" ? "Responsable inscripto" : d.condicion_iva === "Responsable inscripto" ? "Consumidor final" : d.condicion_iva })}>Factura {f}</button>)}</div>
              </div>
              <div className="field"><label htmlFor="co-c">CUIT {d.factura === "A" ? "*" : "(opcional)"}</label><input id="co-c" inputMode="numeric" placeholder="20-12345678-9" value={d.cuit} onChange={(x) => setD({ ...d, cuit: x.target.value })} /></div>
            </div>
            <div className="field">
              <label htmlFor="co-iva">Condición frente al IVA</label>
              <select id="co-iva" value={d.condicion_iva} onChange={(x) => setD({ ...d, condicion_iva: x.target.value })}>
                {["Consumidor final", "Responsable inscripto", "Monotributista", "Exento"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          </fieldset>
        )}

        {paso === 1 && (
          <fieldset className="co-card">
            <legend>Entrega</legend>
            <div className="co-radios">
              {(Object.entries(ZONAS_ENTREGA) as [keyof typeof ZONAS_ENTREGA, (typeof ZONAS_ENTREGA)[keyof typeof ZONAS_ENTREGA]][]).map(([k, z]) => (
                <label key={k} className={`co-radio ${e.zona === k ? "on" : ""}`}>
                  <input type="radio" name="zona" checked={e.zona === k} onChange={() => setE({ ...e, zona: k })} />
                  <span><b>{z.label}</b><small>{z.detalle}</small></span>
                </label>
              ))}
            </div>
            <div className="field"><label htmlFor="co-d">Dirección (calle y número, piso, depto) *</label><input id="co-d" autoComplete="street-address" value={e.direccion} onChange={(x) => setE({ ...e, direccion: x.target.value })} /></div>
            <div className="form-row">
              <div className="field"><label htmlFor="co-l">Localidad o barrio *</label><input id="co-l" autoComplete="address-level2" value={e.localidad} onChange={(x) => setE({ ...e, localidad: x.target.value })} /></div>
              <div className="field"><label htmlFor="co-cp">Código postal</label><input id="co-cp" inputMode="text" autoComplete="postal-code" value={e.cp} onChange={(x) => setE({ ...e, cp: x.target.value })} /></div>
            </div>
            {e.zona === "otra" && <div className="field"><label htmlFor="co-p">Provincia</label><input id="co-p" autoComplete="address-level1" value={e.provincia} onChange={(x) => setE({ ...e, provincia: x.target.value })} /></div>}
            {(e.zona === "provincia" || e.zona === "otra") && (
              <div className="co-ship">
                <button type="button" className="btn btn-sm btn-outline" disabled={e.cp.replace(/\D/g, "").length !== 4 || envio.estado === "cargando"} onClick={cotizarEnvio}>
                  {envio.estado === "cargando" ? "Cotizando…" : "Cotizar envío con Andreani"}
                </button>
                {e.cp.replace(/\D/g, "").length !== 4 && <small>Ingresá el código postal (4 números) para cotizar.</small>}
                {envio.estado === "ok" && <p><b>Envío estimado por Andreani: {fmt(envio.total!)}</b> (IVA incluido). Te lo confirmamos con el pedido.</p>}
                {envio.estado === "no" && <p>{envio.motivo}</p>}
              </div>
            )}
            <div className="field"><label htmlFor="co-h">Horario y aclaraciones para recibir (opcional)</label><input id="co-h" placeholder="Ej.: lunes a viernes de 9 a 13, preguntar por Marta" value={e.horario} onChange={(x) => setE({ ...e, horario: x.target.value })} /></div>
            <p className="co-info">
              {envioGratis.activo && (e.zona === "caba" || e.zona === "gba")
                ? `Envío gratis en compras desde ${fmt(envioGratis.minimo)} en CABA y GBA para pedidos elegibles. Productos voluminosos o pedidos especiales pueden tener costo: te lo confirmamos antes de entregar.`
                : "El costo de envío, si corresponde, te lo confirmamos antes de entregar. No se cobra nada sin tu confirmación."}
            </p>
          </fieldset>
        )}

        {paso === 2 && (
          <fieldset className="co-card">
            <legend>Pago</legend>
            <div className="co-radios">
              {(Object.entries(MEDIOS_PAGO) as [keyof typeof MEDIOS_PAGO, (typeof MEDIOS_PAGO)[keyof typeof MEDIOS_PAGO]][]).map(([k, m]) => (
                <label key={k} className={`co-radio ${pago === k ? "on" : ""}`}>
                  <input type="radio" name="pago" checked={pago === k} onChange={() => setPago(k)} />
                  <span><b>{m.label}</b><small>{m.detalle}</small></span>
                </label>
              ))}
              <div className="co-radio off" aria-disabled="true"><span><b>Tarjeta / Mercado Pago</b><small>Próximamente.</small></span></div>
            </div>
            <p className="co-info">No pagás nada ahora: primero te confirmamos precios, stock y fecha de entrega.</p>
          </fieldset>
        )}

        {paso === 3 && (
          <div className="co-card">
            <h2 className="co-h">Revisá tu pedido</h2>
            <dl className="co-review">
              <div><dt>Comprador</dt><dd>{d.nombre}{d.empresa && (d.tipo ?? "empresa") !== "consumidor" && <> · {d.empresa}</>}<br />{d.email} · {d.telefono}{d.cuit && <><br />CUIT {d.cuit}</>}<br />Factura {d.factura} · {d.condicion_iva}</dd><button onClick={() => setPaso(0)}>Editar</button></div>
              <div><dt>Entrega</dt><dd>{e.zona && ZONAS_ENTREGA[e.zona].label}<br />{e.direccion}, {e.localidad}{e.cp && ` (${e.cp})`}{e.horario && <><br />{e.horario}</>}</dd><button onClick={() => setPaso(1)}>Editar</button></div>
              <div><dt>Pago</dt><dd>{pago && MEDIOS_PAGO[pago].label}</dd><button onClick={() => setPaso(2)}>Editar</button></div>
            </dl>
            <div className="field"><label htmlFor="co-o">Observaciones (opcional)</label><textarea id="co-o" rows={3} maxLength={1500} value={obs} onChange={(x) => setObs(x.target.value)} /></div>
            {kits.length > 0 && <p className="co-warn">Los kits ({kits.map((k) => k.nombre).join(", ")}) no se cargan en el pedido online todavía: mandalos por WhatsApp desde la cotización.</p>}
          </div>
        )}

        {err && <p className="co-err" role="alert">{err}</p>}
        <div className="co-nav">
          {paso > 0 && <button className="btn btn-outline" onClick={() => { setErr(""); setPaso(paso - 1); }}>← Volver</button>}
          {paso < 3
            ? <button className="btn btn-primary" onClick={seguir}>Continuar →</button>
            : <button className="btn btn-primary btn-shine" onClick={confirmar} disabled={enviando}>{enviando ? "Enviando…" : "Confirmar pedido"}</button>}
        </div>
      </div>

      <aside className="co-sum" aria-label="Resumen del pedido">
        <h3>Tu pedido <small>({count} u.)</small></h3>
        <ul>
          {lines.map((l) => (
            <li key={l.slug}>
              <img src={l.imagen} alt="" />
              <span><b>{l.nombre}</b><small>{l.cantidad} u.{l.off ? ` · −${l.off}% ${l.motivo.toLowerCase()}` : ""}</small></span>
              {typeof l.precio === "number" && <em>{fmt(l.precio * l.cantidad * (1 - l.off / 100))}</em>}
            </li>
          ))}
        </ul>
        {cupon && <p className="co-sum-row"><span>Cupón {cupon.code}</span><b>−{cupon.off}%</b></p>}
        {programado.activo && <p className="co-sum-row"><span>Pedido programado</span><b>{FRECUENCIAS[programado.frecuencia]}</b></p>}
        <p className="co-sum-row co-sum-tot"><span>Total</span><b>{totales.conPrecio ? fmt(totales.neto) : "A confirmar"}</b></p>
        {!totales.conPrecio && <p className="note">Te confirmamos el precio final con los descuentos por cantidad aplicados antes de entregar.</p>}
        <a className="co-wa" href={waLink(`Hola ${site.name}! Tengo una consulta sobre mi pedido.`)} target="_blank" rel="noopener">¿Dudas? Escribinos por WhatsApp</a>
      </aside>
    </div>
  );
}
