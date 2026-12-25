/**
 * Equipo ALVENTO: atletas y creadores con código propio.
 *
 * ┌──────────────────────────────────────────────────────────────────────────┐
 * │ PARA DAR DE ALTA A ALGUIEN copia un renglón de `atletas` y cámbialo:      │
 * │  · codigo: lo que escribe su gente. De 3 a 20 letras o números, sin       │
 * │    espacios ni acentos (la misma regla que usa el CRM).                   │
 * │  · nombre: como quiere aparecer ("Apoyas a …").                          │
 * │  · descuento: porcentaje que recibe quien compra con su código.           │
 * │  · estado: "activo" sirve en la tienda pública; "prueba" solo en la       │
 * │    vista previa; "pausado" deja de funcionar sin borrar el historial.     │
 * │ Su enlace para compartir queda así, y aplica el código solo:              │
 * │    https://tekataki.github.io/ALVENTO/?atleta=SUCODIGO                    │
 * └──────────────────────────────────────────────────────────────────────────┘
 *
 * El código viaja en el ticket de WhatsApp con el nombre del atleta, así sabes qué
 * venta llegó por quién. ALVENTO lo valida antes de cobrar.
 */
export interface Atleta {
  codigo: string;
  nombre: string;
  /** Qué hace: "Gym", "Moto", "Video"… Se ve en su ficha. */
  disciplina: string;
  /** Porcentaje de descuento para quien compra (1–100). */
  descuento: number;
  estado: "activo" | "prueba" | "pausado";
  /** Usuario de Instagram o TikTok, sin @ (opcional). */
  red?: string;
}

export const atletas: Atleta[] = [
  // Código de muestra para probar el carrito. No existe en la tienda pública.
  { codigo: "DALI10", nombre: "Dalí", disciplina: "Fundador", descuento: 10, estado: "prueba" },
];
