/**
 * Reglas de negocio puras sobre el catálogo (servidor y cliente).
 */
import { SIZE_ORDER, type Catalog, type Drop, type Product, type ProductColor, type Variant } from "./types";

export type Availability = "available" | "low" | "sold_out" | "unknown" | "unavailable";

/** Umbral de "Pocas piezas". */
export const LOW_STOCK = 2;
/** Tope por línea cuando no hay existencias confirmadas (la tienda confirma después). */
export const UNCONFIRMED_STOCK_MAX = 5;

export function availabilityOf(variant: Pick<Variant, "status" | "stock">): Availability {
  if (variant.status !== "active") return "unavailable";
  if (variant.stock === null) return "unknown";
  if (variant.stock <= 0) return "sold_out";
  if (variant.stock <= LOW_STOCK) return "low";
  return "available";
}

/** `drop_not_live` = el drop sigue en borrador o ya cerró. Uno anunciado o con fecha se aparta. */
export type BlockReason = "not_published" | "drop_not_live" | "unavailable" | "sold_out" | "price_pending";

export const blockReasonLabel: Record<BlockReason, string> = {
  not_published: "Esta prenda aún no se publica.",
  drop_not_live: "Este drop está cerrado.",
  unavailable: "Esta variante no está disponible.",
  sold_out: "Esta talla está agotada.",
  price_pending: "Precio por confirmar. Aún no se puede pedir.",
};

export interface PriceInfo {
  cents: number | null;
  /** `confirmed` vende; `reference` solo se muestra (y vende) en vista previa. */
  status: "confirmed" | "reference" | "pending";
}

/** Precio efectivo de una variante. `allowReference` = vista previa. */
export function priceOf(product: Product, variant: Variant | null, allowReference: boolean): PriceInfo {
  const cents = variant?.priceCents ?? product.priceCents;
  if (cents === null || product.priceStatus === "pending") return { cents: null, status: "pending" };
  if (product.priceStatus === "reference") {
    return allowReference ? { cents, status: "reference" } : { cents: null, status: "pending" };
  }
  return { cents, status: "confirmed" };
}

/**
 * - `quote`: se pide hoy, pero el precio lo confirma la tienda por WhatsApp.
 * - `reserve`: es de un drop que viene. Se aparta sin pagar nada y sin precio.
 */
export type PurchaseCheck =
  | { ok: true; unitPriceCents: number | null; maxQuantity: number; quote: boolean; reserve: boolean }
  | { ok: false; reason: BlockReason };

export function dropOf(catalog: Pick<Catalog, "drops">, product: Product): Drop | null {
  return product.dropId ? (catalog.drops.find((d) => d.id === product.dropId) ?? null) : null;
}

/** Un drop que ya se anunció (con fecha o sin ella) y todavía no abre: sus piezas se apartan. */
export function isUpcoming(drop: Pick<Drop, "status"> | null): boolean {
  return drop?.status === "announced" || drop?.status === "scheduled";
}

/**
 * ¿Se puede añadir esta variante al carrito? El reloj nunca abre ventas: manda el estado del drop.
 * Una prenda sin precio confirmado sí se puede pedir, pero "por cotizar" (`unitPriceCents: null`):
 * la tienda confirma el precio por WhatsApp y nunca se inventa un importe.
 * Las piezas de un drop anunciado se apartan (`reserve`): no se cobran ni llevan precio, aunque
 * ya lo tuvieran capturado, y un cero en existencias solo quiere decir que aún no se producen.
 */
export function checkPurchasable(
  catalog: Pick<Catalog, "drops">,
  product: Product,
  variant: Variant,
  allowReference: boolean,
): PurchaseCheck {
  if (product.status !== "published") return { ok: false, reason: "not_published" };
  const drop = dropOf(catalog, product);
  if (isUpcoming(drop)) {
    if (variant.status !== "active") return { ok: false, reason: "unavailable" };
    const planned = variant.stock !== null && variant.stock > 0 ? variant.stock : UNCONFIRMED_STOCK_MAX;
    return { ok: true, unitPriceCents: null, maxQuantity: Math.min(planned, UNCONFIRMED_STOCK_MAX), quote: false, reserve: true };
  }
  if (drop && drop.status !== "live") return { ok: false, reason: "drop_not_live" };
  const availability = availabilityOf(variant);
  if (availability === "unavailable") return { ok: false, reason: "unavailable" };
  if (availability === "sold_out") return { ok: false, reason: "sold_out" };
  const price = priceOf(product, variant, allowReference);
  const maxQuantity = variant.stock === null ? UNCONFIRMED_STOCK_MAX : Math.max(0, variant.stock);
  return { ok: true, unitPriceCents: price.cents, maxQuantity, quote: price.cents === null, reserve: false };
}

// ── Consultas ────────────────────────────────────────────────────────────────

export function publishedProducts(catalog: Pick<Catalog, "products">): Product[] {
  return catalog.products.filter((p) => p.status === "published").sort((a, b) => a.sortOrder - b.sortOrder);
}

export function productBySlug(catalog: Pick<Catalog, "products">, slug: string): Product | null {
  return catalog.products.find((p) => p.slug === slug && p.status === "published") ?? null;
}

export function productById(catalog: Pick<Catalog, "products">, id: string): Product | null {
  return catalog.products.find((p) => p.id === id) ?? null;
}

export function colorOf(product: Product, colorId: string | null | undefined): ProductColor {
  return product.colors.find((c) => c.id === colorId) ?? product.colors[0]!;
}

export function variantsOfColor(product: Product, colorId: string): Variant[] {
  return product.variants
    .filter((v) => v.colorId === colorId && v.status === "active")
    .sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size));
}

export interface VariantRef {
  product: Product;
  variant: Variant;
  color: ProductColor;
}

export function findVariant(catalog: Pick<Catalog, "products">, variantId: string): VariantRef | null {
  for (const product of catalog.products) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) return { product, variant, color: colorOf(product, variant.colorId) };
  }
  return null;
}

/** Resumen de disponibilidad de un color para la ficha de catálogo. */
export function colorAvailability(product: Product, colorId: string): Availability {
  const states = variantsOfColor(product, colorId).map(availabilityOf);
  if (!states.length) return "unavailable";
  if (states.some((s) => s === "available")) return "available";
  if (states.some((s) => s === "low")) return "low";
  if (states.some((s) => s === "unknown")) return "unknown";
  if (states.every((s) => s === "sold_out")) return "sold_out";
  return "unavailable";
}

/** Prendas publicadas de un look; vacío si alguna no resuelve. */
export function lookProducts(catalog: Pick<Catalog, "products">, items: Array<{ productId: string; colorId: string }>) {
  const resolved = items
    .map((item) => {
      const product = productById(catalog, item.productId);
      return product && product.status === "published" ? { product, color: colorOf(product, item.colorId) } : null;
    })
    .filter((x): x is { product: Product; color: ProductColor } => x !== null);
  return resolved.length === items.length ? resolved : [];
}

export function visibleDrops(catalog: Pick<Catalog, "drops">): Drop[] {
  return catalog.drops.filter((d) => d.status !== "draft").sort((a, b) => a.sequence - b.sequence);
}
