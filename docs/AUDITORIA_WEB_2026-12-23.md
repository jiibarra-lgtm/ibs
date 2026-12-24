# Ibarra Insumos — Auditoría web integral

**Fecha:** 23/12/2026, de 23:10 a 00:30 (hora de Argentina)
**Sitio:** https://ibarrainsumos.com.ar/ (producción, commit `935ce6a` y luego `31b7f36`)

## Alcance y método

### Herramientas
- **Lectura del HTML servido por producción.** La hice con el fetch de Vercel e incluye encabezados, title, meta, H1–H2, JSON-LD y texto renderizado en el servidor.
- **Navegador Chromium (Playwright) sobre una compilación local del mismo commit**, en 360×740, 390×844, 768×1024 y 1440×900. Saqué capturas y midiendo posiciones, objetivos táctiles y elementos fijos.
- **Pruebas unitarias del intérprete de Carga rápida** (`lib/matcher.ts`), corridas contra los 68 productos reales de la base.
- **Consultas de solo lectura a Supabase**: productos, compatibilidades y presentación.
- **Búsqueda web pública** y documentación oficial de Google.

### Limitaciones
- El navegador de esta sesión no tiene salida a ibarrainsumos.com.ar. Lo visual lo medí sobre la compilación local del mismo código.
- La compilación local usa el catálogo de respaldo (32 productos) en lugar de los 68 de la base. La plantilla es la misma y los datos de producto los contrasté con producción y con la base.
- Sin acceso a Search Console, GA4, Google Ads, Perfil de Empresa de Google, PageSpeed de campo ni motores de IA. Todo eso queda marcado **pendiente de acceso**.

### Cobertura
| Concepto | Cantidad |
|---|---|
| URLs descubiertas en sitemaps | 301 (sitemap.xml + sitemap-seo.xml) |
| Comparación SEO automática (title, description, canonical, robots, H1, JSON-LD, og) | 301 |
| Abiertas en producción y leídas a mano | 13 (inicio; 2 fichas de toallas; bolsas de óbito; envíos; comodato; 4 páginas de zona; robots; sitemap-seo; 404) |
| Rutas renderizadas en navegador × 4 anchos | inicio, ficha, categoría, carga rápida, checkout, catálogo |

**Sin revisión manual (agrupadas por patrón):**
- Las 147 páginas de zona no muestreadas (`/zonas/{intención}-en-{barrio}`).
- Las 13 guías y novedades.
- 64 fichas de producto: comparten plantilla con las revisadas.

**Etiquetas usadas:** **[C]** comprobado · **[H]** hipótesis a probar · **[P]** pendiente de acceso.

---

## 1. Los cinco cambios que haría primero

1. **UV-01 · Definir la unidad de venta en cada producto y llevarla hasta WhatsApp.** [C]
   - Hoy la ficha dice "Cantidad · unidades" y "Llevando 12", pero las preguntas frecuentes dicen que el papel "se vende por caja o bulto".
   - El mensaje de WhatsApp sale como "12 x Toalla Intercalada".
   - Los 68 productos tienen `presentacion` vacía.
   - Un comprador no puede distinguir 12 cajas de 12 toallas. Es la ambigüedad que más cotizaciones malas genera.
2. **QO-01 y QO-02 · Corregir la Carga rápida.** [C]
   - Con datos reales, "toallas intercaladas 20x36" se interpreta como 36 unidades y "bolsas 80x110" como 110.
   - Los renglones dudosos se agregan con la primera sugerencia sin confirmación: "3 paquetes de bolsas 80x110" termina como "Bolsa Negra Consorcio", con un color que el cliente no pidió.
   - La unidad escrita (cajas, paquetes) se descarta.
3. **CL-01 · Sacar o respaldar las afirmaciones regulatorias de las bolsas de óbito.** [C]
   - Las 7 fichas dicen "Aprobada por ANMAT", "hermeticidad total" y "contención total de fluidos".
   - El sitio especializado bolsasmortuoriasibarra.com.ar no menciona ANMAT ni publica medidas.
   - Es un riesgo legal y de confianza ante compradores hospitalarios que piden documentación.
4. **POP-01 · Sacar el pop-up de las fichas y categorías.** [C]
   - A los 3,5 s aparece un cartel a pantalla completa ("Cierre de año 8% OFF") en la ficha a la que entra quien viene de Google, en los cuatro anchos probados.
   - Tapa el selector de cantidad y el botón principal.
