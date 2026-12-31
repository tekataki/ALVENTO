# ALVENTO · tienda oficial

Es una tienda donde la ropa se gira con el dedo. Los diseños van en la espalda, así que aquí las
prendas y los modelos dan la vuelta, y pedir toma tres toques: tu talla, tu carrito y WhatsApp.

Sitio estático (Next.js 16, React 19, TypeScript, GSAP) publicado en
`https://tekataki.github.io/ALVENTO/`.

## Empezar

Requiere Node 22.12+.

```bash
npm install
npm run dev            # http://localhost:3000 · vista previa con datos de muestra señalados
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Desarrollo con recarga. |
| `npm run build:preview-pages` | Construye la **vista previa** con la ruta `/ALVENTO` (datos de muestra). Es la que está en vivo y la que usan las pruebas. |
| `npm run build:pages` | Construye la versión **pública** (solo datos confirmados). |
| `npm run preview` | Sirve `out/` como GitHub Pages en `http://localhost:4173/ALVENTO/`. |
| `npm run lint` · `npm run typecheck` · `npm test` | ESLint, TypeScript y Vitest (reglas de negocio, cobro y base de datos). |
| `npm run test:e2e` | Construye la vista previa y recorre la tienda en Edge (compu y celular). Con `E2E_WEBKIT=1`, también en el motor de Safari de iPhone. |
| `npm run images:import` · `npm run images` | Trae las fotos originales y genera los tamaños para la web. |
| `npm run recortes` | Prendas y modelos recortados (`assets/photos/recortes`, `capas`). |
| `npm run marca` · `npm run estudio` · `npm run luz` · `npm run vuelta` | Logo en trazos · sombras, herrajes y el gancho · la luz del estudio · máscaras y emblema de la escena del 002. |
| `npm run giros -- <carpeta> <id>` | Arma una vuelta de 360° (o una persona de frente y espalda) para girarla con el dedo. |
| `npm run seed:generate` | Regenera `supabase/seed.sql` (desarrollo). |

Variables: copia `.env.example` a `.env.local`. WhatsApp y redes ya vienen confirmados.

## Recorrido

Apertura (una vez por visita) → hero en video → Drop 001 y Drop 002 para girar y pedir ahí mismo →
cómo se pide (y la tarjeta) → la escena del 002, que corre sola → ¿cuál sale primero? → 10 % por tu
correo → ¿vienes de parte de alguien? (ahí va cualquier código) → dudas → la estrella.

Otras páginas: `/tienda/`, ficha por prenda y color, `/drops/`, `/lookbook/`, `/historia/`.

## Estructura

```
src/app/                 rutas
src/components/          intro, hero, home, drops, giro (lo que se gira con el dedo), garment, catalog,
                         product, cart, community, layout, ui
src/lib/catalog/         modelo, reglas y fuentes (muestra, confirmados, Supabase)
src/lib/cart/            carrito puro, guardado y revisión contra el catálogo
src/lib/checkout/        pedido v3, mensaje de WhatsApp, códigos y pago con tarjeta
src/data/                prendas, precios, atletas, drops, textos y navegación
src/assets/estudio/      las sombras y los herrajes de la etiqueta
public/media/            fotos, giros, luz y video
pagos/                   servicio de cobro con Stripe (listo, sin conectar)
supabase/                tablas con permisos y datos de desarrollo
tests/                   unit, db y e2e
```

## Documentación

- [Dónde cambiar precios, fotos, atletas y fechas](docs/LANZAMIENTO.md)
- [Cobrar con tarjeta](pagos/README.md)
- [Dirección de arte y movimiento](docs/DIRECCION-DE-ARTE.md)
- [Pruebas y resultados](docs/QA.md)
- [Datos y Supabase](docs/DATOS-Y-SUPABASE.md)
- [Integración con Ibis CRM](docs/IBIS-CRM.md)

## Publicar

Workflow `.github/workflows/pages.yml`, a mano: Actions → «Publicar en GitHub Pages» → Run workflow.
Versión `vista-previa` (muestra señalada, sin indexar) o `publica` (solo datos confirmados).

---

Hecho por Alejandro Dali.
