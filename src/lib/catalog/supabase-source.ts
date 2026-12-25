/**
 * Adaptador Supabase → modelo de dominio.
 *
 * Lee con la llave pública (publishable/anon). RLS deja ver solo drops no-borrador,
 * prendas publicadas, sus colores y variantes activas (supabase/migrations).
 * Los ids de dominio usan `external_ref` cuando existe para que el carrito, los
 * SKU y la futura integración con Ibis CRM compartan referencias estables.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { categories } from "@/data/products";
import { lookbook } from "@/data/lookbook";
import { storeConfig, normalizeWhatsAppPhone } from "@/config/store.config";
import { cutoutFor } from "@/lib/recortes";
import type {
  Catalog,
  CategoryId,
  Drop,
  DropStatus,
  PriceStatus,
  Product,
  ProductColor,
  PublicationStatus,
  SiteSettings,
  SizeCode,
  SizeGuide,
  Variant,
} from "./types";

export interface SupabaseEnv {
  url: string;
  key: string;
}

export function readSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  return url && key ? { url, key } : null;
}

export function createPublicClient(env: SupabaseEnv): SupabaseClient {
  return createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

// ── Filas tal como las devuelve PostgREST ────────────────────────────────────
export interface DropRow {
  id: string;
  external_ref: string | null;
  slug: string;
  code: string;
  name: string | null;
  sequence: number;
  status: DropStatus;
  launch_at: string | null;
  launch_time_zone: string;
  summary: string;
  hero_image: string | null;
}

export interface ColorRow {
  id: string;
  slug: string;
  name: string;
  swatch: string;
  images: string[];
  sort_order: number;
}

export interface VariantRow {
  id: string;
  external_ref: string | null;
  color_id: string;
  size: SizeCode;
  sku: string | null;
  price_cents: number | null;
  stock: number | null;
  status: "active" | "hidden";
}

export interface ProductRow {
  id: string;
  external_ref: string | null;
  slug: string;
  name: string;
  category: CategoryId;
  status: PublicationStatus;
  drop_id: string | null;
  summary: string;
  description: string;
  details: string[];
  care: string[];
  price_cents: number | null;
  price_status: PriceStatus;
  currency: "MXN";
  size_guide: SizeGuide | null;
  sort_order: number;
  product_colors: ColorRow[];
  variants: VariantRow[];
}

export interface SettingsRow {
  whatsapp_phone: string | null;
  whatsapp_status: "confirmed" | "unconfirmed";
  instagram_handle: string | null;
  tiktok_handle: string | null;
  /** Migración 0003. Opcional para bases que aún no la aplican. */
  youtube_handle?: string | null;
  contact_email: string | null;
  shipping_status: "confirmed" | "unconfirmed";
  shipping_summary: string;
  returns_status: "confirmed" | "unconfirmed";
  returns_summary: string;
  current_drop_id: string | null;
  next_drop_id: string | null;
}

const ref = (row: { id: string; external_ref: string | null }) => row.external_ref || row.id;

