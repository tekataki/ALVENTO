/**
 * Capas comerciales: precio, existencias, publicación y fecha de cada drop.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │ PARA LANZAR edita `publicLayer` (abajo). Solo datos confirmados:          │
 * │  · status: "published" cuando la prenda se pueda ver en la tienda.        │
 * │  · priceCents + priceStatus "confirmed" (centavos: $1,290 → 129000).     │
 * │  · stock por color/talla cuando lo cuentes; deja `null` si no hay dato.   │
 * │  · drops: status "scheduled" + launchAt ISO con zona, o "live".          │
 * │ Si conectas Supabase, estos datos vienen de la base y este archivo queda │
 * │ como respaldo para builds sin conexión.                                   │
 * └──────────────────────────────────────────────────────────────────────────┘
 */
import type { DropStatus, PriceStatus, PublicationStatus } from "@/lib/catalog/types";

export interface ProductCommercial {
  status: PublicationStatus;
  priceCents: number | null;
  priceStatus: PriceStatus;
  /** Existencias por `${colorId}/${talla}`. `null` = sin dato confirmado. */
  stock?: Record<string, number | null>;
}

export interface CommercialLayer {
  label: string;
  products: Record<string, ProductCommercial>;
  drops: Record<string, { status: DropStatus; launchAt: string | null }>;
}

const borrador: ProductCommercial = { status: "draft", priceCents: null, priceStatus: "pending" };
/** Se ve en la tienda, pero sin precio: Drop 002 se anuncia, todavía no se vende. */
const anunciada: ProductCommercial = { status: "published", priceCents: null, priceStatus: "pending" };

/** Tienda pública: hoy no hay precios, existencias ni fechas confirmadas. */
export const publicLayer: CommercialLayer = {
  label: "Datos confirmados",
  products: {
    prd_hoodie_estructura_01: borrador,
    prd_pants_estructura_01: borrador,
    prd_sudadera_orbita: borrador,
    prd_chaqueta_piloto: borrador,
    prd_playera_hierro: borrador,
    prd_hoodie_norte: borrador,
  },
  drops: {
    drp_001: { status: "announced", launchAt: null },
    drp_002: { status: "draft", launchAt: null },
  },
};

/**
 * Vista previa: MUESTRA claramente señalada en la interfaz.
 * - $1,290 es el precio de referencia del plan de DROP 001 (no confirmado).
 * - Existencias de prueba en M/L según el plan inicial; S y XL quedan agotadas
 *   para probar el caso de talla sin existencias.
 * - El pants no tiene precio de referencia: prueba el estado "Por cotizar".
 * - Las cuatro piezas del Drop 002 se anuncian sin precio ni existencias.
 */
export const previewLayer: CommercialLayer = {
  label: "Muestra de desarrollo",
  products: {
    prd_hoodie_estructura_01: {
      status: "published",
      priceCents: 129000,
      priceStatus: "reference",
      stock: {
        "negro/S": 0,
        "negro/M": 2,
        "negro/L": 2,
        "negro/XL": 0,
        "gris-jaspe/S": 0,
        "gris-jaspe/M": 1,
        "gris-jaspe/L": 1,
        "gris-jaspe/XL": 0,
      },
    },
    prd_pants_estructura_01: anunciada,
    prd_sudadera_orbita: anunciada,
    prd_chaqueta_piloto: anunciada,
    prd_playera_hierro: anunciada,
    prd_hoodie_norte: anunciada,
  },
  drops: {
    drp_001: { status: "live", launchAt: null },
    drp_002: { status: "announced", launchAt: null },
  },
};
