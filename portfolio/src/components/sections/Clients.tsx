import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/types/content";
import { CLIENTS } from "@/content/clients";
import { img } from "@/utils/img";

/**
 * "Trusted by": an endless strip of client logos.
 * Pure CSS keyframes (two identical lists, track moves by exactly one list),
 * so it doesn't depend on GSAP/ScrollTrigger. Pauses on hover, runs the other
 * way in RTL, and stops (wrapping into a grid) under prefers-reduced-motion.
 * Images are eager on purpose: lazy images inside a moving, clipped track can
 * stay unloaded in some browsers.
 */
export function Clients() {
  const t = useTranslations("clients");
  const locale = useLocale() as Locale;
  if (!CLIENTS.length) return null;

  const list = (copy: boolean) => (
    <ul className="clients__list" aria-hidden={copy || undefined}>
      {CLIENTS.map((c) => (
        <li key={c.logo} className="clients__item" title={c.name[locale]}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(c.logo)} alt={copy ? "" : c.name[locale]} decoding="async" draggable={false} />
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
        <div className="clients__track" style={{ ["--n" as string]: CLIENTS.length }}>
          {list(false)}
          {list(true)}
        </div>
      </div>
    </section>
  );
}
