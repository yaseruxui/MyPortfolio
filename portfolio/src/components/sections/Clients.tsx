import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/types/content";
import type { Client } from "@/content/clients";
import { img } from "@/utils/img";

/**
 * "Trusted by": an endless strip of client logos.
 * Pure CSS keyframes (two identical lists, track moves by exactly one list),
 * so it doesn't depend on GSAP/ScrollTrigger. Pauses on hover, runs the other
 * way in RTL, and stops (wrapping into a grid) under prefers-reduced-motion.
 * Images are eager on purpose: lazy images inside a moving, clipped track can
 * stay unloaded in some browsers.
 */
export function Clients({ clients }: { clients: Client[] }) {
  const t = useTranslations("clients");
  const locale = useLocale() as Locale;
  if (!clients.length) return null;

  // Each half must be wider than the screen for a seamless loop, so a short
  // list is repeated (the repeats are hidden from screen readers).
  const reps = Math.ceil(10 / clients.length);
  const strip = Array.from({ length: reps }, (_, r) => clients.map((c) => ({ c, dup: r > 0 }))).flat();

  const list = (copy: boolean) => (
    <ul className="clients__list" aria-hidden={copy || undefined}>
      {strip.map(({ c, dup }, i) => (
        <li key={i} className="clients__item" title={c.name[locale] || c.name.ar} aria-hidden={(!copy && dup) || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(c.logo)} alt={copy || dup ? "" : c.name[locale] || c.name.ar} decoding="async" draggable={false} />
        </li>
      ))}
    </ul>
  );

  return (
    <section className="clients" id="clients" aria-label={t("label")}>
      <div className="clients__head">
        <span className="label mono">{t("label")}</span>
        <p className="clients__title">{t("title")}</p>
      </div>
      <div className="clients__viewport">
        <div className="clients__track" style={{ ["--n" as string]: strip.length }}>
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  );
}
