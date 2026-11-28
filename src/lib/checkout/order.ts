/**
 * Contrato mínimo de una solicitud de pedido (alvento.order-request/v1).
 *
 * Es lo que la tienda entrega hoy (por WhatsApp o resumen copiado) y lo que la
 * futura integración con Ibis CRM debe mapear: referencias estables, cantidades,
 * importes en centavos y estatus. Ver docs/IBIS-CRM.md.
 */
import type { ResolvedCart } from "@/lib/cart/cart";
import type { CatalogSourceName } from "@/lib/catalog/types";

export const ORDER_SCHEMA = "alvento.order-request/v1" as const;

export type OrderChannel = "whatsapp" | "copy";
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
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface OrderRequest {
  schema: typeof ORDER_SCHEMA;
  reference: string;
  createdAt: string;
  channel: OrderChannel;
  status: "requested";
  currency: "MXN";
  lines: OrderLine[];
  units: number;
  subtotalCents: number;
  shipping: { status: "pending" | "quoted"; amountCents: number | null };
  /** `null` mientras el envío esté pendiente. */
  totalCents: number | null;
  source: { site: string; env: "preview" | "production"; catalog: CatalogSourceName };
}

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** Referencia legible y sin caracteres ambiguos: ALV-7K3P9Q. */
export function createReference(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `ALV-${out}`;
}

export function buildOrderRequest(input: {
  cart: ResolvedCart;
  channel: OrderChannel;
  reference: string;
  now: Date;
  site: string;
  env: "preview" | "production";
  catalog: CatalogSourceName;
}): OrderRequest {
  const lines: OrderLine[] = input.cart.ready.map((l) => ({
    productId: l.product.id,
    variantId: l.variant.id,
    sku: l.variant.sku,
    name: l.product.name,
    color: l.color.name,
    size: l.variant.size,
    quantity: l.line.quantity,
    unitPriceCents: l.unitPriceCents!,
    lineTotalCents: l.lineTotalCents!,
  }));
  return {
    schema: ORDER_SCHEMA,
    reference: input.reference,
    createdAt: input.now.toISOString(),
    channel: input.channel,
    status: "requested",
    currency: "MXN",
    lines,
    units: lines.reduce((n, l) => n + l.quantity, 0),
    subtotalCents: lines.reduce((n, l) => n + l.lineTotalCents, 0),
    shipping: { status: "pending", amountCents: null },
    totalCents: null,
    source: { site: input.site, env: input.env, catalog: input.catalog },
  };
}