5. **HM-01 y ENV-01 · Rehacer el primer pantallazo del celular y unificar la promesa de envío.** [C]
   - En 390 px el H1 empieza en y=594 y "Ver catálogo" queda fuera de la pantalla.
   - La franja superior y las 151 páginas de zona prometen "envío gratis desde $150.000" sin la condición "CABA y GBA, pedidos elegibles" que sí figura en /envios-y-entregas.

**Lo que conservaría:**
- La arquitectura de URLs. Ninguna devuelve error; el 404 responde 404 real; canonicals correctos en todas.
- Reparto propio con plazo claro.
- Factura A y B.
- Comodato.
- El checkout con número de pedido y presupuesto imprimible.
- El buscador con sinónimos.
- Las guías.
- La identidad verde y dorada.
- Que el precio nunca viaje desde el navegador: `crear_pedido` lo deja en null.

**Mayor riesgo de pérdida de consultas:**
- Que la ficha a la que entra la gente desde Google se cubra con un pop-up y no explique qué se está cotizando (POP-01 + UV-01).
- En segundo lugar, que un cambio masivo en las páginas de zona sin datos de Search Console tire páginas que hoy sí traen visitas. ZON-01 se resuelve solo con datos.

**Decisión previa obligatoria — DEC-01 · Colores.** El encargo pide azul marino y naranja. La identidad publicada, el logo y una instrucción tuya anterior son verde `#1a4a44`, dorado `#b08a3a` y crema `#f6f2ea`. Hasta que confirmes otra cosa, todas las especificaciones mantienen verde y dorado. Cambiar a azul y naranja implicaría rehacer el logo y todas las piezas.

---

## 2. Fichas por causa raíz

Columnas: prioridad · URL o patrón · dispositivo · evidencia · impacto · solución · esfuerzo · dependencia · responsable · indicador · prueba de aceptación.

### P0 — bloqueos comprobados

**UV-01 · Unidad de venta indefinida** [C]
- **URL / dispositivo:** las 68 fichas `/producto/*`, el carrito, el checkout y el mensaje de WhatsApp. Todos los dispositivos.
- **Evidencia:**
  - En /producto/toallas-intercaladas-blancas-20x36 se lee "Cantidad · unidades", "Llevando 12 −10%" y "Agregar 1 unidad".
  - La pregunta frecuente de esa misma ficha dice "todos los papeles se venden en presentación mayorista por caja o bulto".
  - La base tiene `presentacion` en null en los 68 productos.
  - `CartProvider.enviar()` arma el mensaje como "• 12 x Toalla Intercalada".
- **Impacto:** cotizaciones equivocadas, ida y vuelta por WhatsApp y tramos de descuento que no se entienden.
- **Solución:**
  - Campo obligatorio "unidad de venta" (unidad, paquete, caja, bulto o bidón) y "contenido por unidad de venta", por ejemplo "caja x 10 paquetes x 150 hojas".
  - Mostrarlos en tarjeta, ficha, selector, carrito, presupuesto y WhatsApp.
  - Los tramos se rotulan en esa unidad: "6 cajas".
- **Esfuerzo:** medio. **Dependencia:** que el dueño cargue el contenido real de cada presentación. **Responsable:** desarrollo + dueño.
- **Indicador:** % de productos con unidad cargada; consultas que preguntan "¿por caja o por unidad?".
- **Aceptación:** en la ficha 20x36 se lee "Se vende por caja"; al elegir 12, el botón dice "Agregar 12 cajas" y el WhatsApp dice "12 cajas x Toallas Intercaladas Blancas 20x36 cm". Si falta la unidad, el producto no puede marcarse como visible.

**QO-01 · La medida se toma como cantidad en Carga rápida** [C]
- **URL / dispositivo:** /carga-rapida, función `parseLinea` en `lib/matcher.ts`. Todos los dispositivos.
- **Evidencia (prueba reproducible contra los 68 productos):**

  | Texto pegado | Cantidad que toma hoy |
  |---|---|
  | "toallas intercaladas 20x36" | 36 |
  | "bolsas 80x110" | 110 |
  | "bolsas 80 × 110" | 110 |
  | "12 cajas de toallas intercaladas blancas 20x36" | 12 (correcto) |
  | "toallas x 12" | 12 (correcto) |

