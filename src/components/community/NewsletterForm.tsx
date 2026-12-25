"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { Wordmark } from "@/components/brand/Wordmark";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, CheckIcon, CopyIcon, InfoIcon, WhatsAppIcon } from "@/components/ui/icons";
import { newsletterStory } from "@/data/story";
import { copyText } from "@/lib/clipboard";
import { isValidEmail, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { pulseCart } from "@/lib/fly-to-cart";
import { gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { normalizeEmail, signupWhatsAppMessage, subscribe } from "@/lib/newsletter";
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

function emailError(value: string): string | undefined {
  if (!value.trim()) return COPY.emailEmpty;
  return isValidEmail(value) ? undefined : COPY.emailInvalid;
}

/**
 * La etiqueta: correo + permiso → subscribe() → se da la vuelta y trae el código.
 *
 * El correo vive solo en memoria (estado de React): nunca va a localStorage ni a
 * sessionStorage, y el campo se limpia al terminar.
 */
export function NewsletterForm({ whatsappPhone, source = "home" }: { whatsappPhone: string | null; source?: string }) {
  const { announce } = useStore();
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  // Resumen para lectores de pantalla: el foco va al primer campo con error, el
  // resumen cuenta todos (correo y casilla) al enviar.
  const [summary, setSummary] = useState("");
  const [done, setDone] = useState<{ email: string; stored: boolean } | null>(null);
  const hangRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  // Al llegar a la pantalla, la etiqueta se balancea como recién colgada.
  const { context } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          hangRef.current,
          { rotation: 5.5 },
          { rotation: 0, duration: 3.2, ease: "elastic.out(1, 0.22)", scrollTrigger: { trigger: hangRef.current, start: "top 82%", once: true } },
        );
      });
      return () => mm.revert();
    },
    { scope: hangRef },
  );

  /** Media vuelta, se cambia lo impreso y termina de girar. */
  const flip = (swap: () => void) => {
    const tag = tagRef.current;
    if (!tag || prefersReducedMotion()) {
      swap();
      return;
    }
    context.add(() => {
      gsap
        .timeline()
        .to(tag, { rotationY: 90, duration: 0.3, ease: "power2.in" })
        .call(swap)
        .set(tag, { rotationY: -90 })
        .to(tag, { rotationY: 0, duration: 0.85, ease: "alvento", clearProps: "transform" }, "+=0.04");
    });
  };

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
    if (sending) return;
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
    flip(() => {
      setDone(registered);
      setEmail("");
      setConsent(false);
      setErrors({});
      setSummary("");
    });
    announce(`Registro listo. Tu código de ${SIGNUP_PROMO.percent} % es ${SIGNUP_PROMO.code}.`);
  }

  const emailErrorId = `${id}-email-error`;
  const consentErrorId = `${id}-consent-error`;
  const fallbackHref = errors.form && isValidEmail(email) ? whatsappLink(whatsappPhone, signupWhatsAppMessage(email)) : null;

  return (
    <div className={styles.hang} ref={hangRef}>
      <span className={styles.cord} aria-hidden="true" />
      <div className={styles.tag} ref={tagRef} data-side={done ? "codigo" : "correo"}>
        <span className={styles.hole} aria-hidden="true" />
        {done ? (
          <Codigo email={done.email} stored={done.stored} whatsappPhone={whatsappPhone} />
        ) : (
          <>
            <Wordmark decorative className={styles.logo} />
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
    </div>
  );
}

/** Reverso de la etiqueta: el código, listo para usarse. */
function Codigo({ email, stored, whatsappPhone }: { email: string; stored: boolean; whatsappPhone: string | null }) {
  const { applyPromo, promoCode, announce, cart, openPanel } = useStore();
  const [copied, setCopied] = useState<"idle" | "ok" | "error">("idle");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLElement | null>(null);
  const focusNext = useRef(false);
  const code = SIGNUP_PROMO.code;
  const applied = promoCode === code;
  const confirmHref = stored ? null : whatsappLink(whatsappPhone, signupWhatsAppMessage(email));

  // El foco pasa al titular (el formulario que lo tenía ya no existe).
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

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
    <div className={styles.back} data-testid="newsletter-success">
      <Emblema className={styles.emblem} />
      <h3 ref={headingRef} tabIndex={-1} className={styles.backTitle}>
        Listo, este es tu código.
      </h3>
      <button type="button" className={styles.code} onClick={onCopy} data-testid="newsletter-copy" aria-label={`Copiar el código ${code}`}>
        <strong data-testid="newsletter-code">{code}</strong>
        <span>
          {copied === "ok" ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
          {copied === "ok" ? "Copiado" : copied === "error" ? "Cópialo a mano" : "Copiar"}
        </span>
      </button>

      {applied ? (
        <>
          <p className={styles.applied} data-testid="newsletter-applied">
            <CheckIcon size={18} /> Ya está en tu carrito.
          </p>
          {cart.units > 0 ? (
            <button ref={setNext} type="button" className="btn btn--lg btn--block" onClick={(e) => openPanel("cart", e.currentTarget)}>
              Ver mi carrito
            </button>
          ) : (
            <Link ref={setNext} href="/#prendas" className="btn btn--lg btn--block">
              Elegir mis prendas <ArrowIcon className="btn__arrow" />
            </Link>
          )}
        </>
      ) : (
        <button type="button" className="btn btn--lg btn--block" onClick={onApply} data-testid="newsletter-apply">
          Ponerlo en mi carrito
        </button>
      )}

      {confirmHref ? (
        <p className={styles.fine}>
          {/* Sin base de datos, este mensaje es la única forma en que ALVENTO recibe el correo. */}
          Confirma tu registro para que nos llegue tu correo:{" "}
          <a href={confirmHref} target="_blank" rel="noopener noreferrer" className={styles.confirm} data-testid="newsletter-whatsapp">
            <WhatsAppIcon size={16} /> mandarlo por WhatsApp
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </p>
      ) : (
        <p className={styles.fine}>{newsletterStory.fine}</p>
      )}
    </div>
  );
}
