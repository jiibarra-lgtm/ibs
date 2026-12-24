/**
 * Búsqueda de productos tolerante a errores, con sinónimos del rubro,
 * y extracción de atributos (medidas, litros, color, unidades) desde nombre y descripción.
 * Todo sale de los datos reales del catálogo: no se inventan atributos.
 */

export type ItemBusqueda = {
  slug: string; nombre: string; descripcion: string; categoria: string; categoriaNombre: string;
  imagen: string; fabricacionPropia?: boolean; destacado?: boolean; precio?: number; orden?: number;
  detalle?: string; usos?: string[]; subcategoria?: string | null;
  sku?: string; marca?: string; presentacion?: string; unidad?: string;
};

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9,.x ]+/g, " ").replace(/\s+/g, " ").trim();

/** Grupos de palabras que el cliente usa para lo mismo. */
const SINONIMOS: string[][] = [
  ["toalla", "toallas", "papel intercalado", "intercalada", "intercaladas", "toallas descartables", "toalla de mano", "secamanos"],
  ["bolsa de obito", "bolsa mortuoria", "bolsas mortuorias", "obito", "mortuoria", "cadaver", "sudario"],
  ["bolsa de consorcio", "bolsa de residuos", "bolsa de basura", "residuos", "consorcio", "basura"],
  ["lavandina", "cloro", "hipoclorito", "lejia", "bidon de lavandina"],
  ["dispenser", "dispensador", "expendedor", "porta", "portarrollo"],
  ["jabon", "jabon liquido", "jabon de manos"],
  ["alcohol", "alcohol en gel", "gel antibacterial", "sanitizante"],
  ["papel higienico", "papel de bano", "higienico", "jumbo", "rollo"],
  ["bobina", "toalla en bobina", "rollo de cocina", "papel de cocina"],
  ["guante", "guantes", "nitrilo", "latex"],
  ["desengrasante", "quita grasa", "antigrasa"],
  ["detergente", "lavavajilla", "lava vajilla"],
  ["cesto", "tacho", "contenedor", "papelero", "basurero"],
  ["carro", "carrito", "carro de limpieza", "prensamopas", "carro de mopa"],
  ["trapo", "trapo de piso", "rejilla"],
  ["escobillon", "escoba", "cepillo de piso"],
  ["limpiavidrios", "limpia vidrios", "vidrios"],
  ["balde", "cubeta"],
];

const STOP = new Set(["de", "del", "la", "el", "los", "las", "para", "con", "por", "y", "en", "un", "una", "x"]);

function lev(a: string, b: string, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]; prev[0] = i; let best = prev[0];
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp; best = Math.min(best, prev[j]);
    }
    if (best > max) return max + 1;
  }
  return prev[b.length];
}

/** Expande la consulta con sinónimos del rubro. */
export function expandir(q: string): string[] {
  const n = norm(q);
  const extra = new Set<string>([n]);
  for (const g of SINONIMOS) if (g.some((w) => n.includes(w) || (w.length > 4 && lev(n, w) <= 1))) g.forEach((w) => extra.add(w));
  return [...extra];
}

function texto(p: ItemBusqueda) {
  return norm(`${p.nombre} ${p.sku ?? ""} ${p.marca ?? ""} ${p.presentacion ?? ""} ${p.categoriaNombre} ${p.subcategoria ?? ""} ${p.descripcion} ${p.detalle ?? ""} ${(p.usos ?? []).join(" ")}`);
}

/** Puntaje de coincidencia (0 = no coincide). */
export function puntaje(p: ItemBusqueda, q: string): number {
  const consultas = expandir(q);
  const nombre = norm(p.nombre);
  const todo = texto(p);
  const palabras = todo.split(" ");
  let best = 0;
  if (p.sku && norm(p.sku) === norm(q)) return 500; // SKU exacto: primero siempre
  for (const c of consultas) {
    if (!c) continue;
    let s = 0;
    if (nombre.startsWith(c)) s += 60;
    if (nombre.includes(c)) s += 40;
    else if (todo.includes(c)) s += 20;
    const toks = c.split(" ").filter((t) => t && !STOP.has(t));
    let hit = 0;
    for (const t of toks) {
      if (nombre.includes(t)) { hit++; s += 12; continue; }
      if (todo.includes(t)) { hit++; s += 6; continue; }
      if (t.length >= 4 && palabras.some((w) => w.length >= 3 && lev(t, w, t.length > 6 ? 2 : 1) <= (t.length > 6 ? 2 : 1))) { hit++; s += 4; }
    }
    if (toks.length && hit < toks.length) s = hit ? s * (hit / toks.length) * 0.6 : (s >= 20 ? s : 0);
    if (c !== norm(q)) s *= 0.8; // sinónimo: un poco menos que la palabra exacta
    best = Math.max(best, s);
  }
  return best;
}

export function buscar<T extends ItemBusqueda>(items: T[], q: string, limite = 50): T[] {
  if (!norm(q)) return items.slice(0, limite);
  return items.map((p) => ({ p, s: puntaje(p, q) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limite).map((x) => x.p);
}

/* ───────── atributos ───────── */
export type Atributos = { medida?: string; litros?: number; color?: string; unidades?: number; material?: string };
const COLORES = ["negro", "negra", "rojo", "roja", "verde", "blanco", "blanca", "beige", "natural", "azul", "gris"];

export function atributos(p: Pick<ItemBusqueda, "nombre" | "descripcion" | "detalle">): Atributos {
  const t = norm(`${p.nombre} ${p.descripcion ?? ""} ${p.detalle ?? ""}`).replace(/,/g, ".");
  const n = norm(p.nombre).replace(/,/g, ".");
  const a: Atributos = {};
  const m = n.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(cm|m)\b/) || t.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(cm|m)\b/);
  if (m) a.medida = `${m[1].replace(".", ",")} x ${m[2].replace(".", ",")} ${m[3]}`;
  const l = n.match(/(\d+(?:\.\d+)?)\s*(l|lt|lts|litro|litros)\b/) || t.match(/(\d+(?:\.\d+)?)\s*(lts|litros)\b/);
  if (l) a.litros = parseFloat(l[1]);
  const c = COLORES.find((k) => new RegExp(`\\b${k}\\b`).test(n));
  if (c) a.color = ({ negra: "negro", roja: "rojo", blanca: "blanco" } as Record<string, string>)[c] ?? c;
  const u = n.match(/\bx\s*(\d+)\s*(u|un|unidades|rollos)?\b/) || t.match(/\b(?:x|por)\s*(\d+)\s*(u|un|unidades|rollos)\b/);
  if (u && !(l && u[1] === l[1])) a.unidades = parseInt(u[1], 10);
  if (/\bpvc\b/.test(t)) a.material = "PVC";
  else if (/acero inoxidable|\binox\b/.test(t)) a.material = "Acero inoxidable";
  else if (/\bnitrilo\b/.test(t)) a.material = "Nitrilo";
  else if (/\blatex\b/.test(t)) a.material = "Látex";
  else if (/\bplastic/.test(t)) a.material = "Plástico";
  return a;
}

export const ATR_LABEL: Record<keyof Atributos, string> = { medida: "Medida", litros: "Litros", color: "Color", unidades: "Unidades", material: "Material" };
export const atrValor = (k: keyof Atributos, v: unknown) => (k === "litros" ? `${String(v).replace(".", ",")} L` : k === "color" ? String(v).replace(/^./, (x) => x.toUpperCase()) : String(v));
