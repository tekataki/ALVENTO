import type { Metadata } from "next";
import { DropPanel } from "@/components/drops/DropPanel";
import { getCatalog } from "@/lib/catalog";
import { visibleDrops } from "@/lib/catalog/queries";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Drops",
  description: "Los drops de ALVENTO: el que ya se puede pedir y el que viene, con su fecha en hora del centro de México cuando esté confirmada.",
  alternates: { canonical: absoluteUrl("/drops/") },
  openGraph: { url: absoluteUrl("/drops/"), images: [{ url: absoluteUrl("/og/campana-jardin-h.jpg") }] },
};

/** Cada drop, a pantalla completa y del más nuevo al más viejo. */
export default async function DropsPage() {
  const drops = visibleDrops(await getCatalog()).reverse();
  return (
    <>
      <h1 className="sr-only">Drops de ALVENTO</h1>
      {drops.map((drop) => (
        <DropPanel key={drop.id} drop={drop} />
      ))}
      {drops.length ? null : (
        <div className="container" style={{ paddingBlock: "calc(var(--header-offset) + 80px) 120px" }}>
          <p className="titulo">El primer drop se anuncia pronto.</p>
        </div>
      )}
    </>
  );
}
