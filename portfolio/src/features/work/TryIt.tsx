"use client";

import { useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Journey } from "@/content/journeys";
import type { Locale } from "@/types/content";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { img } from "@/utils/img";

/**
 * A phone the visitor taps through: real screens, one design decision per step.
 * On the home page it offers every journey; on a case study, only its own.
 */
export function TryIt({ journeys, inCase = false }: { journeys: Journey[]; inCase?: boolean }) {
  const t = useTranslations("try");
  const locale = useLocale() as Locale;
  const [at, setAt] = useState({ journey: 0, step: 0 });
  const j = journeys[at.journey]!;
  const step = j.steps[at.step]!;
  const last = at.step === j.steps.length - 1;
  const next = () => setAt({ ...at, step: last ? 0 : at.step + 1 });

  return (
    <section className="try" id="try" style={{ "--try-bg": j.bg, "--try-ac": j.accent } as CSSProperties}>
      <div className="try__intro">
        <h2>{t(inCase ? "caseTitle" : "title")}</h2>
        <p>{t(inCase ? "caseLede" : "lede")}</p>
        {journeys.length > 1 && (
          <div className="try__tabs">
            {journeys.map((x, i) => (
              <button key={x.slug} type="button" aria-pressed={i === at.journey} onClick={() => setAt({ journey: i, step: 0 })}>
                {x.name[locale]}
              </button>
            ))}
          </div>
        )}
      </div>

      <button type="button" className="try__phone" onClick={next} aria-label={t("tap")}>
        {j.steps.map((s, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s.img} src={img(s.img)} alt={i === at.step ? s.name[locale] : ""} className={i === at.step ? "is-on" : undefined} loading="lazy" width={240} height={522} />
        ))}
      </button>

      <div className="try__step">
        <div aria-live="polite">
          <h3>{step.name[locale]}</h3>
          <p>{step.note[locale]}</p>
        </div>
        <div className="try__dots">
          {j.steps.map((s, i) => (
            <button key={s.img} type="button" className={i <= at.step ? "is-on" : undefined} aria-label={s.name[locale]} aria-current={i === at.step ? "step" : undefined} onClick={() => setAt({ ...at, step: i })} />
          ))}
        </div>
        <button type="button" className="try__next" onClick={next}>
          {last ? t("restart") : t("next", { name: j.steps[at.step + 1]!.name[locale] })}
        </button>
        {!inCase && (
          <TransitionLink href={`/work/${j.slug}`} className="try__case">
            {t("case")}
          </TransitionLink>
        )}
      </div>
    </section>
  );
}
