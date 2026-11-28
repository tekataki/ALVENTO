/**
 * Voz de ALVENTO: textos de marca compartidos por portada, menú, historia y pie.
 *
 * Reglas: solo hechos confirmados (composición 80/20, felpa de 400 g/m², puff print,
 * bordado, flatlock, WhatsApp y redes). La historia habla de valores e intención, no
 * inventa fechas, ciudades ni cifras. Copys de la tienda anterior de ALVENTO
 * ("El viento marca el camino", manifiesto, construcción, "Nada que gritar").
 */

export const slogan = {
  lead: "El viento",
  rest: "marca el camino.",
  tagline: "Built to move like the wind.",
} as const;

export const hero = {
  kicker: "DROP 001 · Streetwear mexicano",
  ctaPrimary: { label: "Explorar el drop", href: "/#prendas" },
  ctaSecondary: { label: "Nuestra historia", href: "/historia/" },
} as const;

/** Cinta en movimiento (marquee). */
export const marqueeItems = [
  "ALVENTO",
  "Presencia en movimiento",
  "DROP 001",
  "Built to move",
  "El viento marca el camino",
  "Streetwear mexicano",
] as const;

/** Barra de anuncios superior. `href` relativo al sitio; "whatsapp" abre el chat. */
export const announcements = [
  { id: "promo", text: "15 % en tu primera compra al registrar tu correo", href: "/#registro", cta: "Registrarme" },
  { id: "whatsapp", text: "Pedidos y dudas por WhatsApp · 341 218 7008", href: "whatsapp", cta: "Escribir" },
  { id: "drop", text: "DROP 001 · Hoodies y pants en negro y gris jaspe", href: "/tienda/", cta: "Ver tienda" },
] as const;

export const manifesto = {
  kicker: "Manifiesto",
  title: "El viento no pide permiso.",
  verbs: ["Cambia.", "Avanza.", "Encuentra espacio donde parecía no haberlo."],
  body: "ALVENTO nace para quienes no se quedan quietos. Para quienes entienden que la dirección no siempre se hereda: a veces se construye.",
  closing: "No luches contra el viento. Muévete con él.",
} as const;

/** Composición confirmada por ALVENTO: 80 % algodón, 20 % poliéster. */
export const materials = {
  kicker: "Construcción",
  title: "Hecho con intención.",
  intro: "Una mezcla pensada para que la uses donde sea que estés.",
  composition: [
    {
      id: "algodon",
      value: 80,
      label: "Algodón",
      title: "Se adapta al clima",
      text: "Respira cuando hace calor y abriga cuando hace frío. Comodidad todo el día, en cualquier clima.",
    },
    {
      id: "poliester",
      value: 20,
      label: "Poliéster",
      title: "Sostiene la forma",
      text: "Le da estructura a la prenda: conserva su forma y su caída para que se vea como fue diseñada.",
    },
  ],
  weight: "Felpa de 400 g/m²",
  promise: "Para usarla donde sea que estés.",
  pillars: [
    { n: "01", id: "silueta", title: "Silueta", text: "Proporción amplia, hombro caído, cuerpo estructurado y caída limpia." },
    { n: "02", id: "materia", title: "Materia", text: "80 % algodón y 20 % poliéster en felpa de 400 g/m²: cuerpo, abrigo y forma." },
    { n: "03", id: "detalle", title: "Detalle", text: "Wordmark en puff print, firma bordada y costuras flatlock. Nada que necesite gritar." },
    { n: "04", id: "intencion", title: "Intención", text: "Piezas limitadas, diseñadas con identidad. Cada drop es una dirección." },
  ],
} as const;

export const dropsStory = {
  kicker: "Drops",
  title: "Cada drop es una dirección.",
  body: "No hacemos colecciones infinitas: hacemos drops. Pocas piezas, pensadas con calma, que salen cuando están listas.",
  /** Texto del primer capítulo (DROP 001). Los siguientes solo aparecen si el catálogo los publica. */
  first: {
    title: "Hecho para moverte",
    text: "El primer drop habla de identidad en movimiento. Siluetas estructuradas, detalles controlados y prendas que sostienen su presencia sin necesidad de gritar.",
  },
  next: {
    title: "El viento ya cambia de dirección",
    text: "Registra tu correo y entérate antes que nadie de lo que viene.",
  },
} as const;

export const lookStory = {
  kicker: "Shop the look",
  title: "El viento no posa.",
  text: "Así se llevan las piezas del DROP 001. Toca un punto para ver la prenda.",
} as const;

export const detailStory = {
  kicker: "Detalle",
  title: { lead: "Nada que", accent: "gritar." },
  text: "Wordmark tono sobre tono en la espalda. Logo discreto en el pecho. La presencia se construye en silencio y se nota en movimiento.",
} as const;

export const newsletterStory = {
  kicker: "Únete al viento",
  title: "15 % en tu primera compra.",
  body: "Registra tu correo y recibe tu código de bienvenida para tu primer pedido.",
  fine: "Un código por persona. ALVENTO lo valida al confirmar tu pedido por WhatsApp.",
} as const;

export const contactStory = {
  kicker: "Contacto",
  title: "¿Dudas sobre tu pedido?",
  body: "Tallas, disponibilidad, envío y forma de pago se coordinan directamente con ALVENTO por WhatsApp. Escríbenos y te respondemos.",
} as const;

/** Menú (hamburguesa): bloque de historia. */
export const menuStory = {
  kicker: "Nuestra historia",
  title: "El viento marca el camino.",
  text: "Prendas con estructura, materiales que se adaptan y detalles que no necesitan gritar. Cada drop es una dirección.",
} as const;

/** Página /historia. */
export const historyStory = {
  kicker: "Nuestra historia",
  title: "Presencia en movimiento.",
  intro:
    "ALVENTO es streetwear mexicano para quienes se mueven: prendas con estructura, materiales que se adaptan al clima y detalles que no necesitan gritar.",
  chapters: [
    {
      id: "viento",
      n: "01",
      title: "Por qué el viento",
      text: "El viento no se ve, pero se nota. Mueve, empuja y cambia de dirección. Así entendemos la presencia: no se trata de llamar la atención, sino de moverse con intención.",
      image: "campana-campo",
    },
    {
      id: "comunicar",
      n: "02",
      title: "Lo que queremos comunicar",
      text: "Que quien use ALVENTO se sienta en movimiento: con dirección propia, cómodo donde sea que esté y con una presencia que se nota sin pedir permiso.",
      image: "campana-jardin-cerca",
    },
    {
      id: "prendas",
      n: "03",
      title: "Cómo pensamos las prendas",
      text: "80 % algodón para que respire y se adapte al calor o al frío; 20 % poliéster para que conserve su forma. Felpa de 400 g/m², puff print, firma bordada y costuras flatlock.",
      image: "detalle-puff-negro",
    },
    {
      id: "drops",
      n: "04",
      title: "Por qué drops",
      text: "Cada drop es un capítulo: pocas piezas, pensadas con calma, que salen cuando están listas. El DROP 001 abre la historia.",
      image: "campana-grupo-blanco",
    },
  ],
} as const;
