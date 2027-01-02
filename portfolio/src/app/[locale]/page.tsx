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
import { DuoHero } from "@/components/sections/DuoHero";
import { WorkIndex } from "@/components/sections/WorkIndex";
import { Flip } from "@/components/sections/Flip";
import { TryIt } from "@/features/work/TryIt";
import { JOURNEYS } from "@/content/journeys";
import { Clients } from "@/components/sections/Clients";
import { Testimonials } from "@/components/sections/Testimonials";
import { Faq } from "@/components/sections/Faq";
import { Contact } from "@/components/sections/Contact";
import { caseStudies, getProjects } from "@/content/projects";
import { getClients } from "@/content/clients";
import { getTestimonials } from "@/content/testimonials";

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
  const [projects, clients, testimonials] = await Promise.all([getProjects(), getClients(), getTestimonials()]);
  const stories = caseStudies(projects);
  // a journey links to its case study, so it follows that project's visibility
  const journeys = JOURNEYS.filter((j) => projects.some((p) => p.slug === j.slug && !p.nda));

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
        <DuoHero />
        <WorkIndex projects={stories} />
        {journeys.length > 0 && <TryIt journeys={journeys} />}
        <Flip />
        <Clients clients={clients} />
        <Testimonials items={testimonials} />
        <Faq />
        <Contact />
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
      />
    </>
  );
}
