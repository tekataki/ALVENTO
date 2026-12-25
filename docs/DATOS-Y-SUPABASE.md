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
| Vista previa (`NEXT_PUBLIC_SITE_ENV=preview`) | `sample` | Muestra de desarrollo **señalada** (aviso arriba, "Precio de muestra", `noindex`). |
| Producción sin Supabase | `static` | Datos confirmados de `src/data/commercial.ts` (hoy: catálogo vacío y "Fecha por anunciar"). |

La muestra **no puede** publicarse en producción (el build falla si se fuerza).

La migración `20261224000004_categorias.sql` suma sudaderas y chaquetas a las categorías. Los
recortes de cada prenda no se guardan en la base: la tienda los encuentra por el nombre de sus fotos
(`x-frente` y `x-espalda`, ver `src/lib/recortes.ts`).

### Modelo

`src/lib/catalog/types.ts` define `Product`, `ProductColor`, `Variant`, `Drop`, `SiteSettings` y
`LookbookLook`. Las pantallas y el carrito solo conocen estos tipos; `supabase-source.ts` convierte
las filas (`mapSupabaseRows`) y usa `external_ref` como id estable.

## Migraciones

```
supabase/
├── migrations/
│   ├── 20261127000001_catalogo.sql     drops, products, product_colors, variants, site_settings + RLS
│   ├── 20261127000002_solicitudes.sql  order_requests, order_request_lines, create_order_request()
│   └── 20261127000003_comunidad.sql    site_settings.youtube_handle + newsletter_subscribers (insert-only)
└── seed.sql                            muestra de DESARROLLO (npm run seed:generate)
```

Seguridad (patrón oficial de Supabase):

- RLS activado en todas las tablas; privilegios explícitos (`revoke all` + `grant select`).
- `anon`/`authenticated`: lectura de drops no-borrador, prendas publicadas, sus colores y variantes
  activas, y ajustes públicos. Sin escritura (salvo el registro de correos, abajo).
- Pedidos: sin acceso público; `create_order_request` solo para `service_role`.
- `site_settings` no acepta un WhatsApp sin confirmar (restricción `site_settings_phone_confirmed`).

### Migración 0003 · comunidad (registro 15 % y YouTube)

- `site_settings.youtube_handle text`: tercera red oficial. `mapSupabaseRows` la convierte en
  `settings.social.youtube` (`@handle` + `https://www.youtube.com/@handle`); vacía = no se muestra.
  Llena `instagram_handle` y `youtube_handle` con `alejandrodali_` y `7_wndal1` en tu proyecto; deja
  `tiktok_handle` vacío hasta tener cuenta (la semilla de desarrollo no llena redes; sin Supabase salen de
  `src/config/store.config.ts`).
- `newsletter_subscribers(id, email, consent, source, created_at)`: correos de quienes piden su
  código **VIENTO15** (15 % en la primera compra).
  - `email` único, en minúsculas, con formato válido y ≤ 254 caracteres (mismo criterio que
    `isValidEmail`); `consent` obligatorio y `true`; `source` ≤ 40 (`"home"`, `"web"`…).
  - **Insert-only** para la llave pública: `grant insert (email, consent, source)` a
    `anon`/`authenticated` y política `with check (consent)`. Sin `select`, `update` ni `delete`
    públicos: nadie con la llave pública puede leer ni contar la lista. `id` y `created_at` los
    pone la base.
  - Leer o exportar la lista: Table Editor del panel de Supabase o la llave de servicio en un
    servidor (nunca en este sitio).

Cómo lo usa la tienda (`src/lib/newsletter.ts` → `subscribe({ email, consent, source })`):

1. Valida el correo y el consentimiento antes de tocar la red.
2. Con `NEXT_PUBLIC_SUPABASE_URL` + llave pública inserta **sin pedir la fila de vuelta** (sin
   `.select()`: la tabla no se puede leer). Un correo repetido (`23505`) cuenta como éxito, así
   que registrarse dos veces se ve igual que la primera.
3. Sin Supabase devuelve `{ ok: true, stored: false }` y el registro ofrece **"Confirmar registro
   por WhatsApp"**: un mensaje con el correo que la propia persona envía.
4. El correo nunca se guarda en el navegador (ni `localStorage` ni `sessionStorage`); solo el
   código del cupón, al aplicarlo al carrito.

### Probar localmente

```bash
npm test            # incluye tests/db/migrations.test.ts y tests/db/comunidad.test.ts (PGlite, sin Docker)
```

`tests/db/comunidad.test.ts` comprueba que `anon` puede registrarse pero no leer, contar, cambiar
ni borrar; que la inserción pasa tal como la arma PostgREST cuando no se pide la fila
(`RETURNING 1` dentro de un CTE, sin permiso de lectura); que un duplicado da `23505`; que sin
consentimiento o con formato inválido no hay registro, y que `youtube_handle` llega a
`settings.social.youtube`. `tests/unit/newsletter.test.ts`
prueba `subscribe()` sin red (cliente inyectado y rama sin variables de entorno).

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
- El registro de correos es una inserción pública: no tiene límite de frecuencia ni captcha. Si
  aparece spam, la siguiente fase es moverlo a una Edge Function con verificación (y doble opt-in
  por correo) sin cambiar la interfaz de `subscribe()`.
- La restricción `unique (email)` responde `23505` a un correo ya registrado; alguien que use la
  API directamente podría deducir si un correo existe. La tienda no lo muestra (trata el duplicado
  como éxito); una Edge Function con `on conflict do nothing` lo cerraría del todo.
