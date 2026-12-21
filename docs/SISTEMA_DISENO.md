# Sistema de diseño

## Color (identidad, no se modifica)
| Token | Uso | Valor |
|---|---|---|
| `--teal` | Marca, botones primarios, encabezados | #1a4a44 |
| `--gold` | Acentos, destacados, foco visible | #b08a3a |
| `--cream` | Fondos suaves, tarjetas secundarias | crema |
| `--ink` / `--muted` | Texto principal / secundario | — |
| `--line` | Bordes | — |

Las plantillas de Apariencia (panel) solo cambian tipografía, radio de esquinas y tono de fondo.

## Tipografía
`--font-head` para títulos y `--font-body` para texto (definidas en `app/fonts.ts`). Cuerpo ≥16 px en móvil.

## Iconografía
`components/Icon.tsx`: íconos SVG de trazo (2 px, estilo Lucide), sin emojis en navegación, botones ni tarjetas. Uso: `<Ico n="truck" s={16} />`. Funciona en componentes de servidor y cliente.

## Componentes
- Botones: `.btn` + `.btn-primary | .btn-gold | .btn-outline | .btn-ghost | .btn-wa`, tamaños `.btn-sm | .btn-lg`, `.btn-block`.
- Tarjeta de producto: `.card` (sin animación de entrada: el contenido comercial nunca depende de una animación).
- Selector de cantidad: `.qty-box` (− / campo / +), 44 px de alto táctil.
- Megamenú: `.mega-pop` (escritorio), menú lateral en móvil.
- Rubros: `.rubros` / `.rubro` con ícono.
- Admin: `.ad-*`, KPIs CRM `.ad-crm-kpis`, filas `.ad-crm-row`.

## Movimiento
- `.reveal` solo se oculta si hay JavaScript (`html.js`), y nunca con `prefers-reduced-motion`.
- Con movimiento reducido se detienen carruseles, bandas y transiciones.

## Accesibilidad
- Enlace "Saltar al contenido" (`.skip-link`) → `<main id="contenido">`.
- Foco visible dorado de 3 px en todos los elementos.
- Áreas táctiles ≥44 px en controles de cantidad y menú.
