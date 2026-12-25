/**
 * Carrito de ALVENTO: estado puro, sin datos personales.
 *
 * Cada línea se identifica por la variante real (producto + color + talla), así dos
 * colores o tallas nunca se mezclan. Se persiste solo { variantId, cantidad, precio
 * visto } y al recuperar la bolsa se vuelve a resolver contra el catálogo canónico.
 */
import { checkPurchasable, findVariant, type BlockReason, type PurchaseCheck } from "@/lib/catalog/queries";
import type { Catalog, Product, ProductColor, Variant } from "@/lib/catalog/types";
import { sumCents } from "@/lib/money";

export interface CartLine {
  variantId: string;
  quantity: number;
  /** Precio unitario que vio la persona al añadir (para avisar si cambia). */
  seenPriceCents: number | null;
  addedAt: number;
}

export interface CartState {
  lines: CartLine[];
}

export const MAX_LINE_QUANTITY = 10;
export const STORAGE_KEY = "alvento:carrito:v1";

export type CartAction =
  | { type: "add"; variantId: string; quantity: number; max: number; priceCents: number | null; now: number }
  | { type: "set"; variantId: string; quantity: number; max: number }
  | { type: "swap"; from: string; to: string; max: number; priceCents: number | null }
  | { type: "remove"; variantId: string }
  | { type: "restore"; line: CartLine; index: number }
  | { type: "replace"; lines: CartLine[] }
  | { type: "clear" };

const clampQty = (qty: number, max: number) =>
  Math.max(0, Math.min(Math.trunc(qty) || 0, Math.max(0, Math.min(max, MAX_LINE_QUANTITY))));

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "add": {
      const existing = state.lines.find((l) => l.variantId === action.variantId);
      if (existing) {
        const quantity = clampQty(existing.quantity + action.quantity, action.max);
        if (quantity === existing.quantity) return state;
        return {
          lines: state.lines.map((l) =>
            l.variantId === action.variantId ? { ...l, quantity, seenPriceCents: action.priceCents } : l,
          ),
        };
      }
      const quantity = clampQty(action.quantity, action.max);
      if (quantity <= 0) return state;
      return {
        lines: [
          ...state.lines,
          { variantId: action.variantId, quantity, seenPriceCents: action.priceCents, addedAt: action.now },
        ],
      };
    }
    case "set": {
      const quantity = clampQty(action.quantity, action.max);
      if (quantity <= 0) return { lines: state.lines.filter((l) => l.variantId !== action.variantId) };
      return { lines: state.lines.map((l) => (l.variantId === action.variantId ? { ...l, quantity } : l)) };
    }
    case "swap": {
      // Cambio de talla: conserva su lugar y, si la talla nueva ya estaba, se juntan.
      const line = state.lines.find((l) => l.variantId === action.from);
      if (!line || action.from === action.to) return state;
      const twin = state.lines.find((l) => l.variantId === action.to);
      const quantity = clampQty(line.quantity + (twin?.quantity ?? 0), action.max);
      if (quantity <= 0) return state;
      const moved: CartLine = { ...line, variantId: action.to, quantity, seenPriceCents: action.priceCents };
      return { lines: state.lines.filter((l) => l !== twin).map((l) => (l === line ? moved : l)) };
    }
    case "remove":
      return { lines: state.lines.filter((l) => l.variantId !== action.variantId) };
    case "restore": {
      if (state.lines.some((l) => l.variantId === action.line.variantId)) return state;
      const lines = [...state.lines];
      lines.splice(Math.min(Math.max(action.index, 0), lines.length), 0, action.line);
      return { lines };
    }
    case "replace":
      return { lines: action.lines };
    case "clear":
      return { lines: [] };
    default:
      return state;
  }
}

// ── Persistencia ─────────────────────────────────────────────────────────────

