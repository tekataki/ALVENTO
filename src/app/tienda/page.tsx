import type { Metadata } from "next";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { getCatalog } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Tienda",
  description: "Hoodies y pants de ALVENTO: siluetas amplias y estructuradas en felpa de 400 g. Elige color y talla.",
  alternates: { canonical: absoluteUrl("/tienda/") },
  openGraph: { url: absoluteUrl("/tienda/") },
};

export default async function TiendaPage() {
  const catalog = await getCatalog();
  const drop = catalog.drops.find((d) => d.status === "live") ?? null;
  return (
    <div className="container">
      <header className={styles.pageHead}>
        <p className="label muted">{drop ? drop.code : "ALVENTO"}</p>
        <h1 id="tienda-title" className={styles.pageTitle}>
          Tienda
        </h1>
        <p className={styles.pageLead}>Prendas de silueta amplia y estructurada. Cada ficha muestra color, talla y disponibilidad reales.</p>
      </header>
      <div className={styles.pageBody}>
        <CatalogGrid headingId="tienda-title" priorityFirst syncUrl />
      </div>
    </div>
  );
}
