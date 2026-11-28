/**
 * Ticket de la solicitud para WhatsApp.
 * La persona envía el mensaje desde su WhatsApp; es una solicitud hasta que la
 * tienda confirme existencias, envío y pago.
 */
import { formatMXN } from "@/lib/money";
import type { OrderRequest } from "./order";

const RULE = "━━━━━━━━━━━━━━━━━━";

function ticketDate(iso: string, timeZone = "America/Mexico_City"): string {
  return new Intl.DateTimeFormat("es-MX", { timeZone, dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/** Ticket en texto plano (WhatsApp respeta *negritas* y los saltos de línea). */
export function buildOrderMessage(order: OrderRequest): string {
  const lines = order.lines.flatMap((l, i) => {
    const price =
      l.lineTotalCents !== null
        ? `${formatMXN(l.lineTotalCents)}${l.quantity > 1 && l.unitPriceCents !== null ? ` (${formatMXN(l.unitPriceCents)} c/u)` : ""}`
        : "Precio por cotizar";
    return [
      `${i + 1}. *${l.name}*`,
      `   ${l.color} · Talla ${l.size} · Cant. ${l.quantity}`,
      `   ${price}${l.sku ? ` · SKU ${l.sku}` : ""}`,
    ];
  });

  const allQuoted = order.quoteUnits > 0 && order.quoteUnits === order.units;
  const totals = [allQuoted ? "Subtotal: por cotizar" : `Subtotal: ${formatMXN(order.subtotalCents)} MXN`];
  if (order.quoteUnits > 0) totals.push(`Por cotizar: ${order.quoteUnits} ${order.quoteUnits === 1 ? "pieza" : "piezas"}`);
  if (order.discount) {
    totals.push(`Descuento ${order.discount.code} (−${order.discount.percent} %): −${formatMXN(order.discount.amountCents)}`);
  } else if (order.promo) {
    // Sin subtotal con precio todavía: el cupón viaja para aplicarse al cotizar.
    totals.push(`Cupón ${order.promo.code} (−${order.promo.percent} %): para aplicar en la cotización`);
  }
  totals.push("Envío: por calcular");
  totals.push(
    order.estimatedTotalCents !== null
      ? `*Total estimado: ${formatMXN(order.estimatedTotalCents)} MXN* + envío`
      : "*Total: se confirma con la cotización y el envío*",
  );

  return [
    "Hola, ALVENTO 👋 Quiero hacer este pedido:",
    "",
    `🧾 *TICKET ${order.reference}*`,
    ticketDate(order.createdAt),
    RULE,
    ...lines,
    RULE,
    ...totals,
    RULE,
    order.invoiceRequested ? "🧾 Necesito factura: te comparto mis datos fiscales por aquí." : "Factura: no la necesito.",
    "",
    "Entiendo que es una solicitud hasta que confirmen existencias, envío y pago.",
  ].join("\n");
}

/** wa.me con el texto URL-encoded. Devuelve null sin número válido. */
export function buildWhatsAppUrl(phone: string | null, message: string): string | null {
  if (!phone || !/^\d{10,15}$/.test(phone)) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/** Enlace de WhatsApp con un saludo (contacto, dudas de una prenda, registro). */
export function whatsappLink(phone: string | null, message: string): string | null {
  return buildWhatsAppUrl(phone, message);
}
