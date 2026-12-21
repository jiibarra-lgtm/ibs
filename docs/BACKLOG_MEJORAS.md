# Backlog de mejoras

Formato: problema · solución · prioridad · impacto · complejidad · dependencias · criterio de aceptación · estado.

| ID | Problema | Solución | Prio | Impacto | Compl. | Depende de | Aceptación | Estado |
|---|---|---|---|---|---|---|---|---|
| B1 | No hay precios públicos | Importador CSV/Excel por SKU con revisión manual de coincidencias ambiguas; precio lista, mayorista, IVA, fecha e historial; cálculo de descuentos en servidor | Alta | Alto | Media | Lista de precios + SKUs | Precio igual en ficha, carrito, checkout y presupuesto; nunca se expone costo | Bloqueado (datos) |
| B2 | 0 productos con SKU/peso/medidas | Carga desde el panel (campos ya existen) | Alta | Alto | Baja | Dueño | 68/68 con SKU; peso y medidas en todos los enviables | Bloqueado (datos) |
| B3 | Sin variantes (bolsas por medida/color, toallas por medida) | Tabla `variantes` (producto padre, atributos, SKU); selector que impide combinaciones inexistentes; `ProductGroup` en schema | Media | Alto | Alta | B2 | No se puede cotizar una variante inexistente | Pendiente |
| B4 | Fichas sin datos técnicos verificables (micronaje, gramaje, plegado, cierre, termosellado) | Campos técnicos por categoría + carga de PDF del fabricante | Alta | Alto | Media | Documentación del fabricante | Ninguna afirmación técnica sin documento | Bloqueado (datos) |
| B5 | Bolsas de óbito: afirmaciones ANMAT/hermeticidad | Mostrar solo con documento adjunto | Alta | Legal | Baja | Documentos | Cada afirmación enlaza a su respaldo | Pendiente |
| B6 | Mercado Pago | Checkout Pro + webhook firmado + idempotencia | Media | Alto | Media | Credenciales MP | Pago sandbox aprobado/rechazado reflejado en el pedido | Bloqueado |
| B7 | Envío Andreani | Cargar variables en Vercel | Media | Medio | Baja | Credenciales | Cotización real por CP en checkout | Código listo |
| B8 | Envío gratis aplicado a productos voluminosos | Marca `excluye_envio_gratis` por producto y validación en servidor | Media | Rentabilidad | Baja | Definir lista de voluminosos (carros, contenedor 120 L) | Carrito y checkout no muestran envío gratis si hay excluidos | Pendiente (decisión) |
| B9 | Portal B2B con cuentas | Login por email (magic link), aprobación manual, precios por cliente, historial | Media | Alto | Alta | B1 | Cliente aprobado ve sus precios y pedidos | Pendiente (decisión) |
| B10 | Mails transaccionales | Resend: aviso al vendedor y confirmación al cliente | Media | Medio | Baja | Clave Resend | Mail recibido al crear pedido | Bloqueado |
| B11 | Analítica externa | GA4 + GTM + Meta Pixel + Clarity con consentimiento | Media | Medio | Baja | IDs | Eventos de embudo visibles en GA4 | Bloqueado |
| B12 | "Más vendido" sin respaldo | Calcular desde pedidos reales (últimos 90 días) | Baja | Confianza | Baja | Volumen de pedidos | Etiqueta automática | Pendiente |
| B13 | Calculadora de diluciones genérica | Usar dilución de la etiqueta de cada producto | Media | Seguridad | Baja | Etiquetas | Cada cálculo cita su etiqueta | Pendiente |
| B14 | Galería con zoom y varias fotos | Componente de galería con zoom y miniaturas | Media | Medio | Media | Fotos reales | ≥3 fotos en productos principales | Pendiente (fotos) |
| B15 | Carga rápida: importar archivo | Aceptar .csv/.xlsx/.txt (≤1 MB) y pedir confirmación en ambiguos | Media | Medio | Media | — | Archivo de 50 líneas interpretado | Pendiente |
| B16 | Mercado Libre | Sincronizar stock/precio por SKU | Baja | Medio | Alta | B1, B2, conector ML | Sin desfasajes de stock | Pendiente |
| B17 | Lighthouse en producción | Medir antes/después y documentar | Media | SEO | Baja | — | LCP ≤2,5 s, CLS ≤0,1 medidos | Pendiente |
| B18 | Tests automáticos | Playwright E2E en GitHub Actions | Media | Calidad | Media | — | CI verde en cada push | Pendiente |
| B19 | Recordatorios de reposición | Mail/WhatsApp a los N días del último pedido | Media | Recompra | Media | B10 | Envío automático configurable | Pendiente |
| B20 | Términos y condiciones | Revisión profesional | Media | Legal | Baja | Abogado | Texto validado | Pendiente |

## Oportunidades adicionales detectadas
- **Búsquedas sin resultado como guía de compras**: el ranking ya está en Analítica; revisarlo mensualmente para sumar productos.
- **Seguimiento comercial diario**: el filtro "Para seguir hoy" en Cotizaciones convierte el panel en agenda de ventas.
- **Unificar Cotizaciones y Pedidos en una sola vista de clientes** cuando haya volumen.
