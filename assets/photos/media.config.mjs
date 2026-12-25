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

  // Los mismos looks con la pared del estudio ensanchada: se ve de la cabeza a los tenis.
  {
    id: "fit-negro",
    source: "5 Fotos para la tienda/fit-negro.jpeg",
    kind: "look",
    alt: "Modelo de espaldas, de cuerpo completo, con hoodie y pants ALVENTO negros y tenis blancos.",
    focal: [51, 50],
  },
  {
    id: "fit-gris",
    source: "5 Fotos para la tienda/fit-gris.jpeg",
    kind: "look",
    alt: "Modelo de espaldas, de cuerpo completo, con hoodie y pants ALVENTO gris jaspe y tenis blancos.",
    focal: [51, 50],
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




  // ── Producto: Pants Estructura 01 ─────────────────────────────────────────
  {
    id: "pants-negro-frente",
    source: "5 Fotos para la tienda/pants-negro-frente.jpeg",
    kind: "product",
    alt: "Pants Estructura 01 en negro, vista frontal: pierna amplia, cordón gris y firma Alvento bordada en el muslo.",
    focal: [50, 50],
    og: true,
  },
  {
    id: "pants-negro-espalda",
    source: "5 Fotos para la tienda/pants-negro-espalda.jpeg",
    kind: "product",
    alt: "Pants Estructura 01 en negro, vista de espalda: lisa, con vivo al costado de cada pierna.",
    focal: [50, 50],
  },
  {
    id: "pants-negro-modelo",
    source: "5 Fotos para la tienda/pants-negro-modelo.jpeg",
    kind: "product",
    alt: "Modelo de frente con Pants Estructura 01 negro; la pierna amplia cae recta sobre el tenis.",
    focal: [50, 60],
  },
  {
    id: "pants-gris-frente",
    source: "5 Fotos para la tienda/pants-gris-frente.jpeg",
    kind: "product",
    alt: "Pants Estructura 01 en gris jaspe, vista frontal: vivos y cordón blancos, firma Alvento bordada.",
    focal: [50, 50],
    og: true,
  },
  {
    id: "pants-gris-espalda",
    source: "5 Fotos para la tienda/pants-gris-espalda.jpeg",
    kind: "product",
    alt: "Pants Estructura 01 en gris jaspe, vista de espalda: lisa, con vivo blanco al costado.",
    focal: [50, 50],
  },
  {
    id: "pants-gris-modelo",
    source: "5 Fotos para la tienda/pants-gris-modelo.jpeg",
    kind: "product",
    alt: "Modelo de frente con Pants Estructura 01 gris jaspe de pierna amplia y vivos blancos.",
    focal: [50, 60],
  },

  // ── Drop 002 (muestras generadas con IA a partir de los diseños) ──────────
  {
    id: "campana-noche-h",
    source: "5 Fotos para la tienda/campana-noche-h.jpeg",
    kind: "campaign",
    alt: "Cuatro modelos de frente en el mismo jardín, ahora de noche, con las piezas del Drop 002: Playera Hierro, Sudadera Órbita, Chaqueta Piloto y Hoodie Norte.",
    focal: [62, 50],
    og: true,
    note: "La respuesta al hero: los mismos cuatro, volteados. Escritorio.",
  },
  {
    id: "campana-noche-v",
    source: "5 Fotos para la tienda/campana-noche-v.jpeg",
    kind: "campaign",
    alt: "Cuatro modelos de frente en el jardín de noche con las piezas del Drop 002.",
    focal: [50, 60],
    note: "Versión vertical (celular).",
  },
  {
    id: "equipo-gym",
    source: "5 Fotos para la tienda/equipo-gym.jpeg",
    kind: "campaign",
    alt: "Atleta de espaldas frente a una barra en un gimnasio viejo, con la Playera Hierro; en la espalda se lee Alvento en letra gótica.",
    focal: [72, 45],
    og: true,
  },
  {
    id: "orbita-frente",
    source: "5 Fotos para la tienda/orbita-frente.jpeg",
    kind: "product",
    alt: "Sudadera Órbita negra, vista frontal: estrella grande en hueso y órbita de terciopelo negro que sigue por las mangas.",
    focal: [50, 50],
    og: true,
  },
  {
    id: "orbita-espalda",
    source: "5 Fotos para la tienda/orbita-espalda.jpeg",
    kind: "product",
    alt: "Sudadera Órbita negra, vista de espalda: ALVENTO en la nuca y Let the wind carry you siguiendo la órbita.",
    focal: [50, 50],
  },
  {
    id: "orbita-modelo",
    source: "5 Fotos para la tienda/orbita-modelo.jpeg",
    kind: "look",
    alt: "Modelo de frente con la Sudadera Órbita: la estrella en hueso al pecho y la órbita de terciopelo cruzando el torso.",
    focal: [50, 38],
  },
  {
    id: "piloto-frente",
    source: "5 Fotos para la tienda/piloto-frente.jpeg",
    kind: "product",
    alt: "Chaqueta Piloto azul y negra, vista frontal: líneas en V, codos acolchados y cierre metálico.",
    focal: [50, 48],
    og: true,
  },
  {
    id: "piloto-espalda",
    source: "5 Fotos para la tienda/piloto-espalda.jpeg",
    kind: "product",
    alt: "Chaqueta Piloto azul y negra, vista de espalda: ALVENTO arriba y la estrella con órbita bordada al centro.",
    focal: [50, 48],
  },
  {
    id: "piloto-modelo",
    source: "5 Fotos para la tienda/piloto-modelo.jpeg",
    kind: "look",
    alt: "Modelo de espaldas con la Chaqueta Piloto junto a una moto negra, en una carretera entre cerros al anochecer.",
    focal: [50, 42],
  },
  {
    id: "hierro-frente",
    source: "5 Fotos para la tienda/hierro-frente.jpeg",
    kind: "product",
    alt: "Playera Hierro gris deslavado, vista frontal: estrella en hueso con trazo de grabado y órbita negra que cruza hombros y costados.",
    focal: [50, 48],
    og: true,
  },
  {
    id: "hierro-espalda",
    source: "5 Fotos para la tienda/hierro-espalda.jpeg",
    kind: "product",
    alt: "Playera Hierro gris deslavado, vista de espalda: Alvento y Let the wind carry you en letra gótica.",
    focal: [50, 48],
  },
  {
    id: "hierro-modelo",
    source: "5 Fotos para la tienda/hierro-modelo.jpeg",
    kind: "look",
    alt: "Modelo con la Playera Hierro dentro de un gimnasio viejo, con luz de ventana al atardecer.",
    focal: [50, 40],
  },
  {
    id: "norte-frente",
    source: "5 Fotos para la tienda/norte-frente.jpeg",
    kind: "product",
    alt: "Hoodie Norte negra, vista frontal: emblema chico en hueso al pecho y gorro amplio.",
    focal: [50, 45],
  },
  {
    id: "norte-espalda",
    source: "5 Fotos para la tienda/norte-espalda.jpeg",
    kind: "product",
    alt: "Hoodie Norte negra, vista de espalda: estrella gigante en contorno hueso, negro sobre negro.",
    focal: [50, 45],
    og: true,
  },
  {
    id: "norte-modelo",
    source: "5 Fotos para la tienda/norte-modelo.jpeg",
    kind: "look",
    alt: "Modelo de espaldas con la Hoodie Norte; la estrella en contorno hueso ocupa toda la espalda.",
    focal: [50, 42],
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
