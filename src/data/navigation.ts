/**
 * Navegación compartida: menú (hamburguesa), pie y enlaces internos.
 * "Para ella" / "Para él" muestran las mismas prendas con las fotos de ese edit
 * (?para=ella|el en /tienda/, ver ProductColor.edits).
 */
export interface NavLink {
  id: string;
  label: string;
  href: string;
  /** Foto (id del manifiesto de medios) que acompaña el enlace en el menú. */
  image?: string;
  /** Texto corto opcional bajo el enlace. */
  hint?: string;
}

export const shopLinks: NavLink[] = [
  { id: "todo", label: "Toda la colección", href: "/tienda/", image: "campana-jardin-h", hint: "DROP 001" },
  { id: "hoodies", label: "Hoodies", href: "/tienda/?categoria=hoodies", image: "hoodie-negro-espalda" },
  { id: "pants", label: "Pants", href: "/tienda/?categoria=pants", image: "pants-negro-modelo" },
  { id: "ella", label: "Para ella", href: "/tienda/?para=ella", image: "hoodie-negro-modelo-frente" },
  { id: "el", label: "Para él", href: "/tienda/?para=el", image: "look-negro-completo" },
];

export const storyLinks: NavLink[] = [
  { id: "drops", label: "Drops", href: "/drops/", image: "campana-grupo-blanco", hint: "Cada drop es una dirección" },
  { id: "historia", label: "Nuestra historia", href: "/historia/", image: "campana-campo", hint: "El viento marca el camino" },
  { id: "look", label: "Shop the look", href: "/lookbook/", image: "look-gris-completo" },
  { id: "contacto", label: "Contacto", href: "/#contacto", image: "campana-jardin-cerca" },
];
