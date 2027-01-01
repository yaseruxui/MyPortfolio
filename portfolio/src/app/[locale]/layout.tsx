import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/content";
import { MotionProvider } from "@/components/fx/MotionProvider";
import { Overlays } from "@/components/fx/Overlays";
import { SiteHeader } from "@/components/common/SiteHeader";
import { SiteFooter } from "@/components/common/SiteFooter";
import { SITE_URL } from "@/lib/site-url";
import { getProjects } from "@/content/projects";
import "@/styles/globals.css";

/** Project data is read fresh from Supabase on each request (see content/projects.ts). */
export const dynamic = "force-dynamic";
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  // designed share card per language (scripts/render-og.mjs)
  const ogImage = { url: `/og/og-${locale}.jpg`, width: 1200, height: 630, alt: t("title") };

  return {
    metadataBase: new URL(SITE_URL),
    title: t("title"),
    description: t("desc"),
    // canonical/hreflang are set per page (see alternatesFor)
    openGraph: {
      type: "website",
      title: t("title"),
      description: t("desc"),
      images: [ogImage],
      locale: locale === "ar" ? "ar_EG" : "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("desc"),
      images: [ogImage],
    },
    icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const dir = locale === "ar" ? "rtl" : "ltr";
  const projectCount = (await getProjects()).length;

  return (
    <html lang={locale} dir={dir}>
      <body className="page-home">
        <NextIntlClientProvider>
          <MotionProvider>
            <Overlays />
            <SiteHeader projectCount={projectCount} />
            {children}
            <SiteFooter />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
