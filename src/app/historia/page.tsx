import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { ScrollScene } from "@/components/story/ScrollScene";
import { ArrowIcon } from "@/components/ui/icons";
import { hero, historyStory, manifesto } from "@/data/story";
import { getMedia } from "@/lib/media";
import { absoluteUrl } from "@/lib/site";
import styles from "./historia.module.css";

export const metadata: Metadata = {
  title: "Nuestra historia",
  description: historyStory.intro,
  alternates: { canonical: absoluteUrl("/historia/") },
  openGraph: { url: absoluteUrl("/historia/"), images: [{ url: absoluteUrl("/og/campana-campo.jpg") }] },
};

/** /historia: de dónde sale ALVENTO, en una foto grande y cuatro ideas cortas. */
export default function HistoriaPage() {
  return (
    <>
      <ScrollScene className={`${styles.hero} on-dark`} aria-labelledby="historia-title" data-header-overlay="" data-tone="dark">
        <div className={styles.heroMedia}>
          <div className={styles.fill} data-parallax="5">
            <Photo id="campana-campo" sizes="100vw" priority className={styles.fill} imgClassName={styles.img} />
          </div>
        </div>
        <div className={`container ${styles.heroText}`}>
          <h1 id="historia-title">{historyStory.title}</h1>
          <p>{historyStory.intro}</p>
        </div>
      </ScrollScene>

      <ScrollScene className={`container ${styles.chapters}`} aria-label="Nuestra historia">
        {historyStory.chapters.map((c) => {
          const media = getMedia(c.image);
          const shape = media && media.height > media.width ? "alta" : "ancha";
          return (
            <article key={c.id} className={styles.chapter} data-shape={shape}>
              <div className={styles.frame}>
                <div className={styles.fill} data-parallax="6">
                  <Photo id={c.image} sizes="(max-width: 899px) 100vw, 55vw" className={styles.fill} imgClassName={styles.img} />
                </div>
              </div>
              <div className={styles.text} data-reveal>
                <h2>{c.title}</h2>
                <p>{c.text}</p>
              </div>
            </article>
          );
        })}
      </ScrollScene>

      <section className={`${styles.end} on-dark`} data-tone="dark" data-header-dark="">
        <div className="container">
          <p>{manifesto.closing}</p>
          <Link href={hero.ctaPrimary.href} className="btn btn--light btn--lg" data-testid="historia-tienda">
            {hero.ctaPrimary.label}
            <ArrowIcon className="btn__arrow" />
          </Link>
        </div>
      </section>
    </>
  );
}
