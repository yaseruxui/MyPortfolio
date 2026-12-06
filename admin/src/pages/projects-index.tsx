import { Thumb } from '@/components/image-field';
import { PageHeader } from '@/components/page-header';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { siteLink, TYPE_LABELS, useData } from '@/lib/data';
import { cn } from '@/lib/utils';
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import {
    arrayMove,
    rectSortingStrategy,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, ExternalLink, GripVertical, LayoutGrid, Loader2, Lock, MoreVertical, Pencil, Plus, Rows3, Search, Star, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { Project, ProjectType, SaveOp } from '../../shared/content';

type View = 'table' | 'cards';

const mobileQuery = '(max-width: 639px)';
function useIsMobile() {
    return useSyncExternalStore(
        (cb) => {
            const mq = matchMedia(mobileQuery);
            mq.addEventListener('change', cb);
            return () => mq.removeEventListener('change', cb);
        },
        () => matchMedia(mobileQuery).matches,
    );
}
type Status = 'all' | 'visible' | 'hidden';
const VIEW_KEY = 'admin.projects.view';

function StatusBadge({ p }: { p: Project }) {
    if (p.hidden) return <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-semibold">مخفي</span>;
    return <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-900">ظاهر</span>;
}

function Tags({ p }: { p: Project }) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <span className="bg-secondary rounded-full px-2 py-0.5 text-xs">{TYPE_LABELS[p.type]}</span>
            {p.study && <span className="bg-brand-soft text-brand-ink rounded-full px-2 py-0.5 text-xs font-medium">دراسة حالة</span>}
            {p.nda && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                    <Lock className="size-3" /> NDA
                </span>
            )}
        </div>
    );
}