- **Impacto:** pedidos con cantidades absurdas, que se mandan sin que nadie lo note.
- **Solución:** detectar primero patrones de medida (`\d+([.,]\d+)?\s*[x×]\s*\d+([.,]\d+)?\s*(cm|m|mm)?`), sacarlos del texto y recién después buscar la cantidad. Si no hay número de cantidad, dejar la cantidad vacía para que el cliente la complete; no poner 1.
- **Esfuerzo:** bajo. **Dependencia:** ninguna. **Responsable:** desarrollo.
- **Aceptación:** la tabla de casos del prompt maestro (ID QO-01) pasa completa en una prueba automatizada.

**QO-02 · Coincidencias dudosas agregadas en silencio y unidad descartada** [C]
- **URL:** /carga-rapida, `QuickOrder.agregar()`.
- **Evidencia:**
  - "3 paquetes de bolsas 80x110" coincide con "Bolsa Negra Consorcio" con puntaje 0,62 ("duda") y se agrega igual.
  - "2 dispensers de toallas" se agrega como "Dispenser de Toallas Elite", también en "duda".
  - "cajas" y "paquetes" se descartan porque están en la lista de palabras ignoradas.
- **Impacto:** el cliente recibe un producto o un color que no pidió.
- **Solución:**
  - El botón "Agregar al pedido" queda bloqueado mientras haya renglones en "duda" sin confirmar.
  - Cada duda muestra 2 a 4 opciones con foto; el renglón inexistente queda como "a consultar" con el texto original.
  - Guardar la unidad escrita y mostrarla.
- **Esfuerzo:** bajo-medio. **Responsable:** desarrollo.
- **Aceptación:** con las 4 líneas del caso B no se puede agregar nada hasta confirmar las bolsas y el dispenser; "producto inexistente XYZ" llega al WhatsApp como "1 producto inexistente XYZ (a consultar)".

**CL-01 · Afirmaciones regulatorias sin respaldo (bolsas de óbito)** [C]
- **URL:** /productos/bolsas-de-obito y sus 7 fichas.
- **Evidencia:**
  - Las descripciones dicen "Aprobada por ANMAT", "garantiza hermeticidad total" y "contención total de fluidos biológicos".
  - bolsasmortuoriasibarra.com.ar no publica medidas, espesor ni ANMAT.
- **Impacto:** riesgo legal y descalificación en compras institucionales si no hay documento.
- **Solución:**
  - Quitar "Aprobada por ANMAT", "total" y "garantiza" hasta tener el documento.
  - Publicar solo medidas, material, espesor declarado por el fabricante, color, cierre y presentación.
  - Si el documento existe, enlazarlo en la ficha.
- **Esfuerzo:** bajo. **Dependencia:** que el dueño confirme si existe el documento. **Responsable:** dueño + desarrollo.
- **Aceptación:** ninguna ficha contiene "ANMAT" sin un enlace a un PDF accesible; los datos coinciden entre los dos dominios.

### P1 — alto impacto

**POP-01 · Pop-up a pantalla completa en fichas y categorías** [C]
- **Evidencia:** aparece a los 3,5 s en `/`, `/producto/*` y `/productos/*`, en 360, 390, 768 y 1440 px. La captura en 390 px muestra que tapa el selector de cantidad.
- **Solución:**
  - Mostrarlo solo en la home, después de 20 s o del 50% de scroll, una vez cada 7 días, y nunca a quien llega por un anuncio o buscando un producto.
  - En fichas y categorías, reemplazarlo por una franja que no tape.
- **Aceptación:** en /producto/toallas-intercaladas-blancas-20x36 no aparece ninguna capa encima del contenido en 60 s.

**HM-01 · Primer pantallazo del celular y largo excesivo** [C]
- **Evidencia:**
  - En 390 px el H1 está en y=594–695 y no hay ningún botón de acción visible.
  - Encima del contenido hay 3 franjas: anuncios, encabezado y evento.
  - La home mide 29.142 px de alto (unas 35 pantallas) y tiene 18 bloques H2.
- **Solución:**
  - Primer pantallazo nuevo (sección 3 del prompt).
  - Una sola franja superior.
  - Video debajo del H1 o con imagen fija en el celular.
  - Fusionar o retirar 7 bloques.
- **Aceptación:** en 390×844 se ven H1, subtítulo, botón "Ver catálogo" y botón de WhatsApp sin desplazarse; la home mide ≤ 14.000 px en 390.

