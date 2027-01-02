"use client";

import { useRef, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/env";
import { useEntrance } from "@/hooks/useEntrance";
import { useMotion } from "@/components/fx/MotionProvider";
import { titleReveals } from "@/lib/scroll-helpers";
import type { Locale } from "@/types/content";

/** Both languages are on screen at once, so the copy lives here, not in messages/. */
const SIDES: Record<Locale, { title: string[]; role: string; lead: string; facts: [string, string][] }> = {
  en: {
    title: ["I design", "both", "ways."],
    role: "Yaser Ahmed, UX/UI designer",
    lead: "Yaser Ahmed, UX/UI designer in Cairo. I make products that feel native in Arabic and in English, not translated from one to the other.",
    facts: [
      ["6+ years", "in UX/UI design"],
      ["250+ screens", "designed for Sekaa alone"],
    ],
  },
  ar: {
    title: ["أصمّم", "بالاتجاهين."],
    role: "ياسر أحمد، مصمم UX/UI",
    lead: "ياسر أحمد، مصمم تجربة وواجهات من القاهرة. أصمّم منتجات تبدو أصلية بالعربية وبالإنجليزية، لا نسخة مترجمة من الأخرى.",
    facts: [
      ["+6 سنوات", "في تصميم تجربة وواجهات المستخدم"],
      ["+250 شاشة", "صمّمتها لمنصة سكة وحدها"],
    ],
  },
};

/** Past this share of the screen, letting go of the handle switches the site's language. */
const SWITCH_AT = 92;

/**
 * Arabic on the right, English on the left, and a seam the visitor drags.
 * `--s` (0 to 1, from the left edge) is the only moving value: it clips the
 * Arabic layer and places the line. The range input gives mouse, touch and
 * keyboard control for free.
 */
export function DuoHero() {
  const locale = useLocale() as Locale;
  const t = useTranslations("duo");
  const { switchLocale } = useMotion();
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  // start with the page's own language filling the screen
  const own = locale === "ar" ? 0 : 100;

  const set = (v: number) => {
    root.current?.style.setProperty("--s", String(v / 100));
    if (input.current) input.current.value = String(v);
  };
  const glide = (to: number, duration: number, done?: () => void) => {
    const o = { v: Number(input.current?.value ?? own) };
    tween.current?.kill();
    return (tween.current = gsap.to(o, { v: to, duration, ease: "expo.inOut", onUpdate: () => set(o.v), onComplete: done }));
  };

  useEntrance({
    intro: () => {
      if (prefersReducedMotion()) {
        set(50);
        return gsap.timeline();
      }
      return gsap.timeline().add(glide(50, 1.5), 0.25);
    },
    scroll: () => titleReveals("main .section-title"),
  });

  const release = () => {
    const v = Number(input.current?.value);
    const other = locale === "ar" ? v : 100 - v;
    if (other < SWITCH_AT) return;
    const go = () => switchLocale({ instant: true });
    if (prefersReducedMotion()) go();
    else glide(100 - own, 0.3, go);
  };

  const layer = (l: Locale) => {
    const s = SIDES[l];
    const Title = l === locale ? "h1" : "p";
    return (
      <div className={`duo__side duo__side--${l}`} dir={l === "ar" ? "rtl" : "ltr"} lang={l} aria-hidden={l !== locale || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="duo__face" src="/images/yaser-duo.webp" alt={l === locale ? "ياسر أحمد · Yaser Ahmed" : ""} width={850} height={1180} fetchPriority="high" />
        <Title className="duo__title">
          {s.title.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </Title>
        <p className="duo__lead">
          <b className="duo__role">{s.role}</b>
          <span>{s.lead}</span>
        </p>
        <dl className="duo__facts">
          {s.facts.map(([n, text]) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  };

  return (
    <section className="duo" ref={root} dir="ltr" style={{ "--s": own / 100 } as CSSProperties}>
      {layer("en")}
      {layer("ar")}
      <span className="duo__line" aria-hidden="true" />
      <input
        ref={input}
        className="duo__seam"
        type="range"
        min={0}
        max={100}
        step={0.1}
        defaultValue={own}
        aria-label={t("seam")}
        onPointerDown={() => tween.current?.kill()}
        onInput={(e) => set(Number(e.currentTarget.value))}
        onPointerUp={release}
      />
    </section>
  );
}
