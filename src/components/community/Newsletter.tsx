import { Photo } from "@/components/Photo";
import { MailIcon } from "@/components/ui/icons";
import { newsletterStory } from "@/data/story";
import type { SiteSettings } from "@/lib/catalog/types";
import { SIGNUP_PROMO } from "@/lib/checkout/promo";
import { confirmedWhatsApp } from "./channels";
import { NewsletterForm } from "./NewsletterForm";
import { NewsletterStage } from "./NewsletterStage";
import styles from "./Newsletter.module.css";

/** "15 %" sin que el signo se quede solo en otra línea. */
const NBSP = String.fromCharCode(0xa0);
const keepPercent = (text: string) => text.replace(/(\d) %/g, `$1${NBSP}%`);

/**
 * Registro (#registro): 15 % en la primera compra a cambio del correo.
 * Tarjeta negra sobre arena: foto de campaña con la cifra enorme y el formulario.
 * El formulario (cliente) valida, registra con subscribe() y entrega VIENTO15.
 * Todo el texto está en el HTML: sin JavaScript se lee completo.
 */
export function Newsletter({ settings }: { settings: SiteSettings }) {
  const percent = SIGNUP_PROMO.percent;

  return (
    <section id="registro" className={`section section--sand ${styles.section}`} aria-labelledby="registro-title" data-testid="newsletter">
      <div className="container">
        <NewsletterStage className={`${styles.card} on-dark`}>
          <div className={styles.media} data-nl-media>
            <Photo
              id="campana-jardin-cerca"
              sizes="(max-width: 899px) calc(100vw - 32px), 52vw"
              alt=""
              className={styles.picture}
              imgClassName={styles.img}
            />
            <div className={styles.shade} aria-hidden="true" />
            <p className={`chip ${styles.chip}`} aria-hidden="true">
              <MailIcon size={14} /> Solo con tu correo
            </p>
            {/* Cifra decorativa: el titular ya dice "15 % en tu primera compra". */}
            <div className={styles.figure} aria-hidden="true" data-nl-figure data-nl-target={percent}>
              <span className={styles.num}>
                <span className={styles.outline} data-nl-count>
                  {percent}
                </span>
                <span className={styles.fill} data-nl-count data-nl-fill>
                  {percent}
                </span>
              </span>
              <span className={styles.pct} data-nl-pct>
                %
              </span>
              <span className={`${styles.caption} serif`} data-nl-caption>
                de bienvenida
              </span>
            </div>
          </div>

          <div className={styles.panel} data-nl-panel>
            <p className={`eyebrow ${styles.kicker}`} data-nl-reveal>
              {newsletterStory.kicker}
            </p>
            <h2 id="registro-title" className={styles.title} data-nl-reveal>
              {keepPercent(newsletterStory.title)}
            </h2>
            <NewsletterForm whatsappPhone={confirmedWhatsApp(settings)} source="home" />
            <noscript>
              <p className={styles.note}>Activa JavaScript para recibir tu código al momento.</p>
            </noscript>
          </div>
        </NewsletterStage>
      </div>
    </section>
  );
}
