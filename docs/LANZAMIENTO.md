# Lanzamiento: qué cambiar y qué confirmar

## Dónde se cambia cada cosa

| Quiero cambiar… | Archivo o variable |
| --- | --- |
| **Atletas y sus códigos** | `src/data/atletas.ts`: un renglón por persona (código, nombre, disciplina, descuento, estado). `"activo"` sirve en la tienda pública, `"prueba"` solo en la vista previa y `"pausado"` lo apaga. Su enlace para compartir es `…/ALVENTO/?atleta=SUCODIGO`: aplica el código solo. El pedido llega con el nombre del atleta. |
| **Precios, existencias, publicar prendas** | `src/data/commercial.ts` → `publicLayer` (o Supabase: `products`, `variants`). Precio en centavos y `priceStatus: "confirmed"`. Sin precio confirmado, la prenda se pide **por cotizar** (el ticket lo dice y ALVENTO responde con el precio). |
| **Fecha y estado del drop** | `src/data/commercial.ts` → `publicLayer.drops` (`status: "scheduled"`, `launchAt: "2026-12-12T19:00:00-06:00"`; luego `"live"`). En Supabase: `drops.status`, `drops.launch_at`. |
| **Nombre, textos y fotos de una prenda** | `src/data/products.ts` (identidad, detalles, guía de tallas, fotos por color, "En ella / En él" y `cutout`: el recorte de frente y espalda con el que gira). |
| **Textos de marca e historia** | `src/data/story.ts` (eslogan, hero, barra de arriba, registro, `/historia`). Navegación: `src/data/navigation.ts`. Dudas: `src/components/home/Dudas.tsx`. |
| **Fotos** | Pon el original en `assets/photos/originales/` (o reemplaza `assets/photos/masters/<id>.jpg`), regístralo en `assets/photos/media.config.mjs` (alt y punto focal) y corre `npm run images:import && npm run images`. Si la prenda gira, su recorte va en `assets/photos/recortes/<id>-frente.webp` y `-espalda.webp` (1200×1200, transparente, misma escala) y corre `npm run recortes`. |
| **WhatsApp de ventas** | Confirmado: 341 218 7008 (`WHATSAPP_DEFAULT` en `src/config/store.config.ts`). Se puede cambiar con `NEXT_PUBLIC_WHATSAPP_PHONE`; `NEXT_PUBLIC_WHATSAPP_CONFIRMED=false` lo apaga. |
| **Redes** | Instagram `@alejandrodali_`, TikTok y YouTube `@7_wndal1`. Variables `NEXT_PUBLIC_INSTAGRAM_HANDLE`, `NEXT_PUBLIC_TIKTOK_HANDLE`, `NEXT_PUBLIC_YOUTUBE_HANDLE` (sin @). |
| **Cupón de registro (10 %)** | `src/lib/checkout/promo.ts` (`WELCOME`, hoy `VIENTO10`): se cambia ese renglón y toda la tienda dice lo mismo. El cupón viaja en el ticket; ALVENTO lo valida antes de cobrar. |
| **Registro de correos** | Con Supabase configurado se guardan en `newsletter_subscribers` (migración `0003`, solo inserción pública). Sin Supabase, la persona confirma su registro por WhatsApp. |
| **Contacto, envíos y cambios** | `src/config/store.config.ts` (`contactEmail`, `shipping`, `returns` con `status: "confirmed"`). |
| **Dominio y metadatos de producción** | `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_BASE_PATH` (centralizados en `src/lib/site.ts`). |
| **Qué pieza del 002 ya es segura** | `src/data/story.ts` → `seleccion.piezas`: `"confirmada"` o `"borrador"`. Las confirmadas dicen «Apartar la mía»; los borradores, «Voto por esta». |
| **Video del hero** | `public/media/video/hero-pc*` y `hero-cel*` (mp4, AV1 y póster del primer cuadro). |
| **La vuelta de una prenda** | `npm run giros -- <carpeta con 48 PNG> <id> 640 <recorte>`. Si al arrastrarla gira en contra del dedo, se vuelve a armar con `al-reves` al final; si quedaron pedacitos blancos del fondo en ropa oscura, con `sin-blancos`. El programa arma también la foto nítida en la postura en la que para. Sin vuelta, la prenda se voltea con sus dos fotos. |
| **Fotos de `/lookbook/`** | `src/data/lookbook.ts` (foto y prendas que trae). |
| **Pago con tarjeta** | `pagos/README.md`. |

