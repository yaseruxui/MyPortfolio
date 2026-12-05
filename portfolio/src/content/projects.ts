import type { Project, Locale } from "@/types/content";
import data from "./projects.json";

/** Order here = order on the site. */
export const PROJECTS = data as Project[];

/** How many case studies the home "Selected work" story tells; the rest are
    on /work. The story pins one project per scroll step, so keep it short. */
const HOME_STORY_COUNT = 5;

/** Projects that have a full case study, in site order — the first
    HOME_STORY_COUNT make up the home "Selected work" story. */
export const CASE_STUDIES: Project[] = PROJECTS.filter((p) => p.study).slice(0, HOME_STORY_COUNT);

/** Every project that gets its own /work/<slug> page. NDA projects are left
    out: their card stays behind the password gate instead. */
export const PUBLIC_PROJECTS: Project[] = PROJECTS.filter((p) => !p.nda);

export function getProject(slug: string): Project | undefined {
  return PUBLIC_PROJECTS.find((p) => p.slug === slug);
}

export function getProjectIndex(slug: string): number {
  const i = PUBLIC_PROJECTS.findIndex((p) => p.slug === slug);
  return i < 0 ? 0 : i;
}

export function projectSummary(p: Project, locale: Locale): string {
  return p[locale]?.summary ?? p.study?.[locale].tagline ?? "";
}

export function projectCategory(
  p: Project,
  locale: Locale,
  fallback: string,
): string {
  return p[locale]?.category ?? fallback;
}
