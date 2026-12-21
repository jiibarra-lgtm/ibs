# Reporte de testing — 21/12/2026

| Prueba | Método | Resultado |
|---|---|---|
| Tipos | `tsc --noEmit` | OK |
| Build | `next build` (279 páginas) | OK |
| SEO sin regresiones | Script de comparación contra la versión en producción, 261 URLs + sitemaps + robots + llms | 0 diferencias |
| Desplazamiento horizontal | Playwright en 320, 390, 768 y 1440 px sobre home, catálogo, categoría, ficha, checkout y carga rápida | Sin desborde |
| Errores de consola (page errors) | Playwright, mismas páginas | 0 |
| Contadores | Lectura del bloque de cifras en la home | Sin "0" inicial |
| Cantidad por defecto en ficha | Valor del campo al cargar | 1 |
| Contenido sin JavaScript | Navegador con JS desactivado en `/productos` | Tarjetas visibles (opacidad 1) |
| RLS | Consultas como rol `anon` a cotizaciones, facturas, admins, ajustes, pedidos | 0 filas |
| Idempotencia de pedidos | RPC con la misma clave dos veces (etapa anterior) | Mismo número |
| Ítems inválidos | RPC con slug inexistente (etapa anterior) | Descartado |

## No probado (y por qué)
- Pagos: Mercado Pago no está configurado.
- Cotización Andreani real: faltan credenciales.
- Lighthouse en producción: pendiente de medición real; no se publican puntajes estimados.
- No se generaron pedidos ni comunicaciones reales durante esta ronda.
