import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { siteLink, useData } from '@/lib/data';
import { SITE_URL } from '@/lib/supabase';
import { timeAgo } from '@/lib/utils';
import { BookOpen, Eye, EyeOff, FolderKanban, Lock, Pencil, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Eye }) {
    return (
        <div className="bg-card flex items-center gap-4 rounded-xl border p-5">
            <div className="bg-brand-soft text-brand-ink flex size-11 items-center justify-center rounded-lg">
                <Icon className="size-5" />
            </div>
            <div>
                <div className="text-2xl font-bold tabular-nums">{value}</div>
                <div className="text-muted-foreground text-sm">{label}</div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { data } = useData();
    if (!data) return null;
    const p = data.projects;
    return (
        <div className="max-w-page mx-auto flex w-full flex-col gap-6 p-4 md:p-8">
            <PageHeader
                title="نظرة عامة"
                description="كل اللي بيظهر بصفحة أعمالك، من مكان واحد."
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <a href={siteLink(SITE_URL)} target="_blank" rel="noreferrer">
                                صفحة الأعمال
                            </a>
                        </Button>
                        <Button asChild>
                            <Link to="/projects/new">
                                <Plus /> مشروع جديد
                            </Link>
                        </Button>
                    </>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <Stat label="كل المشاريع" value={p.length} icon={FolderKanban} />
                <Stat label="ظاهرة بالموقع" value={p.filter((x) => !x.hidden).length} icon={Eye} />
                <Stat label="دراسات حالة" value={p.filter((x) => x.study).length} icon={BookOpen} />
                <Stat label="مميّزة" value={p.filter((x) => x.featured).length} icon={Star} />
                <Stat label="تحت NDA" value={p.filter((x) => x.nda).length} icon={Lock} />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="bg-card rounded-xl border">
                    <div className="border-b p-4">
                        <h2 className="font-semibold">آخر التعديلات</h2>
                    </div>
                    <ul className="divide-y">
                        {data.history.map((h) => (
                            <li key={h.slug}>
                                <Link to={`/projects/${h.slug}`} className="hover:bg-muted/50 flex items-center gap-3 p-4 text-sm">
                                    <Pencil className="text-muted-foreground size-4 shrink-0" />
                                    <span className="min-w-0 flex-1 truncate">{h.title}</span>
                                    <span className="text-muted-foreground shrink-0 text-xs">{timeAgo(h.date)}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="bg-card rounded-xl border p-5 text-sm leading-7">
                    <h2 className="mb-2 font-semibold">كيف بيشتغل النشر؟</h2>
                    <ul className="text-muted-foreground list-disc ps-5">
                        <li>كل ضغطة «نشر» بتحفظ التعديلات مباشرة بقاعدة البيانات (Supabase)، والصور الجديدة بتنرفع على تخزين Supabase.</li>
                        <li>الموقع بيقرأ من قاعدة البيانات، والتعديل بيبين عليه خلال دقيقة تقريبًا، بدون ما ينبني من جديد.</li>
                        <li>
                            المشاريع المخفية بتضل محفوظة هون بس ما بتظهر بالموقع. <EyeOff className="inline size-3.5" />
                        </li>
                        <li>ترتيب المشاريع بالقائمة هو نفس ترتيبها بالموقع، ودراسات الحالة الأولى بالترتيب هي اللي بتطلع بالصفحة الرئيسية.</li>
                    </ul>
                </div>
            </div>
        </div>
    );
}