## Ya confirmado

- WhatsApp 341 218 7008, Instagram `@alejandrodali_`, TikTok y YouTube `@7_wndal1`.
- Composición: **80 % algodón** (respira y se adapta al calor o al frío) y **20 % poliéster**
  (conserva la forma de la prenda).
- Catálogo del DROP 001: 2 hoodies y 2 pants (negro y gris jaspe).
- Promoción: 10 % al registrar el correo (código `VIENTO10`). Dalí lo bajó de 15 % el 30 de diciembre de 2026.

## Drop 002 (en la vista previa, todavía no se vende)

Sudadera Órbita (confirmada), Chaqueta Piloto, Playera Hierro y Hoodie Norte (borradores). Se
**apartan** desde la portada con su talla: entran al carrito sin precio, no se cobra nada y el ticket de
WhatsApp las pone aparte. En «¿Cuál sale primero?» se vota por las que siguen en borrador. **Las fotos
están hechas con IA a partir de los diseños** y la tienda lo dice. Antes de venderlas faltan: muestra física,
tela y gramaje, medidas, precio, existencias y fotos reales.

## Datos que debes confirmar antes de lanzar

1. **Precios en MXN.** Referencia del plan: Hoodie Estructura 01 = $1,290; la tienda anterior
   mostraba $799. El pants no tiene precio (se pide por cotizar). El plan menciona "Hoodie Doble
   Vía — $1,490" y "Playera Corriente — $590", pero no hay diseño ni fotos: **no se publicaron**.
2. **Nombres de las prendas.** "Hoodie Estructura 01" viene del plan; "Pants Estructura 01" es
   provisional (en la ficha técnica es "Design 2").
3. **Existencias por color y talla** (la muestra usa 2+2 hoodies en M/L, como el plan inicial).
4. **Tallas S, L y XL**: la guía solo tiene medidas de la talla M (ficha técnica).
5. **Fecha y hora del DROP 001** (y si abre como `live` o con contador).
6. **Condiciones de los códigos**: `VIENTO10` (¿una vez por persona?, ¿vigencia?) y los de atleta
   (cuánto descuento y cuánto gana cada quien). Hoy solo se aplica un código por pedido. Hoy el de
   registro y el de atleta dan lo mismo (10 %), así que nadie pierde por usar el del atleta.
7. **Envíos, cambios y correo de contacto.**
8. **Dominio** (si no será `tekataki.github.io/ALVENTO`).
9. **Fotos reales**: todas las de ahora están hechas con IA, y la tienda lo dice en Dudas. Cuando haya
   prendas, cambia primero las de producto.
10. **Cuidados y acabados** tomados de la ficha técnica (400 g/m², puff print, bordado, flatlock):
    confirmar que coinciden con la producción final.
11. **Aviso de privacidad** con tus datos de contacto, antes de guardar correos en una base.
12. **Redes de la marca**: hoy salen tus cuentas personales («Instagram de Dalí»). Cuando ALVENTO tenga
    las suyas, abre el enlace antes de cambiarlo.

## Publicar (requiere tu aprobación)

El workflow **Publicar en GitHub Pages** (Actions → Run workflow) pide la versión:

- `vista-previa`: la tienda con datos de muestra señalados y sin indexar, para revisarla desde
  cualquier dispositivo en `https://tekataki.github.io/ALVENTO/`.
- `publica` (por defecto): solo datos confirmados. Úsala para el lanzamiento.

Para lanzar:

1. Llena `publicLayer` (o Supabase) con lo confirmado y las variables de canales.
2. Revisa localmente el perfil público: `npm run build:pages && npm run preview` → `http://localhost:4173/ALVENTO/`.
3. Corre el workflow con la versión `publica` (Settings → Pages → Source ya debe decir **GitHub Actions**).
