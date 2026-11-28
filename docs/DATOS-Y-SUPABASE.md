# Datos y Supabase

## Estado verificado (27 nov 2026)

- **GitHub**: el checkout apunta a `https://github.com/tekataki/ALVENTO` (rama `main`, un commit
  inicial con README). GitHub Pages está habilitado para el repo (`has_pages: true`) y aún no sirve
  nada (404). La CLI `gh` no tiene sesión en esta máquina; `git` lee el repo público.
- **Supabase**: la conexión de la sesión ve la organización **SOMA** sin proyectos. No hay catálogo
  ni base de producción que tocar. Crear un proyecto tiene costo y requiere tu aprobación, así que
  las migraciones quedaron en el repo y se probaron localmente con **PGlite** (Postgres en WASM,
  sin Docker), emulando los roles `anon`, `authenticated` y `service_role` de Supabase.

## Fuentes del catálogo

`src/lib/catalog/index.ts` elige la fuente en el build:

| Condición | Fuente | Qué muestra |
| --- | --- | --- |
| `ALVENTO_CATALOG_SOURCE` definido | la indicada | — |
| Hay `NEXT_PUBLIC_SUPABASE_URL` + llave pública | `supabase` | Solo lo publicado (RLS). |
| Vista previa (`NEXT_PUBLIC_SITE_ENV=preview`) | `sample` | Muestra de desarrollo **señalada** (barra superior, precios "Referencia", `noindex`). |
| Producción sin Supabase | `static` | Datos confirmados de `src/data/commercial.ts` (hoy: catálogo vacío y "Fecha por anunciar"). |

La muestra **no puede** publicarse en producción (el build falla si se fuerza).

### Modelo

`src/lib/catalog/types.ts` define `Product`, `ProductColor`, `Variant`, `Drop`, `SiteSettings` y
`LookbookLook`. Las pantallas y el carrito solo conocen estos tipos; `supabase-source.ts` convierte
las filas (`mapSupabaseRows`) y usa `external_ref` como id estable.

## Migraciones

```
supabase/
├── migrations/
│   ├── 20261127000001_catalogo.sql     drops, products, product_colors, variants, site_settings + RLS
│   └── 20261127000002_solicitudes.sql  order_requests, order_request_lines, create_order_request()
└── seed.sql                            muestra de DESARROLLO (npm run seed:generate)
```

Seguridad (patrón oficial de Supabase):

- RLS activado en todas las tablas; privilegios explícitos (`revoke all` + `grant select`).
- `anon`/`authenticated`: lectura de drops no-borrador, prendas publicadas, sus colores y variantes
  activas, y ajustes públicos. Sin escritura.
- Pedidos: sin acceso público; `create_order_request` solo para `service_role`.
- `site_settings` no acepta un WhatsApp sin confirmar (restricción `site_settings_phone_confirmed`).

### Probar localmente

```bash
npm test            # incluye tests/db/migrations.test.ts (PGlite, sin Docker)
```

### Aplicar en un proyecto de desarrollo (cuando lo apruebes)

1. Crea un proyecto **de desarrollo** en Supabase (o una rama de desarrollo).
2. Aplica las migraciones: `supabase db push` con la CLI, o pega los `.sql` en el SQL Editor en orden.
3. Solo en desarrollo: ejecuta `supabase/seed.sql`.
4. Copia la URL y la llave publicable a `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL=…` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=…`.
5. `npm run dev`: la vista previa leerá Supabase.

Nunca pongas `SUPABASE_SERVICE_ROLE_KEY` en variables `NEXT_PUBLIC_*` ni en este sitio estático.

## Limitaciones conocidas

- Con hosting estático, el catálogo se congela en cada build. Para ver cambios de precio o stock en
  la tienda pública hay que reconstruir (o, en una fase siguiente, refrescar existencias en el
  cliente con la llave pública).
- El estado del drop sí se consulta en vivo al llegar a cero el contador (si Supabase está configurado).
