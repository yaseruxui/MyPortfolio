"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import type { Locale } from "@/types/content";
import { FILM_SCENES } from "@/content/film";
import { mountScrollWorld } from "./scrub-engine";

/**
 * The scroll film: scroll position drives a pre-rendered camera flight through
 * the six workflow scenes (engine from oso95/scroll-world, MIT). Until the clips
 * are rendered, each scene shows its still and the engine crossfades between them.
 */
export function ScrollFilm({ ctaHref, workHref }: { ctaHref: string; workHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const locale = useLocale() as Locale;

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    const last = FILM_SCENES.length - 1;
    const destroy = mountScrollWorld(host, {
      nav: false,
      atmosphere: false,
      hint: locale === "ar" ? "مرّر للأسفل" : "scroll to play",
      diveScroll: 1.3,
      connScroll: 0.9,
      sections: FILM_SCENES.map((s, i) => {
        const c = s.copy[locale];
        return {
          id: `film-${s.id}`,
          label: c.label,
          still: s.still,
          clip: s.clip,
          clipMobile: s.clipMobile,
          accent: s.accent,
          linger: 0.4,
          eyebrow: c.eyebrow,
          title: c.title,
          body: c.body,
          tags: c.tags,
          ...(i === last
            ? {
                cta: {
                  primary: { label: locale === "ar" ? "لنبدأ مشروعك" : "Start your project", href: ctaHref },
                  secondary: { label: locale === "ar" ? "شاهد أعمالي" : "See my work", href: workHref },
                },
              }
            : {}),
        };
      }),
      connectors: FILM_SCENES.slice(0, -1).map((s) => s.connector ?? null),
    });
    return () => destroy?.();
  }, [locale, ctaHref, workHref]);

  return <div ref={ref} className="film" aria-label={locale === "ar" ? "فيلم مراحل العمل" : "Workflow film"} />;
}
