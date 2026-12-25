/**
 * Identidad de las prendas de ALVENTO (sin datos comerciales).
 *
 * Drop 001: ficha técnica "Alvento Drop.pdf" (Design 1 = hoodie, Design 2 = pants).
 * Drop 002: diseños favoritos de Dalí, todavía en proceso. Solo se describe lo que ya está
 * dibujado; tela, gramaje, medidas y precio se publican cuando se confirmen.
 *
 * Precios, existencias y estado de publicación NO viven aquí: src/data/commercial.ts.
 */
import { buildSku } from "@/lib/catalog/sku";
import type { Category, Product, ProductColor, SizeCode, SizeGuide, Variant } from "@/lib/catalog/types";

export const categories: Category[] = [
  { id: "hoodies", label: "Hoodies", singular: "Hoodie" },
  { id: "pants", label: "Pants", singular: "Pants" },
  { id: "sudaderas", label: "Sudaderas", singular: "Sudadera" },
  { id: "chaquetas", label: "Chaquetas", singular: "Chaqueta" },
  { id: "playeras", label: "Playeras", singular: "Playera" },
];

/** Tallas previstas en los dos drops. */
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

const cutout = (id: string) => ({ front: `${id}-frente`, back: `${id}-espalda` });

// ── Drop 001 ────────────────────────────────────────────────────────────────
const hoodieColors: ProductColor[] = [
  {
    id: "negro",
    name: "Negro",
    swatch: "#17181c",
    images: ["hoodie-negro-frente", "hoodie-negro-espalda", "hoodie-negro-modelo-frente", "hoodie-negro-modelo-espalda", "look-calle-negro"],
    edits: { ella: "hoodie-negro-modelo-frente", el: "hoodie-negro-modelo-espalda" },
    cutout: cutout("hoodie-negro"),
  },
  {
    id: "gris-jaspe",
    name: "Gris jaspe",
    swatch: "#a9a9a7",
    images: ["hoodie-gris-frente", "hoodie-gris-espalda", "look-gris-espalda", "look-gris-perfil", "look-gris-completo"],
    edits: { ella: "look-gris-espalda" },
    cutout: cutout("hoodie-gris"),
  },
];

const pantsColors: ProductColor[] = [
  {
    id: "negro",
    name: "Negro",
    swatch: "#17181c",
    images: ["pants-negro-frente", "pants-negro-espalda", "pants-negro-modelo", "look-negro-completo"],
    edits: { el: "pants-negro-modelo" },
    cutout: cutout("pants-negro"),
  },
  {
    id: "gris-jaspe",
    name: "Gris jaspe",
    swatch: "#a9a9a7",
    images: ["pants-gris-frente", "pants-gris-espalda", "pants-gris-modelo", "look-gris-completo"],
    edits: { ella: "pants-gris-modelo" },
    cutout: cutout("pants-gris"),
  },
];

// ── Drop 002 (en diseño) ────────────────────────────────────────────────────
const orbitaColors: ProductColor[] = [
  { id: "negro", name: "Negro", swatch: "#17181c", images: ["orbita-frente", "orbita-espalda", "orbita-modelo"], edits: { el: "orbita-modelo" }, cutout: cutout("orbita") },
];
const pilotoColors: ProductColor[] = [
  { id: "azul", name: "Azul", swatch: "#27418f", images: ["piloto-espalda", "piloto-frente", "piloto-modelo"], edits: { el: "piloto-modelo" }, cutout: cutout("piloto") },
];
const hierroColors: ProductColor[] = [
  { id: "gris-hierro", name: "Gris hierro", swatch: "#4a4a4c", images: ["hierro-frente", "hierro-espalda", "hierro-modelo"], edits: { el: "hierro-modelo" }, cutout: cutout("hierro") },
];
const norteColors: ProductColor[] = [
  { id: "negro", name: "Negro", swatch: "#17181c", images: ["norte-espalda", "norte-frente", "norte-modelo"], edits: { ella: "norte-modelo" }, cutout: cutout("norte") },
];

/** Producto base: estado `draft` y sin precio hasta que una capa comercial lo publique. */
type BaseProduct = Omit<Product, "status" | "priceCents" | "priceStatus">;

/** Aviso honesto de las piezas que todavía no se producen. */
export const EN_DISENO = "Está en diseño: la prenda final puede cambiar.";

