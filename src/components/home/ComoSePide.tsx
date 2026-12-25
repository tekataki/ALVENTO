"use client";

import { useRef, useState } from "react";
import { Recorte } from "@/components/garment/Recorte";
import { BagIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import styles from "./ComoSePide.module.css";

const STEPS = [
  { title: "Toca tu talla.", text: "La prenda se va sola a tu carrito." },
  { title: "Revisa tu carrito.", text: "Cambia cantidades o pon tu código de descuento." },
  { title: "Mándalo por WhatsApp.", text: "El mensaje ya va escrito. Ahí te confirmamos y quedamos en el pago y la entrega." },
] as const;

/** Segundo en que arranca cada paso dentro de la demostración. */
const STARTS = [0, 3, 6] as const;
const TOTAL = 10;

/**
 * Cómo se pide (#como-se-pide): un teléfono hace el pedido completo mientras la lista marca
 * en qué paso va. Se puede tocar cualquier paso para verlo. Es una demostración: nada de lo
 * que pasa ahí toca el carrito de verdad.
 */
export function ComoSePide() {
  const rootRef = useRef<HTMLElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root || prefersReducedMotion()) return;
      const q = (s: string) => root.querySelector<HTMLElement>(s);
      const dot = q("[data-dedo]");
      const size = q("[data-talla]");
      const bag = q("[data-bolsa]");
      const fly = q("[data-vuela]");
      const shop = q("[data-pantalla='1']");
      const cart = q("[data-pantalla='2']");
      const chat = q("[data-pantalla='3']");
      const send = q("[data-enviar]");
      const total = q("[data-total]");
      const bubble = q("[data-globo]");
      const reply = q("[data-respuesta]");
      const ticks = q("[data-visto]");

      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: "alvento" } });
      const tap = (at: number) =>
        tl.to(dot, { scale: 0.7, duration: 0.14, ease: "power2.in" }, at).to(dot, { scale: 1, duration: 0.3, ease: "back.out(3)" }, at + 0.14);

      // 1 · Toca tu talla
      tl.call(() => setStep(0), undefined, 0.01)
        .set(shop, { xPercent: 0, autoAlpha: 1 }, 0)
        .set([cart, chat], { xPercent: 100, autoAlpha: 1 }, 0)
        .set(fly, { x: 0, y: 0, scale: 1, autoAlpha: 0 }, 0)
        .set(bag, { attr: { "data-lleno": "" } }, 0)
        .set([bubble, reply, ticks], { autoAlpha: 0 }, 0)
        .fromTo(dot, { left: "82%", top: "96%", autoAlpha: 0 }, { left: "38%", top: "84.5%", autoAlpha: 1, duration: 0.9, ease: "power3.out" }, 0.35);
      tap(1.3);
      tl.set(size, { attr: { "data-on": "true" } }, 1.42)
        .set(fly, { autoAlpha: 1 }, 1.46)
        .to(fly, { x: () => (root.querySelector("[data-telefono]")?.clientWidth ?? 280) * 0.36, y: () => (root.querySelector("[data-telefono]")?.clientHeight ?? 560) * -0.36, scale: 0.12, duration: 0.75, ease: "power2.in" }, 1.46)
        .set(fly, { autoAlpha: 0 }, 2.21)
        .set(bag, { attr: { "data-lleno": "true" } }, 2.2)
        .fromTo(bag, { scale: 1 }, { keyframes: { scale: [1, 1.28, 1] }, duration: 0.45, ease: "power2.out" }, 2.2)
        // 2 · Revisa
        .call(() => setStep(1), undefined, STARTS[1])
        .to(cart, { xPercent: 0, duration: 0.6 }, STARTS[1])
        .to(shop, { xPercent: -24, duration: 0.6 }, STARTS[1])
        .to(dot, { left: "52%", top: "89%", duration: 0.8, ease: "power3.out" }, STARTS[1] + 0.5)
        .fromTo(total, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5 }, STARTS[1] + 0.55);
      tap(STARTS[1] + 2.15);
      tl.to(send, { scale: 0.96, duration: 0.12, ease: "power2.in" }, STARTS[1] + 2.15)
        .to(send, { scale: 1, duration: 0.3, ease: "back.out(2)" }, STARTS[1] + 2.28)
        // 3 · WhatsApp
        .call(() => setStep(2), undefined, STARTS[2])
        .to(chat, { xPercent: 0, duration: 0.6 }, STARTS[2])
        .to(dot, { autoAlpha: 0, duration: 0.25 }, STARTS[2])
        .fromTo(bubble, { autoAlpha: 0, y: 26, scale: 0.92, transformOrigin: "100% 100%" }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)" }, STARTS[2] + 0.55)
        .to(ticks, { autoAlpha: 1, duration: 0.2 }, STARTS[2] + 1.25)
        .fromTo(reply, { autoAlpha: 0, y: 20, scale: 0.92, transformOrigin: "0% 100%" }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)" }, STARTS[2] + 1.9)
        .to({}, { duration: 0.01 }, TOTAL);

      tlRef.current = tl;
      // En celular la lista se compacta: solo se abre el paso que está haciendo el teléfono.
      root.dataset.vivo = "";
      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top 72%",
        end: "bottom 12%",
        onToggle: (self) => (self.isActive ? tl.play() : tl.pause()),
      });
      return () => {
        trigger.kill();
        tlRef.current = null;
        delete root.dataset.vivo;
      };
    },
    { scope: rootRef },
  );

  const jump = (i: number) => {
    setStep(i);
    tlRef.current?.play(STARTS[i]);
  };

  return (
    <section ref={rootRef} id="como-se-pide" className={styles.section} aria-labelledby="pedir-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h2 id="pedir-title" className="titulo">
            Pides en tres toques.
          </h2>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step} data-active={step === i ? "" : undefined}>
                <button type="button" className={styles.stepBtn} aria-current={step === i ? "step" : undefined} onClick={() => jump(i)}>
                  <span className={styles.stepTitle}>{s.title}</span>
                  <span className={styles.stepText}>{s.text}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className={styles.stage} aria-hidden="true">
          <div className={styles.phone} data-telefono>
            <div className={styles.screenBox}>
              {/* 1 · La prenda */}
              <div className={`${styles.screen} ${styles.shop}`} data-pantalla="1">
                <div className={styles.bar}>
                  <span>Drop 001</span>
                  <span className={styles.bag} data-bolsa>
                    <BagIcon size={20} />
                    <i />
                  </span>
                </div>
                <div className={styles.piece}>
                  <Recorte id="hoodie-gris-frente" sizes="280px" />
                  <span data-vuela className={styles.flyBox}>
                    <Recorte id="hoodie-gris-frente" sizes="280px" />
                  </span>
                </div>
                <p className={styles.pieceName}>
                  Hoodie <span>gris jaspe</span>
                </p>
                <div className={styles.sizes}>
                  <span>S</span>
                  <span data-talla>M</span>
                  <span>L</span>
                  <span>XL</span>
                </div>
              </div>

              {/* 2 · El carrito */}
              <div className={`${styles.screen} ${styles.cart}`} data-pantalla="2">
                <div className={styles.bar}>
                  <span>Tu carrito</span>
                  <span>1 pieza</span>
                </div>
                <div className={styles.line}>
                  <span className={styles.thumb}>
                    <Recorte id="hoodie-gris-frente" sizes="90px" />
                  </span>
                  <span>
                    <b>Hoodie</b>
                    <em>Gris jaspe, talla M</em>
                  </span>
                </div>
                <div className={styles.code}>
                  <span>Código de atleta</span>
                  <CheckIcon size={16} />
                </div>
                <div className={styles.sum}>
                  <span data-total>Total listo</span>
                </div>
                <span className={styles.send} data-enviar>
                  <WhatsAppIcon size={18} /> Enviar pedido
                </span>
              </div>

              {/* 3 · WhatsApp */}
              <div className={`${styles.screen} ${styles.chat}`} data-pantalla="3">
                <div className={styles.chatBar}>
                  <i />
                  <span>
                    <b>ALVENTO</b>
                    <em>en línea</em>
                  </span>
                </div>
                <div className={styles.bubble} data-globo>
                  Hola, ALVENTO 👋 Quiero hacer este pedido:
                  <br />
                  <b>Hoodie gris jaspe</b>, talla M
                  <span className={styles.ticks} data-visto>
                    ✓✓
                  </span>
                </div>
                <div className={styles.reply} data-respuesta>
                  ¡Va! Sí hay. ¿A qué ciudad te lo mandamos?
                </div>
              </div>
              <span className={styles.finger} data-dedo />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
