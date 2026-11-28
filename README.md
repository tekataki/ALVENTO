# ALVENTO · tienda oficial

Streetwear mexicano de siluetas amplias y estructuradas. Tienda estática (Next.js 16, React 19,
TypeScript, GSAP) pensada para GitHub Pages en `https://tekataki.github.io/ALVENTO/`.

## Empezar

Requiere Node 22.12+.

```bash
npm install
npm run dev            # http://localhost:3000 · vista previa con datos de muestra señalados
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Desarrollo con recarga. |
| `npm run build` | Exportación estática de vista previa en `out/` (ruta base vacía). |
| `npm run build:pages` | Exportación **pública** para GitHub Pages (`/ALVENTO`, solo datos confirmados). |
| `npm run build:preview-pages` | Vista previa con la ruta `/ALVENTO` (la que usan las pruebas e2e). |
| `npm run preview` | Sirve `out/` como GitHub Pages en `http://localhost:4173` (gzip, 404, ruta base). |
| `npm run lint` · `npm run typecheck` · `npm test` | ESLint, TypeScript y Vitest (unidad + migraciones en PGlite). |
| `npm run test:e2e` | Construye la vista previa y corre Playwright con el Edge instalado. |
| `npm run images` | Regenera AVIF/WebP/JPG y el manifiesto desde `assets/photos/masters/`. |
| `npm run images:import` | Reimporta las fotos originales (`ALVENTO_PHOTOS_DIRS`, por defecto `../Primer Drop`). |
| `npm run seed:generate` | Regenera `supabase/seed.sql` (desarrollo) desde la muestra. |

Variables: copia `.env.example` a `.env.local`. WhatsApp (341 218 7008) y redes ya vienen
confirmados por defecto; lo no confirmado (precios, existencias, envíos) muestra su estado pendiente.

## Recorrido

Intro (~4 s con el eslogan, primer acceso de la sesión) → hero con texto sobre la foto → cinta →
prendas (2 hoodies y 2 pants, filtros «para ella / para él») → manifiesto → construcción 80/20 →
historia del drop → shop the look → detalle → registro con 15 % → contacto → «Carrito» → pie.
Menú hamburguesa con categorías e historia; página `/historia/`. Fichas compartibles por prenda y
color: `/tienda/hoodie-estructura-01/gris-jaspe/`. El pedido sale como **ticket por WhatsApp** con
SKU, cupón `VIENTO15`, factura opcional y prendas «por cotizar» cuando no hay precio confirmado.

## Estructura

```
src/app/                 rutas (portada, tienda, ficha/[color], historia, drops, lookbook, 404, robots, sitemap)
src/components/          intro, hero, catálogo, ficha, carrito, story, community, drops, editorial, layout, ui
src/lib/catalog/         modelo de dominio, reglas, adaptadores (muestra, confirmados, Supabase)
src/lib/cart/            reducer puro, persistencia y reconciliación contra el catálogo
src/lib/checkout/        contrato de pedido v2, ticket de WhatsApp y cupones
src/lib/drops/           contador (instante con zona, hora de México) y reloj compartido
src/data/                prendas, drops, looks, textos de marca (story.ts), navegación, capas comerciales, fotos
src/config/              canales, redes, políticas y composición de la portada
assets/photos/           masters de fotografía + inventario (alt, punto focal, recortes)
supabase/                migraciones con RLS y semilla de desarrollo
tests/                   unit (Vitest), db (PGlite), e2e (Playwright)
docs/                    dirección de arte, datos, Ibis CRM, lanzamiento, QA
```

## Documentación

- [Dirección de arte y movimiento](docs/DIRECCION-DE-ARTE.md)
- [Lanzamiento: dónde cambiar fotos, precios, redes y fecha del drop](docs/LANZAMIENTO.md)
- [Datos y Supabase](docs/DATOS-Y-SUPABASE.md)
- [Integración con Ibis CRM](docs/IBIS-CRM.md)
- [Pruebas y resultados](docs/QA.md)
- [Especificación de la v2](docs/specs/v2.md)

## Despliegue

GitHub Pages con el workflow `.github/workflows/pages.yml`, que solo corre a mano
(Actions → «Publicar en GitHub Pages») y pide la versión: `vista-previa` (datos de muestra
señalados, sin indexar) o `publica` (solo datos confirmados). Ver [Lanzamiento](docs/LANZAMIENTO.md).

---

Hecho por Alejandro Dali.
