import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/sonner';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { DataProvider, useData } from '@/lib/data';
import Dashboard from '@/pages/dashboard';
import Login from '@/pages/login';
import ProjectEdit from '@/pages/project-edit';
import ProjectsIndex from '@/pages/projects-index';
import Clients from '@/pages/clients';
import Testimonials from '@/pages/testimonials';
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
            <Route path="/clients" element={<Clients />} />
            <Route path="/testimonials" element={<Testimonials />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default function App() {
    const [session, setSession] = useState<Session | null | undefined>(undefined);

    useEffect(() => {
        void supabase.auth.getSession().then(({ data }) => setSession(data.session));
        const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
        return () => data.subscription.unsubscribe();
    }, []);

    return (
        <>
            <Toaster position="bottom-left" dir="rtl" richColors />
            {session === undefined ? (
                <Loading />
            ) : !session ? (
                <Login />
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