export const baseProducts: BaseProduct[] = [
  {
    id: "prd_hoodie_estructura_01",
    slug: "hoodie-estructura-01",
    name: "Hoodie Estructura 01",
    category: "hoodies",
    dropId: "drp_001",
    summary: "Corte amplio, con ALVENTO en relieve en la espalda.",
    description:
      "Hombro caído y corte amplio. Los paneles curvos se unen con costura plana. En la espalda va ALVENTO en relieve, del mismo color que la tela: se nota cuando le pega la luz y se siente con la mano. Al frente, el emblema.",
    details: [
      "Felpa de 400 g/m²: se siente sólida sin ser pesada",
      "80 % algodón: respira y se adapta al calor o al frío",
      "20 % poliéster: conserva la forma y la caída",
      "Logotipos en relieve (puff print)",
      "Costuras planas (flatlock), bolsa canguro y puños acanalados",
    ],
    care: ["Lávalo del revés en agua fría", "No planches sobre el relieve", "Sécalo a la sombra"],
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
    summary: "Pierna amplia que cae recta, con la firma bordada.",
    description:
      "La pierna es amplia y cae recta, no se pega. Los vivos laterales van en costura plana, la cintura es elástica con cordón y al frente lleva la firma Alvento bordada.",
    details: [
      "Felpa de 400 g/m²: se siente sólida sin ser pesada",
      "80 % algodón: respira y se adapta al calor o al frío",
      "20 % poliéster: conserva la forma y la caída",
      "Firma ALVENTO bordada y vivos laterales en costura plana (flatlock)",
      "Cintura elástica con cordón y bolsas laterales",
    ],
    care: ["Lávalo del revés en agua fría", "No uses secadora", "Sécalo a la sombra"],
    currency: "MXN",
    colors: pantsColors,
    variants: variantsFor("prd_pants_estructura_01", "Pants Estructura 01", 1, pantsColors),
    sizeGuide: pantsGuide,
    sortOrder: 20,
  },
  {
    id: "prd_sudadera_orbita",
    slug: "sudadera-orbita",
    name: "Sudadera Órbita",
    category: "sudaderas",
    dropId: "drp_002",
    summary: "La estrella al frente y una órbita de terciopelo que te rodea.",
    description:
      "La estrella va al frente, en hueso. La órbita es de terciopelo negro sobre negro: sale del pecho, cruza las mangas y termina en la espalda, donde dice Let the wind carry you.",
    details: ["Estrella en hueso al pecho", "Órbita de terciopelo negro que da la vuelta al cuerpo", "ALVENTO chiquito en la nuca", EN_DISENO],
    care: [],
    currency: "MXN",
    colors: orbitaColors,
    variants: variantsFor("prd_sudadera_orbita", "Sudadera Órbita", 2, orbitaColors),
    sizeGuide: null,
    sortOrder: 110,
  },
  {
    id: "prd_chaqueta_piloto",
    slug: "chaqueta-piloto",
    name: "Chaqueta Piloto",
    category: "chaquetas",
    dropId: "drp_002",
    summary: "Para la moto y para la calle, con la estrella bordada atrás.",
    description:
      "Corte de chaqueta de moto en azul y negro. Las líneas en V bajan del hombro, los codos van acolchados y la espalda lleva la estrella con su órbita bordada.",
    details: ["Estrella con órbita bordada en la espalda", "Hombros y codos acolchados", "Cierre metálico y bolsas con cierre", EN_DISENO],
    care: [],
    currency: "MXN",
    colors: pilotoColors,
    variants: variantsFor("prd_chaqueta_piloto", "Chaqueta Piloto", 2, pilotoColors),
    sizeGuide: null,
    sortOrder: 120,
  },
  {
    id: "prd_playera_hierro",
    slug: "playera-hierro",
    name: "Playera Hierro",
    category: "playeras",
    dropId: "drp_002",
    summary: "Gris deslavado para entrenar, con letra gótica en la espalda.",
    description:
      "Gris hierro deslavado, corte amplio y hombro caído. La órbita negra cruza hombros y costados; la estrella lleva trazo de grabado y la espalda, letra gótica.",
    details: ["Estrella con trazo de grabado al pecho", "Órbita negra que cruza hombros y costados", "Alvento en letra gótica en la espalda", EN_DISENO],
    care: [],
    currency: "MXN",
    colors: hierroColors,
    variants: variantsFor("prd_playera_hierro", "Playera Hierro", 2, hierroColors),
    sizeGuide: null,
    sortOrder: 130,
  },
  {
    id: "prd_hoodie_norte",
    slug: "hoodie-norte",
    name: "Hoodie Norte",
    category: "hoodies",
    dropId: "drp_002",
    summary: "Una estrella que ocupa toda la espalda, dibujada solo con su contorno.",
    description:
      "De frente casi no dice nada: el emblema chico y ya. Te das la vuelta y la estrella ocupa toda la espalda, negra sobre negro, dibujada solo con su contorno en hueso.",
    details: ["Estrella gigante en contorno hueso en la espalda", "Interior negro sobre negro", "Emblema chico al pecho y gorro amplio sin tiras", EN_DISENO],
    care: [],
    currency: "MXN",
    colors: norteColors,
    variants: variantsFor("prd_hoodie_norte", "Hoodie Norte", 2, norteColors),
    sizeGuide: null,
    sortOrder: 140,
  },
];
