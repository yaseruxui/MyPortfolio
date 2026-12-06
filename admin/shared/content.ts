/**
 * The project model, shared by the dashboard UI and its API.
 * Mirrors portfolio/src/types/content.ts — keep the two in step.
 */
export type Locale = 'ar' | 'en';
export const LOCALES: readonly Locale[] = ['ar', 'en'];

export type ProjectType = 'app' | 'web' | 'brand';
export const PROJECT_TYPES: readonly ProjectType[] = ['app', 'web', 'brand'];

export const LINK_KEYS = ['website', 'behance', 'dribbble', 'figma', 'appStore', 'googlePlay', 'github', 'youtube'] as const;
export type ProjectLink = (typeof LINK_KEYS)[number];

export interface CaseStudyContent {
    tagline: string;
    role: string;
    tools: string;
    team: string;
    overview: string;
}

/** Grid label and short text per language. Study projects usually carry only
    the category (their summary falls back to the study tagline). */
export interface ProjectSummary {
    category?: string;
    summary?: string;
}

export interface Project {
    slug: string;
    type: ProjectType;
    title: string;
    year: number;
    links?: Partial<Record<ProjectLink, string>>;
    featured?: boolean;
    nda?: boolean;
    /** hidden from the site (kept in projects.json, shown only in the dashboard) */
    hidden?: boolean;
    images: {
        cover: string;
        thumb?: string;
        card?: string;
        cardPosition?: string;
        gallery?: string[];
    };
    study?: Record<Locale, CaseStudyContent>;
    ar?: ProjectSummary;
    en?: ProjectSummary;
}

/** One change applied to the latest project list on save. */
export type SaveOp =
    | { op: 'upsert'; originalSlug: string | null; project: Project }
    | { op: 'delete'; slug: string }
    | { op: 'order'; slugs: string[] }
    | { op: 'patch'; slug: string; fields: Pick<Project, 'hidden' | 'featured'> };

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
