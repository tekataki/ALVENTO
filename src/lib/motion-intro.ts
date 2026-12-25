"use client";

/** Plugins de la apertura (solo se cargan con la portada). SplitText vive en motion.ts. */
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { gsap, SplitText } from "./motion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(MotionPathPlugin, MorphSVGPlugin);
}

export { MorphSVGPlugin, MotionPathPlugin, SplitText };
