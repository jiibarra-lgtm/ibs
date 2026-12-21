# Plan de implementación por fases

Regla general: cada cambio se verifica con `tsc`, build completo, comparación SEO contra producción (261 URLs: title, description, canonical, robots, H1, JSON-LD, og) y prueba visual en 320/390/768/1440 px antes de publicar.

## Fase 1 — Correcciones críticas · HECHO (21/12/2026)
- Contadores con cifra real desde el primer render.
- Cantidad inicial 1 + campo editable; unidad de venta visible.
- Contenido visible sin JavaScript y con movimiento reducido.
- Pop-ups fuera del flujo de compra.
- Encabezados de seguridad y revocación de permisos sobrantes.
- Normalización de 23 nombres de producto.

## Fase 2 — Diseño y experiencia · HECHO / EN CURSO
- Hecho: íconos SVG, megamenú, rubros en home, footer corporativo, home reordenada, hero sin duplicado y más bajo, filtros por categoría, estado de búsqueda en la URL, foco visible, "saltar al contenido".
- Pendiente: galería con zoom y varias fotos (falta material fotográfico), selector de variantes (requiere modelo de variantes, ver backlog B3).

## Fase 3 — Crecimiento comercial · PARCIAL
- Hecho: checkout con razón social y tipo de comprador, CRM con 7 etapas, motivo de pérdida, seguimiento y tasa de cierre; exportar pedidos y carrito a Excel; aviso en vivo de pedidos.
- Bloqueado por datos: motor de precios (lista de precios), Mercado Pago (credenciales), portal B2B con login de clientes (definir si se quiere).

## Fase 4 — Posicionamiento · MAYORMENTE HECHO EN ETAPAS ANTERIORES
- Sitemaps, llms.txt, landings por intención, zonas, FAQ, breadcrumbs, Organization/WebSite.
- Pendiente: `Product`/`Offer` (se activa solo al cargar precios), contenido técnico por producto (micronaje, gramaje) que requiere datos del fabricante.

## Fase 5 — Automatización · PARCIAL
- Hecho: Andreani (código listo), pedidos programados, realtime de pedidos.
- Pendiente: credenciales Andreani, mails transaccionales (Resend), Mercado Libre (conector requiere autorización).

## Fase 6 — Optimización final · PENDIENTE
- Lighthouse/PageSpeed reales sobre producción (no se publican cifras sin medirlas).
- GA4/GTM/Pixel cuando haya IDs.
- Pruebas E2E automatizadas en CI.
