# Dirección de arte y movimiento

## La idea

**Es una tienda donde la ropa se da la vuelta.** Los diseños de ALVENTO van en la espalda: de frente
la prenda está tranquila y cuando te vas es cuando dice quién eres. Entonces aquí todo gira.

| Lo fijo | Qué es |
| --- | --- |
| **Mundo** | El jardín de la campaña. Atardecer (hero) → estudio arena, donde flotan las prendas → papel hueso para leer y comprar → noche (Drop 002). |
| **Gesto** | Dar la vuelta. La órbita del emblema rodea a los modelos en el hero, al piso de cada prenda y al botón cuando pasas el cursor. |
| **Momento fuerte** | «En el Drop 001 te dimos la espalda. En el 002 nos volteamos.» Mismo jardín, mismas cuatro personas, ahora de noche y de frente. |
| **Lo que se cuenta** | «Mira esta página, los modelos se voltean cuando bajas.» |
| **Cierre** | Tocar tu talla → carrito → WhatsApp. O «La quiero», si todavía no sale. |

## Letras

| Fuente (OFL, con acentos) | Uso |
| --- | --- |
| **Archivo** variable, en su versión ancha | Todo. Es la letra de los bordados de la chaqueta Piloto. «Drop 001», «002» y «15 %» van pintados en la pared. |
| **Instrument Serif Italic** | Solo «El viento», en el hero. |
| **IBM Plex Mono** | Solo el ticket. |

El logo, el emblema y «Let the wind Carry you.» son los trazos originales de Illustrator
(`assets/marca/marca.json`, `npm run marca`). No se escriben con una fuente parecida.

## Color

Sale de las fotos y los bordados: noche `#060709`, felpa `#111114`, hueso `#EFE8DA` (la estrella
bordada), papel `#F7F3EC`, arena `#CBB7A7` (la pared del estudio) y ámbar `#F0B667` solo como luz. El
verde es únicamente de WhatsApp. Contraste de texto secundario: 6:1 o más.

## Las piezas

- **La prenda que gira** (`components/garment/Garment.tsx`): frente y espalda recortados, en el mismo
  lienzo. Solo existe la cara que se ve; se relevan cuando la prenda está de canto. Así funciona
  igual en Chrome y en Safari.
- **La órbita del piso** (`Escenario.tsx`): rodea la prenda, termina en flecha y se vuelve a dibujar en
  cada giro. Es el botón de «Ver espalda».
- **La pared** (`src/assets/estudio`): imagen, no degradado de CSS.
- **La etiqueta** (`components/brand/Colgante.tsx`): cuelga de un clavo con su cordón, se mece y se da
  la vuelta. En «Pides en tres toques» cada cara es un paso; en el registro, atrás viene tu código.
- **El «+»** sobre las fotos: un punto sólido. Con la estrella se confundía con el bordado.

## Movimiento

GSAP en `src/lib/motion.ts`, siempre dentro de `prefers-reduced-motion: no-preference`. Sin JavaScript
o con movimiento reducido, todo se ve completo y se puede comprar.

| Escena | Qué pasa |
| --- | --- |
| **Apertura** (≈ 2.4 s, una vez por visita) | El emblema 3D da una vuelta, se escribe la frase y la estrella se vuelve ventana: adentro está el jardín. Se salta con «Saltar» o Escape. Si algo falla, se retira sola. |
| **Hero** | Las letras suben, la órbita pasa por detrás de los cuatro y sale por enfrente. |
| **Prendas** | Llegan de espaldas y se voltean una tras otra. El letrero de la pared baja más lento. |
| **Pides en tres toques** | La etiqueta se da la vuelta en cada paso y se queda meciendo. |
| **Agregar** | La prenda vuela al carrito y el contador cambia cuando aterriza. |
| **Drop 002** | Se va el sol; en lo oscuro se prende una estrella; entra la luz por la derecha y resulta que la estrella está bordada en su pecho. |
| **Código de atleta** | El emblema da la vuelta y el total rueda. |

Lo que se mueve con el scroll es solo `transform` y `opacity`. Nada de desenfoques ni filtros sobre
cosas en movimiento, y los degradados chicos van como imagen (ver `docs/QA.md`).
