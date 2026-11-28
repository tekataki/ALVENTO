import { RollLabel } from "@/components/ui/RollLabel";
import {
  ArrowUpRightIcon,
  MailIcon,
  ReceiptIcon,
  RulerIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { contactStory } from "@/data/story";
import type { SiteSettings } from "@/lib/catalog/types";
import { confirmedWhatsApp, formatWhatsAppDisplay, socialChannels, whatsappHref } from "./channels";
import { ContactStage } from "./ContactStage";
import styles from "./Contact.module.css";

/** Lo que se resuelve por WhatsApp (confirmado: pedidos, ticket y factura). */
const TOPICS = [
  { id: "tallas", label: "Tallas y disponibilidad", Icon: RulerIcon },
  { id: "envios", label: "Envíos y cambios", Icon: TruckIcon },
  { id: "factura", label: "Ticket y factura", Icon: ReceiptIcon },
] as const;

/**
 * Contacto (#contacto): tarjeta grande de WhatsApp (341 218 7008) y tarjetas de
 * Instagram, TikTok y YouTube. Cada canal sale de `settings`; si alguno no está
 * confirmado (null), su tarjeta no aparece y la cuadrícula se reacomoda.
 */
export function Contact({ settings }: { settings: SiteSettings }) {
  const phone = confirmedWhatsApp(settings);
  const href = whatsappHref(settings);
  const socials = socialChannels(settings.social);
  const email = settings.contactEmail;
  const hasMain = Boolean((phone && href) || email);
  // Sin WhatsApp confirmado no se promete atención por redes (no está confirmada).
  const lead = phone && href ? contactStory.body : email ? "Escríbenos por correo y te respondemos." : "Encuéntranos en nuestras redes.";

  if (!hasMain && !socials.length) return null;

  return (
    <section id="contacto" className={styles.section} aria-labelledby="contacto-title" data-testid="contact">
      <ContactStage className={`container ${styles.inner}`}>
        <header className={styles.head}>
          <p className="eyebrow" data-ct-reveal>
            {contactStory.kicker}
          </p>
          <h2 id="contacto-title" className={styles.title} data-ct-reveal>
            {contactStory.title}
          </h2>
          <p className={styles.lead} data-ct-reveal>
            {lead}
          </p>
        </header>

        <div className={styles.grid} data-split={hasMain && socials.length ? "" : undefined}>
          {phone && href ? (
            <article className={`${styles.whatsapp} on-dark`} data-tone="dark" aria-labelledby="contacto-whatsapp" data-ct-card>
              <WhatsAppIcon className={styles.ghost} size={480} data-ct-ghost />
              <svg className={styles.wind} viewBox="0 0 600 120" fill="none" aria-hidden="true" focusable="false">
                <path data-ct-wind d="M-10 70 C 110 40, 220 96, 340 66 S 520 20, 612 44" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <path data-ct-wind d="M40 100 C 150 86, 250 112, 360 94 S 520 74, 612 86" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
              </svg>

              <div className={styles.waTop}>
                <span className={styles.badge} aria-hidden="true">
                  <WhatsAppIcon size={40} />
                </span>
                <p className={`eyebrow ${styles.waTag}`}>WhatsApp oficial</p>
              </div>

              <div className={styles.waBody}>
                <h3 id="contacto-whatsapp" className={styles.number}>
                  <span className="sr-only">WhatsApp: </span>
                  {formatWhatsAppDisplay(phone)}
                </h3>
                <ul className={styles.features} aria-label="Por WhatsApp resolvemos">
                  {TOPICS.map(({ id, label, Icon }) => (
                    <li key={id} className={styles.feature}>
                      <Icon size={16} /> {label}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.waFoot}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn btn--light btn--lg ${styles.cta}`}
                  data-magnetic
                  data-testid="contact-whatsapp"
                >
                  <WhatsAppIcon size={20} />
                  <RollLabel>Hablar con ALVENTO</RollLabel>
                  <ArrowUpRightIcon className="btn__arrow btn__arrow--up" />
                  <span className="sr-only"> (abre WhatsApp)</span>
                </a>
                <p className={styles.waNote}>El chat se abre con un saludo listo; tú decides qué enviar.</p>
              </div>
            </article>
          ) : email ? (
            <article className={`${styles.whatsapp} on-dark`} data-tone="dark" aria-labelledby="contacto-correo" data-ct-card>
              <div className={styles.waTop}>
                <span className={styles.badge} aria-hidden="true">
                  <MailIcon size={40} />
                </span>
                <p className={`eyebrow ${styles.waTag}`}>Correo</p>
              </div>
              <h3 id="contacto-correo" className={styles.mail}>
                {email}
              </h3>
              <div className={styles.waFoot}>
                <a href={`mailto:${email}`} className={`btn btn--light btn--lg ${styles.cta}`} data-magnetic>
                  <MailIcon size={20} />
                  <RollLabel>Escribir a ALVENTO</RollLabel>
                </a>
              </div>
            </article>
          ) : null}

          {socials.length ? (
            <ul className={styles.socials} aria-label="Redes de ALVENTO">
              {socials.map(({ id, label, handle, url, verb, Icon }) => (
                <li key={id} data-ct-card>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={styles.social} data-testid={`contact-${id}`}>
                    <span className={styles.icon} aria-hidden="true">
                      <Icon size={24} />
                    </span>
                    <span className={styles.arrow} aria-hidden="true">
                      <ArrowUpRightIcon size={20} />
                      <ArrowUpRightIcon size={20} />
                    </span>
                    <span className={styles.body}>
                      <span className={styles.label}>{label}</span>
                      <span className={styles.handle}>{handle}</span>
                      <span className={styles.verb}>{verb}</span>
                    </span>
                    <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </ContactStage>
    </section>
  );
}
