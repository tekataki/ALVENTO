# Dirección de arte y movimiento (v4)

## La idea

**Es una tienda donde todo da la vuelta, y lo giras tú con el dedo.** Los diseños de ALVENTO van en la
espalda: de frente la prenda está tranquila y cuando te vas es cuando dice quién eres.

| Lo fijo | Qué es |
| --- | --- |
| **Mundo** | Una sola noche cálida con una estrella. Toda la página comparte el mismo fondo; lo que cambia es dónde pega la luz. |
| **Gesto** | Dar la vuelta: las prendas, los modelos, la etiqueta, el botón y la estrella del encabezado. |
| **Momento fuerte** | «En el Drop 001 te dimos la espalda. En el 002 nos volteamos.» Se va el sol, se prende la estrella y uno por uno se dan la vuelta. Corre sola con bajar tantito. |
| **Lo que se cuenta** | «Mira esta página, agarras la sudadera y la giras.» |
| **Cierre** | Tocar tu talla → carrito → WhatsApp. Lo del 002 se aparta sin pagar. |

## Color

Nada de bloques de otro color: las secciones no llevan fondo propio, llevan una luz que se apaga hacia
la noche por los cuatro lados (`npm run luz`).

| Token | Color | Para qué |
| --- | --- | --- |
| `--noche` | `#0B0908` | Fondo de todo el sitio |
| `--noche-2` · `--cafe` · `--cafe-2` | `#14100D` · `#1E1813` · `#2B221B` | Superficies: paneles, campos |
| `--hueso` | `#EFE8DA` | Texto y botones (la estrella bordada) |
| `--muted` | `#B8AD9D` | Texto secundario, 8.9:1 |
| `--ambar` | `#F0B667` | El sol: acentos y brillos |
| `--arena` | `#CBB7A7` | La pared del estudio, solo como luz |
| `--tinta` | `#14100D` | Texto sobre hueso o papel |

De papel solo hay dos objetos: el ticket de WhatsApp y la etiqueta que cuelga. El verde es únicamente
de WhatsApp.

**Por qué es oscura de origen** (`color-scheme: dark`): Samsung Internet y Chrome en Android pueden
forzar el modo oscuro en páginas claras y les voltean los colores. Una página que ya es oscura se ve
como la diseñamos.

## Tamaño

De orilla a orilla, sin ancho máximo. El margen es `--gutter` y la letra base crece con la pantalla
(16 px en una laptop, 21 px en un monitor de 2560), así un monitor grande se llena en vez de dejar
huecos. En celular cada bloque se diseñó aparte: una idea por pantalla.

## Letras

| Fuente (OFL, con acentos) | Uso |
| --- | --- |
| **Archivo** variable, en su versión ancha | Todo. Es la letra de los bordados de la chaqueta Piloto. |
| **Instrument Serif Italic** | «El viento», en el hero y la apertura. |
| **Playfair Display** negra itálica | Solo dos palabras: «espalda.» y «volteamos.», en la escena del 002. Letras con cuerpo: canto de bronce, sombra y un destello. Las mueve el viento, se levantan al pasarles el mouse y al tocarlas se voltean (`vuelta/letras.ts`). |
| **IBM Plex Mono** | Solo el ticket. |

El emblema es el trazo original de Illustrator (`assets/marca/marca.json`, `npm run marca`).

## Las piezas

- **Lo que se gira** (`components/giro/Giro.tsx`): 48 cuadros por prenda y 60 por persona en
  `public/media/giros`. Se arrastra con inercia y sigue al dedo, un toque la voltea y las flechas la
  giran de a poco; hacia arriba y abajo la página baja normal. Al parar de frente o de espalda se
  enfoca la foto nítida. Esa foto está armada en la postura exacta del cuadro donde para la vuelta
  (`scripts/lib-reposo.mjs`): antes venía ladeada, entraba encima y por un instante se veían dos. Primero bajan las fotos y después los cuadros (`cuadros.ts`), en una sola fila
  para toda la página. En memoria solo hay 16 abiertos, para no cargar al celular. Si una prenda no
  tiene vuelta, se voltea en 3D con sus dos fotos.
- **La vitrina** (`components/home/Vitrina.tsx`): un drop completo para girar y comprar ahí mismo. En
  compu, cuatro en fila; en celular, una grande y las demás a un toque.