/** Valida lo que venga de localStorage; descarta todo lo que no sea una línea válida. */
export function parseStoredCart(raw: string | null): CartLine[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as { v?: number; lines?: unknown };
    if (data?.v !== 1 || !Array.isArray(data.lines)) return [];
    const seen = new Set<string>();
    const lines: CartLine[] = [];
    for (const item of data.lines as Array<Record<string, unknown>>) {
      const variantId = typeof item?.variantId === "string" ? item.variantId : null;
      const quantity = Number(item?.quantity);
      if (!variantId || seen.has(variantId) || !Number.isFinite(quantity) || quantity < 1) continue;
      seen.add(variantId);
      lines.push({
        variantId,
        quantity: Math.min(Math.trunc(quantity), MAX_LINE_QUANTITY),
        // `null` (por cotizar o apartada) se conserva: Number(null) sería 0 y daría un aviso falso.
        seenPriceCents: typeof item.seenPriceCents === "number" && Number.isFinite(item.seenPriceCents) ? item.seenPriceCents : null,
        addedAt: Number.isFinite(Number(item?.addedAt)) ? Number(item.addedAt) : 0,
      });
    }
    return lines;
  } catch {
    return [];
  }
}

export function serializeCart(lines: CartLine[]): string {
  return JSON.stringify({ v: 1, lines });
}

// ── Resolución contra el catálogo ───────────────────────────────────────────

export type LineState = "ok" | BlockReason;

export interface ResolvedLine {
  line: CartLine;
  product: Product;
  variant: Variant;
  color: ProductColor;
  state: LineState;
  unitPriceCents: number | null;
  lineTotalCents: number | null;
  maxQuantity: number;
  /** Se puede pedir pero sin precio confirmado: la tienda lo cotiza por WhatsApp. */
  quote: boolean;
  /** Apartada de un drop que viene: no se cobra ni lleva precio. */
  reserve: boolean;
}

export interface CartNotice {
  id: string;
  variantId: string | null;
  message: string;
}

export interface ResolvedCart {
  lines: ResolvedLine[];
  /** Líneas que se pueden pedir hoy (con precio o por cotizar). Las apartadas no van aquí. */
  ready: ResolvedLine[];
  /** Piezas apartadas del próximo drop: no cuentan en subtotal, descuento ni pago. */
  reserves: ResolvedLine[];
  /** Todas las piezas del carrito, también las apartadas (el número del encabezado). */
  units: number;
  readyUnits: number;
  reserveUnits: number;
  /** Suma de las líneas con precio (las por cotizar no cuentan). */
  subtotalCents: number;
  /** Piezas que se pueden pedir pero esperan cotización. */
  quoteUnits: number;
}

export function lineLabel(product: Product, color: ProductColor, variant: Variant): string {
  return `${product.name} · ${color.name} · ${variant.size}`;
}

/** Resuelve las líneas contra el catálogo actual (sin modificar el estado). */
export function resolveCart(lines: CartLine[], catalog: Pick<Catalog, "products" | "drops">, allowReference: boolean): ResolvedCart {
  const resolved: ResolvedLine[] = [];
  for (const line of lines) {
    const ref = findVariant(catalog, line.variantId);
    if (!ref) continue;
    const check: PurchaseCheck = checkPurchasable(catalog, ref.product, ref.variant, allowReference);
    resolved.push({
      line,
      product: ref.product,
      variant: ref.variant,
      color: ref.color,
      state: check.ok ? "ok" : check.reason,
      unitPriceCents: check.ok ? check.unitPriceCents : null,
      lineTotalCents: check.ok && check.unitPriceCents !== null ? check.unitPriceCents * line.quantity : null,
      maxQuantity: check.ok ? Math.min(check.maxQuantity, MAX_LINE_QUANTITY) : 0,
      quote: check.ok && check.quote,
      reserve: check.ok && check.reserve,
    });
  }
  const ready = resolved.filter((l) => l.state === "ok" && !l.reserve);
  const reserves = resolved.filter((l) => l.reserve);
  return {
    lines: resolved,
    ready,
    reserves,
    units: resolved.reduce((n, l) => n + l.line.quantity, 0),
    readyUnits: ready.reduce((n, l) => n + l.line.quantity, 0),
    reserveUnits: reserves.reduce((n, l) => n + l.line.quantity, 0),
    subtotalCents: sumCents(ready.map((l) => l.lineTotalCents ?? 0)),
    quoteUnits: ready.filter((l) => l.quote).reduce((n, l) => n + l.line.quantity, 0),
  };
}

