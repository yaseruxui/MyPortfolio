import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ProjectsResponse, SaveRequest, SaveResponse } from '../../shared/content';
import { api } from './api';
import { setAssetBase } from './images';

interface DataContext {
    data: ProjectsResponse | null;
    error: string | null;
    reload: () => Promise<void>;
    save: (req: SaveRequest) => Promise<SaveResponse>;
}

const Ctx = createContext<DataContext | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<ProjectsResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        try {
            const d = await api<ProjectsResponse>('/api/projects');
            setAssetBase(d.assetBase);
            setData(d);
            setError(null);
        } catch (e) {
            setError((e as Error).message);
        }
    }, []);

    const save = useCallback(
        async (req: SaveRequest) => {
            const res = await api<SaveResponse>('/api/save', { method: 'POST', json: req });
            setData((d) => (d ? { ...d, projects: res.projects } : d));
            void reload(); // refresh history
            return res;
        },
        [reload],
    );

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
