# Integración con Ibis CRM (siguiente fase)

Este documento define el punto de integración. **En esta fase no hay conexión al CRM ni panel
administrativo**: la tienda deja el contrato y los datos listos para que la integración mapee
referencias, cantidades, importes y estatus sin cambiar las pantallas.

## 1. Referencias estables

| Entidad | Id en la tienda | En Supabase | Ejemplo |
| --- | --- | --- | --- |
| Drop | `Drop.id` | `drops.external_ref` | `drp_001` |
| Prenda | `Product.id` | `products.external_ref` | `prd_hoodie_estructura_01` |
| Color | `ProductColor.id` (por prenda) | `product_colors.slug` | `negro`, `gris-jaspe` |
| Variante | `Variant.id` | `variants.external_ref` | `prd_hoodie_estructura_01__negro__m` |
| SKU | `Variant.sku` | `variants.sku` (único) | `D1-HOODIEES-NEG-M` |

- El **carrito** guarda solo `variantId` + cantidad + precio visto. Mientras los ids se conserven,
  una bolsa guardada sigue funcionando al cambiar de fuente (muestra → Supabase → Ibis).
- El **SKU** usa la misma convención que el módulo ALVENTO del CRM (`skuPlan`):
  `D{secuencia del drop}-{NOMBRE 8}-{COLOR 3}-{TALLA}` sin acentos ni símbolos
  (`src/lib/catalog/sku.ts`). Así los SKU que genere Ibis coinciden con los de la tienda.

## 2. Cómo actualizará Ibis el catálogo

La tienda lee el catálogo a través de un adaptador (`src/lib/catalog/`). Ibis debe escribir en
Supabase con la **llave de servicio** (solo servidor; nunca en el navegador):

| Dato | Tabla y columna | Efecto en la tienda |
| --- | --- | --- |
| Publicar / ocultar prenda | `products.status` (`draft` · `published` · `archived`) | Solo `published` aparece (RLS). |
| Precio | `products.price_cents` + `price_status = 'confirmed'` | Sin `confirmed` se muestra "Precio por confirmar" y no se puede pedir. |
| Precio especial por variante | `variants.price_cents` | Sobrescribe el de la prenda. |
| Inventario | `variants.stock` (entero ≥ 0, `null` = sin dato) | Limita cantidades; 0 = "Agotado"; ≤ 2 = "Últimas piezas". |
| Ocultar talla/color | `variants.status = 'hidden'` | Desaparece del selector. |
| Fotos | `product_colors.images` (ids del manifiesto o URLs de Storage) | Galería por color. |
| Drop | `drops.status` + `drops.launch_at` (timestamptz) | Contador, "Ver drop" y apertura de ventas. **El reloj nunca abre ventas**: manda `status = 'live'`. |
| Canales | `site_settings` | WhatsApp solo se guarda confirmado (restricción en la tabla). |

Como el sitio es estático, los cambios de catálogo se reflejan **al reconstruir** (`npm run build:pages`
o el workflow de Pages). Ibis puede disparar ese workflow por la API de GitHub tras sincronizar.
El contador consulta el estado vigente del drop en Supabase al llegar a cero, sin reconstruir.

## 3. Contrato de pedido `alvento.order-request/v3`

Definido en `src/lib/checkout/order.ts`. Hoy viaja como mensaje de WhatsApp e incluye una referencia
`ALV-XXXXXX` que la tienda y el CRM comparten.

```json
{
  "schema": "alvento.order-request/v3",
  "reference": "ALV-7K3P9Q",
  "createdAt": "2026-12-24T20:00:00.000Z",
  "channel": "whatsapp",
  "status": "requested",
  "currency": "MXN",
  "lines": [
    {
      "productId": "prd_hoodie_estructura_01",
      "variantId": "prd_hoodie_estructura_01__negro__m",
      "sku": "D1-HOODIEES-NEG-M",
      "name": "Hoodie Estructura 01",
      "color": "Negro",
      "size": "M",
      "quantity": 2,
      "unitPriceCents": 129000,
      "lineTotalCents": 258000
    }
  ],
  "units": 2,
  "reserves": [
    {
      "productId": "prd_sudadera_orbita",
      "variantId": "prd_sudadera_orbita__negro__m",
      "sku": null,
      "name": "Sudadera Órbita",
      "color": "Negro",
      "size": "M",
      "quantity": 1,
      "drop": "Drop 002"
    }
  ],
  "reserveUnits": 1,
  "quoteUnits": 0,
  "subtotalCents": 258000,
  "discount": { "code": "DALI10", "percent": 10, "label": "Apoyas a Dalí", "amountCents": 25800 },
  "promo": { "code": "DALI10", "percent": 10, "athlete": "Dalí" },
  "customer": { "name": "Aisha", "city": "Ciudad Guzmán", "note": "" },
  "shipping": { "status": "pending", "amountCents": null },
  "estimatedTotalCents": 232200,
  "invoiceRequested": false,
  "source": { "site": "https://tekataki.github.io/ALVENTO", "env": "production", "catalog": "supabase" }
}
```

`reserves` son las piezas **apartadas** de un drop que todavía no sale: no traen precio, no se cobran y no
cuentan en ningún importe. `lines` puede venir vacío si la persona solo apartó. En el CRM sirven para
saber qué producir y a quién avisarle.

Qué cambió contra la v2: `promo.athlete` (qué atleta trajo la venta) y `customer` (nombre, ciudad y
nota, opcionales; la tienda no los guarda). Los códigos de atleta siguen la regla del módulo de
influencers del CRM: de 3 a 20 letras o números, sin espacios ni acentos (`src/data/atletas.ts`).

### Estatus (los administra Ibis)

`requested` → `confirmed` (existencias y envío confirmados) → `paid` → `fulfilled`. En cualquier
punto: `cancelled`. La tienda solo crea `requested`.

### Servidor: `create_order_request`

`supabase/migrations/20261127000002_solicitudes.sql` crea `order_requests`, `order_request_lines` y
la función `create_order_request(reference, channel, lines jsonb, source jsonb)`:

- Vuelve a resolver **precio, existencias, publicación y estado del drop en la base**; ignora
  cualquier importe que mande el navegador.
- Rechaza precios no confirmados, drops cerrados, cantidades fuera de 1–10 o por encima del stock.
- Es atómica: si una línea falla, no queda la solicitud a medias.
- Solo `service_role` puede ejecutarla (RLS sin políticas públicas). Probado en
  `tests/db/migrations.test.ts`.

La conexión recomendada: una Edge Function de Supabase (o el backend de Ibis) recibe el JSON del
contrato, llama a `create_order_request` con la llave de servicio y responde la referencia. La
tienda estática no necesita cambios de UI: `useCheckout` ya construye el contrato. La función acepta hoy las líneas y la referencia; para guardar
código, atleta y datos de entrega hay que ampliarla en una migración nueva.

## 4. Lo que queda fuera de esta fase

- Panel administrativo y autenticación del CRM.
- Descuento de inventario al confirmar (lo hará Ibis al pasar a `confirmed`).
- Cálculo de envío. El pago con tarjeta está listo aparte, sin conectar (`pagos/README.md`).
- Datos personales del cliente (la tienda no los guarda; viajan solo en el WhatsApp del cliente).
