"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { findPromo } from "@/lib/checkout/promo";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./Equipo.module.css";

const ASK = "Hola, ALVENTO 👋 Quiero entrar al equipo y tener mi código. Me llamo … y hago … Mi Instagram o TikTok es …";

/**
 * Equipo ALVENTO (#equipo): quien llega de parte de un atleta o creador pone su código aquí
 * y ya queda en el carrito. Los códigos viven en src/data/atletas.ts.
 */
export function Equipo() {
  const { promoCode, applyPromo, openPanel, catalog } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const inputId = useId();
  const promo = findPromo(promoCode);
  const { phone, status } = catalog.settings.whatsapp;
  const ask = status === "confirmed" ? whatsappLink(phone, ASK) : null;

  const { context } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const photo = rootRef.current?.querySelector("[data-equipo-foto]");
        if (!photo) return;
        gsap.fromTo(photo, { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: rootRef.current, start: "top bottom", end: "bottom top", scrub: 0.4 } });
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // La órbita da una vuelta completa cuando el código entra.
  const celebrate = () => {
    const mark = rootRef.current?.querySelector("[data-equipo-emblema]");
    if (!mark || prefersReducedMotion()) return;
    context.add(() => {
      gsap.fromTo(mark, { rotationY: 0, scale: 0.8 }, { rotationY: 360, scale: 1, duration: 1.1, ease: "alvento-giro", clearProps: "transform" });
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      setError("Escribe el código que te pasaron.");
      return;
    }
    if (applyPromo(value)) {
      setError("");
      setValue("");
      window.requestAnimationFrame(() => celebrate());
      return;
    }
    setError("Ese código no existe. Revísalo con quien te lo pasó.");
    formRef.current?.querySelector("input")?.select();
  };

  return (
    <section ref={rootRef} id="equipo" className={`${styles.section} on-dark`} data-tone="dark" data-header-dark="" aria-labelledby="equipo-title">
      <div className={styles.media}>
        <div className={styles.mover} data-equipo-foto>
          <Photo id="equipo-gym" sizes="(max-width: 899px) 250vw, 100vw" className={styles.picture} imgClassName={styles.img} />
        </div>
        <div className={styles.shade} aria-hidden="true" />
      </div>

      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <h2 id="equipo-title" className="titulo">
            ¿Vienes de parte de alguien?
          </h2>
          <p className={styles.lead}>Pon el código de tu atleta o creador: tú pagas menos y nosotros sabemos que llegaste por esa persona.</p>

          <div className={styles.box}>
            {promo ? (
              <div className={styles.applied} data-testid="equipo-applied">
                <Emblema className={styles.emblem} data-equipo-emblema />
                <div>
                  <p className={styles.appliedCode}>
                    {promo.code}, −{promo.percent} %
                  </p>
                  <p>{promo.athlete ? `Apoyas a ${promo.athlete.name}.` : "Listo, ya está en tu carrito."}</p>
                </div>
                <button type="button" className="btn btn--light btn--sm" onClick={(e) => openPanel("cart", e.currentTarget)}>
                  Ver carrito
                </button>
              </div>
            ) : (
              <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
                <label htmlFor={inputId}>Código</label>
                <div className={styles.field} data-invalid={error ? "" : undefined}>
                  <input
                    id={inputId}
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      if (error) setError("");
                    }}
                    autoComplete="off"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    maxLength={24}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={`${inputId}-error`}
                    data-testid="equipo-input"
                  />
                  <button type="submit" className="btn btn--light" data-testid="equipo-apply">
                    <CheckIcon /> Aplicar
                  </button>
                </div>
                <p id={`${inputId}-error`} className={styles.error} role="status">
                  {error}
                </p>
              </form>
            )}
          </div>

          <div className={styles.join}>
            <p>¿Entrenas, andas en moto o haces contenido? Puedes tener tu propio código.</p>
            {ask ? (
              <a href={ask} target="_blank" rel="noopener noreferrer" className="btn btn--outline-light" data-testid="equipo-ask">
                <WhatsAppIcon size={20} /> Quiero entrar al equipo
                <span className="sr-only"> (abre WhatsApp en otra pestaña)</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
