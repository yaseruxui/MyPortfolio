import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Project, SaveOp } from '../../shared/content';
import { applyOps } from '../../shared/model';
import { supabase } from './supabase';

interface Row {
    slug: string;
    position: number;
    hidden: boolean;
    data: Project;
    updated_at: string;
}

export interface HistoryEntry {
    slug: string;
    title: string;
    date: string;
}

interface Data {
    projects: Project[];
    history: HistoryEntry[];
}

interface DataContext {
    data: Data | null;
    error: string | null;
    reload: () => Promise<void>;
    save: (ops: SaveOp[]) => Promise<Project[]>;
}

const Ctx = createContext<DataContext | null>(null);

const toProject = (r: Row): Project => ({ ...r.data, slug: r.slug, ...(r.hidden ? { hidden: true } : {}) });

async function fetchRows(): Promise<Row[]> {
    const { data, error } = await supabase.from('projects').select('slug, position, hidden, data, updated_at').order('position').order('slug');
    if (error) throw new Error(error.message);
    return data as Row[];
}

const history = (rows: Row[]): HistoryEntry[] =>
    [...rows]
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 6)
        .map((r) => ({ slug: r.slug, title: r.data.title, date: r.updated_at }));

/**
 * Applies the ops to the LATEST rows (so two tabs don't overwrite each other)
 * and writes only what changed: upserts with new positions, deletes.
 */
async function persist(ops: SaveOp[]): Promise<Row[]> {
    const rows = await fetchRows();
    const next = applyOps(rows.map(toProject), ops);
    const before = new Map(rows.map((r) => [r.slug, r]));

    const upserts = next
        .map((p, i) => {
            const { hidden, ...data } = p;
            return { slug: p.slug, position: i * 10, hidden: !!hidden, data };
        })
        .filter((r) => {
            const o = before.get(r.slug);
            return !o || o.position !== r.position || o.hidden !== r.hidden || JSON.stringify(o.data) !== JSON.stringify(r.data);
        });
    const kept = new Set(next.map((p) => p.slug));
    const deletes = rows.filter((r) => !kept.has(r.slug)).map((r) => r.slug);

    if (deletes.length) {
        const { error } = await supabase.from('projects').delete().in('slug', deletes);
        if (error) throw new Error(error.message);
    }
    if (upserts.length) {
        const { error } = await supabase.from('projects').upsert(upserts, { onConflict: 'slug' });
        if (error) throw new Error(error.message);
    }
    return fetchRows();
}

export function DataProvider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<Data | null>(null);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        try {
            const rows = await fetchRows();
            setData({ projects: rows.map(toProject), history: history(rows) });
            setError(null);
        } catch (e) {
            setError((e as Error).message);
        }
    }, []);

    const save = useCallback(async (ops: SaveOp[]) => {
        const rows = await persist(ops);
        const projects = rows.map(toProject);
        setData({ projects, history: history(rows) });
        return projects;
    }, []);

    useEffect(() => {
        void reload();
    }, [reload]);

    return <Ctx.Provider value={{ data, error, reload, save }}>{children}</Ctx.Provider>;
}

export function useData() {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error('useData outside DataProvider');
    return ctx;
}

/** Link to a project's page on the live site (Arabic is the default locale, no prefix). */
export function siteLink(siteUrl: string, slug?: string) {
    return slug ? `${siteUrl}/work/${slug}` : `${siteUrl}/work`;
}

export const TYPE_LABELS = { app: 'تطبيق', web: 'موقع', brand: 'هوية' } as const;