**ENV-01 · Promesa de envío inconsistente** [C]
- **Evidencia:**
  - La franja dice "Envío gratis en compras desde $150.000".
  - El hero dice "Envío gratis desde $150.000".
  - Las páginas de zona dicen "envío gratis en compras desde $150.000".
  - /envios-y-entregas agrega "en CABA y GBA para pedidos elegibles; voluminosos pueden tener costo".
- **Solución:** un único texto y una única fuente de verdad (`tienda.json` → `envioGratis`). Texto exacto en el prompt (ENV-01).
- **Aceptación:** grep de "envío gratis" en el HTML de inicio, ficha, zona, carrito y checkout devuelve el mismo texto con la condición.

**CMP-01 · Compatibilidad dispenser ↔ recarga no estructurada** [C]
- **Evidencia:**
  - `compatibles` está vacío en los 9 dispensers y los 9 papeles.
  - La 20x36 dice "compatible con dispenser extendido", que no existe en el catálogo.
  - /compatibilidad agrupa por tipo, no por modelo.
- **Solución:**
  - Cargar la relación por modelo cuando haya datos verificados.
  - Mientras tanto, mostrar "Confirmanos el modelo de tu dispenser" con botón "Enviar foto por WhatsApp".
- **Dependencia:** medidas internas de cada dispenser y de cada toalla (dueño).
- **Aceptación:** cada dispenser muestra sus recargas y cada recarga sus dispensers, o el aviso de consulta. Nunca una compatibilidad sin dato.

**CAN-01 · Ficha genérica "Toalla Intercalada" vs. variantes 20x36 y 20x24** [C presencia · H canibalización]
- **Evidencia:** las tres comparten preguntas frecuentes y estructura. La genérica no tiene medida ni color.
- **Solución:** condicional según Search Console (ver prompt). Por defecto, no borrar: convertir la genérica en página "elegí tu medida" que enlace a las variantes.

**ZON-01 · 151 páginas barrio × intención** [C similitud · H impacto · P datos]
- **Evidencia:**
  - Similitud de 5-gramas en el contenido principal, sin encabezado ni pie:

    | Par comparado | Similitud |
    |---|---|
    | Constitución "por mayor" vs Flores "por mayor" | 0,40 |
    | Constitución "por mayor" vs "distribuidora" | 0,34 |
    | Constitución "distribuidora" vs "clínicas" | 0,47 |

  - Cada barrio tiene "por mayor" y "distribuidora" para la misma intención.
- **Riesgo:** la política de Google sobre páginas puerta menciona páginas por ciudad o región que canalizan a una sola página. No hay evidencia de penalización.
- **Solución:** congelar la creación de páginas; enriquecer las que tienen impresiones; consolidar con 301 solo las que tengan cero impresiones en 90 días (regla en el prompt).

**CLM-01 · Afirmaciones comerciales sin respaldo** [C presencia · P veracidad]
- **Frases:**
  - "Más elegido" en el tramo de 12.
  - "Stock permanente".
  - "Si no cumplimos el plazo de entrega, lo resolvemos en el día".
  - "Financiación a 30, 60 y 90 días".
  - "Proveedor de hospitales y del GCBA".
- **Solución:** sacar "Más elegido" (no hay dato de ventas). Las demás, mantener solo si el dueño las confirma por escrito.

**MED-01 · Medición** [C]
- **Evidencia:** no hay GA4, Tag Manager ni Meta Pixel en el HTML. El clic de WhatsApp no lleva referencia, así que la fila de `cotizaciones` no se puede unir al chat.
- **Solución:** referencia corta no identificatoria (`C-` + 5 caracteres) en el mensaje y en la base; eventos definidos en el prompt.

**A11Y-01 · Contraste del dorado** [C por cálculo]

| Combinación | Contraste | Resultado |
|---|---|---|
| `#b08a3a` sobre `#f6f2ea` | 2,85:1 | falla para texto |
| Blanco sobre `#b08a3a` | 3,21:1 | falla para texto normal |
| `#b08a3a` sobre `#1a4a44` | 3,11:1 | solo apto para texto grande |

- **Solución:** token nuevo `--gold-text: #7d5f1f` (5,33:1 sobre crema); botón dorado con texto `#17221f` (4,58:1).

### P2 — mejoras