/**
 * Reconciliación al recuperar la bolsa (o cuando cambia el catálogo):
 * quita variantes inexistentes, ajusta cantidades al stock confirmado y
 * genera avisos legibles de cambios de precio y disponibilidad.
 */
export function reconcileCart(
  lines: CartLine[],
  catalog: Pick<Catalog, "products" | "drops">,
  allowReference: boolean,
  formatPrice: (cents: number) => string,
): { lines: CartLine[]; notices: CartNotice[] } {
  const next: CartLine[] = [];
  const notices: CartNotice[] = [];
  for (const line of lines) {
    const ref = findVariant(catalog, line.variantId);
    if (!ref) {
      notices.push({
        id: `missing:${line.variantId}`,
        variantId: null,
        message: "Quitamos una prenda que ya no está en la tienda.",
      });
      continue;
    }
    const label = lineLabel(ref.product, ref.color, ref.variant);
    const check = checkPurchasable(catalog, ref.product, ref.variant, allowReference);
    if (!check.ok) {
      // La línea se conserva para que la persona decida; no cuenta en el subtotal.
      next.push(line);
      if (check.reason === "sold_out") {
        notices.push({ id: `soldout:${line.variantId}`, variantId: line.variantId, message: `${label} se agotó.` });
      } else {
        notices.push({
          id: `blocked:${line.variantId}`,
          variantId: line.variantId,
          message: `${label}: ya no se puede pedir por ahora.`,
        });
      }
      continue;
    }
    let quantity = line.quantity;
    const max = Math.min(check.maxQuantity, MAX_LINE_QUANTITY);
    if (quantity > max) {
      quantity = max;
      notices.push({
        id: `clamp:${line.variantId}`,
        variantId: line.variantId,
        message: check.reserve
          ? `${label}: puedes apartar hasta ${max}.`
          : `${label}: ajustamos la cantidad a ${max} ${max === 1 ? "pieza" : "piezas"}, lo que hay disponible.`,
      });
    }
    if (check.reserve) {
      if (line.seenPriceCents !== null) {
        notices.push({
          id: `reserve:${line.variantId}`,
          variantId: line.variantId,
          message: `${label}: por ahora solo se aparta, sin pagar nada.`,
        });
      }
    } else if (line.seenPriceCents === null && check.unitPriceCents !== null) {
      // Se apartó o se pidió sin precio y ya lo tiene: que nadie se entere hasta el total.
      notices.push({
        id: `priced:${line.variantId}`,
        variantId: line.variantId,
        message: `${label} ya tiene precio: ${formatPrice(check.unitPriceCents)}.`,
      });
    } else if (line.seenPriceCents !== null && check.unitPriceCents !== null && line.seenPriceCents !== check.unitPriceCents) {
      notices.push({
        id: `price:${line.variantId}`,
        variantId: line.variantId,
        message: `${label} cambió de precio a ${formatPrice(check.unitPriceCents)}.`,
      });
    } else if (line.seenPriceCents !== null && check.unitPriceCents === null) {
      notices.push({
        id: `quote:${line.variantId}`,
        variantId: line.variantId,
        message: `${label}: el precio se confirma por WhatsApp.`,
      });
    }
    next.push({ ...line, quantity, seenPriceCents: check.unitPriceCents });
  }
  return { lines: next, notices };
}
