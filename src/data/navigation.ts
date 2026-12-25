/**
 * Navegación compartida: encabezado, menú (hamburguesa), pie y enlaces internos.
 */
export interface NavLink {
  id: string;
  label: string;
  href: string;
  /** Foto (id del manifiesto de medios) que acompaña el enlace en el menú. */
  image?: string;
}

/** Encabezado en compu: los cuatro lugares a los que la gente va. */
export const headerLinks: NavLink[] = [
  { id: "tienda", label: "Tienda", href: "/tienda/" },
  { id: "drop-002", label: "Drop 002", href: "/#prendas-002" },
  { id: "pedir", label: "Cómo se pide", href: "/#como-se-pide" },
  { id: "equipo", label: "Atletas", href: "/#equipo" },
];

/** Menú (hamburguesa): los mismos lugares y lo que no cabe en el encabezado. */
export const menuLinks: NavLink[] = [
  { id: "tienda", label: "Tienda", href: "/tienda/", image: "campana-jardin-cerca" },
  { id: "drop-002", label: "Drop 002", href: "/#prendas-002", image: "campana-noche-h" },
  { id: "pedir", label: "Cómo se pide", href: "/#como-se-pide", image: "hoodie-negro-modelo-frente" },
  { id: "equipo", label: "Atletas", href: "/#equipo", image: "equipo-gym" },
  { id: "fotos", label: "Fotos", href: "/lookbook/", image: "look-calle-negro" },
  { id: "historia", label: "Nuestra historia", href: "/historia/", image: "campana-campo" },
  { id: "dudas", label: "Dudas", href: "/#dudas", image: "look-gris-espalda" },
];

/** Pie de página. */
export const footerLinks: { shop: NavLink[]; about: NavLink[] } = {
  shop: [
    { id: "tienda", label: "Todas las prendas", href: "/tienda/" },
    { id: "hoodies", label: "Hoodies", href: "/tienda/?categoria=hoodies" },
    { id: "pants", label: "Pants", href: "/tienda/?categoria=pants" },
    { id: "drop-002", label: "Drop 002", href: "/#prendas-002" },
  ],
  about: [
    { id: "pedir", label: "Cómo se pide", href: "/#como-se-pide" },
    { id: "equipo", label: "Atletas", href: "/#equipo" },
    { id: "historia", label: "Nuestra historia", href: "/historia/" },
    { id: "dudas", label: "Dudas y contacto", href: "/#dudas" },
  ],
};
