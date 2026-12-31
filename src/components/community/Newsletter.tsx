import type { SiteSettings } from "@/lib/catalog/types";
import { SIGNUP_PROMO } from "@/lib/checkout/promo";
import { confirmedWhatsApp } from "./channels";
import { NewsletterForm } from "./NewsletterForm";
import styles from "./Newsletter.module.css";

/** "10 %" sin que el signo se quede solo en otra línea. */
const NBSP = String.fromCharCode(0xa0);

/**
 * Registro (#registro): descuento en la primera compra a cambio del correo. De noche, con una sola
 * luz: enfrente cuelga la etiqueta de la prenda (por un lado se escribe el correo y por el otro
 * sale el código) y alrededor de la cifra da vueltas la órbita de la marca.
 */
export function Newsletter({ settings }: { settings: SiteSettings }) {
  return (
    <section id="registro" className={styles.section} aria-labelledby="registro-title" data-testid="newsletter">
      <div className={`container ${styles.grid}`}>
        <h2 id="registro-title" className={styles.title}>
          <span className={styles.figure} data-registro="cifra">
            <span className={`${styles.orbita} ${styles.detras}`} aria-hidden="true">
              <i />
            </span>
            <span className={styles.numero}>
              {SIGNUP_PROMO.percent}
              {NBSP}%
            </span>
            <span className={`${styles.orbita} ${styles.delante}`} aria-hidden="true">
              <i />
            </span>
          </span>{" "}
          <span className={styles.rest} data-registro="resto">
            en tu primera compra.
          </span>
        </h2>
        <NewsletterForm whatsappPhone={confirmedWhatsApp(settings)} source="home" />
      </div>
    </section>
  );
}
