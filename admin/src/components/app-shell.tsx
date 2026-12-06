import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAppearance } from '@/lib/appearance';
import { useData } from '@/lib/data';
import { cn } from '@/lib/utils';
import { ExternalLink, FolderKanban, LayoutDashboard, LogOut, Menu, Monitor, Moon, Sun, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

const nav = [
    { title: 'نظرة عامة', to: '/', icon: LayoutDashboard, end: true },
    { title: 'المشاريع', to: '/projects', icon: FolderKanban, end: false },
];

function Logo() {
    return (
        <div className="flex items-center gap-2.5">
            <div className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-lg text-base font-bold">ي</div>
            <div className="leading-tight">
                <div className="font-bold">ياسر أحمد</div>
                <div className="text-muted-foreground text-xs">لوحة البورتفوليو</div>
            </div>
        </div>
    );
}

function AppearanceToggle() {
    const [appearance, setAppearance] = useAppearance();
    const opts = [
        { v: 'light', icon: Sun, label: 'فاتح' },
        { v: 'dark', icon: Moon, label: 'داكن' },
        { v: 'system', icon: Monitor, label: 'حسب الجهاز' },
    ] as const;
    return (
        <div className="bg-muted inline-flex gap-1 rounded-lg p-1">
            {opts.map(({ v, icon: Icon, label }) => (
                <button
                    key={v}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={appearance === v}
                    onClick={() => setAppearance(v)}
                    className={cn(
                        'flex size-8 items-center justify-center rounded-md transition-colors',
                        appearance === v ? 'bg-background shadow-xs' : 'text-muted-foreground hover:text-foreground',
                    )}
                >
                    <Icon className="size-4" />
                </button>
            ))}
        </div>
    );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
    const { data } = useData();
    const signOut = async () => {
        await api('/api/session', { method: 'DELETE' }).catch(() => {});
        window.dispatchEvent(new Event('admin:signed-out'));
    };
    return (
        <div className="flex h-full flex-col gap-4 p-3">
            <div className="px-2 pt-2 pb-3">
                <Logo />
            </div>
            <div className="text-muted-foreground px-2 text-xs font-medium">عام</div>
            <nav className="-mt-2 flex flex-col gap-1">
                {nav.map(({ title, to, icon: Icon, end }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            cn(
                                'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors',
                                isActive ? 'bg-sidebar-accent text-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent/70',
                            )
                        }
                    >
                        <Icon className="size-4" />
                        {title}
                    </NavLink>
                ))}
            </nav>
            <div className="mt-auto flex flex-col gap-3">
                {data && (
                    <a
                        href={data.siteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sidebar-foreground hover:bg-sidebar-accent/70 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium"
                    >
                        <ExternalLink className="size-4" /> فتح الموقع
                    </a>
                )}
                <div className="flex items-center justify-between gap-2 px-1">
                    <AppearanceToggle />
                    <Button variant="ghost" size="icon" onClick={signOut} title="تسجيل الخروج" aria-label="تسجيل الخروج">
                        <LogOut />
                    </Button>
                </div>
            </div>
        </div>
    );
}

function ReadOnlyBanner() {
    const { data } = useData();
    if (data?.mode !== 'readonly') return null;
    return (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 md:rounded-t-xl">
            وضع العرض فقط: بتقدر تتصفّح وتعدّل، بس «نشر» بيشتغل بعد ما تضيف <code dir="ltr">GITHUB_TOKEN</code> بإعدادات فيرسل.
        </div>
    );
}

/** Sekka-style frame: sidebar on the start side, the page in a bordered panel. */
export function AppShell({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();
    return (
        <div className="bg-sidebar flex min-h-svh">
            <aside className="bg-sidebar sticky top-0 hidden h-svh w-64 shrink-0 md:block">
                <SidebarBody />
            </aside>

            {/* Phones: top bar + drawer */}
            <div className="bg-sidebar fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b px-3 md:hidden">
                <Logo />
                <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="القائمة">
                    <Menu />
                </Button>
            </div>
            {open && (
                <div className="fixed inset-0 z-40 md:hidden" key={pathname}>
                    <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
                    <div className="bg-sidebar absolute inset-y-0 start-0 w-72 shadow-xl">
                        <Button variant="ghost" size="icon" className="absolute end-2 top-3" onClick={() => setOpen(false)} aria-label="إغلاق">
                            <X />
                        </Button>
                        <SidebarBody onNavigate={() => setOpen(false)} />
                    </div>
                </div>
            )}

            <main className="bg-background min-w-0 flex-1 pt-14 md:m-2 md:ms-0 md:rounded-xl md:border md:pt-0">
                <ReadOnlyBanner />
                {children}
            </main>
        </div>
    );
}
