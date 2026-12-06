import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { siteLink, useData } from '@/lib/data';
import { timeAgo } from '@/lib/utils';
import { BookOpen, Eye, EyeOff, FolderKanban, GitCommitHorizontal, Lock, Plus, Star } from 'lucide-react';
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
                            <a href={siteLink(data.siteUrl)} target="_blank" rel="noreferrer">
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
                    <div className="flex items-center justify-between border-b p-4">
                        <h2 className="font-semibold">آخر التعديلات</h2>
                        {data.repoUrl && (
                            <a className="text-muted-foreground text-sm hover:underline" href={`${data.repoUrl}/commits`} target="_blank" rel="noreferrer">
                                السجل الكامل
                            </a>
                        )}
                    </div>
                    {data.history.length === 0 ? (
                        <p className="text-muted-foreground p-4 text-sm">
                            {data.mode === 'local' ? 'وضع محلي: التعديلات بتنحفظ مباشرة بمجلد portfolio على جهازك.' : 'ما في تعديلات بعد.'}
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {data.history.map((h) => (
                                <li key={h.sha}>
                                    <a href={h.url} target="_blank" rel="noreferrer" className="hover:bg-muted/50 flex items-center gap-3 p-4 text-sm">
                                        <GitCommitHorizontal className="text-muted-foreground size-4 shrink-0" />
                                        <span className="min-w-0 flex-1 truncate">{h.message}</span>
                                        <span className="text-muted-foreground shrink-0 text-xs">{timeAgo(h.date)}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="bg-card rounded-xl border p-5 text-sm leading-7">
                    <h2 className="mb-2 font-semibold">كيف بيشتغل النشر؟</h2>
                    <ul className="text-muted-foreground list-disc ps-5">
                        <li>كل ضغطة «نشر» بتحفظ التعديلات (والصور الجديدة) دفعة وحدة بملف المشاريع تبع الموقع.</li>
                        <li>فيرسل بيبني الموقع من جديد تلقائيًا، والتعديل بيظهر خلال دقيقة أو دقيقتين.</li>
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
