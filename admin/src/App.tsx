import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/sonner';
import { api } from '@/lib/api';
import { DataProvider, useData } from '@/lib/data';
import Dashboard from '@/pages/dashboard';
import Login from '@/pages/login';
import ProjectEdit from '@/pages/project-edit';
import ProjectsIndex from '@/pages/projects-index';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

function Loading() {
    return (
        <div className="flex min-h-[50vh] items-center justify-center">
            <Loader2 className="text-muted-foreground size-6 animate-spin" />
        </div>
    );
}

function Pages() {
    const { data, error, reload } = useData();
    if (error && !data)
        return (
            <div className="mx-auto flex max-w-lg flex-col items-center gap-3 p-10 text-center">
                <p className="font-semibold">ما قدرنا نحمّل المشاريع</p>
                <p className="text-muted-foreground text-sm">{error}</p>
                <button className="text-sm underline" onClick={() => void reload()}>
                    جرّب مرة ثانية
                </button>
            </div>
        );
    if (!data) return <Loading />;
    return (
        <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<ProjectsIndex />} />
            <Route path="/projects/new" element={<ProjectEdit key="new" />} />
            <Route path="/projects/:slug" element={<ProjectEdit />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default function App() {
    const [session, setSession] = useState<{ authed: boolean; configured: boolean } | null>(null);
    const check = () =>
        api<{ authed: boolean; configured: boolean }>('/api/session')
            .then(setSession)
            .catch(() => setSession({ authed: false, configured: true }));

    useEffect(() => {
        void check();
        const out = () => setSession((s) => ({ configured: s?.configured ?? true, authed: false }));
        window.addEventListener('admin:signed-out', out);
        return () => window.removeEventListener('admin:signed-out', out);
    }, []);

    return (
        <>
            <Toaster position="bottom-left" dir="rtl" richColors />
            {!session ? (
                <Loading />
            ) : !session.authed ? (
                <Login configured={session.configured} onSignedIn={() => void check()} />
            ) : (
                <BrowserRouter>
                    <DataProvider>
                        <AppShell>
                            <Pages />
                        </AppShell>
                    </DataProvider>
                </BrowserRouter>
            )}
        </>
    );
}
