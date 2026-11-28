"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import {
  ArrowIcon,
  BagIcon,
  CheckIcon,
  CopyIcon,
  InfoIcon,
  MailIcon,
  SparkleIcon,
  TagIcon,
  WhatsAppIcon,
  WindIcon,
} from "@/components/ui/icons";
import { newsletterStory } from "@/data/story";
import { isValidEmail, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { pulseCart } from "@/lib/fly-to-cart";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { normalizeEmail, signupWhatsAppMessage, subscribe } from "@/lib/newsletter";
import styles from "./Newsletter.module.css";

type Errors = { email?: string; consent?: string; form?: string };

const COPY = {
  emailEmpty: "Escribe tu correo para recibir tu código.",
  emailInvalid: "Revisa tu correo: parece que le falta algo (por ejemplo, nombre@correo.com).",
  consent: "Marca la casilla para recibir tu código.",
  network: "No pudimos registrar tu correo. Revisa tu conexión e inténtalo otra vez.",
} as const;

/** "15 %" con espacio de no separación (el signo no se queda solo en otra línea). */
const PERCENT = `${SIGNUP_PROMO.percent}${String.fromCharCode(0xa0)}%`;

function emailError(value: string): string | undefined {
  if (!value.trim()) return COPY.emailEmpty;
  return isValidEmail(value) ? undefined : COPY.emailInvalid;
}

/**
 * Formulario del registro: correo + consentimiento obligatorio → subscribe().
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
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const focusEmailNext = useRef(false);

  // Al volver del estado de éxito ("Registrar otro correo"), el foco regresa al campo.
  useEffect(() => {
    if (!done && focusEmailNext.current) {
      focusEmailNext.current = false;
      emailRef.current?.focus();
    }
  }, [done]);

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

    setDone({ email: normalizeEmail(email), stored: result.stored });
    setEmail("");
    setConsent(false);
    setErrors({});
    setSummary("");
    announce(`Registro listo. Tu código de ${SIGNUP_PROMO.percent} % es ${SIGNUP_PROMO.code}.`);
  }

  if (done) {
    return (
      <SignupSuccess
        email={done.email}
        stored={done.stored}
        whatsappPhone={whatsappPhone}
        onReset={() => {
          focusEmailNext.current = true;
          setDone(null);
        }}
      />
    );
  }

  const emailErrorId = `${id}-email-error`;
  const consentErrorId = `${id}-consent-error`;
  const fallbackHref = errors.form && isValidEmail(email) ? whatsappLink(whatsappPhone, signupWhatsAppMessage(email)) : null;

  return (
    <div className={styles.flow} data-nl-reveal>
      <p className={styles.body}>{newsletterStory.body}</p>

      {/* Sin `name` en los campos: si algo enviara el formulario sin JavaScript, el
          correo no terminaría en la URL. */}
      <form className={styles.form} onSubmit={onSubmit} noValidate aria-busy={sending || undefined} data-testid="newsletter-form">
        <div className={styles.field}>
          <label htmlFor={`${id}-email`} className={styles.fieldLabel}>
            Tu correo
          </label>
          <div className={styles.control}>
            <MailIcon className={styles.controlIcon} size={20} />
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
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChange={onEmail}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? emailErrorId : undefined}
              className={styles.input}
              data-testid="newsletter-email"
            />
          </div>
          {errors.email ? (
            <p id={emailErrorId} className={styles.error} data-testid="newsletter-error">
              <InfoIcon size={16} /> {errors.email}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label className={styles.check}>
            <input
              ref={consentRef}
              type="checkbox"
              className={styles.checkInput}
              checked={consent}
              onChange={onConsent}
              required
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? consentErrorId : undefined}
              data-testid="newsletter-consent"
            />
            <span>Acepto recibir correos de ALVENTO. Puedes darte de baja cuando quieras.</span>
          </label>
          {errors.consent ? (
            <p id={consentErrorId} className={styles.error} data-testid="newsletter-error">
              <InfoIcon size={16} /> {errors.consent}
            </p>
          ) : null}
        </div>

        <div className={styles.submitRow}>
          <button
            type="submit"
            className={`btn btn--light btn--lg ${styles.submit}`}
            data-magnetic
            data-busy={sending ? "" : undefined}
            data-testid="newsletter-submit"
          >
            {sending ? (
              <>
                <WindIcon className={styles.spin} size={20} /> Registrando…
              </>
            ) : (
              <>
                <RollLabel>{`Quiero mi ${PERCENT}`}</RollLabel>
                <ArrowIcon className="btn__arrow" />
              </>
            )}
          </button>
        </div>

        <p className="sr-only" aria-live="polite">
          {summary}
        </p>

        {/* Siempre presente para que el lector de pantalla anuncie el error al aparecer.
            `newsletter-error` marca cada mensaje de error visible (campo o red). */}
        <div aria-live="assertive">
          {errors.form ? (
            <div className={styles.formError}>
              <p className={styles.error} data-testid="newsletter-error">
                <InfoIcon size={16} /> {errors.form}
              </p>
              {fallbackHref ? (
                <a href={fallbackHref} target="_blank" rel="noopener noreferrer" className={styles.textBtn}>
                  O regístrate por WhatsApp
                  <span className="sr-only"> (abre WhatsApp)</span>
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </form>

      <p className={styles.fine}>{newsletterStory.fine}</p>
    </div>
  );
}

// ── Éxito: código, copiar, aplicar y confirmar por WhatsApp ─────────────────

type CopyState = "idle" | "copied" | "error";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Respaldo para navegadores sin Clipboard API o sin permiso.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Partículas de la ráfaga: posiciones fijas por índice (nada aleatorio en el render). */
const FLECKS = Array.from({ length: 16 }, (_, i) => ({
  top: 8 + ((i * 37) % 84),
  width: 6 + ((i * 7) % 4) * 6,
  kind: i % 5 === 0 ? "dot" : i % 4 === 1 ? "leaf" : "line",
}));

function SignupSuccess({
  email,
  stored,
  whatsappPhone,
  onReset,
}: {
  email: string;
  stored: boolean;
  whatsappPhone: string | null;
  onReset: () => void;
}) {
  const { applyPromo, promoCode, announce, cart, openPanel } = useStore();
  const [copy, setCopy] = useState<CopyState>("idle");
  const ref = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nextAction = useRef<HTMLElement | null>(null);
  const focusNextAction = useRef(false);
  const code = SIGNUP_PROMO.code;
  const applied = promoCode === code;
  const confirmHref = stored ? null : whatsappLink(whatsappPhone, signupWhatsAppMessage(email));

  // El foco pasa al titular del éxito (el formulario que tenía el foco ya no existe).
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // "Aplicar" desaparece al aplicarse: el foco sigue en la acción que lo reemplaza.
  useEffect(() => {
    if (applied && focusNextAction.current) {
      focusNextAction.current = false;
      nextAction.current?.focus();
    }
  }, [applied]);

  useEffect(() => {
    if (copy === "idle") return;
    const t = window.setTimeout(() => setCopy("idle"), 2600);
    return () => window.clearTimeout(t);
  }, [copy]);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia(root);
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root);
        const width = root.offsetWidth;
        const tl = gsap.timeline({ defaults: { ease: "alvento" } });
        tl.from(q("[data-success-item]"), { y: 20, opacity: 0, duration: 0.75, stagger: 0.07 }, 0);
        tl.fromTo(
          q("[data-success-code]"),
          { clipPath: "inset(0% 100% 0% 0%)", x: -28 },
          { clipPath: "inset(0% 0% 0% 0%)", x: 0, duration: 1.1, ease: "alvento-wind" },
          0.2,
        );
        // Trazos de viento que cruzan el panel: se dibujan y se van.
        q<SVGPathElement>("[data-burst-path]").forEach((path, i) => {
          const length = path.getTotalLength();
          tl.fromTo(
            path,
            { strokeDasharray: length, strokeDashoffset: length, opacity: 0.7 },
            { strokeDashoffset: -length, duration: 1.5, ease: "power2.inOut" },
            0.05 + i * 0.14,
          );
          tl.to(path, { opacity: 0, duration: 0.3 }, 1.25 + i * 0.14);
        });
        // Partículas: hojas y motas que el viento arrastra de izquierda a derecha.
        q<HTMLElement>("[data-fleck]").forEach((el) => {
          const drift = gsap.utils.random(-46, 46);
          tl.to(
            el,
            {
              keyframes: {
                x: [-30, width * 0.45, width + 40],
                y: [0, drift, drift * 0.3],
                opacity: [0, 0.9, 0],
                rotation: [0, gsap.utils.random(-140, 140), gsap.utils.random(-260, 260)],
                easeEach: "sine.inOut",
              },
              duration: gsap.utils.random(1.3, 2.2),
              ease: "power1.inOut",
            },
            gsap.utils.random(0, 0.5),
          );
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  const onCopy = async () => {
    const ok = await copyText(code);
    setCopy(ok ? "copied" : "error");
    announce(ok ? `Código ${code} copiado.` : `No se pudo copiar. Tu código es ${code}.`);
  };

  const onApply = () => {
    if (!applyPromo(code)) return;
    focusNextAction.current = true;
    pulseCart();
  };

  const setNextAction = (el: HTMLElement | null) => {
    nextAction.current = el;
  };

  const onOpenCart = (event: MouseEvent<HTMLButtonElement>) => openPanel("cart", event.currentTarget);

  return (
    <div ref={ref} className={styles.success} data-testid="newsletter-success">
      <div className={styles.burst} aria-hidden="true">
        <svg className={styles.burstSvg} viewBox="0 0 600 220" fill="none" focusable="false">
          <path data-burst-path d="M-10 60 C 120 30, 210 92, 330 62 S 520 18, 612 46" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path data-burst-path d="M-10 128 C 90 108, 190 150, 300 126 S 470 92, 612 118" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
          <path data-burst-path d="M60 186 C 160 172, 250 200, 360 180 S 520 160, 612 172" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
        {FLECKS.map((f, i) => (
          <span key={i} className={styles.fleck} data-fleck data-kind={f.kind} style={{ top: `${f.top}%`, width: f.kind === "line" ? f.width : undefined }} />
        ))}
      </div>

      <div className={styles.successHead} data-success-item>
        <p className={styles.successKicker}>
          <SparkleIcon size={16} /> Registro listo
        </p>
        <h3 ref={headingRef} tabIndex={-1} className={styles.successTitle}>
          El viento ya sopla a tu favor.
        </h3>
      </div>

      <div className={styles.ticket} data-success-item>
        <div className={styles.codeBox}>
          <span className={styles.codeLabel}>Tu código · {PERCENT} en tu primera compra</span>
          <strong className={styles.code} data-success-code data-testid="newsletter-code">
            {code}
          </strong>
        </div>
        <button type="button" className={`btn btn--outline-light btn--sm ${styles.copyBtn}`} onClick={onCopy} data-testid="newsletter-copy">
          {copy === "copied" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          {copy === "copied" ? "Copiado" : copy === "error" ? "Cópialo a mano" : "Copiar código"}
        </button>
      </div>

      {confirmHref ? (
        <div className={styles.flow} data-success-item>
          {/* Sin base de datos, este mensaje es la única forma en que ALVENTO recibe el
              correo. Sin prometer reglas de validez que la marca no ha confirmado. */}
          <p className={styles.note}>
            Confirma tu registro por WhatsApp para que ALVENTO reciba tu correo. El mensaje ya va escrito; tú decides cuándo enviarlo.
          </p>
          <a
            href={confirmHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`btn btn--light ${styles.wrapBtn}`}
            data-magnetic
            data-testid="newsletter-whatsapp"
          >
            <WhatsAppIcon size={20} /> Confirmar registro por WhatsApp
            <span className="sr-only"> (abre WhatsApp)</span>
          </a>
        </div>
      ) : (
        <p className={styles.note} data-success-item>
          {stored
            ? "Tu correo quedó registrado. Usa tu código al enviar tu pedido por WhatsApp."
            : "Guarda tu código y úsalo al enviar tu pedido."}
        </p>
      )}

      <div className={styles.actions} data-success-item>
        {applied ? (
          <>
            <p className={styles.applied} data-testid="newsletter-applied">
              <span className={styles.appliedMark}>
                <CheckIcon size={15} />
              </span>
              {code} aplicado a tu carrito
            </p>
            {cart.units > 0 ? (
              <button ref={setNextAction} type="button" className="btn btn--outline-light" onClick={onOpenCart}>
                <BagIcon size={18} /> <RollLabel>Ver mi carrito</RollLabel>
              </button>
            ) : (
              <Link ref={setNextAction} href="/#prendas" className="btn btn--outline-light">
                <RollLabel>Elegir mis prendas</RollLabel>
                <ArrowIcon className="btn__arrow" />
              </Link>
            )}
          </>
        ) : (
          <button
            type="button"
            className={`btn ${confirmHref ? "btn--outline-light" : "btn--light"}`}
            onClick={onApply}
            data-testid="newsletter-apply"
          >
            <TagIcon size={18} /> <RollLabel>Aplicar a mi carrito</RollLabel>
          </button>
        )}
      </div>

      <div data-success-item>
        <p className={styles.fine}>{newsletterStory.fine}</p>
        <button type="button" className={styles.textBtn} onClick={onReset}>
          Registrar otro correo
        </button>
      </div>
    </div>
  );
}
