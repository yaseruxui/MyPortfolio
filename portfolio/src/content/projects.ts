import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import type { Project, Locale } from "@/types/content";
import fallback from "./projects.json";

/**
 * Projects come from the Supabase database the admin dashboard (../admin)
 * edits. Pages read it on every request (no cache), so a publish shows up on
 * the next page load without a new build. If the database can't be reached, the copy bundled in
 * projects.json is used so the site never goes blank.
 *
 * The URL and publishable key are public by design; Row Level Security only
 * lets visitors read projects that aren't hidden.
 */
const SUPABASE_URL = process.env.SUPABASE_URL || "https://dugaveklgmyejuiynsao.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_KEY || "sb_publishable_t7oyBFGmMF087G6dyGynWQ_98Ef4ZxL";

/** How many case studies the home "Selected work" story tells; the rest are
    on /work. The story pins one project per scroll step, so keep it short. */
const HOME_STORY_COUNT = 5;

async function fromDatabase(): Promise<Project[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/projects?select=slug,data&hidden=eq.false&order=position.asc,slug.asc`,
    {
      headers: { apikey: SUPABASE_KEY },
      cache: "no-store",
    },
  );
  if (!res.ok) throw new Error(`projects: ${res.status} ${await res.text()}`);
  const rows = (await res.json()) as { slug: string; data: Project }[];
  return rows.map((r) => ({ ...r.data, slug: r.slug }));
}

/** Every visible project, in site order. */
export const getProjects = cache(async (): Promise<Project[]> => {
  try {
    return await fromDatabase();
  } catch (e) {
    unstable_rethrow(e); // let Next see dynamic rendering, don't fall back
    console.error("[projects] database unavailable, using bundled projects.json", e);
    return (fallback as Project[]).filter((p) => !p.hidden);
  }
});

/** Projects that have a full case study, in site order — the first
    HOME_STORY_COUNT make up the home "Selected work" story. */
export const caseStudies = (list: Project[]) => list.filter((p) => p.study).slice(0, HOME_STORY_COUNT);

/** Every project that gets its own /work/<slug> page. NDA projects are left
    out: their card stays behind the password gate instead. */
export const publicProjects = (list: Project[]) => list.filter((p) => !p.nda);

export async function getPublicProjects(): Promise<Project[]> {
  return publicProjects(await getProjects());
}

export async function getProject(slug: string): Promise<Project | undefined> {
  return (await getPublicProjects()).find((p) => p.slug === slug);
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
