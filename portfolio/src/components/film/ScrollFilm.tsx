"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import type { Locale } from "@/types/content";
import { FILM_SCENES } from "@/content/film";
import { mountScrollWorld } from "./scrub-engine";
import { useMotion } from "@/components/fx/MotionProvider";

/** Autoplay runs the whole film in about this many seconds. */
const PLAY_SECONDS = 48;

/**
 * The scroll film: scroll position drives a pre-rendered camera flight through
 * the six workflow scenes (engine from oso95/scroll-world, MIT). Until the clips
 * are rendered, each scene shows its still and the engine crossfades between them.
 */
export function ScrollFilm({ ctaHref, workHref }: { ctaHref: string; workHref: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const locale = useLocale() as Locale;
  const { scrollTo, getLenis } = useMotion();
  const [playing, setPlaying] = useState(false);
  const [inFilm, setInFilm] = useState(true);

  /** End of the film track in page pixels (where the sections after it begin). */
  const filmEnd = () => {
    const track = ref.current?.querySelector<HTMLElement>(".sw-track");
    if (!track || !track.offsetHeight) return Infinity;
    return track.getBoundingClientRect().top + window.scrollY + track.offsetHeight - window.innerHeight;
  };

  useEffect(() => {
    const onScroll = () => setInFilm(window.scrollY < filmEnd() - 4);
    onScroll();
    const t = window.setTimeout(onScroll, 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const toggle = () => {
    const lenis = getLenis();
    if (playing) {
      if (lenis) { lenis.stop(); lenis.start(); }
      setPlaying(false);
      return;
    }
    const end = filmEnd();
    if (!Number.isFinite(end)) return;
    let from = window.scrollY;
    if (from >= end - 4) { from = 0; window.scrollTo(0, 0); lenis?.scrollTo(0, { immediate: true, force: true }); }
    const duration = (PLAY_SECONDS * (end - from)) / Math.max(1, end);
    setPlaying(true);
    scrollTo(end, { duration, easing: (t: number) => t, force: true, onComplete: () => setPlaying(false) });
  };

  // stop autoplay as soon as the visitor scrolls by hand
  useEffect(() => {
    if (!playing) return;
    const stop = () => setPlaying(false);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [playing]);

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

  const label = playing
    ? locale === "ar" ? "إيقاف" : "Pause"
    : locale === "ar" ? "شغّل الفيلم" : "Play film";

  return (
    <>
      <div ref={ref} className="film" aria-label={locale === "ar" ? "فيلم مراحل العمل" : "Workflow film"} />
      <button
        type="button"
        className={`film-play${playing ? " is-playing" : ""}${inFilm ? "" : " is-hidden"}`}
        onClick={toggle}
        aria-pressed={playing}
      >
        <span className="film-play__icon" aria-hidden="true" />
        <span>{label}</span>
      </button>
    </>
  );
}
