import { andreaniConfigurado, cotizarAndreani, volumen } from "@/lib/andreani";
import { SB_KEY, SB_URL } from "@/lib/supabase";

export const dynamic = "force-dynamic";
const visitas = new Map<string, number[]>();

/** Cotiza un envío con Andreani a partir del código postal y los productos del pedido (pesos y medidas salen de la base). */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  const ahora = Date.now(), ventana = (visitas.get(ip) ?? []).filter((t) => ahora - t < 60_000);
  if (ventana.length >= 10) return Response.json({ disponible: false, motivo: "Demasiadas consultas seguidas. Probá en un minuto." }, { status: 429 });
  visitas.set(ip, [...ventana, ahora]);

  const body = (await req.json().catch(() => null)) as { cp?: string; items?: { slug: string; cantidad: number }[]; valor?: number } | null;
  const cp = (body?.cp ?? "").replace(/\D/g, "").slice(0, 4);
  const items = (body?.items ?? []).filter((i) => typeof i?.slug === "string" && Number.isFinite(i.cantidad) && i.cantidad > 0).slice(0, 200);
  if (cp.length !== 4) return Response.json({ disponible: false, motivo: "Ingresá un código postal de 4 números." }, { status: 400 });
  if (!items.length) return Response.json({ disponible: false, motivo: "El pedido está vacío." }, { status: 400 });
  if (!andreaniConfigurado()) return Response.json({ disponible: false, motivo: "La cotización automática con Andreani se activa en breve. Te pasamos el costo del envío antes de confirmar." });

  const slugs = Array.from(new Set(items.map((i) => i.slug)));
  const r = await fetch(`${SB_URL}/rest/v1/productos?select=slug,peso_kg,dimensiones&slug=in.(${slugs.map((s) => `"${s.replace(/"/g, "")}"`).join(",")})`, { headers: { apikey: SB_KEY }, cache: "no-store" });
  const prods = r.ok ? ((await r.json()) as { slug: string; peso_kg: number | null; dimensiones: string | null }[]) : [];
  let kilos = 0, vol = 0;
  for (const i of items) {
    const p = prods.find((x) => x.slug === i.slug);
    const v = volumen(p?.dimensiones);
    if (!p || !p.peso_kg || !v) return Response.json({ disponible: false, motivo: "Algunos productos todavía no tienen peso y medidas cargados: te pasamos el costo del envío antes de confirmar." });
    kilos += p.peso_kg * Math.min(100000, Math.round(i.cantidad));
    vol += v * Math.min(100000, Math.round(i.cantidad));
  }
  try {
    const c = await cotizarAndreani(cp, kilos, vol, Number(body?.valor) || 0);
    return Response.json({ disponible: true, total: c.total, kilos: Math.round(kilos * 100) / 100, proveedor: "Andreani" });
  } catch (e) {
    return Response.json({ disponible: false, motivo: `${(e as Error).message}. Te pasamos el costo del envío antes de confirmar.` });
  }
}
