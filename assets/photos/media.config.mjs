/**
 * Inventario de fotografía ALVENTO.
 *
 * - `source`: archivo original (relativo a ALVENTO_PHOTOS_DIR, ver scripts/import-photos.mjs).
 * - `focal`: punto focal [x%, y%] para recortes responsive (object-position).
 * - `crop`: recorte en píxeles del original cuando la pieza es un detalle.
 * - `kind`: campaign | product | look | detail. La campaña se usa como campaña y el
 *   producto muestra la variante correspondiente.
 * - `og`: genera una imagen 1200×630 para vistas previas al compartir.
 *
 * Para cambiar una foto: reemplaza el archivo en assets/photos/masters/<id>.jpg
 * (o su `source` y corre `npm run images:import`) y después `npm run images`.
 */

/** @type {Array<{id:string, source:string, kind:'campaign'|'product'|'look'|'detail', alt:string, focal:[number, number], crop?: {left:number, top:number, width:number, height:number}, og?: boolean, note?: string}>} */
export const media = [
  // ── Campaña ────────────────────────────────────────────────────────────────
  {
    id: "campana-jardin-h",
    source: "Fotos de modelos/PC.png",
    kind: "campaign",
    alt: "Cuatro modelos de espaldas con hoodies y pants ALVENTO en negro y gris jaspe, frente a un muro de concreto cubierto de vegetación al atardecer.",
    focal: [52, 46],
    og: true,
    note: "Versión horizontal del hero (escritorio).",
  },
  {
    id: "campana-jardin-v",
    source: "Fotos de modelos/celular.png",
    kind: "campaign",
    alt: "Cuatro modelos de espaldas con hoodies y pants ALVENTO en negro y gris jaspe junto a un muro con vegetación, en luz dorada.",
    focal: [50, 52],
    note: "Versión vertical del hero (móvil).",
  },
  {
    id: "campana-grupo-blanco",
    source: "zip-a4/2.png",
    kind: "campaign",
    alt: "Cuatro modelos de espaldas sobre fondo blanco: dos con hoodie ALVENTO negro y dos con hoodie gris jaspe, todos con el wordmark en relieve.",
    focal: [56, 62],
    note: "Toma grupal sobre blanco del proyecto anterior (hero B).",
  },
  {
    id: "campana-campo",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 11_27_19 p.m..png",
    kind: "campaign",
    alt: "Cuatro modelos de espaldas en un campo de pasto dorado al atardecer, con hoodies ALVENTO negros y grises.",
    focal: [50, 55],
    og: true,
    note: "Pausa de imagen a sangre.",
  },
  {
    id: "campana-jardin-cerca",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 11_34_01 p.m..png",
    kind: "campaign",
    alt: "Cuatro modelos de espaldas en un jardín de concreto y helechos; la luz del atardecer marca el relieve del wordmark ALVENTO.",
    focal: [55, 50],
  },

  // ── Looks y editorial ──────────────────────────────────────────────────────
  {
    id: "look-calle-negro",
    source: "Fotos de modelos/WhatsApp Image 2026-08-21 at 7.56.39 PM.jpeg",
    kind: "look",
    alt: "Modelo de espaldas en una calle de cantera con hoodie ALVENTO negro; se ven el wordmark en relieve y los paneles curvos de la espalda.",
    focal: [58, 45],
    og: true,
  },
  {
    id: "look-gris-perfil",
    source: "Fotos de modelos/WhatsApp Image 2026-08-23 at 9.01.20 PM.jpeg",
    kind: "look",
    alt: "Modelo de perfil y de espaldas con hoodie ALVENTO gris jaspe; el wordmark tono sobre tono resalta sobre la felpa.",
    focal: [55, 40],
  },
  {
    id: "look-gris-espalda",
    source: "Fotos de modelos/WhatsApp Image 2026-08-23 at 9.04.45 PM.jpeg",
    kind: "look",
    alt: "Modelo de espaldas con hoodie ALVENTO gris jaspe de hombro caído y mangas amplias.",
    focal: [55, 45],
  },
  {
    id: "look-negro-completo",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_41_33 p.m..png",
    kind: "look",
    alt: "Modelo de espaldas con hoodie y pants ALVENTO negros de pierna amplia y tenis blancos.",
    focal: [50, 55],
  },
  {
    id: "look-gris-completo",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 11_09_38 p.m..png",
    kind: "look",
    alt: "Modelo de espaldas con hoodie y pants ALVENTO gris jaspe; el pants cae amplio hasta el tenis.",
    focal: [50, 55],
  },

  // ── Producto: Hoodie Estructura 01 ────────────────────────────────────────
  {
    id: "hoodie-negro-frente",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_46_09 p.m..png",
    kind: "product",
    alt: "Hoodie Estructura 01 en negro, vista frontal: emblema ALVENTO en el pecho, bolsa canguro y puños acanalados.",
    focal: [50, 48],
    og: true,
  },
  {
    id: "hoodie-negro-espalda",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_44_02 p.m..png",
    kind: "product",
    alt: "Hoodie Estructura 01 en negro, vista de espalda: wordmark ALVENTO en puff print atravesado por un trazo.",
    focal: [50, 45],
  },
  {
    id: "hoodie-negro-modelo-frente",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_55_48 p.m..png",
    kind: "product",
    alt: "Modelo con Hoodie Estructura 01 negro, vista frontal; la caída amplia de la manga cubre la muñeca.",
    focal: [50, 38],
  },
  {
    id: "hoodie-negro-modelo-espalda",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_57_39 p.m..png",
    kind: "product",
    alt: "Modelo de espaldas con Hoodie Estructura 01 negro y wordmark en puff print.",
    focal: [50, 42],
  },
  {
    id: "hoodie-gris-frente",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_53_13 p.m..png",
    kind: "product",
    alt: "Hoodie Estructura 01 en gris jaspe, vista frontal: emblema tono sobre tono y bolsa canguro.",
    focal: [50, 48],
    og: true,
  },
  {
    id: "hoodie-gris-espalda",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_48_14 p.m..png",
    kind: "product",
    alt: "Hoodie Estructura 01 en gris jaspe, vista de espalda: wordmark ALVENTO en puff print gris.",
    focal: [50, 45],
  },

  // ── Producto: Pants Estructura 01 ─────────────────────────────────────────
  {
    id: "pants-negro-frente",
    source: "pants-negro-maniqui.png",
    kind: "product",
    alt: "Pants Estructura 01 en negro sobre maniquí, vista frontal: cintura con cordón, vivos laterales y firma ALVENTO bordada.",
    focal: [50, 50],
    og: true,
    note: "Extraída de la ficha técnica (Alvento Drop.pdf, página 5).",
  },
  {
    id: "pants-negro-modelo",
    source: "pants-negro-modelo.webp",
    kind: "product",
    alt: "Modelo de espaldas con Pants Estructura 01 negro de pierna amplia y vivos laterales, en una escalera.",
    focal: [50, 55],
  },
  {
    id: "pants-gris-modelo",
    source: "pants-gris-modelo.webp",
    kind: "product",
    alt: "Modelo de espaldas con Pants Estructura 01 gris jaspe de pierna amplia y vivos blancos, en una escalera.",
    focal: [50, 55],
    og: true,
  },

  // ── Detalles ───────────────────────────────────────────────────────────────
  {
    id: "detalle-puff-gris",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_48_14 p.m..png",
    kind: "detail",
    alt: "Detalle del wordmark ALVENTO en puff print sobre felpa gris jaspe.",
    focal: [50, 50],
    crop: { left: 250, top: 470, width: 560, height: 700 },
  },
  {
    id: "detalle-puff-negro",
    source: "Fotos de modelos/ChatGPT Image 1 sept 2026, 10_57_39 p.m..png",
    kind: "detail",
    alt: "Detalle del wordmark ALVENTO negro sobre negro en la espalda del hoodie.",
    focal: [50, 50],
    crop: { left: 220, top: 560, width: 560, height: 700 },
  },
];

/** Anchos generados para srcset (se recortan al ancho del original). */
export const widths = [480, 768, 1080, 1440, 1920];
