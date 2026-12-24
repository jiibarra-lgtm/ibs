/** Detecta cantidad y producto en cada renglón de una lista pegada (texto, WhatsApp o Excel). */
import type { Producto } from "./catalog";

const STOP = new Set(["de", "del", "para", "x", "el", "la", "los", "las", "en", "con", "y", "un", "una", "u", "unid", "unidad", "unidades", "uds", "cajas", "caja", "bultos", "bulto", "pack", "paquetes", "paquete", "bidon", "bidones", "lt", "lts", "litro", "litros", "l", "kg"]);
const SYN: Record<string, string> = {
  ph: "higienico", higienic: "higienico", lavandin: "lavandina", jabonera: "jabon", toalla: "toalla", toallita: "toalla",
  intercalada: "intercalada", gel: "gel", alcohol: "alcohol", trapo: "trapo", rejilla: "trapo", escoba: "escobillon",
  guante: "guante", detergente: "detergente", desengrasant: "desengrasante", vidrio: "limpiavidrio", limpiavidrio: "limpiavidrio",
  cono: "cono", bobina: "bobina", dispensador: "dispenser", dispencer: "dispenser", dispenser: "dispenser", esponja: "esponja", balde: "balde",
};

export const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w: string) => {
  let x = w;
  if (x.length > 4 && x.endsWith("es")) x = x.slice(0, -2);
  else if (x.length > 3 && x.endsWith("s")) x = x.slice(0, -1);
  return SYN[x] ?? SYN[w] ?? x;
};
const tokens = (s: string) => norm(s).split(" ").filter((w) => w && !STOP.has(w)).map(stem);

export type Linea = { original: string; cantidad: number | null; texto: string; unidad: string | null; medida: string | null };

const UNIDADES: [RegExp, string][] = [
  [/^cajas?$/i, "caja"], [/^paquetes?$|^paq\.?$/i, "paquete"], [/^packs?$/i, "pack"], [/^bultos?$/i, "bulto"],
  [/^bidon(es)?$|^bidón$/i, "bidon"], [/^rollos?$/i, "rollo"], [/^u\.?$|^unid\w*$|^uds?\.?$/i, "unidad"],
];
const unidadDe = (w?: string) => (w ? UNIDADES.find(([r]) => r.test(w))?.[1] ?? null : null);
// Medidas tipo 20x36, 80 × 110, 1,5x2,6 m (se sacan ANTES de buscar la cantidad)
const MEDIDA3 = /(\d+(?:[.,]\d+)?)\s*[x×X*]\s*(\d+(?:[.,]\d+)?)\s*[x×X*]\s*\d+(?:[.,]\d+)?\s*(?:mm|cm|mts?|m)\b/;
const MEDIDA = /(\d+(?:[.,]\d+)?)\s*[x×X*]\s*(\d+(?:[.,]\d+)?)(?:\s*(?:mm|cm|mts?|m)\b)?/;
const UNI = "(?:u\\.?|unid\\w*|uds?\\.?|cajas?|bultos?|packs?|paquetes?|paq\\.?|bidon(?:es)?|bidón|rollos?)";

/**
 * Lee un renglón: cantidad, unidad escrita (caja/paquete…) y medida.
 * La medida nunca se toma como cantidad. Si no hay cantidad, devuelve null (no inventa 1).
 */
export function parseLinea(raw: string): Linea | null {
  const original = raw.trim();
  if (!original) return null;
  let base = original.replace(/^[-•*·]\s*/, "").trim();
  let medida: string | null = null;
  const md = base.match(MEDIDA3) ?? base.match(MEDIDA);
  if (md) {
    medida = `${md[1].replace(",", ".")}x${md[2].replace(",", ".")}`;
    base = (base.slice(0, md.index) + " §MED§ " + base.slice(md.index! + md[0].length)).replace(/ {2,}/g, " ").trim();
  }
  const fin = (texto: string, cantidad: number | null, uni?: string): Linea => ({
    original, cantidad, unidad: unidadDe(uni),
    medida, texto: texto.replace("§MED§", medida ?? "").replace(/\s+/g, " ").trim(),
  });
  // Columnas (Excel / CSV)
  const cols = base.split(/\t|;|\|/).map((c) => c.trim()).filter(Boolean);
  if (cols.length >= 2) {
    const n = cols.findIndex((c) => /^\d+([.,]\d+)?$/.test(c));
    if (n >= 0) return fin(cols.filter((_, i) => i !== n).join(" "), Math.max(1, Math.round(parseFloat(cols[n].replace(",", ".")))));
  }
  let m = base.match(new RegExp(`^(\\d+)\\s*(?:x|×)?\\s*(${UNI})?\\s*(?:de\\s+)?(.+)$`, "i"));
  if (m && !/^§MED§/.test(m[3])) return fin(m[3], parseInt(m[1]), m[2]);
  m = base.match(new RegExp(`^(.+?)\\s*(?:[:\\-–,]|\\bx\\b|×)\\s*(\\d+)\\s*(${UNI})?\\.?$`, "i"));
  if (m && m[1].trim()) return fin(m[1], parseInt(m[2]), m[3]);
  m = base.match(new RegExp(`^(.+?[a-z\\u00e0-\\u00ff§])\\s+(\\d+)\\s*(${UNI})?$`, "i"));
  if (m && !/§MED§$/.test(m[1]) ) return fin(m[1], parseInt(m[2]), m[3]);
  return fin(base, null);
}

export function rank(texto: string, productos: Producto[]) {
  const q = tokens(texto);
  if (!q.length) return [];
  return productos
    .map((p) => {
      const pt = new Set(tokens(`${p.nombre} ${p.subcategoria ?? ""}`));
      const hits = q.filter((w) => pt.has(w) || [...pt].some((x) => x.length > 4 && (x.startsWith(w) || w.startsWith(x)))).length;
      const score = hits / q.length + (hits / Math.max(pt.size, 1)) * 0.35;
      return { p, score };
    })
    .filter((r) => r.score > 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}
