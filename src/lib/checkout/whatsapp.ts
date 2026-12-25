/**
 * Ticket de la solicitud para WhatsApp.
 * La persona envía el mensaje desde su WhatsApp; es una solicitud hasta que la
 * tienda confirme existencias, envío y pago.
 */
import { formatMXN } from "@/lib/money";
import type { OrderRequest, OrderReserve } from "./order";

const RULE = "━━━━━━━━━━━━━━━━━━";
/** Espacio que no se parte: "10 %" siempre en el mismo renglón. */
const NB = String.fromCharCode(0xa0);

function ticketDate(iso: string, timeZone = "America/Mexico_City"): string {
  return new Intl.DateTimeFormat("es-MX", { timeZone, dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/** Lo apartado, como lo diría quien compra: qué piezas, de qué drop y que hoy no paga nada. */
function reserveLines(reserves: OrderReserve[]): string[] {
  const drops = [...new Set(reserves.map((r) => r.drop).filter((d): d is string => d !== null))];
  const one = reserves.length === 1 && reserves[0]!.quantity === 1;
  return [
    ...reserves.flatMap((r) => [
      `• *${r.name}*`,
      `   ${r.color} · Talla ${r.size} · Cant. ${r.quantity}${drops.length > 1 && r.drop ? ` · ${r.drop}` : ""}`,
    ]),
    `${drops.length === 1 ? `${one ? "Es" : "Son"} del ${drops[0]}. ` : ""}No pago nada todavía, nomás avísenme cuando ${one ? "salga" : "salgan"}.`,
  ];
}

const skuKeys = (lines: Array<{ sku: string | null; quantity: number }>) =>
  lines.flatMap((l) => (l.sku ? [`${l.sku}${l.quantity > 1 ? ` x${l.quantity}` : ""}`] : []));

/** Solo apartados: sin subtotal, envío ni factura, porque todavía no hay nada que cobrar. */
function buildReserveMessage(order: OrderRequest): string {
  const { name, note } = order.customer;
  const code = order.promo ? `Mi código ${order.promo.athlete ? `de atleta ${order.promo.code} (${order.promo.athlete})` : order.promo.code}: para cuando se puedan comprar` : null;
  const person = [name ? `Nombre: ${name}` : null, note ? `Nota: ${note}` : null, code].filter((v): v is string => v !== null);
  const keys = skuKeys(order.reserves);
  return [
    name ? `Hola, ALVENTO 👋 Soy ${name}. Quiero apartar:` : "Hola, ALVENTO 👋 Quiero apartar:",
    "",
    `🧾 *TICKET ${order.reference}*`,
    ticketDate(order.createdAt),
    RULE,
    ...reserveLines(order.reserves),
    ...(person.length ? [RULE, ...person] : []),
    "",
    "Entiendo que solo lo estoy apartando: el precio y la fecha me los confirman por aquí.",
    ...(keys.length ? ["", `Claves para apartar: ${keys.join(", ")}`] : []),
  ].join("\n");
}

/** Ticket en texto plano (WhatsApp respeta *negritas* y los saltos de línea). */
export function buildOrderMessage(order: OrderRequest): string {
  if (!order.lines.length && order.reserves.length) return buildReserveMessage(order);
  const lines = order.lines.flatMap((l, i) => {
    const price =
      l.lineTotalCents !== null
        ? `${formatMXN(l.lineTotalCents)}${l.quantity > 1 && l.unitPriceCents !== null ? ` (${formatMXN(l.unitPriceCents)} c/u)` : ""}`
        : "Precio por cotizar";
    return [
      `${i + 1}. *${l.name}*`,
      `   ${l.color} · Talla ${l.size} · Cant. ${l.quantity}`,
      `   ${price}`,
    ];
  });

  const allQuoted = order.quoteUnits > 0 && order.quoteUnits === order.units;
  const totals = [allQuoted ? "Subtotal: por cotizar" : `Subtotal: ${formatMXN(order.subtotalCents)} MXN`];
  if (order.quoteUnits > 0) totals.push(`Por cotizar: ${order.quoteUnits} ${order.quoteUnits === 1 ? "pieza" : "piezas"}`);
  // El código de atleta lleva su nombre: así se sabe qué venta llegó por quién.
  const codeLabel = order.promo ? (order.promo.athlete ? `Código de atleta ${order.promo.code} (${order.promo.athlete})` : `Cupón ${order.promo.code}`) : "";
  if (order.discount && order.promo) {
    totals.push(`${codeLabel} −${order.discount.percent}${NB}%: −${formatMXN(order.discount.amountCents)}`);
  } else if (order.promo) {
    // Sin subtotal con precio todavía: el código viaja para aplicarse al cotizar.
    totals.push(`${codeLabel} −${order.promo.percent}${NB}%: para aplicar en la cotización`);
  }
  totals.push("Envío: por calcular");
  totals.push(
    order.estimatedTotalCents !== null
      ? `*Total estimado: ${formatMXN(order.estimatedTotalCents)} MXN* + envío`
      : "*Total: se confirma con la cotización y el envío*",
  );

  // Las claves son para quien surte el pedido: al final, sin estorbar la lectura.
  const keys = skuKeys(order.lines);
  const reserveKeys = skuKeys(order.reserves);

  const { name, city, note } = order.customer;
  const person = [
    name ? `Nombre: ${name}` : null,
    city ? `Ciudad: ${city}` : null,
    order.invoiceRequested ? "🧾 Necesito factura: te comparto mis datos fiscales por aquí." : null,
    note ? `Nota: ${note}` : null,
  ].filter((v): v is string => v !== null);

  return [
    name ? `Hola, ALVENTO 👋 Soy ${name} y quiero hacer este pedido:` : "Hola, ALVENTO 👋 Quiero hacer este pedido:",
    "",
    `🧾 *TICKET ${order.reference}*`,
    ticketDate(order.createdAt),
    RULE,
    ...lines,
    RULE,
    ...totals,
    ...(order.reserves.length ? [RULE, "*Quiero apartar:*", ...reserveLines(order.reserves)] : []),
    ...(person.length ? [RULE, ...person] : []),
    "",
    "Entiendo que es una solicitud hasta que confirmen existencias, envío y pago.",
    ...(keys.length ? ["", `Claves para surtir: ${keys.join(", ")}`] : []),
    ...(reserveKeys.length ? [`${keys.length ? "" : "\n"}Claves para apartar: ${reserveKeys.join(", ")}`] : []),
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
