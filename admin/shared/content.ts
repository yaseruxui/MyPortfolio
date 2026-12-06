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

/** Where saved changes go. */
export type StoreMode = 'github' | 'readonly' | 'local';

export interface HistoryEntry {
    sha: string;
    message: string;
    date: string;
    url: string;
}

export interface ProjectsResponse {
    projects: Project[];
    mode: StoreMode;
    /** base URL the dashboard loads committed images from (raw GitHub or the local dev server) */
    assetBase: string;
    siteUrl: string;
    repoUrl: string | null;
    history: HistoryEntry[];
}

/** One change applied to the latest projects.json on save. */
export type SaveOp =
    | { op: 'upsert'; originalSlug: string | null; project: Project }
    | { op: 'delete'; slug: string }
    | { op: 'order'; slugs: string[] }
    | { op: 'patch'; slug: string; fields: Pick<Project, 'hidden' | 'featured'> };

/** An image uploaded during this edit, committed together with the JSON. */
export interface Upload {
    path: string;
    /** git blob sha (GitHub mode); absent in local mode, where the file is already on disk */
    blob?: string;
}

export interface SaveRequest {
    ops: SaveOp[];
    uploads: Upload[];
    message?: string;
}

export interface SaveResponse {
    projects: Project[];
    commitUrl: string | null;
}

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
