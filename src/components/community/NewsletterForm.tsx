"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Colgante, Ojillo } from "@/components/brand/Colgante";
import { usePendulo, type Lado } from "@/components/brand/Colgante.pendulo";
import { Emblema } from "@/components/brand/Emblema";
import { Wordmark } from "@/components/brand/Wordmark";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, CheckIcon, CopyIcon, InfoIcon, WhatsAppIcon } from "@/components/ui/icons";
import { newsletterStory } from "@/data/story";
import { copyText } from "@/lib/clipboard";
import { isValidEmail, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { pulseCart } from "@/lib/fly-to-cart";
import { gsap, MOTION_OK, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import { normalizeEmail, signupWhatsAppMessage, subscribe } from "@/lib/newsletter";
import { celebrar } from "./Celebracion";
import { alEntrar } from "./entrada";
import styles from "./Newsletter.module.css";

type Errors = { email?: string; consent?: string; form?: string };

const COPY = {
  emailEmpty: "Escribe tu correo para darte tu código.",
  emailInvalid: "A ese correo le falta algo. Tiene que quedar como nombre@correo.com.",
  consent: "Marca la casilla para darte tu código.",
  network: "No se pudo registrar tu correo. Revisa tu conexión e inténtalo otra vez.",
} as const;

/** "15 %" con espacio de no separación (el signo no se queda solo en otra línea). */
const PERCENT = `${SIGNUP_PROMO.percent}${String.fromCharCode(0xa0)}%`;

/** Lo que tarda la etiqueta en ponerse de canto la primera vez: ahí se cambia lo impreso. */
const CANTO_MS = 420;
/** Giro largo de la celebración: dos vueltas y media, y cae del lado del código. */
const PASEO = { medias: 5, segundos: 1.7 } as const;

function emailError(value: string): string | undefined {
  if (!value.trim()) return COPY.emailEmpty;
  return isValidEmail(value) ? undefined : COPY.emailInvalid;
}

/**
 * La etiqueta: correo + permiso → subscribe() → celebra, gira y cae del lado del código, ya
 * puesto en el carrito.
 *
 * Cuelga de verdad (ver Colgante.pendulo.ts): se mece, la mueve el puntero, se puede jalar y
 * al tocarla enseña el otro lado.
 *
 * El correo vive solo en memoria (estado de React): nunca va a localStorage ni a
 * sessionStorage, y el campo se limpia al terminar.
 */
export function NewsletterForm({ whatsappPhone, source = "home" }: { whatsappPhone: string | null; source?: string }) {
  const { announce, applyPromo, promoCode } = useStore();
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  // Resumen para lectores de pantalla: el foco va al primer campo con error, el
  // resumen cuenta todos (correo y casilla) al enviar.
  const [summary, setSummary] = useState("");
  const [done, setDone] = useState<{ email: string; stored: boolean } | null>(null);
  const [lado, setLado] = useState<Lado>("frente");
  const [sellado, setSellado] = useState(false);
  const hangRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const canto = useRef<number | undefined>(undefined);

  const pendulo = usePendulo(hangRef, tagRef, { onLado: setLado });

  useEffect(() => () => window.clearTimeout(canto.current), []);

  // La cifra llega girando y la órbita solo se mueve a la vista.
  useGSAP(() => {
    const section = hangRef.current?.closest("section");
    if (!section) return;
    ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => section.toggleAttribute("data-vivo", self.isActive),
    });
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      const entra = gsap
        .timeline({ paused: true })
        .from(section.querySelector("[data-registro='cifra']"), { yPercent: 26, scale: 0.86, opacity: 0, transformOrigin: "0% 100%", duration: 1.1, ease: "alvento-wind", clearProps: "transform,opacity" }, 0)
        .from(section.querySelector("[data-registro='resto']"), { y: 34, opacity: 0, duration: 0.9, ease: "alvento-wind", clearProps: "transform,opacity" }, 0.16);
      alEntrar(section, "top 72%", entra);
    });
    return () => mm.revert();
  });

  const onEmail = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setEmail(value);
    // El aviso se retira en cuanto el correo ya es válido (no se regaña mientras escribe).
    if (errors.email && !emailError(value)) setErrors((e) => ({ ...e, email: undefined }));
  };

  const onConsent = (event: ChangeEvent<HTMLInputElement>) => {
    setConsent(event.target.checked);
    if (event.target.checked && errors.consent) setErrors((e) => ({ ...e, consent: undefined }));
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || done) return;
    const next: Errors = { email: emailError(email), consent: consent ? undefined : COPY.consent };
    setErrors(next);
    setSummary([next.email, next.consent].filter(Boolean).join(" "));
    if (next.email) {
      emailRef.current?.focus();
      return;
    }
    if (next.consent) {
      consentRef.current?.focus();
      return;
    }

    setSending(true);
    const result = await subscribe({ email, consent, source });
    setSending(false);

    if (!result.ok) {
      if (result.error === "invalid") {
        setErrors({ email: COPY.emailInvalid });
        emailRef.current?.focus();
      } else if (result.error === "consent") {
        setErrors({ consent: COPY.consent });
        consentRef.current?.focus();
      } else {
        setErrors({ form: COPY.network });
      }
      return;
    }

    const registered = { email: normalizeEmail(email), stored: result.stored };
    // Entra solo al carrito, salvo que ya traiga el código de un atleta: ese no se lo quitamos.
    const entra = !promoCode || promoCode === SIGNUP_PROMO.code;
    if (entra) applyPromo(SIGNUP_PROMO.code);
    announce(`Registro listo. Tu código de ${SIGNUP_PROMO.percent} % es ${SIGNUP_PROMO.code}${entra ? " y ya está en tu carrito" : ""}.`);

    const cambia = () => {
      setDone(registered);
      setEmail("");
      setConsent(false);
      setErrors({});
      setSummary("");
    };
    if (prefersReducedMotion()) cambia();
    else canto.current = window.setTimeout(cambia, CANTO_MS);
    pendulo.current.girar(PASEO.medias, PASEO.segundos);
    // La cifra pintada se apaga mientras la de luz ocupa la pantalla.
    const section = hangRef.current?.closest("section");
    section?.setAttribute("data-festejo", "");
    await celebrar(SIGNUP_PROMO.percent, tagRef.current);
    section?.removeAttribute("data-festejo");
    // La luz cae en la etiqueta y deja el código sellado: se siente el golpe.
    setSellado(true);
    pendulo.current.empujar(-36);
    if (entra) pulseCart();
  }

  const emailErrorId = `${id}-email-error`;
  const consentErrorId = `${id}-consent-error`;
  const fallbackHref = errors.form && isValidEmail(email) ? whatsappLink(whatsappPhone, signupWhatsAppMessage(email)) : null;

  return (
    <div className={styles.lugar}>
      <div className={styles.luz} aria-hidden="true" />
      <div className={styles.hang} ref={hangRef}>
        <Colgante />
        <div className={`${styles.tag} en-papel`} ref={tagRef} data-lado={lado} data-testid="registro-etiqueta">
          <div className={styles.cara} inert={lado !== "frente"}>
            <Ojillo />
            <Voltear onClick={() => pendulo.current.girar(1)} label={done ? "Ver mi código" : "Ver el otro lado de la etiqueta"} />
            <Wordmark decorative className={styles.logo} />
            {done ? (
              <div className={styles.gracias}>
                <p className={styles.graciasCifra}>{PERCENT}</p>
                <p>en tu primera compra.</p>
              </div>
            ) : (
              <>
                <p className={styles.body}>{newsletterStory.body}</p>
                {/* Sin `name` en los campos: si algo enviara el formulario sin JavaScript, el
                    correo no terminaría en la URL. */}
                <form className={styles.form} onSubmit={onSubmit} noValidate aria-busy={sending || undefined} data-testid="newsletter-form">
                  <div>
                    <label htmlFor={`${id}-email`} className={styles.label}>
                      Tu correo
                    </label>
                    <input
                      ref={emailRef}
                      id={`${id}-email`}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="send"
                      maxLength={254}
                      required
                      placeholder="nombre@correo.com"
                      value={email}
                      onChange={onEmail}
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={errors.email ? emailErrorId : undefined}
                      className={styles.input}
                      data-testid="newsletter-email"
                    />
                    {errors.email ? (
                      <p id={emailErrorId} className={styles.error} data-testid="newsletter-error">
                        <InfoIcon size={17} /> {errors.email}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className={styles.check}>
                      <input
                        ref={consentRef}
                        type="checkbox"
                        checked={consent}
                        onChange={onConsent}
                        required
                        aria-invalid={errors.consent ? true : undefined}
                        aria-describedby={errors.consent ? consentErrorId : undefined}
                        data-testid="newsletter-consent"
                      />
                      <span>Acepto recibir correos de ALVENTO. Me puedo dar de baja cuando quiera.</span>
                    </label>
                    {errors.consent ? (
                      <p id={consentErrorId} className={styles.error} data-testid="newsletter-error">
                        <InfoIcon size={17} /> {errors.consent}
                      </p>
                    ) : null}
                  </div>

                  <button type="submit" className="btn btn--lg btn--block" data-busy={sending ? "" : undefined} data-testid="newsletter-submit">
                    {sending ? "Un momento…" : `Quiero mi ${PERCENT}`}
                    {sending ? null : <ArrowIcon className="btn__arrow" />}
                  </button>

                  <p className="sr-only" aria-live="polite">
                    {summary}
                  </p>
                  {/* Siempre presente para que el lector de pantalla anuncie el error al aparecer. */}
                  <div aria-live="assertive">
                    {errors.form ? (
                      <>
                        <p className={styles.error} data-testid="newsletter-error">
                          <InfoIcon size={17} /> {errors.form}
                        </p>
                        {fallbackHref ? (
                          <a href={fallbackHref} target="_blank" rel="noopener noreferrer" className="arrow-link">
                            Regístrate por WhatsApp
                          </a>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </form>
                <noscript>
                  <p className={styles.fine}>Activa JavaScript para recibir tu código al momento.</p>
                </noscript>
                <p className={styles.fine}>{newsletterStory.fine}</p>
              </>
            )}
          </div>

          <div className={`${styles.cara} ${styles.reverso}`} inert={lado !== "reverso"}>
            <Ojillo />
            <Voltear onClick={() => pendulo.current.girar(1)} label="Regresar al frente de la etiqueta" />
            {done ? (
              <Codigo email={done.email} stored={done.stored} whatsappPhone={whatsappPhone} sellado={sellado} />
            ) : (
              <div className={styles.vacio}>
                <Emblema className={styles.emblemaGrande} />
                <p className={styles.hueco}>Aquí sale tu código</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Flecha que da la vuelta: para quien no adivina que la etiqueta se voltea al tocarla. */
function Voltear({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className={styles.voltear} onClick={onClick} aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M8.2 15.6C4.9 15 2.8 13.6 2.8 12c0-2.4 4.1-4.3 9.2-4.3s9.2 1.9 9.2 4.3c0 1.9-2.6 3.5-6.2 4.1" />
        <path d="M17.4 13.2 14.6 16.2l3.2 2.6" />
      </svg>
    </button>
  );
}

/** Reverso de la etiqueta: el código sellado, listo para usarse. */
function Codigo({ email, stored, whatsappPhone, sellado }: { email: string; stored: boolean; whatsappPhone: string | null; sellado: boolean }) {
  const { applyPromo, promoCode, announce, cart, openPanel } = useStore();
  const [copied, setCopied] = useState<"idle" | "ok" | "error">("idle");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLElement | null>(null);
  const focusNext = useRef(false);
  const code = SIGNUP_PROMO.code;
  const applied = promoCode === code;
  const confirmHref = stored ? null : whatsappLink(whatsappPhone, signupWhatsAppMessage(email));

  // Con el código ya sellado, el foco pasa al titular (el formulario que lo tenía ya no existe).
  useEffect(() => {
    if (sellado) headingRef.current?.focus({ preventScroll: true });
  }, [sellado]);

  // "Ponerlo en mi carrito" desaparece al aplicarse: el foco sigue en lo que lo reemplaza.
  useEffect(() => {
    if (!applied || !focusNext.current) return;
    focusNext.current = false;
    nextRef.current?.focus();
  }, [applied]);

  useEffect(() => {
    if (copied === "idle") return;
    const t = window.setTimeout(() => setCopied("idle"), 2600);
    return () => window.clearTimeout(t);
  }, [copied]);

  const onCopy = async () => {
    const ok = await copyText(code);
    setCopied(ok ? "ok" : "error");
    announce(ok ? `Código ${code} copiado.` : `No se pudo copiar. Tu código es ${code}.`);
  };

  const onApply = () => {
    if (!applyPromo(code)) return;
    focusNext.current = true;
    pulseCart();
  };

  const setNext = (el: HTMLElement | null) => {
    nextRef.current = el;
  };

  return (
    <div className={styles.back} data-sellado={sellado ? "" : undefined} data-testid="newsletter-success">
      <Emblema className={styles.emblem} />
      <h3 ref={headingRef} tabIndex={-1} className={styles.backTitle}>
        Tu {PERCENT} ya es tuyo.
      </h3>
      <button type="button" className={styles.code} onClick={onCopy} data-testid="newsletter-copy" aria-label={`Copiar el código ${code}`}>
        <strong data-testid="newsletter-code">{code}</strong>
        <span>
          {copied === "ok" ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          {copied === "ok" ? "Copiado" : copied === "error" ? "Cópialo a mano" : "Copiar"}
        </span>
      </button>

      {/* Sin base de datos, este mensaje es la única forma en que ALVENTO recibe el correo: por eso
          es el botón principal. */}
      {confirmHref ? (
        <>
          <p className={styles.fine}>Falta un toque para que nos llegue tu correo.</p>
          <a href={confirmHref} target="_blank" rel="noopener noreferrer" className="btn btn--lg btn--block" data-testid="newsletter-whatsapp">
            <WhatsAppIcon size={20} /> Mandarlo por WhatsApp
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </>
      ) : null}

      {applied ? (
        <>
          <p className={styles.applied} data-testid="newsletter-applied">
            <CheckIcon size={20} /> {cart.units > 0 ? "Ya está en tu carrito." : "Se aplica solo al agregar tu prenda."}
          </p>
          {cart.units > 0 ? (
            <button ref={setNext} type="button" className={confirmHref ? styles.confirm : "btn btn--lg btn--block"} onClick={(e) => openPanel("cart", e.currentTarget)}>
              Ver mi carrito
            </button>
          ) : (
            <Link ref={setNext} href="/#prendas" className={confirmHref ? styles.confirm : "btn btn--lg btn--block"}>
              Elegir mis prendas <ArrowIcon className="btn__arrow" />
            </Link>
          )}
        </>
      ) : (
        <>
          {promoCode ? <p className={styles.fine}>Tu carrito trae el código {promoCode}. Solo se usa uno por pedido.</p> : null}
          <button type="button" className="btn btn--lg btn--block" onClick={onApply} data-testid="newsletter-apply">
            {promoCode ? "Usar este" : "Ponerlo en mi carrito"}
          </button>
        </>
      )}

      {confirmHref ? null : <p className={styles.fine}>{newsletterStory.fine}</p>}
    </div>
  );
}