- **¿Cuál sale primero?** (`components/drops/PiezasNuevas.tsx`): se elige como en un videojuego. La luz
  camina hasta quien tocas y esa persona se gira de verdad, en 360°. Está de pie (`firme`): no flota
  como la ropa y trae un aro en el piso con la estrella de la marca, que gira junto con ella. En compu,
  el nombre y el botón de cada quien van justo abajo de sus pies: se baja derecho a votar, sin pasar por
  encima de los demás. Qué está confirmado y qué es borrador se cambia en `src/data/story.ts`.
- **La escena del 002** (`components/drops/Vuelta.tsx`): una pantalla fija que corre sola. Las fotos, el
  emblema en 3D, la luz y los números se dibujan en un solo lienzo WebGL (`vuelta/telon.ts`); el guion y
  quién lo corre están en `vuelta/pelicula.ts`. El scroll nunca se secuestra: lo que sobra del
  recorrido se salta sin que se note. Si el aparato no puede con WebGL 2, pidió ahorrar datos o tiene
  movimiento reducido, se ve la foto de noche con las dos frases y el botón.
- **La etiqueta** (`components/brand/Colgante.tsx`): cuelga y se mece con física; se puede empujar.
- **El gancho** (`components/cart/CartEmpty.tsx`): así se ve el carrito vacío. Un gancho de madera con la
  estrella quemada, sin nada colgado; el viento lo mece y al tocarlo da la vuelta. Nunca pongas prendas
  ahí: parecía que ya había algo adentro.
- **La estrella 3D** del pie: el logo de Dalí (`4 Animaciones/Fuente`) girando.

## Movimiento

GSAP en `src/lib/motion.ts`, siempre dentro de `prefers-reduced-motion: no-preference`. Sin JavaScript
o con movimiento reducido, todo se ve completo y se puede comprar.

| Escena | Qué pasa |
| --- | --- |
| **Apertura** (≈ 4.2 s, una vez por visita) | El nombre en blanco sobre negro; una ráfaga lo invierte, pasa una hoja y llega «El viento marca el camino». Se salta con «Saltar intro» o Escape. Si algo falla, se retira sola. |
| **Hero** | Video en ciclo sin corte: el viento les mueve el pelo y una estrella les da la vuelta. |
| **Prendas** | La luz se prende al llegar y cada prenda da una vuelta completa, para que se entienda que se gira. |
| **Pides en tres toques** | La etiqueta se llena sola. El cuarto paso es la película de la tarjeta: paga, se palomea, la palomita se vuelve avión y deja el paquete en la puerta. |
| **Drop 002** (≈ 8 s) | Con bajar tantito corre sola: se va el sol, el viento se lleva las palabras, se prende la estrella y uno por uno se voltean. Con subir tantito, se regresa sola. El aviso «Sigue bajando» se quita al arrancar. |
| **Tu código** | El 10 % ocupa la pantalla y la etiqueta lo estampa. |

**El orden de la portada** es el de quien compra: prendas → cómo se pide → la escena del 002 → ¿cuál sale
primero? → 10 % por tu correo → ¿vienes de parte de alguien? (ahí se pone cualquier código) → dudas →
la estrella.

Lo que se mueve con el scroll es solo `transform` y `opacity`. Los degradados grandes van como imagen
con grano: no hacen franjas en lo oscuro y no traban el primer scroll (ver `docs/QA.md`).

## De dónde sale cada cosa

| Pieza | Cómo se hizo |
| --- | --- |
| Hero en video | Gemini a partir de la foto original; la estrella, el detalle de la foto y el ciclo sin corte se agregaron después cuadro por cuadro. |
| Vuelta de los hoodies y la Órbita | Gemini, con el frente y la espalda reales como referencia. |
| Vuelta de los pants, la Hierro, la Norte y la Piloto | Volumen 3D armado con las dos fotos exactas, sin IA. El frente y la espalda son la foto; los costados son una estimación. |
| Modelos de «¿Cuál sale primero?» | Gemini: primero dos fotos (frente y espalda) con las prendas reales y luego un video de la vuelta completa a partir de esas fotos. Recorte, eje fijo, contraluz y limpieza nuestros: 60 cuadros por persona. El de frente y el de espalda son las fotos nítidas, y las letras de la espalda se vuelven a poner desde la foto porque el video las deforma. |
| Máscaras y relieve del emblema de la escena del 002 | `npm run vuelta`, a partir de los recortes de `assets/photos/capas` y el trazo original. |
| Película de la tarjeta, estrella del pie y gancho del carrito vacío | Blender (`4 Animaciones/Fuente`, en la carpeta de Dalí). |

Los cuadros originales y los programas para rehacerlos están en la carpeta de Dalí:
`Alvento - Nuevos diseños/5 Fotos para la tienda/Giros 360`. Todo lo hecho con IA se dice en la tienda.
