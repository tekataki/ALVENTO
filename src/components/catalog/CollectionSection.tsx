import Link from "next/link";
import type { Drop } from "@/lib/catalog/types";
import { CatalogGrid } from "./CatalogGrid";

/**
 * STUB (agente C la reemplaza): sección "Prendas" de la portada (#prendas).
 * Props acordadas: featured (drop en curso o siguiente).
 */
export function CollectionSection({ featured }: { featured: Drop | null }) {
  return (
    <section id="prendas" className="section" aria-labelledby="prendas-title">
      <div className="container">
        <div className="section-head">
          <h2 id="prendas-title" className="section-title">
            Prendas{featured ? ` · ${featured.code}` : ""}
          </h2>
          <Link href="/tienda/" className="link">
            Ver tienda
          </Link>
        </div>
        <CatalogGrid headingId="prendas-title" />
      </div>
    </section>
  );
}