/** Convierte filas de Supabase en el modelo de la tienda. Puro y probado en tests/unit. */
export function mapSupabaseRows(input: {
  drops: DropRow[];
  products: ProductRow[];
  settings: SettingsRow | null;
}): Omit<Catalog, "generatedAt"> {
  const dropRefById = new Map(input.drops.map((d) => [d.id, ref(d)]));

  const drops: Drop[] = input.drops
    .map((d) => ({
      id: ref(d),
      slug: d.slug,
      code: d.code,
      name: d.name,
      sequence: d.sequence,
      status: d.status,
      launchAt: d.launch_at,
      launchTimeZone: d.launch_time_zone || "America/Mexico_City",
      summary: d.summary,
      heroImage: d.hero_image,
      productIds: [] as string[],
    }))
    .sort((a, b) => a.sequence - b.sequence);

  const products: Product[] = input.products
    .map((p) => {
      const productId = ref(p);
      const colorSlugById = new Map(p.product_colors.map((c) => [c.id, c.slug]));
      const colors: ProductColor[] = [...p.product_colors]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((c) => ({ id: c.slug, name: c.name, swatch: c.swatch, images: c.images ?? [], cutout: cutoutFor(c.images ?? []) }));
      const variants: Variant[] = p.variants
        .filter((v) => colorSlugById.has(v.color_id))
        .map((v) => ({
          id: ref(v),
          productId,
          colorId: colorSlugById.get(v.color_id)!,
          size: v.size,
          sku: v.sku,
          priceCents: v.price_cents,
          stock: v.stock,
          status: v.status,
        }));
      return {
        id: productId,
        slug: p.slug,
        name: p.name,
        category: p.category,
        status: p.status,
        dropId: p.drop_id ? (dropRefById.get(p.drop_id) ?? null) : null,
        summary: p.summary,
        description: p.description,
        details: p.details ?? [],
        care: p.care ?? [],
        priceCents: p.price_cents,
        priceStatus: p.price_status,
        currency: "MXN" as const,
        colors,
        variants,
        sizeGuide: p.size_guide,
        sortOrder: p.sort_order,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  for (const drop of drops) {
    drop.productIds = products.filter((p) => p.dropId === drop.id).map((p) => p.id);
  }

  const s = input.settings;
  const phone = s?.whatsapp_status === "confirmed" ? normalizeWhatsAppPhone(s.whatsapp_phone) : null;
  const settings: SiteSettings = s
    ? {
        whatsapp: { phone, status: phone ? "confirmed" : "unconfirmed" },
        social: {
          instagram: s.instagram_handle
            ? {
                handle: `@${s.instagram_handle.replace(/^@/, "")}`,
                url: `https://www.instagram.com/${s.instagram_handle.replace(/^@/, "")}/`,
              }
            : null,
          tiktok: s.tiktok_handle
            ? {
                handle: `@${s.tiktok_handle.replace(/^@/, "")}`,
                url: `https://www.tiktok.com/@${s.tiktok_handle.replace(/^@/, "")}`,
              }
            : null,
          youtube: s.youtube_handle
            ? {
                handle: `@${s.youtube_handle.replace(/^@/, "")}`,
                url: `https://www.youtube.com/@${s.youtube_handle.replace(/^@/, "")}`,
              }
            : null,
        },
        contactEmail: s.contact_email,
        shipping: { status: s.shipping_status, summary: s.shipping_summary },
        returns: { status: s.returns_status, summary: s.returns_summary },
        currentDropId: s.current_drop_id ? (dropRefById.get(s.current_drop_id) ?? null) : null,
        nextDropId: s.next_drop_id ? (dropRefById.get(s.next_drop_id) ?? null) : null,
      }
    : storeConfig;

  return {
    source: "supabase",
    isSample: false,
    categories,
    products,
    drops,
    lookbook,
    settings,
  };
}

const PRODUCT_SELECT =
  "id, external_ref, slug, name, category, status, drop_id, summary, description, details, care, price_cents, price_status, currency, size_guide, sort_order, product_colors(id, slug, name, swatch, images, sort_order), variants(id, external_ref, color_id, size, sku, price_cents, stock, status)";

export async function loadSupabaseCatalog(env: SupabaseEnv): Promise<Catalog> {
  const client = createPublicClient(env);
  const [drops, products, settings] = await Promise.all([
    client.from("drops").select("id, external_ref, slug, code, name, sequence, status, launch_at, launch_time_zone, summary, hero_image"),
    client.from("products").select(PRODUCT_SELECT).eq("status", "published"),
    client.from("site_settings").select("*").maybeSingle(),
  ]);
  const error = drops.error ?? products.error ?? settings.error;
  if (error) throw new Error(`Supabase: ${error.message}`);
  return {
    ...mapSupabaseRows({
      drops: (drops.data ?? []) as DropRow[],
      products: (products.data ?? []) as unknown as ProductRow[],
      settings: (settings.data ?? null) as SettingsRow | null,
    }),
    generatedAt: new Date().toISOString(),
  };
}

/** Estado vigente de un drop (lo consulta el contador al llegar a cero). */
export async function fetchDropStatus(env: SupabaseEnv, dropRef: string): Promise<DropStatus | null> {
  if (!/^[a-z0-9_-]+$/i.test(dropRef)) return null;
  const client = createPublicClient(env);
  const { data, error } = await client
    .from("drops")
    .select("status")
    .or(`external_ref.eq.${dropRef},slug.eq.${dropRef}`)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.status as DropStatus | undefined) ?? null;
}
