# Pruebas y resultados (27 nov 2026)

## Automatizadas

| Suite | Comando | Resultado |
| --- | --- | --- |
| Lint (ESLint 10 + `eslint-config-next` 16.4.6) | `npm run lint` | Sin errores ni avisos |
| Tipos (TypeScript 6.0.3, estricto) | `npm run typecheck` | Sin errores |
| Unidad (Vitest) | `npm test` | 26 pruebas: dinero, SKU, catálogo, reglas de compra, carrito, persistencia, reconciliación, contrato de pedido, WhatsApp, contador, adaptador Supabase |
| Base de datos (PGlite) | `npm test` | 10 pruebas: migraciones + semilla, RLS por rol, sin escritura pública, pedidos solo servidor, recálculo de precio/stock en `create_order_request` |
| Build estático de vista previa | `npm run build:preview-pages` | 18 páginas |
| Build público (GitHub Pages) | `npm run build:pages` | 13 páginas, sin datos de muestra, indexable, sitemap y robots |
| Recorridos reales (Playwright + Edge instalado) | `npm run test:e2e` | **56 pasan**, 4 omitidas a propósito (los anchos se recorren una vez) |

Los e2e corren contra la exportación estática servida como GitHub Pages (ruta `/ALVENTO`, gzip, 404)
en escritorio 1440×900 y en móvil 390×844 (táctil, DPR 3).

### Cubren

- **Intro**: se reproduce en el primer acceso; Escape y «Saltar intro» la quitan al instante; no se
  repite al volver atrás ni al recargar en la sesión; se omite con `#carrito` y en páginas internas;
  con movimiento reducido solo hay fundido; sale segura con la foto retrasada 6 s y con todo el
  JavaScript bloqueado (el contenido sigue en el HTML).
- **Compra**: hero → catálogo; vista rápida; añadir sin talla pide elegir; tallas agotadas
  imposibles de elegir con motivo visible; dos tallas de la misma prenda; cambio de color actualiza
  foto, URL y tallas; tope por existencias; aumentar, reducir, eliminar, deshacer, volver a comprar;
  recarga sin perder la bolsa; precio por confirmar bloquea la compra; sin WhatsApp confirmado se
  copia el resumen (contenido verificado); sección «Carrito» al pie comparte estado con el panel;
  un solo panel modal a la vez (guía de tallas regresa a la vista rápida).
- **Drops**: sin fecha, programado (el contador avanza y muestra hora del centro de México), llega a
  cero sin publicar («Lanzamiento por confirmar», sin abrir ventas), llega a cero publicado («Ver
  drop») y activo.
- **Calidad**: sin desborde horizontal en 320, 390, 768 y 1440 px en 7 rutas; un `h1` por página;
  todas las imágenes con `alt`; salto al contenido; áreas táctiles ≥ 44 px; diálogo del carrito con
  foco inicial, Escape, retorno de foco y bloqueo de scroll; fichas con título, descripción,
  canónica, imagen Open Graph y contenido legible sin JavaScript; vista previa con `noindex`.

## Rendimiento de laboratorio

Edge sin interfaz, CPU 4× más lenta, red 1.6 Mbps / 150 ms, gzip, un worker:

| Caso | LCP | CLS |
| --- | --- | --- |
| Escritorio · con intro | 1.45 s | 0.0003 |
| Escritorio · visita repetida | 1.02 s | 0.0003 |
| Móvil DPR 3 · con intro | 3.18 s | 0 |
| Móvil DPR 3 · visita repetida | 3.22 s | 0 |

- El elemento LCP es la foto de campaña (AVIF de 83 KB en escritorio, 107 KB en móvil DPR 3).
- La intro no retrasa la descarga de la foto (sale con `fetchpriority="high"` desde el HTML). La
  construcción de la timeline se difiere dos cuadros; eso bajó el LCP con intro de 2.46 s a 1.45 s.
- En móvil el LCP lo marca la red lenta (foto a 3× de densidad). Con 4G normal queda por debajo.
- Fluidez de la intro con CPU 4×: sin cuadros perdidos en Edge sin interfaz (sin vsync, así que el
  conteo de fps no equivale a un teléfono real).

## Revisión visual (navegador)

Intro revisada cuadro por cuadro (0.1, 0.62, 0.92, 1.2, 1.6, 1.85, 2.05 y 2.5 s) en 1440×900 y
390×844: la onda llega a las cuatro esquinas hacia 1.1 s, el wordmark negro queda exactamente sobre
el blanco, y la hoja frena cerca del rincón antes de salir. Hero A contra B comparados en 390 y
1440 (ver `DIRECCION-DE-ARTE.md`). Fichas, vista rápida, carrito lateral/inferior, menú, drops,
lookbook y cierre revisados en escritorio y móvil.

## No verificado

- Dispositivos físicos (solo emulación) y Safari/Firefox (solo Chromium/Edge).
- Lectores de pantalla reales (NVDA, VoiceOver): la semántica se revisó en código y en pruebas.
- Lighthouse (las métricas vienen de PerformanceObserver en laboratorio).
- Despliegue real en GitHub Pages y un proyecto real de Supabase (pendientes de aprobación).
