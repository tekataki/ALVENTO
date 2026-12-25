# Pruebas y resultados (25 dic 2026 · v3)

## Automáticas

| Suite | Comando | Resultado |
| --- | --- | --- |
| Lint y tipos | `npm run lint` · `npm run typecheck` | Sin errores |
| Reglas de negocio, cobro y base de datos | `npm test` | **80 pruebas** |
| Recorridos reales | `npm run test:e2e` | Edge en compu (1440×900) y celular (390×844) |
| Lo mismo en Safari | `E2E_WEBKIT=1 npm run test:e2e` | Motor de Safari con medidas de iPhone 14 |

Los tres navegadores suman **107 recorridos que pasan** y 10 omitidos a propósito (anchos y
mediciones que basta correr una vez). Corren contra la página ya construida, con la ruta `/ALVENTO`.
La primera vez que uses WebKit: `npx playwright install webkit`.

### Qué cubren

- **Entrada**: se ve una vez por visita, se salta con «Saltar» o Escape, y se retira sola si la foto
  tarda o el JavaScript no llega.
- **Pedir**: tocar la talla agrega; «Deshacer» la quita si fue sin querer; una talla agotada no se
  puede elegir y se dice cuál falta; el conjunto completo agrega las dos prendas; el mensaje de
  WhatsApp lleva ticket, tallas, código, atleta, nombre, ciudad y factura.
- **Carrito**: cambiar talla y cantidad, tope por existencias, quitar y deshacer, se recuerda al
  recargar. El nombre, la ciudad y el correo **no** se guardan en el navegador.
- **Atletas**: el código baja el total y dice a quién apoyas; el enlace `?atleta=CODIGO` lo aplica
  solo y limpia la dirección.
- **Drop 002**: no se puede comprar; «Avísame cuando salga» abre WhatsApp con la prenda y la talla.
- **Cobro** (`pagos/`): precios del catálogo y nunca del navegador, precio sin confirmar rechazado,
  existencias, código, envío y respuesta de Stripe simulada.
- **Calidad**: sin desborde de 320 a 1440 px, un `h1` por página, botones de 44 px o más, foco que
  regresa a su lugar y fichas legibles sin JavaScript.

## Accesibilidad

Auditoría con axe-core en 9 páginas, el menú y el carrito (vacío y lleno), en compu y en celular:
**0 hallazgos**. Con movimiento reducido o sin JavaScript todo el contenido se ve completo.

## Rendimiento de laboratorio

Edge sin ventana, primera visita sin nada guardado y **procesador frenado 4 veces**:

| | Compu | Celular |
| --- | --- | --- |
| Lo principal ya se ve (LCP) | 0.7–1.4 s | 1.0–1.1 s |
| LCP con 4G lenta además | 3.8 s | 1.9 s |
| Saltos de contenido (CLS) | 0.0001 | 0.0004 |
| Peso al entrar | 0.8 MB | 0.8 MB |
| Cuadro típico al bajar | 6–12 ms | 12 ms |
| Peor cuadro del primer scroll | ~95 ms | ~50 ms |

El tirón del primer scroll era de ~280 ms: la tarjeta gráfica compilaba degradados chicos justo al
bajar. Por eso la pared, las sombras, el clavo y el ojillo van como imagen (`npm run estudio`). Si
agregas un degradado redondo o un desenfoque nuevo, vuelve a medir.

## No verificado

- Teléfonos físicos: se probó con los motores de Chrome/Edge y Safari, no en un iPhone o Android real.
- Un cobro de verdad: falta la cuenta de Stripe (`pagos/README.md`).
- El envío del mensaje en WhatsApp: se comprobó el enlace y su texto.
- Lectores de pantalla reales (VoiceOver, TalkBack).
