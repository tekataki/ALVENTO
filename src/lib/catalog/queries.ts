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

/** Las tallas que ya no hay: "S y XL agotadas". Vacío si están todas, o si no queda ninguna. */
export function soldOutLabel(variants: Variant[]): string {
  const gone = variants.filter((v) => ["sold_out", "unavailable"].includes(availabilityOf(v))).map((v) => v.size);
  if (!gone.length || gone.length === variants.length) return "";
  if (gone.length === 1) return `${gone[0]} agotada`;
  return `${gone.slice(0, -1).join(", ")} y ${gone.at(-1)} agotadas`;
}

export type BlockReason = "not_published" | "drop_not_live" | "unavailable" | "sold_out" | "price_pending";

export const blockReasonLabel: Record<BlockReason, string> = {
  not_published: "Esta prenda aún no se publica.",
  drop_not_live: "Se podrá pedir cuando abra el drop.",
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

export type PurchaseCheck =
  | { ok: true; unitPriceCents: number | null; maxQuantity: number; quote: boolean }
  | { ok: false; reason: BlockReason };

export function dropOf(catalog: Pick<Catalog, "drops">, product: Product): Drop | null {
  return product.dropId ? (catalog.drops.find((d) => d.id === product.dropId) ?? null) : null;
}

/**
 * ¿Se puede añadir esta variante al carrito? El reloj nunca abre ventas: manda el estado del drop.
 * Una prenda sin precio confirmado sí se puede pedir, pero "por cotizar" (`unitPriceCents: null`):
 * la tienda confirma el precio por WhatsApp y nunca se inventa un importe.
 */
export function checkPurchasable(
  catalog: Pick<Catalog, "drops">,
  product: Product,
  variant: Variant,
  allowReference: boolean,
): PurchaseCheck {
  if (product.status !== "published") return { ok: false, reason: "not_published" };
  const drop = dropOf(catalog, product);
  if (drop && drop.status !== "live") return { ok: false, reason: "drop_not_live" };
  const availability = availabilityOf(variant);
  if (availability === "unavailable") return { ok: false, reason: "unavailable" };
  if (availability === "sold_out") return { ok: false, reason: "sold_out" };
  const price = priceOf(product, variant, allowReference);
  const maxQuantity = variant.stock === null ? UNCONFIRMED_STOCK_MAX : Math.max(0, variant.stock);
  return { ok: true, unitPriceCents: price.cents, maxQuantity, quote: price.cents === null };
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
