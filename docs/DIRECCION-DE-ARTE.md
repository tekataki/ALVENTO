# Dirección de arte y movimiento

## Dirección visual

Negro para abrir y cerrar; blanco para comprar; la foto manda. La v2 suma una superficie cálida
(arena, la luz del atardecer de la campaña) y más movimiento, sin cambiar la paleta.

| Registro | Fuente (OFL, con acentos) | Uso |
| --- | --- | --- |
| Titulares, wordmark e interfaz | **Archivo** (variable) | Wordmark en trazos (ExtraBold, espaciado óptico por par en `scripts/build-wordmark.mjs`), titulares grandes en mayúsculas, tallas, botones. |
| Línea de campaña | **Instrument Serif Italic** | «El viento» del eslogan, palabras de acento («movimiento», «gritar.») y la firma. |
| Datos | **IBM Plex Mono** | Contador, códigos de drop, SKU y el ticket. |

Color: `#050505` (apertura, manifiesto, contacto y cierre), `#FFFFFF` (compra), `#111111` (texto),
`#5F5F5F` (secundario, 6.4:1), `#A3A3A3` (secundario sobre negro, 8:1), arena `#F2EDE7`
(construcción, registro, carrito del pie; `#5F5F5F` sobre arena: 5.4:1), `#E7E7E7` (divisiones) y
`#8A8A8A` para bordes de controles. Las fotos conservan el color real de las prendas.

Forma: tarjetas y fotos con esquinas redondeadas (`--radius-card`, 16–24 px), bloques grandes con
`--radius-xl`, botones en píldora de 44–56 px, chips sobre foto (`.chip`). Iconos de trazo 1.6
(`src/components/ui/icons.tsx`): bolsa, WhatsApp, ticket, cupón, sol/frío (algodón), cubo
(poliéster), viento.

## Lo que se tomó de la tienda anterior de ALVENTO

Inspiración, no rediseño: el texto sobre la foto del hero («El viento / MARCA EL CAMINO.») que se
reduce al bajar, la cinta en movimiento («ALVENTO · PRESENCIA EN MOVIMIENTO · DROP 001…»), el
manifiesto («El viento no pide permiso.»), «Hecho con intención» con cuatro pilares, «Nada que
gritar.», las fotos redondeadas con chips y el contacto por WhatsApp con redes.

## Recorrido de la portada

Intro → hero con texto sobre la foto → cinta → prendas (filtros, para ella / para él) → manifiesto →
construcción 80/20 → historia del drop (DROP 001 y adelanto del siguiente) → shop the look (puntos
sobre la foto) → detalle → registro con 15 % → contacto → carrito → pie. Cada bloque responde una
pregunta de quien compra: qué es, cómo se siente, de qué está hecho, cómo se lleva y cómo lo pido.

## Movimiento

Todo con GSAP (`src/lib/motion.ts`: ScrollTrigger, Flip, SplitText, CustomEase; DrawSVG en el hero;
MorphSVG y MotionPath solo en la intro) y siempre dentro de `gsap.matchMedia` con
`prefers-reduced-motion: no-preference`. Sin JavaScript o con movimiento reducido, todo el contenido
se ve completo.

### 1. La apertura (`src/components/intro/`), ~4.15 s

| Tiempo | Qué pasa |
| --- | --- |
| 0.00–0.90 s | Negro y wordmark blanco centrado (trazo SVG, legible desde el primer cuadro); se asienta despacio (escala 1.06 → 1 y enfoque). |
| 0.70–2.00 s | Ráfaga: una máscara SVG orgánica nace del centro y revela la capa blanca con el wordmark negro alineado; dos trazos viajan en el frente. |
| 1.20–2.75 s | La hoja sale del frente de la onda, planea con un segundo aleteo (MorphSVG) y frena cerca del rincón. |
| 1.95–3.05 s | **El eslogan** «El viento marca el camino.» llega letra por letra bajo el wordmark negro. |
| 3.40–4.15 s | La capa se retira hacia arriba con wordmark y eslogan; entra la campaña. |

Seguridad: script de arranque en `<head>`, salto con botón y Escape incluso antes de hidratar,
guarda interna de 6.5 s, salida automática del arranque a los 7 s si el JS no toma el control,
sesión marcada (volver atrás no la repite). Con movimiento reducido: fundido de ~1.25 s con el
eslogan fijo.

### 2. Hero y viento al bajar

El texto vive en el HTML del servidor. Tras la intro: la foto hace zoom-out, «El viento» llega con
desenfoque y «MARCA EL CAMINO.» sube por palabras. Al bajar (scrub): el eslogan se reduce a 0.6 y se
desvanece, la foto hace parallax y cuatro trazos de viento (DrawSVG) cruzan la pantalla.

### 3. Comprar

- **Botones**: barrido de viento en hover (relleno con borde curvo que sube y se aplana), texto que
  rueda (`RollLabel`), flecha que avanza y CTAs magnéticos (`data-magnetic`, `MagneticLayer`).
- **Tarjetas**: segunda foto con zoom suave, tallas rápidas en hover (escritorio) y «+» en táctil.
- **Agregar**: la foto vuela en arco hasta la bolsa (`src/lib/fly-to-cart.ts`), la bolsa rebota y el
  contador rueda.
- **Carrito**: entrada en cascada, líneas que colapsan al quitar, números que ruedan, ticket que se
  «imprime» y botón «Enviar pedido por WhatsApp» con ráfaga.

### 4. Historia

Manifiesto que se ilumina palabra por palabra con el scroll, contadores 0 → 80/20 con anillos que se
llenan, fotos con parallax y aperturas con clip-path, cinta con velocidad que reacciona al scroll y
wordmark gigante que emerge en el pie.

Microinteracciones de 150–250 ms (selección de talla, foco) se resuelven en CSS.
