import type { Metadata } from "next";
import Link from "next/link";
import { DropsSection } from "@/components/drops/DropsSection";
import { getCatalog } from "@/lib/catalog";
import { visibleDrops } from "@/lib/catalog/queries";
import { formatLaunch } from "@/lib/drops/countdown";
import { dropHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "../page.module.css";
import local from "./drops.module.css";

export const metadata: Metadata = {
  title: "Drops",
  description: "Drop actual y próximo lanzamiento de ALVENTO, con fecha y hora del centro de México cuando estén confirmadas.",
  alternates: { canonical: absoluteUrl("/drops/") },
  openGraph: { url: absoluteUrl("/drops/") },
};

const statusLabel = {
  draft: "Borrador",
  announced: "Anunciado",
  scheduled: "Programado",
  live: "Disponible",
  closed: "Cerrado",
} as const;

export default async function DropsPage() {
  const catalog = await getCatalog();
  const drops = visibleDrops(catalog);

  return (
    <>
      <div className="container">
        <header className={styles.pageHead}>
          <p className="label muted">Calendario</p>
          <h1 className={styles.pageTitle}>Drops</h1>
          <p className={styles.pageLead}>Cada drop abre cuando la tienda lo publica. Si hay fecha, la verás aquí con la hora del centro de México.</p>
        </header>
      </div>
      <DropsSection catalog={catalog} showHead={false} />
      <div className="container">
        <section className={local.list} aria-labelledby="todos-title">
          <h2 id="todos-title" className="section-title">
            Todos los drops
          </h2>
          <ol>
            {drops.map((d) => (
              <li key={d.id} className={local.row}>
                <span className={`${local.code} mono`}>{d.code}</span>
                <span className={local.status}>{statusLabel[d.status]}</span>
                <span className={local.date}>
                  {d.launchAt ? `${formatLaunch(d.launchAt, d.launchTimeZone).date}` : d.status === "live" ? "Abierto" : "Fecha por anunciar"}
                </span>
                {d.status === "live" || d.productIds.length ? (
                  <Link href={dropHref(d.slug)} className="link">
                    Ver drop
                  </Link>
                ) : (
                  <span className="muted">—</span>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
