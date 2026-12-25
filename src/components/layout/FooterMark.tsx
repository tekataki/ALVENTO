"use client";

import { useRef, type ReactNode } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

/** El logo del pie: las letras suben desde abajo y la punta de la estrella las atraviesa. */
export function FooterMark({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = ref.current;
        const letters = root?.querySelector("[data-letras]");
        const spikes = root?.querySelector("[data-puntas]");
        if (!root || !letters || !spikes) return;
        gsap
          .timeline({ scrollTrigger: { trigger: root, start: "top 92%", once: true } })
          .from(letters, { y: 150, opacity: 0, duration: 1.2, ease: "alvento" }, 0)
          .from(spikes, { x: 150, y: -290, opacity: 0, duration: 0.85, ease: "power4.out" }, 0.45);
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className} aria-hidden="true">
      {children}
    </div>
  );
}
