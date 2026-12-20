/**
 * Cotización de envíos con Andreani (API REST de contrato).
 * Credenciales en variables de entorno de Vercel (nunca en el código):
 *   ANDREANI_USUARIO, ANDREANI_CLAVE      → usuario y clave de la API (los da Andreani con el contrato)
 *   ANDREANI_CONTRATO                     → número de contrato de envío a domicilio
 *   ANDREANI_CLIENTE                      → código de cliente
 *   ANDREANI_SUCURSAL_ORIGEN (opcional)   → sucursal de origen
 *   ANDREANI_SANDBOX=1 (opcional)         → usar el entorno de pruebas
 */
export const andreaniConfigurado = () => !!(process.env.ANDREANI_CONTRATO && process.env.ANDREANI_CLIENTE);
const BASE = () => (process.env.ANDREANI_SANDBOX === "1" ? "https://apisqa.andreani.com" : "https://apis.andreani.com");

let tokenCache: { t: string; exp: number } | null = null;
async function token(): Promise<string | null> {
  const u = process.env.ANDREANI_USUARIO, c = process.env.ANDREANI_CLAVE;
  if (!u || !c) return null;
  if (tokenCache && tokenCache.exp > Date.now()) return tokenCache.t;
  const r = await fetch(`${BASE()}/login`, { headers: { Authorization: `Basic ${Buffer.from(`${u}:${c}`).toString("base64")}` }, cache: "no-store" });
  if (!r.ok) throw new Error("No se pudo iniciar sesión en Andreani");
  const j = (await r.json()) as { token?: string };
  if (!j.token) throw new Error("Andreani no devolvió el token");
  tokenCache = { t: j.token, exp: Date.now() + 1000 * 60 * 60 * 10 };
  return j.token;
}

export type CotizacionAndreani = { total: number; sinIva: number; pesoAforado: number };

export async function cotizarAndreani(cp: string, kilos: number, volumenCm3: number, valorDeclarado: number): Promise<CotizacionAndreani> {
  const q = new URLSearchParams({
    cpDestino: cp, contrato: process.env.ANDREANI_CONTRATO!, cliente: process.env.ANDREANI_CLIENTE!,
    "bultos[0][valorDeclarado]": String(Math.max(0, Math.round(valorDeclarado))),
    "bultos[0][volumen]": String(Math.max(1, Math.round(volumenCm3))),
    "bultos[0][kilos]": String(Math.max(0.1, Math.round(kilos * 100) / 100)),
  });
  if (process.env.ANDREANI_SUCURSAL_ORIGEN) q.set("sucursalOrigen", process.env.ANDREANI_SUCURSAL_ORIGEN);
  const t = await token().catch(() => null);
  const r = await fetch(`${BASE()}/v1/tarifas?${q}`, { headers: t ? { "x-authorization-token": t } : {}, cache: "no-store" });
  if (!r.ok) throw new Error(`Andreani no pudo cotizar (${r.status})`);
  const j = (await r.json()) as { pesoAforado?: string; tarifaConIva?: { total?: string }; tarifaSinIva?: { total?: string } };
  const total = Number(j.tarifaConIva?.total);
  if (!Number.isFinite(total)) throw new Error("Respuesta de Andreani inválida");
  return { total, sinIva: Number(j.tarifaSinIva?.total) || 0, pesoAforado: Number(j.pesoAforado) || kilos };
}

/** "30x20x15 cm" → volumen en cm³ (acepta "x" o "*", y m o cm). */
export function volumen(dim?: string | null): number | null {
  if (!dim) return null;
  const m = dim.toLowerCase().replace(/,/g, ".").match(/(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?)\s*(cm|m|mm)?/);
  if (!m) return null;
  const f = m[4] === "m" ? 100 : m[4] === "mm" ? 0.1 : 1;
  return +m[1] * f * (+m[2] * f) * (+m[3] * f);
}
