import { getCategorias, getProductos } from "@/lib/catalog";
import type { ItemBusqueda } from "@/lib/buscar";

export const revalidate = 300;

/** Índice liviano del catálogo para el buscador, favoritos y comparador (lo pide el navegador solo cuando hace falta). */
export async function GET() {
  const [ps, cs] = await Promise.all([getProductos(), getCategorias()]);
  const nom = Object.fromEntries(cs.map((c) => [c.slug, c.nombre]));
  const items: ItemBusqueda[] = ps.map((p) => ({
    slug: p.slug, nombre: p.nombre, descripcion: p.descripcion, categoria: p.categoria, categoriaNombre: nom[p.categoria] ?? p.categoria,
    imagen: p.imagenes[0], fabricacionPropia: p.fabricacionPropia || undefined, destacado: p.destacado || undefined,
    precio: typeof p.precio === "number" ? p.precio : undefined, detalle: p.detalle, usos: p.usos, subcategoria: p.subcategoria,
    sku: p.sku || undefined, marca: p.marca || undefined, presentacion: p.presentacion || undefined, unidad: p.unidadVenta || undefined,
  }));
  return Response.json({ items, categorias: cs.map((c) => ({ slug: c.slug, nombre: c.nombre, icono: c.icono })) }, { headers: { "X-Robots-Tag": "noindex" } });
}
