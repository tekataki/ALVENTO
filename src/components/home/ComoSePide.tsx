"use client";

import { useRef, useState } from "react";
import { Colgante, Ojillo } from "@/components/brand/Colgante";
import { Emblema } from "@/components/brand/Emblema";
import { Recorte } from "@/components/garment/Recorte";
import { BagIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import styles from "./ComoSePide.module.css";

const STEPS = [
  { title: "Toca tu talla.", text: "La prenda se va sola a tu carrito." },
  { title: "Revisa tu carrito.", text: "Cambia cantidades o pon tu código de descuento." },
  { title: "Mándalo por WhatsApp.", text: "El mensaje ya va escrito. Ahí te confirmamos y quedamos en el pago y la entrega." },
] as const;

/** Segundo en que la etiqueta queda de frente en cada paso, y cuándo vuelve a empezar. */
const STARTS = [0, 3.1, 6.2] as const;
const TOTAL = 10.4;
/** Media vuelta: lo que tarda la etiqueta en quedar de canto. */
const HALF = 0.26;

/** Centro de un elemento dentro de la etiqueta, en %: así sirve en cualquier tamaño. */
function centerOf(el: HTMLElement, tag: HTMLElement) {
  return {
    left: `${(((el.offsetLeft + el.offsetWidth / 2) / tag.offsetWidth) * 100).toFixed(1)}%`,
    top: `${(((el.offsetTop + el.offsetHeight / 2) / tag.offsetHeight) * 100).toFixed(1)}%`,
  };
}

/**
 * Cómo se pide (#como-se-pide): la etiqueta de la prenda cuelga en la pared del estudio y se
 * da la vuelta en cada paso, mientras la lista marca en cuál va. Se puede tocar cualquier
 * paso (o la etiqueta) para verlo. Es una demostración: no mueve el carrito de verdad.
 */
export function ComoSePide() {
  const rootRef = useRef<HTMLElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const turnRef = useRef<gsap.core.Tween | null>(null);
  const [step, setStep] = useState(0);

  const { context } = useGSAP(
    () => {
      const root = rootRef.current;
      const tag = tagRef.current;
      if (!root || !tag || prefersReducedMotion()) return;
      const q = (s: string) => root.querySelector<HTMLElement>(s)!;
      const hang = q("[data-cuelga]");
      const dot = q("[data-dedo]");
      const size = q("[data-talla]");
      const bag = q("[data-bolsa]");
      const fly = q("[data-vuela]");
      const send = q("[data-enviar]");
      const total = q("[data-total]");
      const bubble = q("[data-globo]");
      const reply = q("[data-respuesta]");
      const ticks = q("[data-visto]");
      const faces = [q("[data-cara='1']"), q("[data-cara='2']"), q("[data-cara='3']")] as const;

      const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: "alvento" } });

      /** Termina la vuelta con la cara nueva; la etiqueta se queda meciendo de su clavo. */
      const show = (i: 0 | 1 | 2) => {
        const at = STARTS[i];
        tl.call(() => setStep(i), undefined, at + 0.01)
          .set(faces, { autoAlpha: 0 }, at)
          .set(faces[i], { autoAlpha: 1 }, at)
          .fromTo(tag, { rotationY: -90 }, { rotationY: 0, duration: 0.85, immediateRender: false }, at)
          .fromTo(hang, { rotation: i === 1 ? -2.8 : 2.8 }, { rotation: 0, duration: 2.5, ease: "elastic.out(1, 0.26)", immediateRender: false }, at);
      };
      const edge = (at: number) => tl.to(tag, { rotationY: 90, duration: HALF, ease: "power2.in" }, at - HALF);
      const tap = (at: number) =>
        tl.to(dot, { scale: 0.7, duration: 0.14, ease: "power2.in" }, at).to(dot, { scale: 1, duration: 0.3, ease: "back.out(3)" }, at + 0.14);
      const point = (el: HTMLElement, at: number) =>
        tl
          .fromTo(dot, { left: "78%", top: "104%", autoAlpha: 0 }, { ...centerOf(el, tag), autoAlpha: 1, duration: 0.85, ease: "power3.out", immediateRender: false }, at)
          .to(dot, { autoAlpha: 0, duration: 0.25, ease: "power1.out" }, at + 1.5);

      // 1 · Toca tu talla
      show(0);
      tl.set(size, { attr: { "data-on": "" } }, 0)
        .set(bag, { attr: { "data-lleno": "" } }, 0)
        .set(fly, { x: 0, y: 0, scale: 1, autoAlpha: 0 }, 0)
        .set([bubble, reply, ticks], { autoAlpha: 0 }, 0);
      point(size, 0.55);
      tap(1.4);
      tl.set(size, { attr: { "data-on": "true" } }, 1.52)
        .set(fly, { autoAlpha: 1 }, 1.56)
        .to(
          fly,
          {
            x: () => bag.offsetLeft + bag.offsetWidth / 2 - tag.offsetWidth / 2,
            y: () => bag.offsetTop + bag.offsetHeight / 2 - (fly.parentElement!.offsetTop + fly.parentElement!.offsetHeight / 2),
            scale: 0.1,
            duration: 0.7,
            ease: "power2.in",
          },
          1.56,
        )
        .set(fly, { autoAlpha: 0 }, 2.26)
        .set(bag, { attr: { "data-lleno": "true" } }, 2.25)
        .fromTo(bag, { scale: 1 }, { keyframes: { scale: [1, 1.3, 1] }, duration: 0.45, ease: "power2.out", immediateRender: false }, 2.25);
      edge(STARTS[1]);

      // 2 · Revisa tu carrito
      show(1);
      tl.fromTo(total, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, immediateRender: false }, STARTS[1] + 0.5);
      point(send, STARTS[1] + 0.85);
      tap(STARTS[1] + 1.85);
      tl.to(send, { scale: 0.96, duration: 0.12, ease: "power2.in" }, STARTS[1] + 1.85).to(send, { scale: 1, duration: 0.3, ease: "back.out(2)" }, STARTS[1] + 1.98);
      edge(STARTS[2]);

      // 3 · Mándalo por WhatsApp
      show(2);
      tl.fromTo(
        bubble,
        { autoAlpha: 0, y: 26, scale: 0.92, transformOrigin: "100% 100%" },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)", immediateRender: false },
        STARTS[2] + 0.45,
      )
        .to(ticks, { autoAlpha: 1, duration: 0.2 }, STARTS[2] + 1.15)
        .fromTo(
          reply,
          { autoAlpha: 0, y: 20, scale: 0.92, transformOrigin: "0% 100%" },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)", immediateRender: false },
          STARTS[2] + 1.7,
        );
      edge(TOTAL);

      tlRef.current = tl;
      // En celular la lista se compacta: solo se abre el paso que va en la etiqueta.
      root.dataset.vivo = "";
      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top 82%",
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

  /** Termina de girar la cara que esté y sigue desde el paso que se tocó. */
  const jump = (i: number) => {
    const tl = tlRef.current;
    setStep(i);
    if (!tl) return;
    tl.pause();
    turnRef.current?.kill();
    context.add(() => {
      turnRef.current = gsap.to(tagRef.current, { rotationY: 90, duration: 0.22, ease: "power2.in", onComplete: () => void tl.play(STARTS[i]) });
    });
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

        <div className={styles.wall} aria-hidden="true" data-paso={step + 1}>
          <Emblema className={styles.mark} />
          <div className={styles.hang} data-cuelga>
            <Colgante />
            <div ref={tagRef} className={styles.tag} onClick={() => jump((step + 1) % STEPS.length)} data-testid="como-etiqueta">
              <Ojillo />
              {/* 1 · La prenda. S y XL van tachadas, como en la tienda cuando se agotan. */}
              <div className={`${styles.face} ${styles.shop}`} data-cara="1">
                <div className={styles.bar}>
                  <span>Drop 001</span>
                  <span className={styles.bag} data-bolsa>
                    <BagIcon size={22} />
                    <i />
                  </span>
                </div>
                <div className={styles.piece}>
                  <Recorte id="hoodie-gris-frente" sizes="300px" />
                  <span data-vuela className={styles.flyBox}>
                    <Recorte id="hoodie-gris-frente" sizes="300px" />
                  </span>
                </div>
                <p className={styles.pieceName}>
                  Hoodie <span>gris jaspe</span>
                </p>
                <div className={styles.sizes}>
                  <span data-agotada="">S</span>
                  <span data-talla>M</span>
                  <span>L</span>
                  <span data-agotada="">XL</span>
                </div>
              </div>

              {/* 2 · El carrito */}
              <div className={`${styles.face} ${styles.cart}`} data-cara="2">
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
                  <CheckIcon size={17} />
                </div>
                <div className={styles.sum}>
                  <span data-total>Listo para enviar</span>
                </div>
                <span className={styles.send} data-enviar>
                  <WhatsAppIcon size={19} /> Enviar pedido
                </span>
              </div>

              {/* 3 · WhatsApp */}
              <div className={`${styles.face} ${styles.chat}`} data-cara="3">
                <div className={styles.chatBox}>
                  <div className={styles.chatBar}>
                    <Emblema />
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
              </div>
              <span className={styles.finger} data-dedo />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
