# Pruebas y resultados (28 nov 2026 · v2)

## Automatizadas

| Suite | Comando | Resultado |
| --- | --- | --- |
| Lint (ESLint 10 + `eslint-config-next` 16.4.6) | `npm run lint` | Sin errores ni avisos |
| Tipos (TypeScript 6.0.3, estricto) | `npm run typecheck` | Sin errores |
| Unidad y base de datos (Vitest + PGlite) | `npm test` | **65 pruebas**: dinero, SKU, catálogo, compra por cotizar, carrito, persistencia, reconciliación, pedido v2 (cupón, factura, por cotizar), ticket de WhatsApp, registro (`subscribe`), contador, adaptador Supabase, migraciones 0001–0003 con RLS (registro solo de inserción) |
| Build estático de vista previa | `npm run build:preview-pages` | Sin errores |
| Recorridos reales (Playwright + Edge instalado) | `npm run test:e2e` | **66 pasan**, 4 omitidas a propósito (los anchos se recorren una vez) |

Los e2e corren contra la exportación estática servida como GitHub Pages (ruta `/ALVENTO`, gzip, 404)
en escritorio 1440×900 y en móvil 390×844 (táctil, DPR 3).

### Cubren

- **Intro**: se reproduce en el primer acceso y muestra el eslogan; sigue en pantalla a los 2.5 s
  (dura más que la v1); Escape y «Saltar intro» la quitan al instante; no se repite en la sesión; se
  omite con anclas y en páginas internas; con movimiento reducido solo hay fundido; sale segura con
  la foto retrasada 6 s y con el JavaScript bloqueado.
- **Compra**: hero → prendas; vista rápida con dos tallas; tallas agotadas imposibles de elegir;
  cambio de color (foto, URL, tallas); tope por existencias; aumentar, reducir, eliminar, deshacer;
  recarga sin perder la bolsa; prenda sin precio **se pide por cotizar**; botón **«Enviar pedido por
  WhatsApp»** a `wa.me/523412187008` con el ticket (referencia, SKU, subtotal, envío, total, factura);
  «Ver ticket» y «Copiar ticket» idénticos al mensaje; cupón inexistente con error, **VIENTO15**
  descuenta 15 % y **factura** viaja en el ticket; el cupón se guarda solo como código; sección
  «Carrito» del pie comparte estado; un solo panel modal a la vez.
- **Menú, registro y contacto**: menú con categorías e historia, Escape devuelve el foco, «Para ella»
  navega y filtra; registro con correo inválido → error, válido → código VIENTO15, aplicar al carrito
  y confirmar por WhatsApp; **el correo no queda en el navegador**; contacto con WhatsApp, Instagram,
  TikTok y YouTube oficiales; firma «Hecho por Alejandro Dali».
- **Drops**: sin fecha, programado (hora del centro de México), llega a cero sin publicar (no abre
  ventas), llega a cero publicado y activo.
- **Calidad**: sin desborde horizontal en 320, 390, 768 y 1440 px en 9 rutas (incluye `/historia/` y
  `?para=ella`); un `h1` por página; imágenes con `alt`; salto al contenido; áreas táctiles ≥ 44 px;
  diálogo del carrito accesible; fichas con metadatos y contenido legible sin JavaScript.

## Rendimiento de laboratorio

Edge sin interfaz, CPU 4× más lenta, red 1.6 Mbps / 150 ms, gzip (4 workers en paralelo):

| Caso | LCP | CLS |
| --- | --- | --- |
| Escritorio · con intro | 1.8–2.3 s | 0 |
| Escritorio · visita repetida | 1.3–1.8 s | 0 |
| Móvil DPR 3 · con intro | 1.6–1.8 s | 0 |
| Móvil DPR 3 · visita repetida | 1.5–2.0 s | 0 |

- Durante la integración el LCP llegó a 5.8–9 s: el texto del hero se ocultaba hasta su animación.
  Ahora se pinta desde el primer cuadro (bajo la capa de la intro, o directo en visitas repetidas) y
  la animación de entrada se conserva tras la intro.
- Los fps medidos con CPU 4× y 4 workers en paralelo varían mucho entre corridas (5–43 fps); Edge
  sin interfaz no tiene vsync, así que no equivalen a un teléfono real.

## Revisión visual (navegador integrado)

- Escritorio 1440×900: portada completa de arriba abajo (hero con texto sobre la foto, cinta,
  prendas, manifiesto, 80/20, drop, shop the look, detalle, registro, contacto, carrito, pie).
- Celular 375×812: sin desborde (antes 511 px por un texto oculto de los filtros), ficha con galería
  deslizable, agregar → aviso con foto → carrito con cupón, factura y ticket de WhatsApp; menú a
  pantalla completa; «Para él».
- Intro con eslogan y entrada animada del hero en escritorio y celular.

## No verificado

- Dispositivos físicos (solo emulación) y Safari/Firefox (solo Chromium/Edge).
- Movimiento reducido a ojo (el panel del navegador no lo emula; está cubierto por pruebas y código).
- Lectores de pantalla reales (NVDA, VoiceOver).
- Envío real del mensaje en WhatsApp (se verificó el enlace y el texto, no el envío).
- Registro guardado en Supabase (no hay proyecto; sin él la persona confirma por WhatsApp).
- Publicación en GitHub Pages de esta versión (pendiente de aprobación).
