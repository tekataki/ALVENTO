/**
 * Arma el cobro de un pedido para Stripe Checkout. Función pura: recibe lo que mandó la
 * tienda y el catálogo, y regresa los parámetros o por qué no se puede cobrar.
 *
 * Regla de oro: los importes salen SIEMPRE del catálogo. De la página solo se aceptan ids,
 * cantidades, el código y los datos de contacto; un precio que venga de fuera se ignora.
 */
import { MAX_LINE_QUANTITY, resolveCart, type CartLine } from "@/lib/cart/cart";
import type { Catalog } from "@/lib/catalog/types";
import { buildOrderRequest, type OrderRequest } from "@/lib/checkout/order";

export type CobroError = "request" | "price" | "stock";

export interface Cobro {
  order: OrderRequest;
  /** Descuento de un solo uso con el importe exacto que vio la persona. `null` = sin código. */
  coupon: URLSearchParams | null;
  /** Parámetros de POST /v1/checkout/sessions (falta sumar el cupón ya creado). */
  session: URLSearchParams;
}

export interface CobroOptions {
  catalog: Catalog;
  /** Dirección pública de la tienda, sin barra final. */
  site: string;
  /** Envío fijo en centavos. `null` = el envío se cotiza aparte por WhatsApp. */
  shippingCents: number | null;
  now: Date;
}

const REFERENCE = /^ALV-[2-9A-HJ-NP-Z]{6}$/;
const MAX_ITEMS = 20;
/** La página de pago caduca rápido: hay pocas piezas por talla. Mínimo de Stripe: 30 min. */
const EXPIRES_MIN = 45;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

function readLines(value: unknown): CartLine[] | null {
  if (!Array.isArray(value) || !value.length || value.length > MAX_ITEMS) return null;
  const seen = new Set<string>();
  const lines: CartLine[] = [];
  for (const item of value as Array<Record<string, unknown> | null>) {
    const variantId = item?.variantId;
    const quantity = item?.quantity;
    if (typeof variantId !== "string" || variantId.length > 120 || seen.has(variantId)) return null;
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) return null;
    seen.add(variantId);
    lines.push({ variantId, quantity, seenPriceCents: null, addedAt: 0 });
  }
  return lines;
}

export function prepareCobro(body: unknown, options: CobroOptions): { ok: true; cobro: Cobro } | { ok: false; error: CobroError } {
  const data = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const lines = readLines(data.items);
  const reference = text(data.reference, 20);
  if (!lines || !REFERENCE.test(reference)) return { ok: false, error: "request" };

  const cart = resolveCart(lines, options.catalog, false);
  // Todo lo pedido tiene que existir, poderse vender y alcanzar.
  if (cart.lines.length !== lines.length || cart.ready.length !== lines.length) return { ok: false, error: "stock" };
  if (cart.ready.some((l) => l.line.quantity > l.maxQuantity)) return { ok: false, error: "stock" };
  if (cart.ready.some((l) => l.unitPriceCents === null)) return { ok: false, error: "price" };

  const customer = (typeof data.customer === "object" && data.customer !== null ? data.customer : {}) as Record<string, unknown>;
  const order = buildOrderRequest({
    cart,
    reference,
    now: options.now,
    site: options.site,
    env: "production",
    catalog: options.catalog.source,
    promoCode: text(data.code, 40) || null,
    invoiceRequested: data.invoice === true,
    customer: { name: text(customer.name, 200), city: text(customer.city, 200), note: text(customer.note, 400) },
  });

  const session = new URLSearchParams({
    mode: "payment",
    locale: "es-419",
    client_reference_id: order.reference,
    success_url: `${options.site}/?pago=listo`,
    cancel_url: `${options.site}/?pago=cancelado`,
    expires_at: String(Math.floor(options.now.getTime() / 1000) + EXPIRES_MIN * 60),
    "phone_number_collection[enabled]": "true",
    "shipping_address_collection[allowed_countries][0]": "MX",
    "payment_intent_data[description]": `ALVENTO, pedido ${order.reference}`,
  });
  order.lines.forEach((line, i) => {
    const at = `line_items[${i}]`;
    session.set(`${at}[quantity]`, String(line.quantity));
    session.set(`${at}[price_data][currency]`, "mxn");
    session.set(`${at}[price_data][unit_amount]`, String(line.unitPriceCents));
    session.set(`${at}[price_data][product_data][name]`, line.name);
    session.set(`${at}[price_data][product_data][description]`, `${line.color}, talla ${line.size}${line.sku ? ` (${line.sku})` : ""}`);
  });
  if (options.shippingCents !== null) {
    session.set("shipping_options[0][shipping_rate_data][type]", "fixed_amount");
    session.set("shipping_options[0][shipping_rate_data][display_name]", "Envío");
    session.set("shipping_options[0][shipping_rate_data][fixed_amount][amount]", String(options.shippingCents));
    session.set("shipping_options[0][shipping_rate_data][fixed_amount][currency]", "mxn");
  }
  // Lo que ALVENTO necesita ver en Stripe junto al pago (y para saber qué atleta trajo la venta).
  const notes: Record<string, string> = {
    pedido: order.reference,
    codigo: order.promo?.code ?? "",
    atleta: order.promo?.athlete ?? "",
    nombre: order.customer.name,
    ciudad: order.customer.city,
    nota: order.customer.note,
    factura: order.invoiceRequested ? "sí" : "",
  };
  for (const [key, value] of Object.entries(notes)) if (value) session.set(`metadata[${key}]`, value);

  const coupon = order.discount
    ? new URLSearchParams({
        amount_off: String(order.discount.amountCents),
        currency: "mxn",
        duration: "once",
        max_redemptions: "1",
        name: `Código ${order.discount.code}, −${order.discount.percent} %`.slice(0, 40),
      })
    : null;

  return { ok: true, cobro: { order, coupon, session } };
}