- **TAP-01 · Objetivos táctiles chicos.** Migas de pan, chips de categoría y "Ver ofertas" miden menos de 24 px de alto (6 a 56 por pantalla según la ruta). [C] Llevarlos a ≥ 24 px de alto con separación de 8 px.
- **RED-01 · Doble salto de redirección.** `www.ibarrainsumos.com.ar/productos/` responde 308 a `https://ibarrainsumos.com.ar/productos/` y después a `/productos`. [C primer salto] Resolverlo en un solo salto desde Vercel (dominio www → apex sin barra final).
- **PRC-01 · Descuentos y cupones solo en el navegador.** Los cupones son visibles en el JSON público y la acumulación cupón + tramo está decidida en el código (el cupón se suma como "adicional"). [C] Decisión comercial pendiente (DEC-02) y validación en el servidor cuando haya precios.
- **BOL-01 · Dos dominios para la misma línea.** bolsasmortuoriasibarra.com.ar no enlaza a Ibarra, no publica datos de empresa y compite por "bolsas mortuorias" mientras ibarrainsumos usa "bolsas de óbito (mortuorias)". [H] Definir roles (sección 4 del prompt). Sin cambios automáticos en ese dominio.

### P3 — experimentos

- **EXP-01** Botón fijo "Cotizar" en fichas móviles contra el actual.
- **EXP-02** Primer pantallazo con la foto del producto estrella contra la foto de la planta.
- **EXP-03** Con poco tráfico: prueba antes/después de 4 semanas por plantilla en lugar de A/B.

### Pendientes de acceso [P]

| ID | Qué falta | Qué lo resuelve |
|---|---|---|
| PERF-01 | Core Web Vitals | Informe de PageSpeed (campo + laboratorio) de `/`, una ficha, una categoría y /carga-rapida en celular |
| GBP-01 | Perfil de Empresa de Google | Captura del perfil: categorías, horario, si atiende al público, reseñas |
| GSC-01 | Rendimiento orgánico | Exportación de Search Console de 16 meses por página y consulta |
| ADS-01 | Campañas | Informe de términos de búsqueda de 90 días, si hay campañas |
| AI-01 | Visibilidad en asistentes | Protocolo de 12 consultas (sección 6 del prompt) |

---

## 3. Casos de compra

| Caso | Resultado | Fricción principal | ID |
|---|---|---|---|
| **A.** Oficina entra desde Google a la ficha 20x36 | La cantidad arranca en 1 y es editable (corregido el 21/12). La unidad no se entiende. A los 3,5 s el pop-up tapa todo. Producto y cantidad llegan al WhatsApp, sin unidad. | UV-01, POP-01 | [C] |
| **B.** Consorcio pega una lista de Excel | 12 cajas OK. "bolsas 80x110" sin cantidad se toma como 110. Las dudas se agregan sin confirmar. El inexistente queda "a consultar". | QO-01, QO-02 | [C] |
| **C.** Empresa pide dispensers en comodato | La página explica el comodato. No se puede elegir el equipo ni ver la recarga exacta por modelo. | CMP-01 | [C] |
| **D.** Tramos 5/6, 11/12, 23/24 y mezcla 3+3 | Según el código: el tramo es por producto (5 → 0%, 6 → 5%, 11 → 5%, 12 → 10%, 23 → 10%, 24 → 15%); 3 de A + 3 de B no suman tramo. Gana la oferta del mes si es mayor. El cupón se suma como "adicional". Sin precios no hay total. | PRC-01, DEC-02 | [C código · sin prueba de interfaz] |
| **E.** Envío común, voluminoso y mixto | El umbral de $150.000 no se puede evaluar porque no hay precios. Los mensajes difieren entre portada y /envios. Fuera de zona: Andreani sin credenciales, queda "a cotizar". | ENV-01 | [C] |
| **F.** Clínica busca bolsa de óbito de una medida | Las medidas están en la descripción, pero no en un selector. Las afirmaciones de ANMAT no tienen respaldo y el otro dominio no publica medidas. | CL-01, BOL-01 | [C] |
| **G.** Recompra desde el teléfono | El carrito persiste en el navegador. "Mis pedidos" y "Volver a pedir" existen. El checkout indica "precio pendiente de confirmación". No probé sin conexión ni con doble toque. | — | [C parcial · P prueba manual] |

---

## 4. SEO, local, GEO y competencia

