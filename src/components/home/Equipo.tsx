"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { celebrar } from "@/components/community/Celebracion";
import { alEntrar } from "@/components/community/entrada";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { findPromo } from "@/lib/checkout/promo";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./Equipo.module.css";

const ASK = "Hola, ALVENTO 👋 Quiero entrar al equipo y tener mi código. Me llamo … y hago … Mi Instagram o TikTok es …";

/**
 * Equipo ALVENTO (#equipo): aquí se pone cualquier código y ya queda en el carrito. El de un
 * atleta o creador (src/data/atletas.ts) o el que salió arriba, al dejar el correo. Si ya trae uno
 * puesto se puede cambiar: solo se usa uno por pedido. La foto no tiene orillas: se apaga hacia
 * la noche por los cuatro lados.
 */
export function Equipo() {
  const { promoCode, applyPromo, openPanel, catalog, cart } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  /** Ya trae un código y quiere poner otro. */
  const [cambiando, setCambiando] = useState(false);
  const cambiarRef = useRef<HTMLButtonElement>(null);
  const enfocar = useRef<"campo" | "cambiar" | null>(null);
  const inputId = useId();
  const promo = findPromo(promoCode);
  const { phone, status } = catalog.settings.whatsapp;
  const ask = status === "confirmed" ? whatsappLink(phone, ASK) : null;

  const { context } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root) return;
        const ancho = window.matchMedia("(min-width: 900px)").matches;
        const foto = root.querySelector("[data-equipo-foto]");
        // La foto respira al bajar; en celular solo se asienta una vez.
        if (ancho) gsap.fromTo(foto, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.4 } });
        else alEntrar(root, "top 80%", gsap.from(foto, { scale: 1.12, duration: 1.8, ease: "alvento-wind", clearProps: "transform", paused: true }));
        const textos = gsap.from(gsap.utils.toArray("[data-entra]", root), { y: 44, opacity: 0, duration: 1, ease: "alvento-wind", stagger: 0.1, clearProps: "transform,opacity", paused: true });
        alEntrar(ancho ? root : root.querySelector("h2"), ancho ? "top 62%" : "top 86%", textos);
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // El botón que se tocó ya no está: el foco pasa a lo que ocupa su lugar.
  useEffect(() => {
    const a = enfocar.current;
    enfocar.current = null;
    if (a === "campo") formRef.current?.querySelector("input")?.focus({ preventScroll: true });
    if (a === "cambiar") cambiarRef.current?.focus({ preventScroll: true });
  }, [cambiando]);

  const cambiar = (si: boolean) => {
    enfocar.current = si ? "campo" : "cambiar";
    setValue("");
    setError("");
    setCambiando(si);
  };

  // El código entró: la cifra encendida y, al caer, el emblema da la vuelta con su resultado.
  const festeja = (percent: number) => {
    void celebrar(percent, boxRef.current);
    if (prefersReducedMotion()) return;
    const mark = rootRef.current?.querySelector("[data-equipo-emblema]");
    const box = boxRef.current?.firstElementChild;
    context.add(() => {
      if (mark) gsap.fromTo(mark, { rotationY: -540, scale: 0.4 }, { rotationY: 0, scale: 1, duration: 1.3, delay: 1.35, ease: "alvento", clearProps: "transform" });
      if (box) gsap.fromTo(box, { scale: 0.94 }, { scale: 1, duration: 0.8, delay: 1.76, ease: "back.out(3)", clearProps: "transform" });
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      setError("Escribe tu código.");
      formRef.current?.querySelector("input")?.focus();
      return;
    }
    const found = findPromo(value);
    if (found && applyPromo(value)) {
      setError("");
      setValue("");
      setCambiando(false);
      window.requestAnimationFrame(() => festeja(found.percent));
      return;
    }
    setError("Ese código no existe. Revísalo con quien te lo pasó.");
    formRef.current?.querySelector("input")?.select();
  };

  return (
    <section ref={rootRef} id="equipo" className={styles.section} aria-labelledby="equipo-title">
      <div className={styles.media}>
        <div className={styles.mover} data-equipo-foto="">
          <Photo id="equipo-gym" sizes="(max-width: 899px) 220vw, 82vw" className={styles.picture} imgClassName={styles.img} style={{ backgroundColor: "transparent" }} />
        </div>
      </div>

      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <h2 id="equipo-title" className="titulo" data-entra="">
            ¿Vienes de parte de alguien?
          </h2>
          <p className={styles.lead} data-entra="">
            Pon su código y pagas menos. El que te sale arriba, por dejar tu correo, también va aquí.
          </p>

          <div ref={boxRef} className={styles.box} data-entra="">
            {promo && !cambiando ? (
              <div className={styles.applied} data-testid="equipo-applied">
                <Emblema className={styles.emblem} data-equipo-emblema="" />
                <div>
                  <p className={styles.appliedCode}>
                    {promo.code} <span>−{promo.percent} %</span>
                  </p>
                  <p className={styles.appliedText}>{`${promo.athlete ? `Apoyas a ${promo.athlete.name}. ` : ""}${cart.units ? "Ya está en tu carrito." : "Se aplica solo al agregar tu prenda."}`}</p>
                </div>
                <div className={styles.acciones}>
                  <button type="button" className="btn" onClick={(e) => openPanel("cart", e.currentTarget)}>
                    Ver carrito
                  </button>
                  <button ref={cambiarRef} type="button" className={styles.otro} onClick={() => cambiar(true)} data-testid="equipo-cambiar">
                    Usar otro código
                  </button>
                </div>
              </div>
            ) : (
              <form ref={formRef} className={styles.form} onSubmit={submit} noValidate>
                <label htmlFor={inputId}>{promo ? `Traes ${promo.code}. ¿Cuál quieres usar?` : "Tu código"}</label>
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
                  <button type="submit" className="btn" data-testid="equipo-apply">
                    <CheckIcon /> Aplicar
                  </button>
                </div>
                <p id={`${inputId}-error`} className={styles.error} role="status">
                  {error}
                </p>
                {promo ? (
                  <button type="button" className={styles.otro} onClick={() => cambiar(false)} data-testid="equipo-dejar">
                    Quedarme con {promo.code}
                  </button>
                ) : null}
              </form>
            )}
          </div>
        </div>

        <div className={styles.join} data-entra="">
          <p>
            ¿Entrenas, andas en moto o haces contenido? <span>Ten tu propio código.</span>
          </p>
          {ask ? (
            <a href={ask} target="_blank" rel="noopener noreferrer" className="btn btn--outline-light" data-testid="equipo-ask">
              <WhatsAppIcon size={20} /> Quiero entrar al equipo
              <span className="sr-only"> (abre WhatsApp en otra pestaña)</span>
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
