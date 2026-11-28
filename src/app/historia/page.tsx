import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/Photo";
import { Construction } from "@/components/story/Construction";
import { DropStory } from "@/components/story/DropStory";
import { ScrollScene } from "@/components/story/ScrollScene";
import { WindLines } from "@/components/story/WindLines";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, MailIcon } from "@/components/ui/icons";
import { hero, historyStory, manifesto, newsletterStory, slogan } from "@/data/story";
import { getCatalog } from "@/lib/catalog";
import { getMedia } from "@/lib/media";
import { CATALOG_HREF } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "./historia.module.css";

export const metadata: Metadata = {
  title: "Nuestra historia",
  description: historyStory.intro,
  alternates: { canonical: absoluteUrl("/historia/") },
  openGraph: { url: absoluteUrl("/historia/"), images: [{ url: absoluteUrl("/og/campana-campo.jpg") }] },
};

/**
 * /historia: apertura negra, capítulos alternados con fotos grandes que se abren y
 * se desplazan con el scroll (el número se queda fijo mientras pasa la foto), la
 * construcción 80/20, los drops y el cierre con tienda y registro.
 */
export default async function HistoriaPage() {
  const catalog = await getCatalog();

  return (
    <>
      <ScrollScene className={`section--dark ${styles.hero}`} aria-labelledby="historia-title" data-header-overlay="" data-tone="dark">
        <div className={`container ${styles.heroInner}`}>
          <WindLines className={styles.heroWind} />
          <p className={`eyebrow ${styles.kicker} ${styles.rise}`}>{historyStory.kicker}</p>
          <h1 id="historia-title" className={`${styles.title} ${styles.rise}`} data-delay="1">
            {historyStory.title}
          </h1>
          <div className={`${styles.heroAside} ${styles.rise}`} data-delay="2">
            <p className={styles.intro}>{historyStory.intro}</p>
            <nav className={styles.index} aria-label="Capítulos de la historia">
              <ol>
                {historyStory.chapters.map((c) => (
                  <li key={c.id}>
                    <a href={`#capitulo-${c.id}`} className={styles.indexLink}>
                      <span className={`mono ${styles.indexN}`}>{c.n}</span>
                      <span className={styles.indexTitle}>{c.title}</span>
                      <ArrowIcon size={16} className={styles.indexArrow} />
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>

        <div className={`${styles.heroMedia} ${styles.rise}`} data-delay="3" data-expand>
          <Photo
            id="campana-jardin-h"
            mobile={{ id: "campana-jardin-v", media: "(max-width: 767px)", sizes: "100vw" }}
            sizes="100vw"
            imgClassName={styles.heroImg}
          />
          <p className={`chip chip--light ${styles.heroChip}`}>
            {slogan.lead} {slogan.rest}
          </p>
        </div>
      </ScrollScene>

      <ScrollScene className={styles.chapters} aria-label="Capítulos">
        <div className="container">
          {historyStory.chapters.map((c, i) => {
            const media = getMedia(c.image);
            const portrait = media ? media.height > media.width : false;
            return (
              <article
                key={c.id}
                id={`capitulo-${c.id}`}
                className={styles.chapter}
                data-side={i % 2 === 0 ? "left" : "right"}
                data-shape={portrait ? "portrait" : "landscape"}
                aria-labelledby={`capitulo-${c.id}-titulo`}
              >
                <div className={styles.chapterMedia}>
                  <div className={styles.chapterFrame} data-clip>
                    <div className={styles.layer} data-parallax="7">
                      <Photo
                        id={c.image}
                        sizes={portrait ? "(max-width: 899px) 100vw, 40vw" : "(max-width: 899px) 100vw, 58vw"}
                        imgClassName={styles.img}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.chapterText}>
                  <p className={`mono ${styles.chapterN}`} aria-hidden="true">
                    {c.n}
                  </p>
                  <h2 id={`capitulo-${c.id}-titulo`} className={styles.chapterTitle} data-reveal>
                    <span className="sr-only">Capítulo {c.n}: </span>
                    {c.title}
                  </h2>
                  <p className={styles.chapterBody} data-reveal>
                    {c.text}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </ScrollScene>

      <Construction />

      <DropStory catalog={catalog} />

      <ScrollScene className={`section section--dark ${styles.closing}`} aria-labelledby="historia-cierre" data-tone="dark">
        <div className={`container ${styles.closingGrid}`}>
          <div className={styles.closingCopy}>
            <WindLines animate="scroll" className={styles.closingWind} />
            <p className={`eyebrow ${styles.kicker}`}>
              {slogan.lead} {slogan.rest}
            </p>
            <h2 id="historia-cierre" className={`serif ${styles.closingTitle}`} data-reveal>
              {manifesto.closing}
            </h2>
            <div data-reveal>
              <Link href={CATALOG_HREF} className="btn btn--light btn--lg" data-magnetic data-testid="historia-tienda">
                <RollLabel>{hero.ctaPrimary.label}</RollLabel>
                <ArrowIcon className="btn__arrow" />
              </Link>
            </div>
          </div>

          <aside className={styles.join} aria-labelledby="historia-registro" data-reveal>
            <p className={`eyebrow ${styles.kicker}`}>{newsletterStory.kicker}</p>
            <h3 id="historia-registro" className={styles.joinTitle}>
              {newsletterStory.title}
            </h3>
            <p className={styles.joinText}>{newsletterStory.body}</p>
            <Link href="/#registro" className="btn btn--outline-light" data-testid="historia-registro">
              <MailIcon size={18} />
              <RollLabel>Registrarme</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </aside>
        </div>
      </ScrollScene>
    </>
  );
}
