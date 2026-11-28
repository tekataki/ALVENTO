/**
 * Identidad de las prendas de ALVENTO (sin datos comerciales).
 *
 * Fuente: ficha técnica "Alvento Drop.pdf" (Design 1 = hoodie, Design 2 = pants),
 * fotos del primer drop y la convención de SKU del CRM. Los nombres son provisionales:
 * "Hoodie Estructura 01" viene del plan de DROP 001; el pants toma el mismo nombre de
 * familia hasta que se confirme el suyo.
 *
 * Precios, existencias y estado de publicación NO viven aquí:
 *   - vista previa → src/data/commercial.preview.ts (muestra señalada)
 *   - tienda pública → src/data/commercial.public.ts (solo datos confirmados)
 */
import { buildSku } from "@/lib/catalog/sku";
import type { Category, Product, ProductColor, SizeCode, SizeGuide, Variant } from "@/lib/catalog/types";

export const categories: Category[] = [
  { id: "hoodies", label: "Hoodies", singular: "Hoodie" },
  { id: "pants", label: "Pants", singular: "Pants" },
];

/** Tallas previstas en el plan de DROP 001. */
export const PLANNED_SIZES: SizeCode[] = ["S", "M", "L", "XL"];

const hoodieGuide: SizeGuide = {
  id: "guia-hoodie-estructura",
  title: "Hoodie Estructura 01",
  measuredSizes: ["M"],
  rows: [
    { code: "A", label: "Hombros", values: { M: "58 cm" } },
    { code: "B", label: "Largo total", values: { M: "64 cm" } },
    { code: "C", label: "Pecho (de axila a axila)", values: { M: "54 cm" } },
    { code: "D", label: "Largo de manga", values: { M: "58 cm" } },
    { code: "J", label: "Ancho de manga", values: { M: "25 cm" } },
    { code: "K", label: "Puños y cintura acanalados", values: { M: "7 cm" } },
    { code: "E", label: "Largo de capucha", values: { M: "36 cm" } },
  ],
  note: "Medidas de la ficha técnica en talla M, con la prenda extendida. S, L y XL se publican al confirmar la producción.",
};

const pantsGuide: SizeGuide = {
  id: "guia-pants-estructura",
  title: "Pants Estructura 01",
  measuredSizes: ["M"],
  rows: [
    { code: "A", label: "½ cintura", values: { M: "39 cm" } },
    { code: "C", label: "½ cadera", values: { M: "55 cm" } },
    { code: "D", label: "Tiro delantero", values: { M: "27 cm" } },
    { code: "E", label: "½ muslo", values: { M: "28 cm" } },
    { code: "F", label: "Largo exterior", values: { M: "94 cm" } },
    { code: "G", label: "½ bota", values: { M: "26 cm" } },
    { code: "B", label: "Alto de pretina", values: { M: "5 cm" } },
  ],
  note: "Medidas de la ficha técnica en talla M, con la prenda extendida. S, L y XL se publican al confirmar la producción.",
};

function variantsFor(productId: string, productName: string, dropSequence: number, colors: ProductColor[]): Variant[] {
  return colors.flatMap((color) =>
    PLANNED_SIZES.map((size) => ({
      id: `${productId}__${color.id}__${size.toLowerCase()}`,
      productId,
      colorId: color.id,
      size,
      sku: buildSku(dropSequence, productName, color.name, size),
      priceCents: null,
      stock: null,
      status: "active" as const,
    })),
  );
}

// Galerías: frente, espalda y 2–3 fotos con modelo (lo que existe de cada color).
const hoodieColors: ProductColor[] = [
  {
    id: "negro",
    name: "Negro",
    swatch: "#111111",
    images: ["hoodie-negro-frente", "hoodie-negro-espalda", "hoodie-negro-modelo-frente", "hoodie-negro-modelo-espalda", "look-calle-negro"],
    edits: { ella: "hoodie-negro-modelo-frente", el: "hoodie-negro-modelo-espalda" },
  },
  {
    id: "gris-jaspe",
    name: "Gris jaspe",
    swatch: "#9C9C9A",
    images: ["hoodie-gris-frente", "hoodie-gris-espalda", "look-gris-espalda", "look-gris-perfil", "look-gris-completo"],
    edits: { ella: "look-gris-espalda" },
  },
];

// El pants no tiene foto de espalda sobre fondo neutro: frente (maniquí) y fotos con modelo.
const pantsColors: ProductColor[] = [
  {
    id: "negro",
    name: "Negro",
    swatch: "#111111",
    images: ["pants-negro-frente", "pants-negro-modelo", "look-negro-completo"],
    edits: { ella: "pants-negro-modelo", el: "look-negro-completo" },
  },
  {
    id: "gris-jaspe",
    name: "Gris jaspe",
    swatch: "#9C9C9A",
    images: ["pants-gris-modelo", "look-gris-completo", "campana-jardin-v"],
    // No hay foto de él en gris: la toma grupal de campaña lo representa en "Para él".
    edits: { ella: "pants-gris-modelo", el: "campana-jardin-v" },
  },
];

/** Producto base: estado `draft` y sin precio hasta que una capa comercial lo publique. */
type BaseProduct = Omit<Product, "status" | "priceCents" | "priceStatus">;

export const baseProducts: BaseProduct[] = [
  {
    id: "prd_hoodie_estructura_01",
    slug: "hoodie-estructura-01",
    name: "Hoodie Estructura 01",
    category: "hoodies",
    dropId: "drp_001",
    summary: "Silueta amplia con paneles curvos y wordmark en relieve.",
    description:
      "Hoodie de silueta amplia y hombro caído. Paneles curvos unidos con costura flatlock, wordmark ALVENTO en puff print en la espalda y emblema al frente.",
    details: [
      "Felpa de 400 g/m²: se siente sólida sin ser pesada",
      "80 % algodón: respira y se adapta al calor o al frío",
      "20 % poliéster: conserva la forma y la caída",
      "Logotipos en puff print",
      "Costuras flatlock, bolsa canguro y puños acanalados",
    ],
    care: ["Lavar del revés en agua fría", "No planchar sobre el relieve", "Secar a la sombra"],
    currency: "MXN",
    colors: hoodieColors,
    variants: variantsFor("prd_hoodie_estructura_01", "Hoodie Estructura 01", 1, hoodieColors),
    sizeGuide: hoodieGuide,
    sortOrder: 10,
  },
  {
    id: "prd_pants_estructura_01",
    slug: "pants-estructura-01",
    name: "Pants Estructura 01",
    category: "pants",
    dropId: "drp_001",
    summary: "Pierna amplia con vivos laterales y firma bordada.",
    description:
      "Pants de pierna amplia y caída recta. Vivos laterales en costura flatlock, cintura elástica con cordón y firma ALVENTO bordada al frente.",
    details: [
      "Felpa de 400 g/m²: se siente sólida sin ser pesada",
      "80 % algodón: respira y se adapta al calor o al frío",
      "20 % poliéster: conserva la forma y la caída",
      "Firma ALVENTO bordada y vivos laterales en flatlock",
      "Cintura elástica con cordón y bolsas laterales",
    ],
    care: ["Lavar del revés en agua fría", "No usar secadora", "Secar a la sombra"],
    currency: "MXN",
    colors: pantsColors,
    variants: variantsFor("prd_pants_estructura_01", "Pants Estructura 01", 1, pantsColors),
    sizeGuide: pantsGuide,
    sortOrder: 20,
  },
];
