# SEO, GEO y AEO

Documentación detallada previa: `docs/seo/` (inventario, mapa de palabras clave, plan editorial, GEO/AEO, SEO local, competidores, medición).

## Estado verificado (21/12/2026)
- 261 URLs en `sitemap.xml` + `sitemap-seo.xml`; sitemap de imágenes; `robots.txt`; `llms.txt` y `llms-full.txt`.
- Comparación automática antes/después de cada publicación: **0 diferencias** en title, description, canonical, robots, H1, JSON-LD y og en las 261 URLs.
- Ninguna URL fue cambiada ni eliminada. Los cambios de nombre de producto (23) no tocan slugs.

## Datos estructurados
| Tipo | Dónde | Estado |
|---|---|---|
| Organization / WebSite | Global (`layout.tsx`) | Activo |
| BreadcrumbList | Fichas, categorías, landings | Activo |
| FAQPage | Home, fichas, landings | Activo |
| ItemPage | Fichas sin precio | Activo |
| Product + Offer | Fichas **con** precio | Código listo; se activa al cargar precios. Usa SKU y marca reales, disponibilidad según stock |

Decisión: no se emite `Product` sin `offers`, porque Google lo marca como error en Search Console (exige offers, review o aggregateRating) y no hay reseñas propias verificables. No se generan precios ni reseñas ficticias.

## GEO / AEO
- Identidad consistente (nombre, CUIT 20-04424052-2, dirección, fundación) en Organization, footer y páginas legales.
- Respuestas directas en FAQ, guías y landings por intención; `llms.txt` resume el catálogo para asistentes.
- No se promete aparición en respuestas de IA: depende de cada motor.

## Pendiente
- Contenido técnico verificable por producto (micronaje, gramaje, plegado) — requiere ficha del fabricante.
- Landing "Distribuidores y revendedores" (no existe aún; requiere condiciones comerciales reales).
