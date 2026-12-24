# Changelog

## 24/12/2026 — Semana 1 de la auditoría
- QO-01/QO-02 Carga rápida: la medida (20x36, 80×110) ya no se toma como cantidad; sin cantidad queda vacío; las dudas exigen elegir; se guarda la unidad escrita; copiar lista y CSV; archivos .txt/.csv/.tsv ≤200 KB. 20/20 casos de prueba.
- UV-01 Unidad de venta: columna `unidad_venta` + `presentacion`; cargadas toallas intercaladas (caja x 1.500 = 10 paquetes x 150), bidones y envases de químicos, cajas de guantes y bulto de papel x 48. Selector, botón, carrito, Excel y WhatsApp dicen "cajas", "bidones", etc. Panel: campo obligatorio visible y aviso "Sin unidad de venta".
- POP-01 Pop-up solo en la home, a los 20 s o 50% de scroll, una vez cada 7 días, nunca con anuncio o carrito armado.
- ENV-01 Texto único de envío gratis con "CABA y GBA en pedidos elegibles" (franja, hero, zonas, carrito, llms). Columna `excluye_envio_gratis` en el panel.
- A11Y-01 `--gold-text #7d5f1f` y `--gold-on-teal #d9b66a`; botón dorado con texto oscuro.
- CLM-01 Se quitó "Más elegido". Las demás frases las confirmó el dueño.
- CL-01 Bolsas de óbito: aviso de documentación (certificado ANMAT y ficha técnica con la cotización).
- CMP-01 Se quitó "compatible con dispenser extendido"; bloque "Mandanos una foto de tu dispenser" en dispensers y papeles.
- MED-01 Referencia C-XXXXX al final del WhatsApp y en `cotizaciones.ref`; UTM/gclid de la sesión en `origen_utm`; búsqueda por referencia en el panel.
- HM-01 Celular: H1, bajada y dos botones ("Ver catálogo", "Cotizar por WhatsApp") en el primer pantallazo; video debajo; franja de anuncios oculta si hay evento. Calculadora de diluciones genéricas retirada de la home.
- TAP-01 Áreas táctiles mínimas en migas, chips y menú.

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
