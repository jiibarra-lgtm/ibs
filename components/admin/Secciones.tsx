"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, PageHead } from "@/components/admin/ui";
import { ESTADOS_PEDIDO, MEDIOS_PAGO, ZONAS_ENTREGA, type Pedido as PedidoT } from "@/lib/pedidos";

import { FUENTES, TEMAS, type Tema } from "@/lib/temas";
import type { Apariencia } from "@/lib/promos";


type Evento = { tipo: string; valor: string | null; ruta: string | null; ref: string | null; dispositivo: string | null; sesion: string | null; created_at: string };
type Item = { slug: string; nombre: string; cantidad: number };
type Cotizacion = { id: number; items: Item[]; cupon: string | null; programado: string | null; empresa: string | null; zona: string | null; ruta: string | null; estado: string; nota: string | null; created_at: string; motivo_perdida?: string | null; seguimiento?: string | null; contacto?: string | null; ref?: string | null; origen_utm?: Record<string, string> | null };

const fecha = (s: string) => new Date(s).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const dia = (d: Date) => d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" });

function contar<T>(arr: T[], key: (x: T) => string | null | undefined, peso: (x: T) => number = () => 1) {
  const m = new Map<string, number>();
  for (const x of arr) { const k = key(x); if (k) m.set(k, (m.get(k) ?? 0) + peso(x)); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function Ranking({ titulo, filas, vacio, nombre }: { titulo: string; filas: [string, number][]; vacio: string; nombre?: (k: string) => string }) {
  const max = filas[0]?.[1] ?? 1;
  return (
    <Card title={titulo}>
      {filas.length === 0 ? <p className="ad-an-vacio">{vacio}</p> : (
        <ol className="ad-an-rank">
          {filas.slice(0, 10).map(([k, n]) => (
            <li key={k}>
              <span className="ad-an-bar" style={{ width: `${(n / max) * 100}%` }} />
              <span className="ad-an-k">{nombre ? nombre(k) : k}</span>
              <b>{n.toLocaleString("es-AR")}</b>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

function nombreOrigen(h: string) {
  if (/google/.test(h)) return "Google";
  if (/facebook|fb\.|instagram|l\.instagram/.test(h)) return "Facebook / Instagram";
  if (/chatgpt|openai/.test(h)) return "ChatGPT";
  if (/bing/.test(h)) return "Bing";
  if (/mercadolibre/.test(h)) return "Mercado Libre";
  if (/bolsasmortuorias/.test(h)) return "Web bolsas mortuorias";
  return h;
}

/* ───────── ANALÍTICA ───────── */
export function Analitica({ sb, nombres }: { sb: SupabaseClient; nombres: Record<string, string> }) {
  const [dias, setDias] = useState(30);
  const [ev, setEv] = useState<Evento[] | null>(null);
  const [cot, setCot] = useState<Cotizacion[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    setEv(null); setErr("");
    const desde = new Date(Date.now() - dias * 864e5).toISOString();
    (async () => {
      const todos: Evento[] = [];
      for (let i = 0; i < 20; i++) {
        const { data, error } = await sb.from("eventos").select("tipo,valor,ruta,ref,dispositivo,sesion,created_at").gte("created_at", desde).order("created_at", { ascending: false }).range(i * 1000, i * 1000 + 999);
        if (error) { setErr(error.message); break; }
        todos.push(...(data as Evento[]));
        if (!data || data.length < 1000) break;
      }
      const c = await sb.from("cotizaciones").select("*").gte("created_at", desde).limit(5000);
      setCot((c.data as Cotizacion[]) ?? []);
      setEv(todos);
    })();
  }, [sb, dias]);

  const r = useMemo(() => {
    if (!ev) return null;
    const vis = ev.filter((e) => e.tipo === "visita");
    const sesiones = new Set(vis.map((e) => e.sesion).filter(Boolean));
    const porDia: { d: string; n: number }[] = [];
    for (let i = dias - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5);
      const key = d.toISOString().slice(0, 10);
      porDia.push({ d: dia(d), n: vis.filter((e) => new Date(e.created_at).toISOString().slice(0, 10) === key).length });
    }
    const primeras = new Map<string, Evento>();
    for (const e of [...vis].reverse()) if (e.sesion && !primeras.has(e.sesion)) primeras.set(e.sesion, e);
    return {
      visitas: vis.length,
      visitantes: sesiones.size,
      wa: ev.filter((e) => e.tipo === "click_whatsapp").length,
      cotizaciones: cot.length,
      porDia,
      productos: contar(ev.filter((e) => e.tipo === "ver_producto"), (e) => e.valor),
      categorias: contar(ev.filter((e) => e.tipo === "ver_categoria"), (e) => e.valor),
      cotizados: contar(cot.flatMap((c) => c.items ?? []), (i) => i.slug, (i) => i.cantidad || 1),
      cupones: contar(cot, (c) => c.cupon),
      origen: contar([...primeras.values()], (e) => (e.ref ? nombreOrigen(e.ref) : "Directo / sin dato")),
      paginas: contar(vis, (e) => e.ruta),
      dispositivo: contar([...primeras.values()], (e) => (e.dispositivo === "movil" ? "Celular" : e.dispositivo === "escritorio" ? "Computadora" : null)),
      embudo: ([
        ["Visitaron el sitio", ["visita"]],
        ["Vieron un producto", ["ver_producto"]],
        ["Agregaron al pedido", ["agregar_producto", "agregar_kit", "carga_rapida"]],
        ["Iniciaron el checkout", ["inicio_checkout"]],
        ["Enviaron el pedido", ["pedido_enviado"]],
      ] as [string, string[]][]).map(([t, tipos]) => ({ t, n: new Set(ev.filter((e) => tipos.includes(e.tipo) && e.sesion).map((e) => e.sesion)).size })),
      sinResultados: contar(ev.filter((e) => e.tipo === "busqueda_sin_resultados"), (e) => e.valor?.toLowerCase().trim() || null),
      busquedas: contar(ev.filter((e) => e.tipo === "busqueda"), (e) => e.valor?.toLowerCase().trim() || null),
      favoritos: contar(ev.filter((e) => e.tipo === "agregar_favorito"), (e) => e.valor),
      pedidos: ev.filter((e) => e.tipo === "pedido_enviado").length,
      recompras: ev.filter((e) => e.tipo === "volver_a_pedir").length,
    };
  }, [ev, cot, dias]);

  const maxDia = Math.max(1, ...(r?.porDia.map((x) => x.n) ?? [1]));
  const nom = (k: string) => nombres[k] ?? k;

  return (
    <>
      <PageHead title="Analítica" desc="Visitas reales de ibarrainsumos.com.ar. No usa cookies ni guarda datos personales.">
        <div className="ad-seg">
          {[7, 30, 90].map((d) => <button key={d} className={dias === d ? "on" : ""} onClick={() => setDias(d)}>{d} días</button>)}
        </div>
      </PageHead>
      {err && <Card><p className="ad-login-err">No se pudieron leer los datos: {err}</p></Card>}
      {!r ? <Card><p className="ad-an-vacio">Cargando…</p></Card> : (
        <>
          <div className="ad-an-kpis">
            {[["Visitas", r.visitas], ["Visitantes", r.visitantes], ["Clics a WhatsApp", r.wa], ["Cotizaciones enviadas", r.cotizaciones]].map(([k, v]) => (
              <div key={k as string} className="ad-card ad-an-kpi"><small>{k}</small><b>{(v as number).toLocaleString("es-AR")}</b></div>
            ))}
          </div>
          <Card title="Visitas por día">
            {r.visitas === 0 ? <p className="ad-an-vacio">Todavía no hay visitas registradas en este período. Se empiezan a contar desde hoy.</p> : (
              <div className="ad-an-chart" style={{ gridTemplateColumns: `repeat(${r.porDia.length}, 1fr)` }}>
                {r.porDia.map((x, i) => (
                  <div key={i} className="ad-an-col" title={`${x.d}: ${x.n} visitas`}>
                    <span style={{ height: `${(x.n / maxDia) * 100}%` }} />
                    {(r.porDia.length <= 14 || i % Math.ceil(r.porDia.length / 10) === 0) && <small>{x.d}</small>}
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title="Embudo de compra (visitantes únicos)">
            <div className="ad-funnel">
              {r.embudo.map((x, i) => {
                const base = r.embudo[0].n || 1;
                const prev = i ? r.embudo[i - 1].n : 0;
                return (
                  <div key={x.t} className="ad-funnel-row">
                    <span className="ad-funnel-t">{x.t}</span>
                    <span className="ad-funnel-bar"><i style={{ width: `${Math.max(2, (x.n / base) * 100)}%` }} /></span>
                    <b>{x.n.toLocaleString("es-AR")}</b>
                    <small>{i === 0 ? "" : prev ? `${Math.round((x.n / prev) * 100)}% del paso anterior` : "—"}</small>
                  </div>
                );
              })}
            </div>
            <p className="ad-an-nota">Pedidos web enviados: <b>{r.pedidos}</b> · Clics en "volver a pedir": <b>{r.recompras}</b></p>
          </Card>
          <div className="ad-grid2">
            <Ranking titulo="Búsquedas sin resultados (productos que te piden y no tenés)" filas={r.sinResultados} vacio="Ninguna búsqueda sin resultados. 👌" />
            <Ranking titulo="Lo más buscado" filas={r.busquedas} vacio="Sin búsquedas todavía." />
          </div>
          <div className="ad-grid2">
            <Ranking titulo="Más agregados a favoritos" filas={r.favoritos} vacio="Sin datos todavía." nombre={nom} />
            <Ranking titulo="Productos más vistos" filas={r.productos} vacio="Sin datos todavía." nombre={nom} />
            <Ranking titulo="Productos más cotizados (unidades)" filas={r.cotizados} vacio="Sin cotizaciones todavía." nombre={nom} />
            <Ranking titulo="De dónde llegan" filas={r.origen} vacio="Sin datos todavía." />
            <Ranking titulo="Categorías más vistas" filas={r.categorias} vacio="Sin datos todavía." />
            <Ranking titulo="Cupones usados" filas={r.cupones} vacio="Ningún cupón usado en este período." />
            <Ranking titulo="Celular o computadora" filas={r.dispositivo} vacio="Sin datos todavía." />
          </div>
          <Ranking titulo="Páginas más visitadas" filas={r.paginas} vacio="Sin datos todavía." />
        </>
      )}
    </>
  );
}

/* ───────── COTIZACIONES ───────── */
/** Etapas comerciales (embudo de ventas). Las claves viejas se mantienen para no perder historial. */
const ESTADOS: Record<string, string> = {
  nueva: "Nueva consulta", respondida: "Contactado", presupuesto: "Presupuesto enviado", negociacion: "En negociación",
  cerrada: "Venta confirmada", perdida: "Venta perdida", recurrente: "Cliente recurrente",
};
const MOTIVOS_PERDIDA = ["Precio", "Plazo de entrega", "Sin stock", "No respondió", "Compró en otro lado", "Producto que no tenemos", "Otro"];
const ABIERTAS = ["nueva", "respondida", "presupuesto", "negociacion"];

export function Cotizaciones({ sb, ok }: { sb: SupabaseClient; ok: (m: string) => void }) {
  const [lista, setLista] = useState<Cotizacion[] | null>(null);
  const [filtro, setFiltro] = useState("todas");
  const [bref, setBref] = useState("");
  const cargar = useCallback(async () => {
    const { data } = await sb.from("cotizaciones").select("*").order("created_at", { ascending: false }).limit(500);
    setLista((data as Cotizacion[]) ?? []);
  }, [sb]);
  useEffect(() => { cargar(); }, [cargar]);

  async function cambiar(id: number, cambios: Partial<Cotizacion>) {
    const { error } = await sb.from("cotizaciones").update(cambios).eq("id", id);
    if (error) ok("No se pudo guardar: " + error.message);
    else setLista((l) => l?.map((c) => (c.id === id ? { ...c, ...cambios } : c)) ?? null);
  }
  async function borrar(id: number) {
    if (!confirm("¿Borrar esta cotización del registro?")) return;
    const { error } = await sb.from("cotizaciones").delete().eq("id", id);
    if (error) ok("No se pudo borrar: " + error.message);
    else setLista((l) => l?.filter((c) => c.id !== id) ?? null);
  }

  const hoy = new Date().toISOString().slice(0, 10);
  const qref = bref.trim().toUpperCase();
  const vis = (lista ?? []).filter((c) => !qref || (c.ref ?? "").includes(qref) || (c.empresa ?? "").toUpperCase().includes(qref)).filter((c) => filtro === "todas" || (filtro === "abiertas" ? ABIERTAS.includes(c.estado) : filtro === "seguir" ? !!c.seguimiento && c.seguimiento <= hoy && ABIERTAS.includes(c.estado) : c.estado === filtro));
  const cuenta = (e: string) => (lista ?? []).filter((c) => c.estado === e).length;
  const cerradas = cuenta("cerrada") + cuenta("recurrente");
  const decididas = cerradas + cuenta("perdida");
  const motivos = (lista ?? []).filter((c) => c.estado === "perdida" && c.motivo_perdida).reduce<Record<string, number>>((m, c) => ({ ...m, [c.motivo_perdida!]: (m[c.motivo_perdida!] ?? 0) + 1 }), {});

  return (
    <>
      <PageHead title="Cotizaciones" desc="Cada vez que un cliente toca “Enviar cotización por WhatsApp”, queda registrada acá.">
        <button className="ad-btn ad-btn--ghost" onClick={cargar}>Actualizar</button>
      </PageHead>
      {lista && lista.length > 0 && (
        <div className="ad-crm-kpis">
          <div><b>{(lista ?? []).filter((c) => ABIERTAS.includes(c.estado)).length}</b><span>Abiertas</span></div>
          <div><b>{(lista ?? []).filter((c) => c.seguimiento && c.seguimiento <= hoy && ABIERTAS.includes(c.estado)).length}</b><span>Para seguir hoy</span></div>
          <div><b>{cerradas}</b><span>Ventas</span></div>
          <div><b>{decididas ? Math.round((cerradas / decididas) * 100) : 0}%</b><span>Tasa de cierre</span></div>
          {Object.keys(motivos).length > 0 && <div className="ad-crm-mot"><span>Por qué se pierden:</span> {Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([k, v]) => <em key={k}>{k} ({v})</em>)}</div>}
        </div>
      )}
      <input className="ad-ped-busca" type="search" placeholder="Buscar por referencia del WhatsApp (C-XXXXX) o empresa…" value={bref} onChange={(e) => setBref(e.target.value)} />
      <div className="ad-seg">
        <button className={filtro === "todas" ? "on" : ""} onClick={() => setFiltro("todas")}>Todas ({lista?.length ?? 0})</button>
        <button className={filtro === "abiertas" ? "on" : ""} onClick={() => setFiltro("abiertas")}>Abiertas</button>
        <button className={filtro === "seguir" ? "on" : ""} onClick={() => setFiltro("seguir")}>Para seguir hoy</button>
        {Object.entries(ESTADOS).map(([k, v]) => <button key={k} className={filtro === k ? "on" : ""} onClick={() => setFiltro(k)}>{v} ({cuenta(k)})</button>)}
      </div>
      {!lista ? <Card><p className="ad-an-vacio">Cargando…</p></Card> : vis.length === 0 ? (
        <Card><p className="ad-an-vacio">{lista.length === 0 ? "Todavía no llegó ninguna cotización desde la web. Se registran a partir de hoy." : "No hay cotizaciones con este estado."}</p></Card>
      ) : vis.map((c) => (
        <Card key={c.id} title={`#${c.id} · ${fecha(c.created_at)}`} desc={[c.empresa, c.zona].filter(Boolean).join(" · ") || "Sin empresa ni zona"}
          right={<select value={c.estado} onChange={(e) => cambiar(c.id, { estado: e.target.value })}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}>
          <ul className="ad-cot-items">{c.items.map((i, n) => <li key={n}><b>{i.cantidad} ×</b> {i.nombre}</li>)}</ul>
          <div className="ad-chips">
            {c.ref && <span className="ad-cot-tag"><b>{c.ref}</b></span>}
            {c.origen_utm?.utm_source && <span className="ad-cot-tag">Origen: {c.origen_utm.utm_source}{c.origen_utm.utm_campaign ? ` / ${c.origen_utm.utm_campaign}` : ""}</span>}
            {!c.origen_utm?.utm_source && c.origen_utm?.gclid && <span className="ad-cot-tag">Origen: Google Ads</span>}
            {c.cupon && <span className="ad-cot-tag">Cupón {c.cupon}</span>}
            {c.programado && <span className="ad-cot-tag">🔁 {c.programado}</span>}
            {c.ruta && <span className="ad-cot-tag">Desde {c.ruta}</span>}
          </div>
          <div className="ad-crm-row">
            <label>Contacto<input defaultValue={c.contacto ?? ""} placeholder="Nombre, teléfono o mail" onBlur={(e) => { if ((e.target.value || null) !== (c.contacto ?? null)) cambiar(c.id, { contacto: e.target.value || null }); }} /></label>
            <label>Próximo seguimiento<input type="date" value={c.seguimiento ?? ""} onChange={(e) => cambiar(c.id, { seguimiento: e.target.value || null })} /></label>
            {c.estado === "perdida" && <label>Motivo<select value={c.motivo_perdida ?? ""} onChange={(e) => cambiar(c.id, { motivo_perdida: e.target.value || null })}><option value="">Elegí…</option>{MOTIVOS_PERDIDA.map((m) => <option key={m}>{m}</option>)}</select></label>}
          </div>
          <textarea placeholder="Nota interna (precio pasado, quién respondió, etc.)" defaultValue={c.nota ?? ""} rows={2}
            onBlur={(e) => { if ((e.target.value || null) !== c.nota) cambiar(c.id, { nota: e.target.value || null }); }} />
          <div><button className="ad-btn ad-btn--ghost ad-btn--sm" onClick={() => borrar(c.id)}>Borrar</button></div>
        </Card>
      ))}
    </>
  );
}

/* ───────── USUARIOS / SEGURIDAD ───────── */
type Llave = { id: string; friendly_name?: string | null; created_at: string; last_used_at?: string | null };

export function Usuarios({ sb, email, ok }: { sb: SupabaseClient; email: string; ok: (m: string) => void }) {
  const [llaves, setLlaves] = useState<Llave[] | null>(null);
  const cargar = useCallback(async () => {
    const { data, error } = await sb.auth.passkey.list();
    if (error) ok("No se pudieron leer las llaves: " + error.message);
    setLlaves((data as unknown as Llave[]) ?? []);
  }, [sb, ok]);
  useEffect(() => { cargar(); }, [cargar]);

  async function agregar() {
    const { error } = await sb.auth.registerPasskey();
    if (error) ok("No se pudo registrar: " + error.message); else { ok("Llave registrada."); cargar(); }
  }
  async function renombrar(l: Llave) {
    const n = prompt("Nombre para esta llave (ej. iPhone, MacBook)", l.friendly_name ?? "");
    if (!n) return;
    const { error } = await sb.auth.passkey.update({ passkeyId: l.id, friendlyName: n });
    if (error) ok("No se pudo renombrar: " + error.message); else cargar();
  }
  async function quitar(l: Llave) {
    if ((llaves?.length ?? 0) <= 1) { ok("Es tu única llave: registrá otra antes de quitarla, o te quedás sin acceso."); return; }
    if (!confirm(`¿Quitar la llave "${l.friendly_name ?? "sin nombre"}"? Ese dispositivo ya no va a poder entrar.`)) return;
    const { error } = await sb.auth.passkey.delete({ passkeyId: l.id });
    if (error) ok("No se pudo quitar: " + error.message); else cargar();
  }

  return (
    <>
      <PageHead title="Usuarios y seguridad" desc="El panel solo se abre con llave de acceso (Face ID / Touch ID). La contraseña no sirve para entrar ni para guardar cambios." />
      <Card title="Administrador">
        <p><b>{email}</b> — único usuario con acceso al panel.</p>
        <p className="ad-an-vacio">Para sumar a otra persona, pedímelo: la agrego a la lista de administradores y ella registra su propia llave.</p>
      </Card>
      <Card title="Llaves de acceso" desc="Cada dispositivo que puede abrir el panel. Si perdés uno, quitalo de acá." right={<button className="ad-btn ad-btn--sm" onClick={agregar}>+ Registrar este dispositivo</button>}>
        {!llaves ? <p className="ad-an-vacio">Cargando…</p> : (
          <ul className="ad-llaves">
            {llaves.map((l) => (
              <li key={l.id}>
                <div><b>🔑 {l.friendly_name || "Llave sin nombre"}</b><small>Creada {fecha(l.created_at)}{l.last_used_at ? ` · último uso ${fecha(l.last_used_at)}` : ""}</small></div>
                <div className="ad-chips">
                  <button className="ad-btn ad-btn--ghost ad-btn--sm" onClick={() => renombrar(l)}>Renombrar</button>
                  <button className="ad-btn ad-btn--ghost ad-btn--sm" onClick={() => quitar(l)}>Quitar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

/* ───────── APARIENCIA: plantillas ───────── */

const fuenteCss: Record<string, string> = { Montserrat: "var(--f-montserrat)", Poppins: "var(--f-poppins)", Inter: "var(--f-inter)", Outfit: "var(--f-outfit)", "Plus Jakarta Sans": "var(--f-jakarta)", "DM Sans": "var(--f-dmsans)" };
const igual = (a: Apariencia, b: Apariencia) => a.colorPrincipal.toLowerCase() === b.colorPrincipal.toLowerCase() && a.colorAcento.toLowerCase() === b.colorAcento.toLowerCase() && a.colorFondo.toLowerCase() === b.colorFondo.toLowerCase() && a.redondeo === b.redondeo && a.tipografiaTitulos === b.tipografiaTitulos;

function Mini({ a, img, nombre, grande = false }: { a: Apariencia; img?: string; nombre?: string; grande?: boolean }) {
  const f = fuenteCss[a.tipografiaTitulos] ?? "inherit";
  return (
    <div className={`tp-mini ${grande ? "tp-mini--xl" : ""}`} style={{ background: a.colorFondo, borderRadius: a.redondeo / 2 + 6 }}>
      <div className="tp-bar" style={{ background: a.colorAcento }}>Envío gratis desde $150.000</div>
      <div className="tp-hero" style={{ backgroundImage: `linear-gradient(180deg, transparent 30%, ${a.colorPrincipal}ee), url(/img/marca/planta-800.webp)` }}>
        <span className="tp-stk" style={{ fontFamily: f }}><i style={{ background: a.colorPrincipal }}>DESCUENTOS</i><i style={{ color: a.colorPrincipal, borderColor: a.colorAcento }}>EXCLUSIVOS</i></span>
        <b style={{ fontFamily: f }}>Fabricamos limpieza institucional</b>
        <em style={{ background: a.colorAcento, borderRadius: a.redondeo }}>Ver catálogo</em>
      </div>
      <div className="tp-row">
        {[0, 1].map((k) => (
          <div key={k} className="tp-card" style={{ borderRadius: a.redondeo / 2 + 4 }}>
            {img && <img src={img} alt="" />}
            <b style={{ color: a.colorPrincipal, fontFamily: f }}>{k === 0 ? nombre : "Llevando 12 · −10%"}</b>
            <em style={{ background: a.colorPrincipal, borderRadius: a.redondeo }}>+ Cotizar</em>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Plantillas({ sb, ok, img, nombre, inicial }: { sb: SupabaseClient; ok: (m: string) => void; img?: string; nombre?: string; inicial: Apariencia }) {
  const [enUso, setEnUso] = useState<Apariencia>(inicial);
  const [edit, setEdit] = useState<Apariencia>(inicial);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    sb.from("ajustes").select("valor").eq("clave", "apariencia").maybeSingle().then(({ data }) => {
      if (data?.valor) { const v = { ...inicial, ...(data.valor as Apariencia) }; setEnUso(v); setEdit(v); }
    });
  }, [sb, inicial]);

  async function publicar(a: Apariencia, nombreTema?: string) {
    setGuardando(true);
    const { error } = await sb.from("ajustes").upsert({ clave: "apariencia", valor: a, updated_at: new Date().toISOString() });
    if (error) { ok("No se pudo publicar: " + error.message); setGuardando(false); return; }
    const { data } = await sb.auth.getSession();
    await fetch("/api/revalidar", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } }).catch(() => {});
    setEnUso(a); setEdit(a); setGuardando(false);
    ok(`${nombreTema ? `“${nombreTema}”` : "Diseño"} publicado. Recargá la web para verlo.`);
  }

  const cambiado = !igual(edit, enUso);
  const temaActual = TEMAS.find((t) => igual(t, enUso));

  return (
    <>
      <PageHead title="Apariencia" desc="Elegí una plantilla y se aplica a toda la web en segundos. Todas mantienen los colores de la marca.">
        <a className="ad-btn ad-btn--ghost" href="/" target="_blank" rel="noopener">Ver la web</a>
      </PageHead>

      <div className="tp-grid">
        {TEMAS.map((t: Tema) => {
          const usado = igual(t, enUso);
          return (
            <div key={t.id} className={`tp ${usado ? "on" : ""} ${igual(t, edit) && !usado ? "sel" : ""}`}>
              <button className="tp-prev" onClick={() => setEdit({ colorPrincipal: t.colorPrincipal, colorAcento: t.colorAcento, colorFondo: t.colorFondo, redondeo: t.redondeo, tipografiaTitulos: t.tipografiaTitulos })} aria-label={`Probar ${t.nombre}`}>
                <Mini a={t} img={img} nombre={nombre} />
              </button>
              <div className="tp-info">
                <div><b>{t.nombre}</b>{usado && <span className="tp-badge">En uso</span>}</div>
                <p>{t.para}</p>
                <div className="tp-dots">{[t.colorPrincipal, t.colorAcento, t.colorFondo].map((c) => <i key={c} style={{ background: c }} />)}<small>{t.tipografiaTitulos}</small></div>
                <button className="ad-btn ad-btn--sm" disabled={usado || guardando} onClick={() => publicar({ colorPrincipal: t.colorPrincipal, colorAcento: t.colorAcento, colorFondo: t.colorFondo, redondeo: t.redondeo, tipografiaTitulos: t.tipografiaTitulos }, t.nombre)}>
                  {usado ? "Aplicada" : "Usar esta plantilla"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="ad-split">
        <Card title="Personalizar" desc={temaActual ? `Partiendo de “${temaActual.nombre}”. Ajustá lo que quieras y publicá.` : "Diseño personalizado."}>
          <p className="ad-an-vacio">Los colores de la marca (verde, dorado y crema) quedan fijos en todas las plantillas.</p>
          <div className="tp-field">
            <div><b>Redondeo</b><small>Esquinas de tarjetas y botones</small></div>
            <div className="ad-range"><input type="range" min={0} max={28} value={edit.redondeo} onChange={(e) => setEdit({ ...edit, redondeo: +e.target.value })} /><b>{edit.redondeo}px</b></div>
          </div>
          <div className="tp-field">
            <div><b>Tipografía de títulos</b></div>
            <select className="ad-select" value={edit.tipografiaTitulos} onChange={(e) => setEdit({ ...edit, tipografiaTitulos: e.target.value })}>
              {FUENTES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div className="ad-chips">
            <button className="ad-btn" disabled={!cambiado || guardando} onClick={() => publicar(edit)}>{guardando ? "Publicando…" : "Publicar en la web"}</button>
            {cambiado && <button className="ad-btn ad-btn--ghost" onClick={() => setEdit(enUso)}>Descartar</button>}
          </div>
        </Card>
        <div className="ad-sticky">
          <p className="ad-prev-label">{cambiado ? "Vista previa (sin publicar)" : "Así se ve ahora"}</p>
          <Mini a={edit} img={img} nombre={nombre} grande />
        </div>
      </div>
    </>
  );
}

/* ───────── PEDIDOS (checkout de la web) ───────── */

type PedidoAdmin = PedidoT & { id: number; nota_interna: string | null; seguimiento?: string | null; motivo_perdida?: string | null; origen?: string };
const PAGO_EST: Record<string, string> = { pendiente: "Pendiente", pagado: "Pagado", rechazado: "Rechazado", devuelto: "Devuelto" };

/** Exporta pedidos a un CSV que Excel abre directo (separador ; y acentos OK). */
function exportarPedidos(lista: PedidoAdmin[]) {
  const esc = (v: unknown) => { const t = v == null ? "" : String(v); return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const cab = ["Número", "Fecha", "Estado", "Pago", "Medio de pago", "Cliente", "Razón social", "CUIT", "Factura", "Email", "Teléfono", "Zona", "Dirección", "Localidad", "CP", "Horario", "Cupón", "Programado", "Productos", "Unidades", "Detalle", "Observaciones", "Nota interna"];
  const filas = lista.map((x) => [
    x.numero, new Date(x.created_at).toLocaleString("es-AR"), ESTADOS_PEDIDO[x.estado] ?? x.estado, PAGO_EST[x.pago_estado] ?? x.pago_estado,
    MEDIOS_PAGO[x.pago_medio as keyof typeof MEDIOS_PAGO]?.label ?? x.pago_medio,
    x.cliente.nombre, x.cliente.empresa ?? "", x.cliente.cuit ?? "", x.cliente.factura ?? "", x.cliente.email, x.cliente.telefono,
    ZONAS_ENTREGA[x.entrega.zona as keyof typeof ZONAS_ENTREGA]?.label ?? x.entrega.zona, x.entrega.direccion, x.entrega.localidad ?? "", x.entrega.cp ?? "", x.entrega.horario ?? "",
    x.cupon ?? "", x.programado ?? "", x.items.length, x.items.reduce((a, i) => a + (i.cantidad || 0), 0),
    x.items.map((i) => `${i.cantidad} x ${i.nombre}${i.sku ? ` (${i.sku})` : ""}`).join(" | "), x.observaciones ?? "", x.nota_interna ?? "",
  ]);
  const csv = "\uFEFF" + [cab, ...filas].map((f) => f.map(esc).join(";")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `pedidos-ibarra-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function Pedidos({ sb, ok, recargar = 0 }: { sb: SupabaseClient; ok: (m: string) => void; recargar?: number }) {
  const [lista, setLista] = useState<PedidoAdmin[] | null>(null);
  const [filtro, setFiltro] = useState("activos");
  const [busca, setBusca] = useState("");
  const [notif, setNotif] = useState<string>(() => (typeof Notification !== "undefined" ? Notification.permission : "unsupported"));
  const cargar = useCallback(async () => {
    const { data, error } = await sb.from("pedidos").select("*").order("created_at", { ascending: false }).limit(500);
    if (error) ok("No se pudieron leer los pedidos: " + error.message);
    setLista((data as PedidoAdmin[]) ?? []);
  }, [sb, ok]);
  useEffect(() => { cargar(); }, [cargar, recargar]);

  async function cambiar(id: number, cambios: Partial<PedidoAdmin>) {
    const { error } = await sb.from("pedidos").update({ ...cambios, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) ok("No se pudo guardar: " + error.message);
    else setLista((l) => l?.map((x) => (x.id === id ? { ...x, ...cambios } : x)) ?? null);
  }

  const qn = busca.trim().toLowerCase();
  const vis = (lista ?? []).filter((x) => filtro === "todos" || (filtro === "activos" ? !["entregado", "cancelado"].includes(x.estado) : x.estado === filtro))
    .filter((x) => !qn || [x.numero, x.cliente.nombre, x.cliente.email, x.cliente.telefono, x.cliente.cuit, x.entrega.direccion, x.entrega.localidad, ...x.items.map((i) => i.nombre)].some((v) => v?.toLowerCase().includes(qn)));
  return (
    <>
      <PageHead title="Pedidos" desc="Pedidos hechos desde “Finalizar pedido” en la web. Cada cambio de estado queda guardado.">
        {notif === "default" && <button className="ad-btn ad-btn--ghost" onClick={async () => setNotif(await Notification.requestPermission())}>🔔 Activar avisos</button>}
        <button className="ad-btn ad-btn--ghost" disabled={!vis.length} onClick={() => exportarPedidos(vis)}>⬇ Exportar a Excel</button>
        <button className="ad-btn ad-btn--ghost" onClick={cargar}>Actualizar</button>
      </PageHead>
      <input className="ad-ped-busca" type="search" placeholder="Buscar por número, cliente, CUIT, teléfono, dirección o producto…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="ad-seg">
        {[["activos", "Activos"], ["todos", "Todos"], ...Object.entries(ESTADOS_PEDIDO)].map(([k, v]) => (
          <button key={k} className={filtro === k ? "on" : ""} onClick={() => setFiltro(k)}>{v} ({(lista ?? []).filter((x) => k === "todos" || (k === "activos" ? !["entregado", "cancelado"].includes(x.estado) : x.estado === k)).length})</button>
        ))}
      </div>
      {!lista ? <Card><p className="ad-an-vacio">Cargando…</p></Card> : vis.length === 0 ? (
        <Card><p className="ad-an-vacio">{lista.length ? "No hay pedidos con este estado." : "Todavía no entró ningún pedido desde la web."}</p></Card>
      ) : vis.map((x) => (
        <Card key={x.id} title={`${x.numero} · ${fecha(x.created_at)}`} desc={`${x.cliente.nombre} · ${x.cliente.telefono} · ${x.cliente.email}`}
          right={<a className="ad-btn ad-btn--ghost ad-btn--sm" href={`/pedido/${x.token}`} target="_blank" rel="noopener">Ver presupuesto</a>}>
          <div className="ad-chips">
            <label className="ad-ped-sel">Estado
              <select value={x.estado} onChange={(e) => cambiar(x.id, { estado: e.target.value })}>{Object.entries(ESTADOS_PEDIDO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <label className="ad-ped-sel">Pago
              <select value={x.pago_estado} onChange={(e) => cambiar(x.id, { pago_estado: e.target.value })}>{Object.entries(PAGO_EST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
            <span className="ad-cot-tag">{MEDIOS_PAGO[x.pago_medio as keyof typeof MEDIOS_PAGO]?.label ?? x.pago_medio}</span>
            <span className="ad-cot-tag">{ZONAS_ENTREGA[x.entrega.zona as keyof typeof ZONAS_ENTREGA]?.label ?? x.entrega.zona}</span>
            {x.cliente.empresa && <span className="ad-cot-tag"><b>{x.cliente.empresa}</b></span>}
            {x.cliente.tipo && <span className="ad-cot-tag">{({ empresa: "Empresa", institucion: "Institución", revendedor: "Revendedor", consumidor: "Particular" } as Record<string, string>)[x.cliente.tipo] ?? x.cliente.tipo}</span>}
            {x.cliente.cuit && <span className="ad-cot-tag">CUIT {x.cliente.cuit} · Factura {x.cliente.factura}</span>}
          </div>
          <p className="ad-an-vacio">{x.entrega.direccion}{x.entrega.localidad && `, ${x.entrega.localidad}`}{x.entrega.cp && ` (${x.entrega.cp})`}{x.entrega.horario && ` — ${x.entrega.horario}`}</p>
          <ul className="ad-cot-items">{x.items.map((i) => <li key={i.slug}><b>{i.cantidad} ×</b> {i.nombre}{i.sku && <small> · {i.sku}</small>}</li>)}</ul>
          <div className="ad-chips">
            {x.cupon && <span className="ad-cot-tag">🏷️ {x.cupon}</span>}
            {x.programado && <span className="ad-cot-tag">🔁 {x.programado}</span>}
          </div>
          {x.observaciones && <p><b>Observaciones del cliente:</b> {x.observaciones}</p>}
          <div className="ad-crm-row">
            <label>Próximo seguimiento<input type="date" value={x.seguimiento ?? ""} onChange={(e) => cambiar(x.id, { seguimiento: e.target.value || null })} /></label>
            {x.estado === "cancelado" && <label>Motivo<select value={x.motivo_perdida ?? ""} onChange={(e) => cambiar(x.id, { motivo_perdida: e.target.value || null })}><option value="">Elegí…</option>{MOTIVOS_PERDIDA.map((m) => <option key={m}>{m}</option>)}</select></label>}
          </div>
          <textarea placeholder="Nota interna (no la ve el cliente)" defaultValue={x.nota_interna ?? ""} rows={2}
            onBlur={(e) => { if ((e.target.value || null) !== x.nota_interna) cambiar(x.id, { nota_interna: e.target.value || null }); }} />
          <div className="ad-chips">
            <a className="ad-btn ad-btn--sm" href={`https://wa.me/${x.cliente.telefono.replace(/\D/g, "").replace(/^0/, "").replace(/^(?!54)/, "549")}?text=${encodeURIComponent(`Hola ${x.cliente.nombre}! Te escribimos de Ibarra Insumos por tu pedido ${x.numero}.`)}`} target="_blank" rel="noopener">💬 Escribirle por WhatsApp</a>
          </div>
        </Card>
      ))}
    </>
  );
}
