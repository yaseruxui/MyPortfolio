"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { projectTitle } from "@/content/arabic-titles";
import { projectSummary } from "@/content/projects";
import type { Locale, Project } from "@/types/content";
import { img } from "@/utils/img";

/**
 * Selected work on the same axis as the hero: English names left, Arabic names
 * right, and the cover of the pointed-at project between them. On small screens
 * every row simply carries its own cover.
 */
export function WorkIndex({ projects }: { projects: Project[] }) {
  const t = useTranslations("work");
  const locale = useLocale() as Locale;
  const [active, setActive] = useState(0);

  return (
    <section className="windex" id="work">
      <div className="windex__head" dir="ltr">
        {locale === "en" ? <h2>Selected work</h2> : <span lang="en" aria-hidden="true">Selected work</span>}
        {locale === "ar" ? <h2 dir="rtl">أعمال مختارة</h2> : <span lang="ar" dir="rtl" aria-hidden="true">أعمال مختارة</span>}
      </div>
      <ul className="windex__list" dir="ltr">
        {projects.map((p, i) => (
          <li key={p.slug} className={i === active ? "is-active" : undefined}>
            <TransitionLink href={`/work/${p.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
              <span className="windex__name" lang="en" aria-hidden={locale !== "en" || undefined}>{projectTitle(p, "en")}</span>
              <span className="windex__card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(p.images.thumb ?? p.images.cover)} alt="" loading="lazy" width={1600} height={900} />
                <span className="windex__notes">
                  <span lang="en" aria-hidden={locale !== "en" || undefined}>{projectSummary(p, "en")}</span>
                  <span lang="ar" dir="rtl" aria-hidden={locale !== "ar" || undefined}>{projectSummary(p, "ar")}</span>
                </span>
              </span>
              <span className="windex__name" lang="ar" dir="rtl" aria-hidden={locale !== "ar" || undefined}>{projectTitle(p, "ar")}</span>
            </TransitionLink>
          </li>
        ))}
      </ul>
      <TransitionLink href="/work" className="btn btn--solid windex__all">
        <span>{t("viewAll")}</span>
      </TransitionLink>
    </section>
  );
}
