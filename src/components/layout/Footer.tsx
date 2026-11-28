import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { InstagramIcon, TikTokIcon } from "@/components/ui/icons";
import type { Catalog } from "@/lib/catalog/types";
import { SITE } from "@/lib/site";
import styles from "./Footer.module.css";

/** Cierre editorial en negro. Las redes solo aparecen si están confirmadas. */
export function Footer({ catalog }: { catalog: Catalog }) {
  const { social, shipping, returns, contactEmail } = catalog.settings;
  const socials = [
    social.instagram ? { ...social.instagram, label: "Instagram", Icon: InstagramIcon } : null,
    social.tiktok ? { ...social.tiktok, label: "TikTok", Icon: TikTokIcon } : null,
  ].filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <footer className={`${styles.footer} on-dark`} data-tone="dark">
      <div className={`container ${styles.inner}`}>
        <div className={styles.cols}>
          <nav aria-label="Pie de página" className={styles.col}>
            <h2 className="label">Tienda</h2>
            <ul>
              <li>
                <Link href="/tienda/">Colección</Link>
              </li>
              <li>
                <Link href="/drops/">Drops</Link>
              </li>
              <li>
                <Link href="/lookbook/">Lookbook</Link>
              </li>
              <li>
                <Link href="/#carrito">Carrito</Link>
              </li>
            </ul>
          </nav>

          <div className={styles.col}>
            <h2 className="label">Compra</h2>
            <ul>
              <li>
                <span className={styles.term}>Envíos</span>
                <span className={styles.def}>{shipping.status === "confirmed" ? shipping.summary : "Por confirmar antes del lanzamiento"}</span>
              </li>
              <li>
                <span className={styles.term}>Cambios</span>
                <span className={styles.def}>{returns.status === "confirmed" ? returns.summary : "Por confirmar antes del lanzamiento"}</span>
              </li>
              <li>
                <span className={styles.term}>Contacto</span>
                <span className={styles.def}>
                  {contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : "Por confirmar"}
                </span>
              </li>
            </ul>
          </div>

          {socials.length ? (
            <div className={styles.col}>
              <h2 className="label">Redes</h2>
              <ul className={styles.socials}>
                {socials.map(({ url, handle, label, Icon }) => (
                  <li key={label}>
                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label} de ALVENTO (${handle})`}>
                      <Icon /> <span>{handle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className={styles.manifest}>
            Streetwear mexicano de siluetas amplias y estructuradas. Prendas con presencia, hechas para moverse.
          </p>
        </div>

        <Wordmark decorative className={styles.wordmark} />

        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} {SITE.name}</p>
          <p className={`${styles.signature} serif`}>{SITE.signature}</p>
        </div>
      </div>
    </footer>
  );
}
