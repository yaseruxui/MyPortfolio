import { gsap } from "@/lib/gsap";

/** Uncover animation after arriving through a page transition (core.js curtainOut). */
export function curtainOut(): gsap.core.Timeline {
  const html = document.documentElement;
  const curtain = document.querySelector<HTMLElement>(".curtain");
  return gsap
    .timeline()
    .to(".curtain__mark", {
      y: -30,
      opacity: 0,
      duration: 0.4,
      ease: "power3.in",
    })
    .to(
      curtain,
      { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut" },
      "-=0.1",
    )
    .add(() => html.classList.remove("has-curtain"));
}
