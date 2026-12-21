# Documentación técnica

## Estructura
- `app/` rutas (App Router). Público, `admin/`, `api/envio/cotizar` (Andreani), `api/revalidar`.
- `components/` UI. Clave: `CartProvider` (carrito y descuentos), `Checkout`, `CatalogBrowser`, `Listas` (favoritos/comparar/buscador), `Fx` (selector de cantidad, contadores), `Icon`.
- `components/admin/` panel (`AdminApp`, `Secciones`: Cotizaciones, Pedidos, Analítica, Usuarios).
- `lib/` datos y reglas: `catalog.ts` (Supabase + respaldo JSON), `buscar.ts` (búsqueda y atributos), `pedidos.ts`, `andreani.ts`, `promos.ts`.

## Base de datos (Supabase)
| Tabla | Acceso público | Notas |
|---|---|---|
| productos, categorias | Lectura de visibles | Escritura solo admin |
| pedidos | Ninguno directo | Alta vía RPC `crear_pedido`, consulta vía `ver_pedido(token)` |
| cotizaciones | Insert | Lectura/edición solo admin. Etapas CRM, `motivo_perdida`, `seguimiento`, `contacto` |
| eventos | Insert | Analítica propia del embudo |
| facturas, factura_items, admins, ajustes | Ninguno | Permisos de `anon` revocados (21/12/2026) |

Realtime: `pedidos` publicado; el panel recibe altas en vivo (RLS aplica).

## Reglas de negocio en servidor
- El precio nunca viaja desde el navegador: `crear_pedido` toma nombre y SKU de la base y deja `precio_unit` en null hasta confirmar.
- Idempotencia por `idem`; límite de 5 pedidos por email cada 10 minutos.
- CUIT de 11 dígitos; zona y medio de pago de listas cerradas.

## Variables de entorno (Vercel)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, y para Andreani: `ANDREANI_USUARIO`, `ANDREANI_CLAVE`, `ANDREANI_CONTRATO`, `ANDREANI_CLIENTE`, opcional `ANDREANI_SUCURSAL_ORIGEN`, `ANDREANI_SANDBOX`.

## Despliegue
Push a `main` → Vercel compila y publica. Revisar estado en el panel de Vercel.
