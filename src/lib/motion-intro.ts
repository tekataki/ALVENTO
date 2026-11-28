"use client";

/** Plugins de la apertura (solo se cargan con la portada). */
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { SplitText } from "gsap/SplitText";
import { gsap } from "./motion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(MotionPathPlugin, MorphSVGPlugin, SplitText);
}

export { MorphSVGPlugin, MotionPathPlugin, SplitText };
