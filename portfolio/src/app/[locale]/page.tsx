import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SITE } from "@/content/site";
import { CV } from "@/content/cv";
import type { Locale } from "@/types/content";
import { img } from "@/utils/img";
import { SITE_URL, alternatesFor } from "@/lib/site-url";
import { ScrollFilm } from "@/components/film/ScrollFilm";
import { AfterFilm } from "@/components/film/AfterFilm";
import { getProjects } from "@/content/projects";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternatesFor(locale) };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // file requests the middleware lets through (e.g. /favicon.ico) land here
  // with a bogus "locale" — 404 them instead of rendering (CV[locale] is undefined)
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "meta" });
  const projects = await getProjects();

  const personLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: t("name"),
    alternateName: CV[locale as Locale].name,
    jobTitle: "UX/UI Designer",
    description: t("desc"),
    url: SITE_URL,
    image: `${SITE_URL}${img(SITE.portrait)}`,
    email: SITE.email,
    sameAs: Object.values(SITE.social).filter((u) => u && u !== "#"),
  };

  return (
    <>
      <main id="top">
        <ScrollFilm ctaHref="#contact" workHref="#work" />
        <AfterFilm locale={locale as Locale} projects={projects} />
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
      />
    </>
  );
}
