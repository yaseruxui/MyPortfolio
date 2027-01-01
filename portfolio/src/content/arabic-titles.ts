import type { Locale, Project } from "@/types/content";

/** Arabic product names for the two-sided work index. A project missing here
    simply shows its title on both sides. */
const ARABIC_TITLES: Record<string, string> = {
  "sekaa-app": "سكة",
  "sekaa-website": "منصة سكة",
  "dhofar-seasons": "مواسم ظفار",
  rokab: "ركاب",
  mezan: "ميزان",
  "apex-hr": "أبكس HR",
  "apex-hr-app": "تطبيق أبكس HR",
  "apex-website": "أبكس",
  huduoa: "هدوء",
  silana: "سلعنا",
  tordoo: "طردو",
  "tordoo-qr": "طردو QR",
  aroma: "أروما",
  osr: "أسر منتجة",
  path: "باث",
  "restaurant-dashboard": "لوحة مطعم",
  "momena-kamel": "مؤسسة مؤمنة كامل",
  rieaya: "رعاية",
  gtc: "نقليات الخليج",
  oaa: "الجمعية العُمانية للسيارات",
};

export const projectTitle = (p: Project, locale: Locale): string =>
  (locale === "ar" && ARABIC_TITLES[p.slug]) || p.title;
