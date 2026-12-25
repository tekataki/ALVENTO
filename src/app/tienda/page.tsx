import type { Metadata } from "next";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { absoluteUrl } from "@/lib/site";
import styles from "./tienda.module.css";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Hoodies y pants de ALVENTO en felpa de 400 g/m², en negro y gris jaspe. Toca tu talla, se va a tu carrito y lo pides por WhatsApp.",
  alternates: { canonical: absoluteUrl("/tienda/") },
  openGraph: { url: absoluteUrl("/tienda/") },
};

export default function TiendaPage() {
  return (
    <div className={styles.page}>
      <header className={`container ${styles.head}`}>
        <h1 id="tienda-title" className={styles.title}>
          Tienda
        </h1>
        <p className={styles.lead}>Toca tu talla y se va a tu carrito. Cuando termines, lo mandas por WhatsApp.</p>
      </header>
      <div className={`container ${styles.body}`}>
        <CatalogGrid headingId="tienda-title" />
      </div>
    </div>
  );
}