function RowMenu({ p, siteUrl, onDelete }: { p: Project; siteUrl: string; onDelete: (p: Project) => void }) {
    return (
        <DropdownMenu dir="rtl">
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`خيارات ${p.title}`}>
                    <MoreVertical />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                    <Link to={`/projects/${p.slug}`}>
                        <Pencil /> تعديل
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link to={`/projects/new?from=${p.slug}`}>
                        <Copy /> نسخ المشروع
                    </Link>
                </DropdownMenuItem>
                {!p.hidden && !p.nda && (
                    <DropdownMenuItem asChild>
                        <a href={siteLink(siteUrl, p.slug)} target="_blank" rel="noreferrer">
                            <ExternalLink /> عرض في الموقع
                        </a>
                    </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => onDelete(p)}>
                    <Trash2 /> حذف
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function useSortableItem(id: string, disabled: boolean) {
    const s = useSortable({ id, disabled });
    return { ...s, style: { transform: CSS.Translate.toString(s.transform), transition: s.transition } };
}

function DragHandle({ title, disabled, ...props }: { title: string; disabled: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            {...props}
            disabled={disabled}
            aria-label={`اسحب لترتيب ${title}`}
            className="text-muted-foreground flex size-8 cursor-grab items-center justify-center rounded disabled:cursor-not-allowed disabled:opacity-30"
        >
            <GripVertical className="size-4" />
        </button>
    );
}

function SortableRow({ p, sortable, children }: { p: Project; sortable: boolean; children: React.ReactNode }) {
    const { attributes, listeners, setNodeRef, style, isDragging } = useSortableItem(p.slug, !sortable);
    return (
        <TableRow ref={setNodeRef} style={style} className={cn(isDragging && 'bg-muted relative z-10 shadow', p.hidden && 'opacity-60')}>
            <TableCell className="w-10 pe-0">
                <DragHandle title={p.title} disabled={!sortable} {...attributes} {...listeners} />
            </TableCell>
            {children}
        </TableRow>
    );
}

function SortableCard({ p, sortable, children }: { p: Project; sortable: boolean; children: React.ReactNode }) {
    const { attributes, listeners, setNodeRef, style, isDragging } = useSortableItem(p.slug, !sortable);
    return (
        <div ref={setNodeRef} style={style} className={cn('group bg-card relative flex flex-col overflow-hidden rounded-xl border', isDragging && 'z-10 shadow-lg')}>
            {sortable && (
                <button
                    type="button"
                    {...attributes}
                    {...listeners}
                    aria-label={`اسحب لترتيب ${p.title}`}
                    className="bg-background/90 absolute start-2 top-2 z-10 flex size-8 cursor-grab items-center justify-center rounded-md border opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                >
                    <GripVertical className="size-4" />
                </button>
            )}
            {children}
        </div>
    );
}

/** The ops that turn `original` into `working`. */
function diff(original: Project[], working: Project[]): SaveOp[] {
    const ops: SaveOp[] = [];
    const kept = new Set(working.map((p) => p.slug));
    for (const p of original) if (!kept.has(p.slug)) ops.push({ op: 'delete', slug: p.slug });
    const before = new Map(original.map((p) => [p.slug, p]));
    for (const p of working) {
        const o = before.get(p.slug);
        if (o && (!!o.hidden !== !!p.hidden || !!o.featured !== !!p.featured)) ops.push({ op: 'patch', slug: p.slug, fields: { hidden: !!p.hidden, featured: !!p.featured } });
    }
    const a = original.filter((p) => kept.has(p.slug)).map((p) => p.slug);
    const b = working.map((p) => p.slug);
    if (a.join() !== b.join()) ops.push({ op: 'order', slugs: b });
    return ops;
}

export default function ProjectsIndex() {
    const { data, save } = useData();
    const navigate = useNavigate();
    const projects = data?.projects ?? [];
    const [savedView, setViewState] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === 'cards' ? 'cards' : 'table'));
    // Phones always get cards: the table needs sideways scrolling to reach its switches and menus.
    const isMobile = useIsMobile();
    const view: View = isMobile ? 'cards' : savedView;
    const [order, setOrder] = useState(projects);
    const [q, setQ] = useState('');
    const [status, setStatus] = useState<Status>('all');
    const [type, setType] = useState<ProjectType | 'all'>('all');
    const [deleting, setDeleting] = useState<Project | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => setOrder(projects), [projects]);
    const ops = useMemo(() => diff(projects, order), [projects, order]);
    const dirty = ops.length > 0;

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    const setView = (v: View) => {
        setViewState(v);
        localStorage.setItem(VIEW_KEY, v);
    };

    const filtering = q.trim() !== '' || status !== 'all' || type !== 'all';
    const visible = useMemo(
        () =>
            order.filter((p) => {
                if (q.trim() && !`${p.title} ${p.slug}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
                if (status === 'visible' && p.hidden) return false;
                if (status === 'hidden' && !p.hidden) return false;
                if (type !== 'all' && p.type !== type) return false;
                return true;
            }),
        [order, q, status, type],
    );

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        setOrder((o) =>
            arrayMove(
                o,
                o.findIndex((p) => p.slug === active.id),
                o.findIndex((p) => p.slug === over.id),
            ),
        );
    };
    const setFlag = (slug: string, k: 'hidden' | 'featured', v: boolean) => setOrder((o) => o.map((p) => (p.slug === slug ? { ...p, [k]: v } : p)));

    const publish = async () => {
        setSaving(true);
        try {
            const res = await save({ ops, uploads: [], message: 'تحديث قائمة المشاريع (ترتيب/إظهار/حذف)' });
            toast.success('تم النشر', { description: res.commitUrl ? 'الموقع بيتحدّث خلال دقيقة أو دقيقتين.' : 'انحفظ بمجلد portfolio على جهازك.' });
        } catch (e) {
            toast.error((e as Error).message);
        } finally {
            setSaving(false);
        }
    };

    if (!data) return null;
    const sortable = !filtering;

    return (
        <div className="max-w-page mx-auto flex w-full flex-col gap-5 p-4 pb-28 md:p-8 md:pb-28">
            <PageHeader
                title="المشاريع"
                description={filtering ? 'الترتيب بالسحب متاح لما تلغي البحث والفلاتر.' : 'اسحب المشاريع لتغيير ترتيب ظهورها بالموقع.'}
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <a href={siteLink(data.siteUrl)} target="_blank" rel="noreferrer">
                                صفحة الأعمال <ExternalLink />
                            </a>
                        </Button>
                        <Button onClick={() => navigate('/projects/new')}>
                            <Plus /> مشروع جديد
                        </Button>
                    </>
                }
            />

            <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-56 flex-1 sm:max-w-80">
                    <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
                    <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم المشروع…" className="ps-9" />
                </div>
                <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ProjectType | 'all')}
                    className="border-input bg-card h-10 rounded-md border px-3 text-sm"
                    aria-label="النوع"
                >
                    <option value="all">كل الأنواع</option>
                    {Object.entries(TYPE_LABELS).map(([v, l]) => (
                        <option key={v} value={v}>
                            {l}
                        </option>
                    ))}
                </select>
                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Status)}
                    className="border-input bg-card h-10 rounded-md border px-3 text-sm"
                    aria-label="الحالة"
                >
                    <option value="all">كل الحالات</option>
                    <option value="visible">ظاهر</option>
                    <option value="hidden">مخفي</option>
                </select>
                <div className="bg-muted ms-auto hidden gap-1 rounded-lg p-1 sm:inline-flex">
                    {(
                        [
                            ['table', Rows3, 'جدول'],
                            ['cards', LayoutGrid, 'بطاقات'],
                        ] as const
                    ).map(([v, Icon, label]) => (
                        <button
                            key={v}
                            type="button"
                            aria-label={label}
                            title={label}
                            aria-pressed={view === v}
                            onClick={() => setView(v)}
                            className={cn('flex size-8 items-center justify-center rounded-md', view === v ? 'bg-background shadow-xs' : 'text-muted-foreground')}
                        >
                            <Icon className="size-4" />
                        </button>
                    ))}
                </div>
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={visible.map((p) => p.slug)} strategy={view === 'table' ? verticalListSortingStrategy : rectSortingStrategy}>
                    {visible.length === 0 ? (
                        <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center">ما في مشاريع مطابقة.</div>
                    ) : view === 'table' ? (
                        <div className="bg-card overflow-hidden rounded-xl border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-10" />
                                        <TableHead>المشروع</TableHead>
                                        <TableHead>السنة</TableHead>
                                        <TableHead>الحالة</TableHead>
                                        <TableHead className="text-center">مميّز</TableHead>
                                        <TableHead className="text-center">ظاهر</TableHead>
                                        <TableHead className="w-12" />
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {visible.map((p) => (
                                        <SortableRow key={p.slug} p={p} sortable={sortable}>
                                            <TableCell>
                                                <Link to={`/projects/${p.slug}`} className="flex items-center gap-3">
                                                    <Thumb path={p.images.thumb || p.images.cover} className="h-12 w-20 shrink-0 rounded-md" />
                                                    <div className="min-w-0">
                                                        <div className="truncate font-semibold hover:underline">{p.title}</div>
                                                        <div className="mt-1">
                                                            <Tags p={p} />
                                                        </div>
                                                    </div>
                                                </Link>
                                            </TableCell>
                                            <TableCell className="tabular-nums">{p.year}</TableCell>
                                            <TableCell>
                                                <StatusBadge p={p} />
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => setFlag(p.slug, 'featured', !p.featured)}
                                                    aria-label={p.featured ? `إلغاء تمييز ${p.title}` : `تمييز ${p.title}`}
                                                    aria-pressed={!!p.featured}
                                                    className="inline-flex size-8 items-center justify-center"
                                                >
                                                    <Star className={cn('size-4', p.featured ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground')} />
                                                </button>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Switch
                                                    checked={!p.hidden}
                                                    onCheckedChange={(v) => setFlag(p.slug, 'hidden', !v)}
                                                    aria-label={p.hidden ? `إظهار ${p.title}` : `إخفاء ${p.title}`}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <RowMenu p={p} siteUrl={data.siteUrl} onDelete={setDeleting} />
                                            </TableCell>
                                        </SortableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                            {visible.map((p) => (
                                <SortableCard key={p.slug} p={p} sortable={sortable}>
                                    <Link to={`/projects/${p.slug}`} className={cn(p.hidden && 'opacity-60')}>
                                        <Thumb path={p.images.thumb || p.images.cover} className="aspect-video w-full" />
                                    </Link>
                                    <div className="flex flex-1 flex-col gap-2 p-4">
                                        <div className="flex items-start justify-between gap-2">
                                            <Link to={`/projects/${p.slug}`} className="min-w-0">
                                                <div className="truncate font-semibold hover:underline">{p.title}</div>
                                                <div className="text-muted-foreground text-sm tabular-nums">{p.year}</div>
                                            </Link>
                                            <RowMenu p={p} siteUrl={data.siteUrl} onDelete={setDeleting} />
                                        </div>
                                        <Tags p={p} />
                                        <div className="mt-auto flex items-center justify-between border-t pt-3">
                                            <button
                                                type="button"
                                                onClick={() => setFlag(p.slug, 'featured', !p.featured)}
                                                aria-pressed={!!p.featured}
                                                className="text-muted-foreground inline-flex items-center gap-1.5 text-sm"
                                            >
                                                <Star className={cn('size-4', p.featured && 'fill-amber-400 text-amber-400')} /> مميّز
                                            </button>
                                            <label className="inline-flex items-center gap-2 text-sm">
                                                ظاهر
                                                <Switch checked={!p.hidden} onCheckedChange={(v) => setFlag(p.slug, 'hidden', !v)} />
                                            </label>
                                        </div>
                                    </div>
                                </SortableCard>
                            ))}
                        </div>
                    )}
                </SortableContext>
            </DndContext>

            {dirty && (
                <div className="fixed inset-x-0 bottom-4 z-20 flex justify-center px-4 md:ps-64">
                    <div className="bg-card flex w-full max-w-xl items-center gap-3 rounded-xl border p-3 shadow-lg">
                        <span className="flex-1 text-sm font-medium">عندك {ops.length} تعديلات غير منشورة</span>
                        <Button variant="ghost" onClick={() => setOrder(projects)} disabled={saving}>
                            <Undo2 /> تراجع
                        </Button>
                        <Button onClick={publish} disabled={saving}>
                            {saving && <Loader2 className="animate-spin" />} نشر
                        </Button>
                    </div>
                </div>
            )}

            <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>حذف «{deleting?.title}»؟</AlertDialogTitle>
                        <AlertDialogDescription>
                            المشروع بينشال من الموقع لما تضغط «نشر». إذا بدك ترجعه لاحقًا، الأفضل تخفيه بدل ما تحذفه. صوره بتضل بالريبو.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                const slug = deleting?.slug;
                                setOrder((o) => o.filter((p) => p.slug !== slug));
                                setDeleting(null);
                            }}
                        >
                            حذف
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
