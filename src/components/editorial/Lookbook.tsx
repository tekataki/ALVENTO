import Link from "next/link";
import { Photo } from "@/components/Photo";
import { ArrowIcon } from "@/components/ui/icons";
import { lookbookDetails } from "@/data/lookbook";
import { lookProducts } from "@/lib/catalog/queries";
import type { Catalog, LookbookLook } from "@/lib/catalog/types";
import { productHref } from "@/lib/routes";
import { Reveal } from "./Reveal";
import styles from "./Lookbook.module.css";

function LookLinks({ catalog, look }: { catalog: Catalog; look: LookbookLook }) {
  const items = lookProducts(catalog, look.products);
  if (!items.length) return null;
  return (
    <p className={styles.links}>
      <span className="label">Ver prendas</span>
      {items.map(({ product, color }) => (
        <Link key={`${product.id}-${color.id}`} href={productHref(product.slug, color.id)} className="link">
          {product.name} · {color.name}
        </Link>
      ))}
    </p>
  );
}

/**
 * Bloque editorial asimétrico: una toma principal y detalles que enseñan caída y
 * textura. "Ver prendas" solo aparece si el look resuelve a fichas publicadas.
 */
export function Lookbook({ catalog, variant = "home" }: { catalog: Catalog; variant?: "home" | "page" }) {
  const [main, ...rest] = catalog.lookbook;
  if (!main) return null;
  const Heading = variant === "page" ? "h1" : "h2";

  return (
    <section id="lookbook" className={styles.section} data-variant={variant} aria-labelledby="lookbook-title">
      <div className="container">
        <div className="section-head">
          <Heading id="lookbook-title" className="section-title">
            Lookbook
          </Heading>
          {variant === "home" ? (
            <Link href="/lookbook/" className="link">
              Ver lookbook
            </Link>
          ) : (
            <p className="muted">DROP 001</p>
          )}
        </div>

        <div className={styles.asym}>
          <Reveal className={styles.main}>
            <figure>
              <Photo id={main.image} sizes="(max-width: 899px) 100vw, 58vw" imgClassName={styles.img} />
              <figcaption className={styles.caption}>
                <span className="label">{main.title}</span>
                <span className="serif">{main.caption}</span>
              </figcaption>
            </figure>
            <LookLinks catalog={catalog} look={main} />
          </Reveal>

          <div className={styles.side}>
            <Reveal className={styles.detailA} delay={0.08}>
              <Photo id={lookbookDetails[0]} sizes="(max-width: 899px) 60vw, 26vw" imgClassName={styles.img} />
            </Reveal>
            <p className={`${styles.note} serif`}>Felpa de 400 g. El relieve del wordmark se lee con la luz.</p>
            <Reveal className={styles.detailB} delay={0.16}>
              <Photo id={lookbookDetails[1]} sizes="(max-width: 899px) 70vw, 22vw" imgClassName={styles.img} />
            </Reveal>
          </div>
        </div>

        {variant === "page" ? (
          <div className={styles.more}>
            {rest.map((look, i) => (
              <Reveal key={look.id} className={styles.look} delay={i * 0.08}>
                <figure>
                  <Photo id={look.image} sizes="(max-width: 899px) 100vw, 45vw" imgClassName={styles.img} />
                  <figcaption className={styles.caption}>
                    <span className="label">{look.title}</span>
                    <span className="serif">{look.caption}</span>
                  </figcaption>
                </figure>
                <LookLinks catalog={catalog} look={look} />
              </Reveal>
            ))}
            <Reveal className={styles.look} delay={0.12}>
              <figure>
                <Photo id={lookbookDetails[2]} sizes="(max-width: 899px) 100vw, 45vw" imgClassName={styles.img} />
                <figcaption className={styles.caption}>
                  <span className="label">Detalle</span>
                  <span className="serif">Negro sobre negro: el wordmark aparece con el movimiento.</span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        ) : (
          <Link href="/lookbook/" className={`btn btn--ghost ${styles.cta}`}>
            Ver los looks <ArrowIcon />
          </Link>
        )}
      </div>
    </section>
  );
}
