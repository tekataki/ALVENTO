# Lanzamiento: qué cambiar y qué confirmar

## Dónde se cambia cada cosa

| Quiero cambiar… | Archivo o variable |
| --- | --- |
| **Precios, existencias, publicar prendas** | `src/data/commercial.ts` → `publicLayer` (o Supabase: `products`, `variants`). Precio en centavos y `priceStatus: "confirmed"`. |
| **Fecha y estado del drop** | `src/data/commercial.ts` → `publicLayer.drops` (`status: "scheduled"`, `launchAt: "2026-12-12T19:00:00-06:00"`; luego `"live"`). En Supabase: `drops.status`, `drops.launch_at`. |
| **Nombre, textos y fotos de una prenda** | `src/data/products.ts` (identidad, detalles, guía de tallas, fotos por color). |
| **Fotos** | Reemplaza `assets/photos/masters/<id>.jpg` y corre `npm run images`; para añadir una foto nueva, regístrala en `assets/photos/media.config.mjs` (alt y punto focal). |
| **WhatsApp de ventas** | `NEXT_PUBLIC_WHATSAPP_PHONE` + `NEXT_PUBLIC_WHATSAPP_CONFIRMED=true` (ver `src/config/store.config.ts`). |
| **Redes** | `NEXT_PUBLIC_INSTAGRAM_HANDLE`, `NEXT_PUBLIC_TIKTOK_HANDLE` (sin @). Sin valor, no se muestra el icono. |
| **Contacto, envíos y cambios** | `src/config/store.config.ts` (`contactEmail`, `shipping`, `returns` con `status: "confirmed"`). |
| **Dominio y metadatos de producción** | `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_BASE_PATH` (centralizados en `src/lib/site.ts`). |
| **Composición del hero** | `NEXT_PUBLIC_HERO_VARIANT` (`jardin` o `blanco`), `src/config/home.config.ts`. |
| **Lookbook** | `src/data/lookbook.ts`. |

## Datos que debes confirmar antes de lanzar

1. **Precios en MXN.** Solo existe la referencia del plan: Hoodie Estructura 01 = $1,290. El pants no
   tiene precio. El plan menciona "Hoodie Doble Vía — $1,490" y "Playera Corriente — $590", pero no
   hay diseño ni fotos de esas piezas: **no se publicaron**.
2. **Nombres de las prendas.** "Hoodie Estructura 01" viene del plan; "Pants Estructura 01" es
   provisional (en la ficha técnica es "Design 2").
3. **Existencias por color y talla** (la muestra usa 2+2 hoodies en M/L, como el plan inicial).
4. **Tallas S, L y XL**: la guía solo tiene medidas de la talla M (ficha técnica).
5. **Fecha y hora del DROP 001** (y si abre como `live` o con contador).
6. **WhatsApp oficial**: el historial tenía destinos distintos; no se abre ninguno sin confirmar.
7. **Instagram**: `@7_WNDAL1` aparece como candidato; se omitió hasta confirmar. TikTok: sin enlace oficial.
8. **Envíos, cambios y correo de contacto.**
9. **Dominio** (si no será `tekataki.github.io/ALVENTO`).
10. **Materiales y cuidados** tomados de la ficha técnica (400 g/m², 80/20, puff print, bordado,
    flatlock): confirmar que coinciden con la producción final.

## Publicar (requiere tu aprobación)

El workflow **Publicar en GitHub Pages** (Actions → Run workflow) pide la versión:

- `vista-previa`: la tienda con datos de muestra señalados y sin indexar, para revisarla desde
  cualquier dispositivo en `https://tekataki.github.io/ALVENTO/`.
- `publica` (por defecto): solo datos confirmados. Úsala para el lanzamiento.

Para lanzar:

1. Llena `publicLayer` (o Supabase) con lo confirmado y las variables de canales.
2. Revisa localmente el perfil público: `npm run build:pages && npm run preview` → `http://localhost:4173/ALVENTO/`.
3. Corre el workflow con la versión `publica` (Settings → Pages → Source ya debe decir **GitHub Actions**).
