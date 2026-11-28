/**
 * Resumen de la solicitud para WhatsApp (o para copiar).
 * La persona envía el mensaje desde su WhatsApp; es una solicitud hasta que la
 * tienda confirme existencias, envío y pago.
 */
import { formatMXN } from "@/lib/money";
import type { OrderRequest } from "./order";

export function buildOrderMessage(order: OrderRequest): string {
  const lines = order.lines.map((l) => {
    const sku = l.sku ? ` · ${l.sku}` : "";
    return `• ${l.name} — ${l.color}, talla ${l.size} × ${l.quantity} = ${formatMXN(l.lineTotalCents)}${sku}`;
  });
  return [
    "Hola, ALVENTO. Quiero hacer esta solicitud:",
    "",
    ...lines,
    "",
    `Piezas: ${order.units}`,
    `Subtotal: ${formatMXN(order.subtotalCents)} MXN`,
    "Envío: por calcular",
    "Total: por confirmar con el envío",
    "",
    `Referencia: ${order.reference}`,
    "Entiendo que es una solicitud hasta que la tienda confirme existencias, envío y pago.",
  ].join("\n");
}

/** wa.me con el texto URL-encoded. Devuelve null sin número confirmado. */
export function buildWhatsAppUrl(phone: string | null, message: string): string | null {
  if (!phone || !/^\d{10,15}$/.test(phone)) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
