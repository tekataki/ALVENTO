/**
 * Voz de ALVENTO: los textos de marca que comparten portada, menú, historia y pie.
 *
 * Se le habla de tú a una persona, como en un chat: qué es, qué toca hacer y ya. Solo hechos
 * confirmados (80/20, felpa de 400 g/m², relieve en puff print, bordado, costura flatlock, WhatsApp y redes);
 * lo que falta se dice que falta.
 */
import { SIGNUP_PROMO } from "@/lib/checkout/promo";

export const slogan = {
  lead: "El viento",
  rest: "marca el camino.",
  tagline: "Let the wind carry you",
} as const;

export const hero = {
  text: "Hoodies y pants de felpa pesada, en negro y gris jaspe.",
  ctaPrimary: { label: "Ver las prendas", href: "/#prendas" },
  ctaSecondary: { label: "Cómo se pide", href: "/#como-se-pide" },
} as const;

/**
 * "¿Cuál sale primero?": lo que viene en el próximo drop, por slug de producto.
 * "confirmada" = Dalí ya dijo que sale; "borrador" = todavía se decide, por eso se vota.
 */
export const seleccion = {
  title: "¿Cuál sale primero?",
  lead: "Órbita ya es un hecho. Las otras tres las decides tú.",
  fine: "Los diseños pueden cambiar. Las fotos están hechas con IA.",
  piezas: {
    "sudadera-orbita": { corto: "Órbita", estado: "confirmada" },
    "chaqueta-piloto": { corto: "Piloto", estado: "borrador" },
    "playera-hierro": { corto: "Hierro", estado: "borrador" },
    "hoodie-norte": { corto: "Norte", estado: "borrador" },
  } as Record<string, { corto: string; estado: "confirmada" | "borrador" }>,
} as const;

/** Barra superior. `href` relativo al sitio; "whatsapp" abre el chat. `short`, para celular. */
export const announcements = [
  { id: "promo", text: `${SIGNUP_PROMO.percent} % en tu primera compra`, short: `${SIGNUP_PROMO.percent} % en tu primera compra`, href: "/#registro", cta: `Quiero mi ${SIGNUP_PROMO.percent} %` },
  { id: "whatsapp", text: "¿Dudas? Te contestamos por WhatsApp", short: "¿Dudas? Escríbenos", href: "whatsapp", cta: "Escribir" },
] as const;

/** Cierre de /historia. */
export const manifesto = {
  closing: "No luches contra el viento. Muévete con él.",
} as const;

export const newsletterStory = {
  body: "Deja tu correo y tu código sale aquí mismo.",
  fine: "Un código por persona. Lo validamos al confirmar tu pedido por WhatsApp.",
} as const;

/** Página /historia. */
export const historyStory = {
  title: "No se ve, pero se nota.",
  intro:
    "ALVENTO es streetwear mexicano para quien no se queda quieto: ropa amplia, de felpa pesada, con el diseño puesto donde menos lo esperas.",
  chapters: [
    {
      id: "viento",
      title: "Por qué el viento",
      text: "El viento no se ve, pero se nota. Mueve, empuja y cambia de dirección. Así entendemos la presencia: no hace falta llamar la atención para que volteen.",
      image: "campana-campo",
    },
    {
      id: "comunicar",
      title: "Por qué la espalda",
      text: "Casi todo lo que hacemos va atrás. De frente la prenda está tranquila; cuando te vas es cuando dice quién eres.",
      image: "campana-jardin-cerca",
    },
    {
      id: "prendas",
      title: "Cómo pensamos las prendas",
      text: "80 % algodón para que respire y 20 % poliéster para que no pierda la forma. Felpa de 400 g/m², estampado en relieve, firma bordada y costuras planas.",
      image: "detalle-puff-negro",
    },
    {
      id: "drops",
      title: "Por qué drops",
      text: "Cada drop es un capítulo: pocas piezas, pensadas con calma, que salen cuando están listas. El Drop 001 abre la historia.",
      image: "campana-noche-h",
    },
  ],
} as const;
