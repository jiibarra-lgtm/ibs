# Changelog

## 21/12/2026 — Transformación 360°, ronda 1
- Contadores con cifras reales desde el primer render.
- Ficha: cantidad inicial 1, campo editable (− / +), unidad de venta visible.
- Tarjetas del catálogo sin animación; `.reveal` visible sin JS y con movimiento reducido.
- Filtros específicos por categoría; medidas solo con unidad; estado de búsqueda/orden en la URL.
- Buscador por SKU (coincidencia exacta primero), marca y presentación.
- Pop-up promocional bloqueado en checkout, pedido, carga rápida, carrito compartido, ficha técnica, favoritos y comparador.
- Hero: se quitó el banner duplicado y se redujo la altura.
- Checkout: tipo de comprador (empresa, institución, revendedor, particular) y razón social; se guardan en el pedido.
- CRM: 7 etapas en cotizaciones, motivo de pérdida, contacto, próximo seguimiento, filtros "Abiertas" y "Para seguir hoy", KPIs y tasa de cierre. Pedidos: seguimiento y motivo al cancelar.
- Carrito: descarga a Excel.
- Seguridad: HSTS, Permissions-Policy, COOP, CSP `frame-ancestors/base-uri/object-src/form-action`, sin `X-Powered-By`; revocados permisos de `anon` en facturas, factura_items y admins.
- Accesibilidad: "Saltar al contenido", foco visible, respeto de `prefers-reduced-motion`.
- Datos: 23 nombres de producto normalizados.
- Schema de producto: SKU y marca reales, disponibilidad según stock.
- Documentación: auditoría, plan, backlog, sistema de diseño, SEO, técnica, testing y este changelog.

## 20/12/2026
- Íconos SVG en lugar de emojis, home reordenada, pedidos en vivo con contador, buscador y exportación.
- Andreani, recompra, fichas técnicas, páginas de compra y legales, megamenú, rubros, embudo en analítica.

## Anteriores
- Etapa 2: checkout por pasos, pedidos numerados, presupuesto, panel de pedidos.
- Etapa 1: buscador inteligente, filtros, favoritos, comparador.
