"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import type { Drop } from "@/lib/catalog/types";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/motion";
import { CampaignTile } from "./CampaignTile";
import { CatalogGrid } from "./CatalogGrid";
import styles from "./CollectionSection.module.css";

/**
 * Portada · "Prendas" (#prendas). Encabezado de campaña, filtros (categoría y
 * Para ella / Para él), las cuatro piezas y una tarjeta de campaña que llena el hueco.
 * `#coleccion` se conserva como ancla de la retícula para enlaces anteriores.
 */
export function CollectionSection({ featured }: { featured: Drop | null }) {
  const rootRef = useRef<HTMLElement>(null);
  const code = featured?.code ?? null;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        const title = root?.querySelector<HTMLElement>("[data-collection-title]");
        if (!root || !title) return;
        // Solo si el encabezado está bajo el pliegue: nada se oculta a la vista.
        if (title.getBoundingClientRect().top < window.innerHeight * 0.92) return;
        const fades = root.querySelectorAll("[data-collection-fade]");
        gsap.set(fades, { opacity: 0, y: 18 });
        const split = SplitText.create(title, {
          type: "lines,words",
          mask: "lines",
          aria: "auto",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, {
              yPercent: 108,
              duration: 1.1,
              stagger: 0.1,
              ease: "alvento",
              scrollTrigger: { trigger: title, start: "top 88%", once: true },
            }),
        });
        const tween = gsap.to(fades, {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: "alvento",
          scrollTrigger: { trigger: title, start: "top 88%", once: true },
        });
        return () => {
          tween.scrollTrigger?.kill();
          tween.kill();
          split.revert();
          gsap.set(fades, { clearProps: "opacity,transform" });
        };
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} id="prendas" className={`section ${styles.section}`} aria-labelledby="prendas-title">
      <div className="container">
        <header className={styles.head}>
          <div className={styles.headMain}>
            <p className="eyebrow" data-collection-fade>
              {code ? `Prendas · ${code}` : "Prendas"}
            </p>
            <h2 id="prendas-title" className={styles.title} data-collection-title>
              <span className={styles.titleSans}>Presencia en</span> <span className={`${styles.titleSerif} serif`}>movimiento.</span>
            </h2>
          </div>
          <div className={styles.headAside}>
            <p className={styles.lead} data-collection-fade>
              Hoodies y pants de silueta amplia en felpa de 400 g/m². En negro y gris jaspe, para ella y para él.
            </p>
            <Link href="/tienda/" className={`arrow-link ${styles.headLink}`} data-collection-fade>
              <span className="link-wind">Ver toda la tienda</span>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        </header>

        <CatalogGrid
          id="coleccion"
          headingId="prendas-title"
          reveal
          tile={
            <CampaignTile
              href="/tienda/"
              image="campana-jardin-cerca"
              eyebrow={code ?? "ALVENTO"}
              title="Sigue el viento."
              text="Toda la colección, la guía de tallas y tu pedido por WhatsApp en un solo lugar."
              cta="Ver toda la tienda"
              testId="collection-tile"
            />
          }
        />
      </div>
    </section>
  );
}
