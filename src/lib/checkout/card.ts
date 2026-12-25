/**
 * Pago con tarjeta (opcional). La tienda es estática: no puede cobrar sola ni guardar llaves.
 * Un servicio aparte (carpeta /pagos) crea el cobro en Stripe con los precios del catálogo y
 * regresa la dirección de su página segura; aquí nunca se escribe una tarjeta.
 *
 * Sin NEXT_PUBLIC_PAGOS_URL el botón no existe y el pedido sale por WhatsApp como siempre.
 */
import type { OrderRequest } from "./order";

export const CARD_ENDPOINT = (process.env.NEXT_PUBLIC_PAGOS_URL ?? "").trim().replace(/\/+$/, "");

/** Cómo se paga hoy: cambia solo el día que se conecte el cobro. */
export const HOW_TO_PAY = CARD_ENDPOINT
  ? "Con tarjeta desde tu carrito, en la página segura de Stripe. O mándanos tu pedido por WhatsApp y ahí quedamos en la forma de pago."
  : "En esta página no pagas nada. Nos llega tu pedido por WhatsApp, te confirmamos que sí hay y ahí mismo quedamos en la forma de pago.";

/** Lo que recibe el servicio. Sin importes a propósito: los pone él, desde el catálogo. */
export interface CardRequest {
  reference: string;
  items: Array<{ variantId: string; quantity: number }>;
  code: string | null;
  customer: { name: string; city: string; note: string };
  invoice: boolean;
}

export type CardError = "price" | "stock" | "network";
export type CardResult = { ok: true; url: string } | { ok: false; error: CardError };

/** Se puede cobrar solo si todo el pedido tiene precio confirmado. */
export function canPayByCard(order: OrderRequest | null, endpoint: string = CARD_ENDPOINT): order is OrderRequest {
  return endpoint !== "" && order !== null && order.estimatedTotalCents !== null && order.estimatedTotalCents > 0;
}

export function cardRequest(order: OrderRequest): CardRequest {
  return {
    reference: order.reference,
    items: order.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
    code: order.promo?.code ?? null,
    customer: order.customer,
    invoice: order.invoiceRequested,
  };
}

/** Pide el cobro. Nunca lanza; solo acepta páginas de pago de Stripe. */
export async function createCardCheckout(order: OrderRequest, options: { endpoint?: string; fetcher?: typeof fetch } = {}): Promise<CardResult> {
  const { endpoint = CARD_ENDPOINT, fetcher = fetch } = options;
  try {
    const response = await fetcher(`${endpoint}/cobro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cardRequest(order)),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await response.json().catch(() => null)) as { url?: unknown; error?: unknown } | null;
    if (!response.ok) return { ok: false, error: data?.error === "price" || data?.error === "stock" ? data.error : "network" };
    const url = typeof data?.url === "string" ? new URL(data.url) : null;
    if (!url || url.protocol !== "https:" || !(url.hostname === "checkout.stripe.com" || url.hostname.endsWith(".stripe.com"))) return { ok: false, error: "network" };
    return { ok: true, url: url.href };
  } catch {
    return { ok: false, error: "network" };
  }
}
