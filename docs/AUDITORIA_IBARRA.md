# Auditoría técnica y comercial — Ibarra Insumos

Fecha: 21/12/2026 · Alcance: repositorio `jiibarra-lgtm/ibs`, base Supabase `khxtmxbdrcigddvskalk` y sitio en producción ibarrainsumos.com.ar.

## 1. Stack identificado

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15.5 (App Router), React 19, TypeScript, CSS propio con variables (`app/globals.css`) |
| Render | Páginas estáticas con ISR (`revalidate`), 279 páginas generadas en build |
| Datos | Supabase (Postgres + Auth + Realtime). Respaldo en JSON (`data/*.json`) si la base no responde |
| Autenticación admin | Supabase Auth solo con llave de acceso (passkey). `es_admin()` exige `amr = passkey` en el JWT |
| Hosting | Vercel (push a `main` = producción) |
| Integraciones | WhatsApp (links), Andreani (API de tarifas, falta credencial), Mercado Pago (no activo) |

## 2. Inventario de funcionalidades existentes (no rehacer)

- Catálogo: 68 productos visibles, 10 categorías (verificado contra la base).
- Buscador con sinónimos, tolerancia a errores (Levenshtein), autocompletado con imágenes, historial local y registro de búsquedas sin resultado.
- Filtros por atributos detectados (medida, litros, color, material), orden, chips activos y panel móvil.
- Favoritos, comparador (hasta 4), vistos recientemente.
- Carrito de cotización con descuentos por cantidad, oferta del mes, cupones, kits, pedido programado, compartir, guardar lista.
- Checkout de 4 pasos con pedido numerado (`IBA-####`), idempotencia, validación en la base (RPC `crear_pedido`) y presupuesto imprimible.
- Recompra: "Mis pedidos" y "Volver a pedir".
- Carga rápida (pegar lista de WhatsApp / Excel).
- Compatibilidad de dispensers, generador de carteles y de etiquetas, calculadora de rendimiento.
- Ficha técnica imprimible por producto (`/ficha/[slug]`).
- 13 landings por rubro/intención, 151 páginas por zona, guías, novedades.
- Panel admin: productos, categorías, contenido, apariencia, cotizaciones, pedidos, analítica, usuarios/llaves, costos.
- Cotización de envío Andreani (`/api/envio/cotizar`) — inactiva hasta cargar credenciales.

## 3. Hallazgos

| # | Problema | Ubicación | Evidencia | Prioridad | Estado |
|---|---|---|---|---|---|
| A1 | Contadores arrancaban en 0 ("+0 años", "0+ productos") | `components/Fx.tsx` `CountUp` | Captura de la home sin scroll | Alta | Corregido |
| A2 | Ficha preseleccionaba 12 unidades | `PackSelector` (`Fx.tsx`) | `useState(Math.min(2, …))` | Alta | Corregido: arranca en 1, cantidad editable |
| A3 | Tarjetas del catálogo invisibles hasta que corre la animación | `.card.reveal` | `opacity:0` inicial | Alta | Corregido: tarjetas sin animación; `.reveal` visible sin JS y con movimiento reducido |
| A4 | Nombres inconsistentes (mayúsculas, "lts.", sin tildes, doble espacio) | Tabla `productos` | 23 nombres | Media | Corregido en la base (slugs sin cambios) |
| A5 | Filtros con atributos irrelevantes en todas las categorías y medidas sin unidad | `CatalogBrowser`, `lib/buscar.ts` | Medidas "20 x 36" sin cm desde descripciones | Media | Corregido: filtros por categoría y unidad obligatoria |
| A6 | Buscador no encontraba por SKU/marca/presentación | `lib/buscar.ts` | Campos no indexados | Media | Corregido (SKU exacto primero) |
| A7 | Pop-up promocional podía aparecer en checkout/pedido | `PromoPopup` | Solo excluía `/admin` | Alta | Corregido |
| A8 | Hero duplicado: video con H1 + primer banner del slider con el mismo título | `app/page.tsx` | Captura | Media | Corregido; hero más bajo (72vh) |
| A9 | Checkout sin razón social ni tipo de comprador | `Checkout.tsx`, RPC `crear_pedido` | — | Media | Corregido |
| A10 | Sin etapas comerciales (CRM) | `cotizaciones`, `pedidos` | Estados operativos solamente | Media | Corregido: 7 etapas, motivo de pérdida, seguimiento, tasa de cierre |
| A11 | Encabezados de seguridad incompletos | `next.config.ts` | Faltaban HSTS, Permissions-Policy, frame-ancestors | Media | Corregido |
| A12 | Permisos de tabla sobrantes para `anon` en facturas/admins | Postgres grants | RLS bloqueaba, pero sin segunda barrera | Media | Revocados |
| A13 | 0 productos con SKU, peso o medidas logísticas | `productos` | Consulta SQL | Alta | **Pendiente de datos** (carga en panel) |
| A14 | Sin precios públicos → no se puede declarar `Product` válido | Fichas | Google exige offers/review/rating | Alta | **Pendiente de lista de precios**; el código ya emite `Product`+`Offer` cuando hay precio |
| A15 | Sin GA4 / GTM / Meta Pixel / Clarity | `layout.tsx` | No hay etiquetas | Media | **Pendiente de IDs** |
| A16 | Etiquetas "Más vendido" cargadas a mano sin dato de ventas | `badge` en productos | — | Baja | Pendiente: validar con ventas reales |
| A17 | Calculadora de rendimiento con diluciones genéricas | `RendimientoCalc` | Ratios fijos 1:10/1:20/1:30 | Media | Pendiente: confirmar con etiqueta de cada producto |
| A18 | "Toalla Intercalada" genérica convive con 20x36 y 20x24 | Catálogo | Posible canibalización | Baja | Pendiente de decisión comercial |
| A19 | "Pack x 6 OFF" en Higiene: nombre poco claro | Catálogo | — | Baja | Pendiente de definir contenido real |
| A20 | Términos y condiciones sin revisión legal | `/terminos-y-condiciones` | Texto base | Media | Pendiente (abogado/contador) |

## 4. Seguridad (resumen)

- RLS activa en las 12 tablas públicas. Probado como `anon`: 0 filas visibles en `cotizaciones`, `pedidos`, `facturas`, `admins`, `ajustes`.
- Funciones públicas `crear_pedido` y `ver_pedido` son SECURITY DEFINER a propósito; validan todo del lado del servidor (precio nunca viene del cliente, ítems solo de productos visibles, límite de 5 pedidos/10 min por email, token UUID para ver el pedido).
- Admin solo con passkey; panel con `no-store`, `noindex`, `frame-ancestors 'none'`.
- No hay claves privadas en el cliente: Andreani se usa solo desde `/api/envio/cotizar` (servidor).
- Advertencia de Supabase "Leaked password protection" no aplica (no hay login por contraseña).

## 5. Datos estáticos vs reales

Real (Supabase): productos, categorías, pedidos, cotizaciones, eventos de analítica, testimonios.
Estático (JSON en repo): `tienda.json` (escalas, cupones, banners, popup), `guias.json`, `empresa.json`, zonas.
