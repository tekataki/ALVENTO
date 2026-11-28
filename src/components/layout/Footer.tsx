import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { BackToTop } from "@/components/community/BackToTop";
import { confirmedWhatsApp, formatWhatsAppDisplay, whatsappHref } from "@/components/community/channels";
import { FooterStage } from "@/components/community/FooterStage";
import { SocialLinks } from "@/components/community/SocialLinks";
import { ArrowUpRightIcon, BagIcon, MailIcon, ReceiptIcon, ShieldIcon, TruckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { shopLinks, storyLinks } from "@/data/navigation";
import { slogan } from "@/data/story";
import type { Catalog } from "@/lib/catalog/types";
import { SIGNUP_PROMO } from "@/lib/checkout/promo";
import { SITE } from "@/lib/site";
import styles from "./Footer.module.css";

/** Año del build (fecha del catálogo, hora del centro de México): nada de reloj en el render. */
function buildYear(generatedAt: string): string | null {
  const date = new Date(generatedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-MX", { year: "numeric", timeZone: SITE.timeZone }).format(date);
}

/**
 * Cierre en negro: eslogan, columnas (Tienda, Historia, Ayuda, Redes), wordmark
 * gigante que emerge al llegar, aviso de datos y firma. Sin políticas inventadas:
 * envíos y cambios se coordinan por WhatsApp. Servidor; el movimiento vive en
 * FooterStage y "Volver arriba" en BackToTop.
 */
export function Footer({ catalog }: { catalog: Catalog }) {
  const { settings } = catalog;
  const phone = confirmedWhatsApp(settings);
  const wa = whatsappHref(settings);
  const year = buildYear(catalog.generatedAt);
  const hasSocial = Boolean(settings.social.instagram || settings.social.tiktok || settings.social.youtube);

  return (
    <FooterStage className={`${styles.footer} on-dark`}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.top}>
          <p className={styles.slogan}>
            <span className={styles.mask}>
              <span className={`${styles.lead} serif`} data-ft-line>
                {slogan.lead}
              </span>
            </span>{" "}
            <span className={styles.mask}>
              <span className={styles.rest} data-ft-line>
                {slogan.rest}
              </span>
            </span>
          </p>

          <div className={styles.aside}>
            <Link href="/#registro" className={styles.promo} data-testid="footer-signup">
              <span className={styles.promoFig}>{SIGNUP_PROMO.percent}&nbsp;%</span>
              <span className={styles.promoText}>
                <span>En tu primera compra</span>
                <span className={styles.promoCta}>Registra tu correo</span>
              </span>
              <ArrowUpRightIcon className={styles.promoArrow} size={18} />
            </Link>
            <BackToTop />
          </div>
        </div>

        <div className={styles.cols}>
          <nav className={styles.col} aria-labelledby="pie-tienda" data-ft-col>
            <h2 id="pie-tienda" className={styles.colTitle}>
              Tienda
            </h2>
            <ul className={styles.list}>
              {shopLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className={styles.link}>
                    <span className="link-wind">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className={styles.col} aria-labelledby="pie-historia" data-ft-col>
            <h2 id="pie-historia" className={styles.colTitle}>
              Historia
            </h2>
            <ul className={styles.list}>
              {storyLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className={styles.link}>
                    <span className="link-wind">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className={`${styles.col} ${styles.colWide}`} data-ft-col>
            <h2 className={styles.colTitle}>Ayuda</h2>
            <ul className={styles.list}>
              {phone && wa ? (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={styles.wa} data-testid="footer-whatsapp">
                    <span className={styles.waIcon} aria-hidden="true">
                      <WhatsAppIcon size={18} />
                    </span>
                    <span className={styles.waText}>
                      <span className={styles.waLabel}>WhatsApp</span>
                      <span className={styles.waNumber}>{formatWhatsAppDisplay(phone)}</span>
                    </span>
                    <span className="sr-only"> (abre WhatsApp)</span>
                  </a>
                </li>
              ) : null}
              {settings.contactEmail ? (
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className={styles.link}>
                    <MailIcon size={18} /> <span className="link-wind">{settings.contactEmail}</span>
                  </a>
                </li>
              ) : null}
              {phone && wa ? (
                <>
                  <li className={styles.note}>
                    <TruckIcon size={18} /> <span>Envíos y cambios: se coordinan por WhatsApp</span>
                  </li>
                  <li className={styles.note}>
                    <ReceiptIcon size={18} /> <span>Ticket y factura por WhatsApp</span>
                  </li>
                </>
              ) : null}
              <li>
                <Link href="#carrito" className={styles.link}>
                  <BagIcon size={18} /> <span className="link-wind">Tu carrito</span>
                </Link>
              </li>
            </ul>
          </div>

          {hasSocial ? (
            <div className={`${styles.col} ${styles.colWide}`} data-ft-col>
              <h2 className={styles.colTitle}>Redes</h2>
              <SocialLinks social={settings.social} variant="list" tone="dark" />
            </div>
          ) : null}
        </div>

        <div className={styles.mark} data-ft-mark>
          <Wordmark decorative className={styles.wordmark} />
        </div>

        <div className={styles.bottom}>
          <p>
            © {year ? `${year} ` : ""}
            {SITE.name} · {SITE.tagline}
          </p>
          <p className={styles.privacy}>
            <ShieldIcon size={16} />
            <span>Tus datos no se guardan en este navegador; el carrito solo recuerda prendas y tallas.</span>
          </p>
          <p className={`${styles.signature} serif`} data-testid="footer-signature">
            {SITE.signature}
          </p>
        </div>
      </div>
    </FooterStage>
  );
}
