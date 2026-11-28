"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";

/**
 * El trazo de aire de la intro, recuperado como una línea breve que presenta el
 * siguiente drop. Se dibuja una vez al entrar en pantalla (stroke-dashoffset).
 */
export function WindStroke({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const paths = Array.from(ref.current?.querySelectorAll("path") ?? []);
        paths.forEach((p) => {
          const length = p.getTotalLength();
          gsap.set(p, { strokeDasharray: length, strokeDashoffset: length });
        });
        gsap.to(paths, {
          strokeDashoffset: 0,
          duration: 1.1,
          stagger: 0.12,
          ease: "power2.inOut",
          scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <svg ref={ref} className={className} viewBox="0 0 320 40" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 26 C 60 26, 92 8, 150 12 S 250 34, 318 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M40 34 C 90 32, 120 22, 170 24" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}
