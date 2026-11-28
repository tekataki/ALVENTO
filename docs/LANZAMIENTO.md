# Lanzamiento: qué cambiar y qué confirmar

## Dónde se cambia cada cosa

| Quiero cambiar… | Archivo o variable |
| --- | --- |
| **Precios, existencias, publicar prendas** | `src/data/commercial.ts` → `publicLayer` (o Supabase: `products`, `variants`). Precio en centavos y `priceStatus: "confirmed"`. Sin precio confirmado, la prenda se pide **por cotizar** (el ticket lo dice y ALVENTO responde con el precio). |
| **Fecha y estado del drop** | `src/data/commercial.ts` → `publicLayer.drops` (`status: "scheduled"`, `launchAt: "2026-12-12T19:00:00-06:00"`; luego `"live"`). En Supabase: `drops.status`, `drops.launch_at`. |
| **Nombre, textos y fotos de una prenda** | `src/data/products.ts` (identidad, detalles, guía de tallas, fotos por color y edits "para ella / para él"). |
| **Textos de marca e historia** | `src/data/story.ts` (eslogan, manifiesto, 80/20, drops, registro, contacto, menú, `/historia`). Navegación: `src/data/navigation.ts`. |
| **Fotos** | Pon el original en `assets/photos/originales/` (o reemplaza `assets/photos/masters/<id>.jpg`), regístralo en `assets/photos/media.config.mjs` (alt y punto focal) y corre `npm run images:import && npm run images`. |
| **WhatsApp de ventas** | Confirmado: 341 218 7008 (`WHATSAPP_DEFAULT` en `src/config/store.config.ts`). Se puede cambiar con `NEXT_PUBLIC_WHATSAPP_PHONE`; `NEXT_PUBLIC_WHATSAPP_CONFIRMED=false` lo apaga. |
| **Redes** | Confirmadas: Instagram y YouTube `@7_wndal1`, TikTok `@alvento.com`. Variables `NEXT_PUBLIC_INSTAGRAM_HANDLE`, `NEXT_PUBLIC_TIKTOK_HANDLE`, `NEXT_PUBLIC_YOUTUBE_HANDLE` (sin @). |
| **Cupón de registro (15 %)** | `src/lib/checkout/promo.ts` (`PROMOS`, hoy `VIENTO15`). El cupón viaja en el ticket; ALVENTO lo valida antes de cobrar. |
| **Registro de correos** | Con Supabase configurado se guardan en `newsletter_subscribers` (migración `0003`, solo inserción pública). Sin Supabase, la persona confirma su registro por WhatsApp. |
| **Contacto, envíos y cambios** | `src/config/store.config.ts` (`contactEmail`, `shipping`, `returns` con `status: "confirmed"`). |
| **Dominio y metadatos de producción** | `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_BASE_PATH` (centralizados en `src/lib/site.ts`). |
| **Composición del hero** | `NEXT_PUBLIC_HERO_VARIANT` (`jardin` o `blanco`), `src/config/home.config.ts`. |
| **Shop the look** | `src/data/lookbook.ts` (fotos, prendas y posición de los puntos). |

## Ya confirmado

- WhatsApp 341 218 7008, Instagram/YouTube `@7_wndal1`, TikTok `@alvento.com`.
- Composición: **80 % algodón** (respira y se adapta al calor o al frío) y **20 % poliéster**
  (conserva la forma de la prenda).
- Catálogo del DROP 001: 2 hoodies y 2 pants (negro y gris jaspe).
- Promoción: 15 % al registrar el correo (código `VIENTO15`).

## Datos que debes confirmar antes de lanzar

1. **Precios en MXN.** Referencia del plan: Hoodie Estructura 01 = $1,290; la tienda anterior
   mostraba $799. El pants no tiene precio (se pide por cotizar). El plan menciona "Hoodie Doble
   Vía — $1,490" y "Playera Corriente — $590", pero no hay diseño ni fotos: **no se publicaron**.
2. **Nombres de las prendas.** "Hoodie Estructura 01" viene del plan; "Pants Estructura 01" es
   provisional (en la ficha técnica es "Design 2").
3. **Existencias por color y talla** (la muestra usa 2+2 hoodies en M/L, como el plan inicial).
4. **Tallas S, L y XL**: la guía solo tiene medidas de la talla M (ficha técnica).
5. **Fecha y hora del DROP 001** (y si abre como `live` o con contador).
6. **Condiciones del cupón** `VIENTO15` (¿una vez por persona?, ¿vigencia?, ¿aplica a todo?).
7. **Envíos, cambios y correo de contacto.**
8. **Dominio** (si no será `tekataki.github.io/ALVENTO`).
9. **Fotos que faltan**: el pants gris solo tiene foto con modelo (no hay foto de producto sola).
10. **Cuidados y acabados** tomados de la ficha técnica (400 g/m², puff print, bordado, flatlock):
    confirmar que coinciden con la producción final.

## Publicar (requiere tu aprobación)

El workflow **Publicar en GitHub Pages** (Actions → Run workflow) pide la versión:

- `vista-previa`: la tienda con datos de muestra señalados y sin indexar, para revisarla desde
  cualquier dispositivo en `https://tekataki.github.io/ALVENTO/`.
- `publica` (por defecto): solo datos confirmados. Úsala para el lanzamiento.

Para lanzar:

1. Llena `publicLayer` (o Supabase) con lo confirmado y las variables de canales.
2. Revisa localmente el perfil público: `npm run build:pages && npm run preview` → `http://localhost:4173/ALVENTO/`.
3. Corre el workflow con la versión `publica` (Settings → Pages → Source ya debe decir **GitHub Actions**).
