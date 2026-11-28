# Dirección de arte y movimiento

## Dirección visual

Negro para abrir y cerrar; blanco para comprar; la foto manda. Una tipografía en tres registros:

| Registro | Fuente (OFL, con acentos) | Uso |
| --- | --- | --- |
| Titulares, wordmark e interfaz | **Archivo** (variable) | Wordmark en trazos (ExtraBold, espaciado óptico por par en `scripts/build-wordmark.mjs`), títulos, tallas, botones. |
| Línea de campaña | **Instrument Serif Italic** | «El viento marca el camino» (una sola vez, en el hero), pies de lookbook y la firma. |
| Datos de lanzamiento | **IBM Plex Mono** | Contador, códigos de drop. |

Color: `#050505` (apertura y cierre), `#FFFFFF` (compra), `#111111` (texto), `#5F5F5F` (secundario,
6.4:1), `#E7E7E7` (divisiones decorativas) y `#8A8A8A` para bordes de controles (3.4:1, se reconocen
como control). Las fotos conservan el color real de las prendas.

Forma: botones en píldora de 48–56 px, tallas en rectángulos de 14 px de radio, paneles de 24 px con
sombra suave solo donde algo se abrió. Fotos con esquinas rectas (editorial).

## Decisiones tomadas de las referencias

1. **COS — la campaña termina en producto.** La foto presenta el drop y «Ver colección» baja
   directo a la retícula comprable, sin bloques intermedios.
2. **ARKET — fichas que se escanean rápido.** Texto pequeño y jerarquía estricta bajo cada foto:
   nombre, color (+ número de colores), precio en MXN o «Precio por confirmar», disponibilidad con
   indicador. Filtros en píldora solo para categorías con prendas publicadas.
3. **Acne Studios — la imagen es la entrada.** La foto del hero y las del drop son enlaces; el wordmark
   a gran escala vuelve en el cierre negro. Nighthawks confirmó la sobriedad en móvil: carrito como
   hoja inferior, menú a pantalla completa, controles grandes.

## Hero: dos composiciones comparadas

| | A · Toma grupal sobre blanco | B · Jardín al atardecer (elegida) |
| --- | --- | --- |
| Escritorio 1440 | La foto queda contenida al centro con bordes visibles; pierde escala. | A sangre, los cuatro modelos completos, header transparente legible. |
| Móvil 390 | Recorte a dos modelos: no hace justicia al grupo. | Recorte vertical propio (`celular.png`): los cuatro modelos de cabeza a tenis. |
| Texto | Banda inferior | Banda inferior: ni el titular ni el CTA tapan caras o prendas. |

Se puede volver a A con `NEXT_PUBLIC_HERO_VARIANT=blanco`.

## Los tres movimientos protagonistas

### 1. La apertura (`src/components/intro/`)

| Tiempo | Qué pasa |
| --- | --- |
| 0.00–0.35 s | Negro y wordmark blanco centrado (trazo SVG: legible desde el primer cuadro, sin esperar fuentes). Se asienta con escala 1.035 → 1 y enfoque. |
| 0.35–1.10 s | Ráfaga: una sola máscara SVG (`clipPath`) orgánica nace del centro y revela la capa blanca con el wordmark negro alineado (mismo trazo, mismo centro). Dos trazos finos viajan en el frente y se disipan. El radio se calcula para cubrir las cuatro esquinas, también en vertical. |
| 0.75–1.55 s | La hoja (silueta propia, monocroma) sale del frente de la onda, sube por la izquierda, gira sobre su eje, se flexiona (MorphSVG) al cambiar de dirección y frena cerca del rincón superior antes de salir. |
| 1.66–2.32 s | Instante de ALVENTO negro sobre blanco; la capa se retira hacia arriba y entra la campaña: la foto se asienta (1.08 → 1), el titular sube por líneas (SplitText con máscara y texto accesible intacto), aparecen el CTA y el header. |

Un único origen de coordenadas (el centro del viewport) gobierna wordmark, onda y salida de la hoja
(`geometry.ts`). Seguridad: script de arranque en `<head>` (decide antes del primer cuadro), salto
con botón y Escape incluso antes de hidratar, salida automática si el JS no llega (4.5 s), red de
seguridad de 4 s, liberación al navegar, y sesión marcada (volver atrás no la repite). Con
`prefers-reduced-motion`: solo un fundido de 0.3 s.

### 2. El reveal de la campaña

En la intro, la foto y el titular entran con la retirada de la capa. Después, la **pausa a sangre**
(`Pause.tsx`) abre su encuadre con el scroll en escritorio (recorte + escala, scroll nativo, distancia
moderada) y entra una sola vez en táctil; nada con movimiento reducido. El trazo de aire reaparece
como línea breve al presentar el próximo drop.

### 3. El carrito

Panel lateral en escritorio y hoja inferior en móvil sobre `<dialog>` nativo (foco atrapado, Escape,
retorno de foco, scroll contenido, safe areas), con apertura/cierre GSAP; la lista se recompone con
Flip al cambiar cantidades o eliminar; el contador del header rebota al añadir y un aviso accesible
confirma la acción. La vista rápida viaja desde la miniatura (FLIP con un clon dentro del diálogo).

Microinteracciones de 150–250 ms (selección de talla, hover, foco) se resuelven en CSS.
