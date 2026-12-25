"use client";

import { useStore } from "@/components/store/StoreProvider";
import { SocialLinks } from "@/components/community/SocialLinks";
import { formatWhatsAppDisplay } from "@/components/community/channels";
import { ArrowUpRightIcon, RulerIcon, WhatsAppIcon } from "@/components/ui/icons";
import { HOW_TO_PAY } from "@/lib/checkout/card";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import styles from "./Dudas.module.css";

/**
 * Dudas (#dudas): lo que alguien pregunta antes de comprar, contestado con lo que hoy es
 * cierto. Lo que falta por confirmar lo dice y manda a WhatsApp.
 */
export function Dudas() {
  const { catalog, openSizeGuide } = useStore();
  const { settings } = catalog;
  const phone = settings.whatsapp.status === "confirmed" ? settings.whatsapp.phone : null;
  const ask = whatsappLink(phone, "Hola, ALVENTO 👋 Tengo una duda.");
  const guide = catalog.products.find((p) => p.sizeGuide && p.status === "published");

  const items = [
    {
      q: "¿Cómo sé qué talla soy?",
      a: "Extiende un hoodie o pants que te quede bien y compáralo con las medidas de la guía. Por ahora están las de la talla M; si dudas entre dos, escríbenos y te ayudamos.",
      guide: Boolean(guide),
    },
    { q: "¿Cómo pago?", a: HOW_TO_PAY },
    { q: "¿Cuánto cuesta el envío?", a: "Depende de a dónde va. Escribe tu ciudad en el carrito y te lo cotizamos antes de que pagues." },
    { q: "¿Puedo cambiar mi prenda?", a: settings.returns.summary },
    { q: "¿De qué está hecha?", a: "El Drop 001 es de felpa de 400 g/m², con 80 % algodón y 20 % poliéster. Se siente pesada, respira y no pierde la forma." },
    { q: "¿Las fotos son reales?", a: "Están hechas con IA a partir de los diseños de cada prenda. En la prenda de verdad el tono y el relieve pueden variar un poco." },
    { q: "¿Qué hacen con mis datos?", a: "Tu carrito se queda en este aparato. Tu nombre y tu ciudad viajan solo en el mensaje de WhatsApp que tú mandas. Tu correo es para darte tu código y avisarte de los drops." },
    { q: "¿Cómo la lavo?", a: "Del revés, en agua fría y a la sombra. No planches sobre el relieve de la espalda." },
  ];

  return (
    <section id="dudas" className={styles.section} aria-labelledby="dudas-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.side}>
          <h2 id="dudas-title" className="titulo">
            ¿Te quedó una duda?
          </h2>
          {ask && phone ? (
            <a href={ask} target="_blank" rel="noopener noreferrer" className={styles.whats} data-testid="contact-whatsapp">
              <WhatsAppIcon size={30} />
              <span>
                Escríbenos por WhatsApp
                <strong>{formatWhatsAppDisplay(phone)}</strong>
              </span>
              <ArrowUpRightIcon size={24} className={styles.arrow} />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          ) : null}
          <SocialLinks social={settings.social} variant="list" tone="light" />
        </div>

        <div className={styles.list}>
          {items.map((item) => (
            <details key={item.q} className={styles.item} name="dudas">
              <summary>
                {item.q}
                <span className={styles.plus} aria-hidden="true" />
              </summary>
              <div className={styles.answer}>
                <p>{item.a}</p>
                {item.guide && guide ? (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={(e) => openSizeGuide(guide.id, e.currentTarget)}>
                    <RulerIcon /> Ver guía de tallas
                  </button>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
