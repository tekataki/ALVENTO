# Pruebas y resultados (25 dic 2026 · v4)

## Automáticas

| Suite | Comando | Resultado |
| --- | --- | --- |
| Lint y tipos | `npm run lint` · `npm run typecheck` | Sin errores |
| Reglas de negocio, cobro, base de datos y vueltas de 360° | `npm test` | **87 pruebas** |
| Recorridos reales | `npm run test:e2e` | Edge en compu (1440×900) y celular (390×844) |
| Lo mismo en Safari | `E2E_WEBKIT=1 npm run test:e2e` | Motor de Safari con medidas de iPhone 14 |

Los tres navegadores suman **116 recorridos que pasan** y 16 omitidos a propósito (gestos que solo aplican
a un tamaño, anchos y mediciones que basta correr una vez). Corren contra la página ya construida, con la
ruta `/ALVENTO`. La primera vez que uses WebKit: `npx playwright install webkit`.

### Qué cubren

- **Entrada**: se ve una vez por visita, se salta con «Saltar intro» o Escape, y se retira sola si el hero
  tarda o el JavaScript no llega.
- **Hero**: el video va mudo, en ciclo, y se detiene fuera de la pantalla.
- **Girar**: la prenda baja sus cuadros sola, da una vuelta de presentación, se voltea con un toque o
  Enter, avanza con las flechas y se arrastra. En celular hay una al frente y las demás a un toque.
- **Pedir**: tocar la talla agrega; «Deshacer» la quita si fue sin querer; una talla agotada no se puede
  elegir; el mensaje de WhatsApp lleva ticket, tallas, código, atleta, nombre, ciudad y factura.
- **Drop 002**: se aparta desde la portada sin precio ni cobro, va en su propio grupo del carrito y del
  mensaje, y convive con lo que sí se vende. En «¿Cuál sale primero?» se elige y se vota.
- **Carrito**: cambiar talla y cantidad, tope por existencias, quitar y deshacer, se recuerda al
  recargar. El nombre, la ciudad y el correo **no** se guardan en el navegador.
- **Códigos**: el de atleta baja el total y dice a quién apoyas; el enlace `?atleta=CODIGO` lo aplica solo y
  limpia la dirección; el de registro entra solo al carrito.
- **Cobro** (`pagos/`): precios del catálogo y nunca del navegador, precio sin confirmar rechazado,
  existencias, código, envío y respuesta de Stripe simulada. Lo apartado nunca se cobra.
- **Calidad**: sin desborde de 320 a 2560 px, un `h1` por página, botones de 44 px o más, foco que
  regresa a su lugar y fichas legibles sin JavaScript.

## Accesibilidad

Auditoría con axe-core en 9 páginas, el menú y el carrito (vacío y lleno), en compu y en celular:
**0 hallazgos**. Con movimiento reducido o sin JavaScript todo el contenido se ve completo.

## Celular con modo oscuro forzado

Samsung Internet y Chrome en Android pueden oscurecer a la fuerza las páginas claras. Con la v3 el texto
quedaba blanco sobre arena y el logo negro sobre negro. La v4 declara `color-scheme: dark` y ya no se la
voltean: se revisó la portada completa a 412×780 con el modo forzado de Edge
(`--enable-features=WebContentsForceDark`). **No pongas `color-scheme: light` en ningún lado**: ese pedazo
sí se voltearía.

## Rendimiento de laboratorio

Edge sin ventana, primera visita sin nada guardado y **procesador frenado 4 veces**:

| | Compu | Celular |
| --- | --- | --- |
| Lo principal ya se ve (LCP) | 0.8 s | 0.7–1.1 s |
| LCP con 4G lenta además | 2.1–2.4 s | 1.5–2.4 s |
| Saltos de contenido (CLS) | 0.0003 | 0.001 |
| Bajado en los primeros 3 s, con el video del hero | 5.9 MB | 3.4 MB |
| Cuadro típico al bajar | 12 ms | 12 ms |
| Peor cuadro del primer scroll | ~145 ms | ~220 ms |

Los cuadros lentos son pocos y solo pasan la primera vez que se baja: la tarjeta gráfica prepara las
secciones nuevas. Bajaron de ~270 ms al pasar a imagen los degradados de la etiqueta, la luz que tiene
atrás, el 15 % y la escena del 002 (`npm run estudio`).

Si agregas un degradado de tres colores o más en algo que se ve al bajar, hazlo imagen y vuelve a medir.
Cada vuelta de 360° pesa entre 250 y 640 KB y se baja hasta que la prenda está cerca; en
celular, solo la que está al frente.

## No verificado

- Teléfonos físicos: se probó con los motores de Chrome/Edge y Safari, no en un iPhone o Android real.
- Un cobro de verdad: falta la cuenta de Stripe (`pagos/README.md`).
- El envío del mensaje en WhatsApp: se comprobó el enlace y su texto.
- Lectores de pantalla reales (VoiceOver, TalkBack).
