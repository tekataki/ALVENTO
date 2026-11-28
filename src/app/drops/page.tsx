import type { Metadata } from "next";
import Link from "next/link";
import { DropsSection } from "@/components/drops/DropsSection";
import { dropDotState, dropLaunchText, dropStatusLabel } from "@/components/drops/dropLabels";
import { DropChapter, firstDrop } from "@/components/story/DropStory";
import { ScrollScene } from "@/components/story/ScrollScene";
import { WindLines } from "@/components/story/WindLines";
import { ArrowIcon } from "@/components/ui/icons";
import { dropsStory } from "@/data/story";
import { getCatalog } from "@/lib/catalog";
import { visibleDrops } from "@/lib/catalog/queries";
import { dropHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "./drops.module.css";

export const metadata: Metadata = {
  title: "Drops",
  description:
    "Cada drop es una dirección: drop actual, próximo lanzamiento y calendario de ALVENTO, con fecha y hora del centro de México cuando estén confirmadas.",
  alternates: { canonical: absoluteUrl("/drops/") },
  openGraph: { url: absoluteUrl("/drops/"), images: [{ url: absoluteUrl("/og/campana-jardin-h.jpg") }] },
};

export default async function DropsPage() {
  const catalog = await getCatalog();
  const drops = visibleDrops(catalog);
  const first = firstDrop(catalog);
  const chapterId = `capitulo-${first?.slug ?? "drop-001"}`;

  return (
    <>
      <div className={`section--dark ${styles.top}`} data-tone="dark">
        <header className={`container ${styles.hero}`} data-header-overlay="">
          <WindLines className={styles.heroWind} />
          <p className={`eyebrow ${styles.kicker} ${styles.rise}`}>{dropsStory.kicker}</p>
          <h1 className={`${styles.title} ${styles.rise}`} data-delay="1">
            {dropsStory.title}
          </h1>
          <div className={`${styles.heroAside} ${styles.rise}`} data-delay="2">
            <p className={styles.lead}>{dropsStory.body}</p>
            <p className={styles.note}>Cada drop abre cuando la tienda lo publica. Si hay fecha, la verás aquí con la hora del centro de México.</p>
          </div>
        </header>
        <DropsSection catalog={catalog} tone="dark" showHead={false} />
      </div>

      <ScrollScene className={`section ${styles.chapter}`} aria-labelledby={chapterId}>
        <div className="container">
          <DropChapter catalog={catalog} drop={first} headingLevel="h2" />
        </div>
      </ScrollScene>

      {drops.length ? (
        <ScrollScene className={`section section--sand ${styles.calendar}`} aria-labelledby="todos-title">
          <div className="container">
            <header className={styles.calendarHead}>
              <p className={`eyebrow ${styles.calendarKicker}`}>Calendario</p>
              <h2 id="todos-title" className={styles.calendarTitle}>
                Todos los drops
              </h2>
            </header>
            <ol className={styles.list}>
              {drops.map((d) => (
                <li key={d.id} className={styles.row} data-status={d.status} data-reveal>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={`${styles.code} mono`}>{d.code}</span>
                  <span className={styles.state}>
                    <span className="status" data-state={dropDotState(d)}>
                      {dropStatusLabel[d.status]}
                    </span>
                  </span>
                  <span className={styles.date}>
                    {dropLaunchText(d) ?? (d.status === "live" ? "Abierto" : d.status === "closed" ? "Sin fecha publicada" : "Fecha por anunciar")}
                  </span>
                  <Link href={dropHref(d.slug)} className={`arrow-link ${styles.rowLink}`}>
                    <span className="link-wind">Ver drop</span>
                    <ArrowIcon className="btn__arrow" size={16} />
                    <span className="sr-only"> {d.code}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </ScrollScene>
      ) : null}
    </>
  );
}
