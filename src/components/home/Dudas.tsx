"use client";

import { useRef } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { formatWhatsAppDisplay } from "@/components/community/channels";
import { alEntrar } from "@/components/community/entrada";
import { SocialLinks } from "@/components/community/SocialLinks";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowUpRightIcon, RulerIcon, WhatsAppIcon } from "@/components/ui/icons";
import { HOW_TO_PAY } from "@/lib/checkout/card";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./Dudas.module.css";

/**
 * Dudas (#dudas): lo que alguien pregunta antes de comprar, contestado con lo que hoy es
 * cierto. Lo que falta por confirmar lo dice y manda a WhatsApp.
 */
export function Dudas() {
  const { catalog, openSizeGuide } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const { settings } = catalog;
  const phone = settings.whatsapp.status === "confirmed" ? settings.whatsapp.phone : null;
  const ask = whatsappLink(phone, "Hola, ALVENTO 👋 Tengo una duda.");
  const guide = catalog.products.find((p) => p.sizeGuide && p.status === "published");

  const items = [
    {
      q: "¿Cómo sé qué talla soy?",
      a: "Mide un hoodie o pants que te quede bien y compáralo con la guía. Por ahora trae la talla M; si dudas, escríbenos.",
      guide: Boolean(guide),
    },
    { q: "¿Cómo pago?", a: HOW_TO_PAY },
    { q: "¿Cuánto cuesta el envío?", a: "Depende de tu ciudad. Escríbela en el carrito y te lo cotizamos antes de que pagues." },
    { q: "¿Puedo cambiar mi prenda?", a: settings.returns.summary },
    { q: "¿De qué está hecha?", a: "Felpa de 400 g/m², con 80 % algodón y 20 % poliéster. Se siente pesada, respira y no pierde la forma." },
    { q: "¿Cómo la lavo?", a: "Del revés, en agua fría y a la sombra. No planches sobre el relieve de la espalda." },
    { q: "¿Las fotos son reales?", a: "Están hechas con IA a partir de los diseños. En la prenda de verdad el tono y el relieve pueden variar un poco." },
    { q: "¿Qué hacen con mis datos?", a: "Tu carrito se queda en este aparato. Tu nombre y tu ciudad van solo en el mensaje que tú mandas; tu correo, para darte tu código y avisarte de los drops." },
  ];

  // Las preguntas llegan una tras otra y su línea se traza de izquierda a derecha.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root) return;
        alEntrar(root, "top 72%", gsap.from(gsap.utils.toArray("[data-entra]", root), { y: 40, opacity: 0, duration: 1, ease: "alvento-wind", stagger: 0.1, clearProps: "transform,opacity", paused: true }));
        const lista = gsap
          .timeline({ paused: true })
          .from(gsap.utils.toArray("[data-raya]", root), { scaleX: 0, duration: 1.2, ease: "alvento-wind", stagger: 0.07, clearProps: "transform" }, 0)
          .from(gsap.utils.toArray("summary", root), { x: 46, opacity: 0, duration: 0.9, ease: "alvento-wind", stagger: 0.07, clearProps: "transform,opacity" }, 0);
        alEntrar(root.querySelector("[data-lista]"), "top 82%", lista);
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} id="dudas" className={styles.section} aria-labelledby="dudas-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.side}>
          <h2 id="dudas-title" className={`titulo ${styles.title}`} data-entra="">
            ¿Te quedó una duda?
          </h2>
          {ask && phone ? (
            <a href={ask} target="_blank" rel="noopener noreferrer" className={styles.whats} data-testid="contact-whatsapp" data-entra="">
              <WhatsAppIcon size={34} />
              <span>
                Escríbenos por WhatsApp
                <strong>{formatWhatsAppDisplay(phone)}</strong>
              </span>
              <ArrowUpRightIcon size={26} className={styles.arrow} />
              <span className="sr-only">(se abre en otra pestaña)</span>
            </a>
          ) : null}
          <div className={styles.redes} data-entra="">
            <SocialLinks social={settings.social} variant="list" tone="dark" className={styles.social} />
          </div>
        </div>

        <div className={styles.list} data-lista="">
          {items.map((item) => (
            <details key={item.q} className={styles.item} name="dudas">
              <summary>
                <i className={styles.raya} data-raya="" aria-hidden="true" />
                <span className={styles.q}>{item.q}</span>
                <span className={styles.signo} aria-hidden="true">
                  <Estrella />
                </span>
              </summary>
              <div className={styles.answer}>
                <p>{item.a}</p>
                {item.guide && guide ? (
                  <button type="button" className="btn btn--ghost" onClick={(e) => openSizeGuide(guide.id, e.currentTarget)}>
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
