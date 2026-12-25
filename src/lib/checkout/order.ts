/**
 * Contrato de una solicitud de pedido (alvento.order-request/v3).
 *
 * Es lo que la tienda envía hoy por WhatsApp como ticket y lo que la futura
 * integración con Ibis CRM debe mapear: referencias estables, cantidades, importes
 * en centavos, cupón, prendas por cotizar, factura y estatus. Ver docs/IBIS-CRM.md.
 */
import type { ResolvedCart } from "@/lib/cart/cart";
import type { CatalogSourceName } from "@/lib/catalog/types";
import { discountFor, findPromo, type AppliedDiscount } from "./promo";

export const ORDER_SCHEMA = "alvento.order-request/v3" as const;

export type OrderChannel = "whatsapp";
/** Ciclo de vida que administrará Ibis CRM. La tienda solo crea `requested`. */
export type OrderStatus = "requested" | "confirmed" | "paid" | "fulfilled" | "cancelled";

export interface OrderLine {
  productId: string;
  variantId: string;
  sku: string | null;
  name: string;
  color: string;
  size: string;
  quantity: number;
  /** `null` = prenda por cotizar (sin precio confirmado). */
  unitPriceCents: number | null;
  lineTotalCents: number | null;
}

export interface OrderCustomer {
  name: string;
  city: string;
  note: string;
}

export const EMPTY_CUSTOMER: OrderCustomer = { name: "", city: "", note: "" };

export interface OrderRequest {
  schema: typeof ORDER_SCHEMA;
  reference: string;
  createdAt: string;
  channel: OrderChannel;
  status: "requested";
  currency: "MXN";
  lines: OrderLine[];
  units: number;
  /** Piezas sin precio confirmado (la tienda las cotiza). */
  quoteUnits: number;
  /** Suma de las líneas con precio. */
  subtotalCents: number;
  discount: AppliedDiscount | null;
  /** Código presentado (aunque aún no haya subtotal sobre el cual descontar). */
  promo: { code: string; percent: number; athlete: string | null } | null;
  /** Lo que la persona escribió para agilizar la entrega. No se guarda en el navegador. */
  customer: OrderCustomer;
  shipping: { status: "pending" | "quoted"; amountCents: number | null };
  /** Subtotal − descuento. `null` si hay prendas por cotizar. El envío se suma después. */
  estimatedTotalCents: number | null;
  invoiceRequested: boolean;
  source: { site: string; env: "preview" | "production"; catalog: CatalogSourceName };
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Referencia legible y sin caracteres ambiguos: ALV-7K3P9Q. */
export function createReference(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `ALV-${out}`;
}

/** Recorta espacios y saltos: el ticket queda de una línea por dato. */
function cleanCustomer(raw: OrderCustomer | undefined): OrderCustomer {
  const line = (v: string | undefined, max: number) => (v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  return { name: line(raw?.name, 60), city: line(raw?.city, 60), note: line(raw?.note, 240) };
}

export function buildOrderRequest(input: {
  cart: ResolvedCart;
  reference: string;
  now: Date;
  site: string;
  env: "preview" | "production";
  catalog: CatalogSourceName;
  promoCode?: string | null;
  invoiceRequested?: boolean;
  customer?: OrderCustomer;
}): OrderRequest {
  const lines: OrderLine[] = input.cart.ready.map((l) => ({
    productId: l.product.id,
    variantId: l.variant.id,
    sku: l.variant.sku,
    name: l.product.name,
    color: l.color.name,
    size: l.variant.size,
    quantity: l.line.quantity,
    unitPriceCents: l.unitPriceCents,
    lineTotalCents: l.lineTotalCents,
  }));
  const subtotalCents = lines.reduce((n, l) => n + (l.lineTotalCents ?? 0), 0);
  const quoteUnits = lines.filter((l) => l.unitPriceCents === null).reduce((n, l) => n + l.quantity, 0);
  const discount = discountFor(input.promoCode ?? null, subtotalCents);
  const promo = findPromo(input.promoCode ?? null);
  return {
    schema: ORDER_SCHEMA,
    reference: input.reference,
    createdAt: input.now.toISOString(),
    channel: "whatsapp",
    status: "requested",
    currency: "MXN",
    lines,
    units: lines.reduce((n, l) => n + l.quantity, 0),
    quoteUnits,
    subtotalCents,
    discount,
    promo: promo ? { code: promo.code, percent: promo.percent, athlete: promo.athlete?.name ?? null } : null,
    customer: cleanCustomer(input.customer),
    shipping: { status: "pending", amountCents: null },
    estimatedTotalCents: quoteUnits > 0 ? null : subtotalCents - (discount?.amountCents ?? 0),
    invoiceRequested: Boolean(input.invoiceRequested),
    source: { site: input.site, env: input.env, catalog: input.catalog },
  };
}
