/**
 * Modelo de dominio de la tienda ALVENTO.
 *
 * Las pantallas y el carrito dependen solo de estos tipos. Cada fuente de datos
 * (muestra de desarrollo, Supabase y, más adelante, Ibis CRM) se adapta a ellos.
 * Importes siempre en centavos MXN.
 */

export type Currency = "MXN";

export type SizeCode = "XS" | "S" | "M" | "L" | "XL" | "XXL";
export const SIZE_ORDER: readonly SizeCode[] = ["XS", "S", "M", "L", "XL", "XXL"];

/** Estado editorial de un registro. Solo `published` llega a la tienda pública. */
export type PublicationStatus = "draft" | "published" | "archived";

/**
 * Qué tan firme es un precio:
 * - `confirmed`: aprobado para vender.
 * - `reference`: precio de referencia o borrador (solo vista previa).
 * - `pending`: todavía sin precio.
 */
export type PriceStatus = "confirmed" | "reference" | "pending";

export type CategoryId = "hoodies" | "pants" | "sudaderas" | "playeras" | "chaquetas";

export interface Category {
  id: CategoryId;
  label: string;
  /** Singular para fichas: "Hoodie". */
  singular: string;
}

/** Ediciones del catálogo: las prendas son unisex; cambia la foto de portada. */
export type Edit = "ella" | "el";

export interface ProductColor {
  /** Slug estable del color dentro del producto: "negro", "gris-jaspe". */
  id: string;
  name: string;
  /** Muestra para el selector. */
  swatch: string;
  /**
   * Ids del manifiesto de fotos, en orden de galería:
   * frente, espalda y 2–3 fotos con modelo (lo que exista).
   */
  images: string[];
  /** Portada para las ediciones "Para ella" / "Para él" (si hay foto con modelo). */
  edits?: Partial<Record<Edit, string>>;
  /**
   * Prenda recortada (ids de src/data/recortes.generated.json): frente y espalda en el
   * mismo lienzo, para que flote y se dé la vuelta. Sin recorte se usa la primera foto.
   */
  cutout?: { front: string; back: string };
}

export interface Variant {
  /** Id estable (Supabase uuid o id de muestra). Clave del carrito. */
  id: string;
  productId: string;
  colorId: string;
  size: SizeCode;
  /** SKU con la convención del CRM: D{drop}-{NOMBRE8}-{COL3}-{TALLA}. */
  sku: string | null;
  /** Sobrescribe el precio del producto si existe. */
  priceCents: number | null;
  /**
   * Existencias confirmadas. `null` = sin dato confirmado (no se limita, pero
   * tampoco se promete disponibilidad).
   */
  stock: number | null;
  status: "active" | "hidden";
}

export interface SizeGuide {
  id: string;
  title: string;
  /** Talla con medidas tomadas de la ficha técnica. */
  measuredSizes: SizeCode[];
  rows: Array<{ code: string; label: string; values: Partial<Record<SizeCode, string>> }>;
  note: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: CategoryId;
  status: PublicationStatus;
  dropId: string | null;
  summary: string;
  description: string;
  details: string[];
  care: string[];
  priceCents: number | null;
  priceStatus: PriceStatus;
  currency: Currency;
  colors: ProductColor[];
  variants: Variant[];
  sizeGuide: SizeGuide | null;
  sortOrder: number;
}

export type DropStatus = "draft" | "announced" | "scheduled" | "live" | "closed";

export interface Drop {
  id: string;
  slug: string;
  /** Código público: "DROP 001". */
  code: string;
  /** Nombre comercial validado. `null` mientras no se confirme. */
  name: string | null;
  sequence: number;
  status: DropStatus;
  /** Instante inequívoco (ISO 8601 con zona) o `null` si no hay fecha. */
  launchAt: string | null;
  /** Zona horaria de origen del lanzamiento. */
  launchTimeZone: string;
  summary: string;
  heroImage: string | null;
  productIds: string[];
}

export type ChannelStatus = "confirmed" | "unconfirmed";

export interface SocialAccount {
  handle: string;
  url: string;
  /** De quién es, si no es la cuenta de la marca: "Instagram de Dalí". */
  owner?: string;
}

export interface SiteSettings {
  whatsapp: {
    /** Número E.164 sin "+" (ej. 5215512345678). Solo se usa si `status` es confirmed. */
    phone: string | null;
    status: ChannelStatus;
  };
  social: {
    instagram: SocialAccount | null;
    tiktok: SocialAccount | null;
    youtube: SocialAccount | null;
  };
  contactEmail: string | null;
  shipping: { status: ChannelStatus; summary: string };
  returns: { status: ChannelStatus; summary: string };
  currentDropId: string | null;
  nextDropId: string | null;
}

export interface LookbookLook {
  id: string;
  image: string;
  /** Prendas del look. Solo se enlaza "Ver prendas" si resuelven a fichas reales. */
  products: Array<{ productId: string; colorId: string }>;
}

/**
 * - `sample`: muestra de desarrollo (solo vista previa).
 * - `static`: datos confirmados en src/data/commercial.ts (sin backend).
 * - `supabase`: catálogo publicado en Supabase.
 */
export type CatalogSourceName = "sample" | "static" | "supabase";

export interface Catalog {
  source: CatalogSourceName;
  /** true cuando los datos son de prueba (solo vista previa). */
  isSample: boolean;
  categories: Category[];
  products: Product[];
  drops: Drop[];
  lookbook: LookbookLook[];
  settings: SiteSettings;
  generatedAt: string;
}