### SEO técnico
- HTTPS y HSTS correctos.
- La página inexistente devuelve 404.
- 301 URLs con canonical propio.
- robots.txt solo bloquea /admin.
- Datos estructurados:
  - Fichas: ItemPage, BreadcrumbList y FAQPage.
  - Categorías: CollectionPage.
  - Global: WholesaleStore/Organization y WebSite.
- Product no se emite porque no hay precio. Es correcto: según la documentación de Google, los fragmentos de producto aplican a páginas sin compra directa, pero necesitan una oferta, reseña o valoración, y no hay ninguna verificable.

### Intenciones
- "bolsas de óbito" vs "bolsas mortuorias": el H1 actual las une ("Bolsas de óbito (mortuorias)"). Conservarlo.
- "limpieza" vs "limpieza institucional": son dos categorías con 8 productos cada una. **[H]** Hay riesgo de solapamiento; validar con Search Console.

### Local
- Sin acceso al Perfil de Empresa de Google.
- El sitio dice "reparto propio desde la planta de Parque Avellaneda". No dice si atiende al público: no hay que darlo por hecho en el perfil.

### Competencia
El relevamiento previo está en `docs/seo/07-competidores.md`. Las búsquedas de hoy ("toallas intercaladas por mayor CABA", "bolsas mortuorias por mayor Buenos Aires", "distribuidora de productos de limpieza institucional CABA") mostraron sobre todo marketplaces y directorios: Mercado Libre (Abastecedora del Sur, Dilpex, 3F Digital), Megatone, Easy (dispensers Tork) y cosmos.com.mx. Casi no aparecieron webs de distribuidores argentinos con fichas propias.

**[H]** Hay espacio para fichas con unidad, medida y compatibilidad bien resueltas, que los marketplaces no ofrecen para compras institucionales.

---

## 5. Plan

| Plazo | Código | Contenido / configuración | Marketing / ventas | Decisión comercial |
|---|---|---|---|---|
| Semana 1 | QO-01, QO-02, POP-01, ENV-01 (texto único), CL-01 (quitar frases), A11Y-01 | Cargar unidad de venta de los 20 productos más pedidos | — | DEC-01 colores, DEC-02 acumulación de promociones, CL-01 documentos |
| Día 30 | UV-01 completo, HM-01, MED-01 (referencia + eventos), CMP-01 (estructura) | Unidad de los 68; compatibilidades verificadas | GA4 + Search Console + Perfil de Empresa | CLM-01: confirmar frases |
| Día 60 | CAN-01 y ZON-01 según datos, TAP-01, RED-01 | Enriquecer las 20 zonas con impresiones; actualizar 5 guías | Campañas de búsqueda A y B (sección 6 del prompt) | Presupuesto |
| Día 90 | Mejoras derivadas de datos | Plan editorial | Conversiones offline desde planilla comercial | Ampliar o pausar campañas |

---

## 6. Fuentes consultadas

| Fuente | Consulta | Qué verifiqué |
|---|---|---|
| ibarrainsumos.com.ar | 23–24/12/2026 | HTML, encabezados, JSON-LD, textos y sitemaps de las URLs listadas |
| bolsasmortuoriasibarra.com.ar | 23/12/2026 | Productos, ausencia de medidas y de ANMAT, WhatsApp, falta de enlaces a Ibarra |
| [Google: datos estructurados de producto](https://developers.google.com/search/docs/appearance/structured-data/product) | 23/12/2026 | Fragmentos de producto vs. fichas de comerciante; decisión de no emitir Product sin oferta |
| [Google: políticas de spam (páginas puerta)](https://developers.google.com/search/docs/essentials/spam-policies) | 23/12/2026 | Definición y ejemplo de páginas por ciudad o región (ZON-01) |
| Supabase (solo lectura) | 23/12/2026 | `presentacion` vacía, `compatibles` vacío, badges |
| Búsquedas públicas | 23/12/2026 | Competencia y tipo de resultado |

**No consulté en esta pasada:** guía de IA de Google, documentación de rastreadores de OpenAI, Merchant Center, eventos de GA4, conversiones offline y web.dev. Están en el prompt como verificación obligatoria antes de implementar MED-01 y SEM.

**Ya corregido durante esta auditoría (commit `31b7f36`):** emojis en 17 H1 (categorías y herramientas), en la ficha y en la franja superior; las copias de las bandas animadas ahora están ocultas para lectores de pantalla.
