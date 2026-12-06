import { GalleryField, ImageField, type Uploader } from '@/components/image-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { siteLink, TYPE_LABELS, useData } from '@/lib/data';
import { uploadImage } from '@/lib/images';
import { cn } from '@/lib/utils';
import { ArrowRight, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
    LINK_KEYS,
    SLUG_RE,
    type CaseStudyContent,
    type Locale,
    type Project,
    type ProjectLink,
    type ProjectSummary,
    type ProjectType,
    type Upload,
} from '../../shared/content';

type Mode = 'study' | 'summary';

/** Everything the form edits; keeps both content kinds so switching mode loses nothing. */
interface Form {
    slug: string;
    title: string;
    type: ProjectType;
    year: string;
    featured: boolean;
    nda: boolean;
    hidden: boolean;
    images: Required<Pick<Project['images'], 'cover'>> & { thumb: string; card: string; cardPosition: string; gallery: string[] };
    mode: Mode;
    study: Record<Locale, CaseStudyContent>;
    summary: Record<Locale, Required<ProjectSummary>>;
    links: Partial<Record<ProjectLink, string>>;
}

const emptyStudy = (): CaseStudyContent => ({ tagline: '', role: '', tools: '', team: '', overview: '' });
const emptySummary = (): Required<ProjectSummary> => ({ category: '', summary: '' });

function toForm(p?: Project): Form {
    return {
        slug: p?.slug ?? '',
        title: p?.title ?? '',
        type: p?.type ?? 'app',
        year: String(p?.year ?? new Date().getFullYear()),
        featured: !!p?.featured,
        nda: !!p?.nda,
        hidden: p ? !!p.hidden : true, // new projects start hidden until you're happy with them
        images: {
            cover: p?.images.cover ?? '',
            thumb: p?.images.thumb ?? '',
            card: p?.images.card ?? '',
            cardPosition: p?.images.cardPosition ?? '',
            gallery: p?.images.gallery ?? [],
        },
        mode: p && !p.study ? 'summary' : 'study',
        study: { ar: { ...emptyStudy(), ...p?.study?.ar }, en: { ...emptyStudy(), ...p?.study?.en } },
        summary: { ar: { ...emptySummary(), ...p?.ar }, en: { ...emptySummary(), ...p?.en } },
        links: { ...p?.links },
    };
}

function toProject(f: Form): Project {
    return {
        slug: f.slug.trim(),
        type: f.type,
        title: f.title.trim(),
        year: Number(f.year),
        featured: f.featured,
        nda: f.nda,
        hidden: f.hidden,
        images: { ...f.images },
        links: f.links,
        ar: f.summary.ar,
        en: f.summary.en,
        ...(f.mode === 'study' ? { study: f.study } : {}),
    };
}

const slugify = (s: string) =>
    s
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

const LINK_LABELS: Record<ProjectLink, string> = {
    website: 'الموقع',
    behance: 'Behance',
    dribbble: 'Dribbble',
    figma: 'Figma',
    appStore: 'App Store',
    googlePlay: 'Google Play',
    github: 'GitHub',
    youtube: 'YouTube',
};

const POSITIONS = [
    ['', 'الوسط (افتراضي)'],
    ['top', 'أعلى'],
    ['bottom', 'أسفل'],
    ['left center', 'يسار'],
    ['right center', 'يمين'],
] as const;

function Card({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
    return (
        <section className={cn('bg-card rounded-xl border', className)}>
            <div className="border-b px-5 py-4">
                <h2 className="font-semibold">{title}</h2>
                {description && <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>}
            </div>
            <div className="flex flex-col gap-4 p-5">{children}</div>
        </section>
    );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
    return (
        <div className="flex flex-col gap-2">
            <Label>{label}</Label>
            {children}
            {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
        </div>
    );
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[] }) {
    return (
        <div className="bg-muted inline-flex gap-1 rounded-lg p-1">
            {options.map(([v, l]) => (
                <button
                    key={v}
                    type="button"
                    aria-pressed={value === v}
                    onClick={() => onChange(v)}
                    className={cn('rounded-md px-3 py-1.5 text-sm font-medium', value === v ? 'bg-background shadow-xs' : 'text-muted-foreground')}
                >
                    {l}
                </button>
            ))}
        </div>
    );
}

export default function ProjectEdit() {
    const { slug: routeSlug } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const { data, save } = useData();
    const isNew = !routeSlug;
    const source = data?.projects.find((p) => p.slug === (routeSlug ?? params.get('from')));
    const draftKey = `admin.draft.${routeSlug ?? 'new'}`;

    const initial = useMemo(() => {
        if (isNew && source) return { ...toForm(source), slug: `${source.slug}-copy`, title: `${source.title} (نسخة)`, hidden: true };
        return toForm(source);
    }, [isNew, source]);

    const [form, setForm] = useState<Form>(initial);
    const [uploads, setUploads] = useState<Upload[]>([]);
    const [lang, setLang] = useState<Locale>('ar');
    const [saving, setSaving] = useState(false);
    const [draft, setDraft] = useState<Form | null>(null);
    const slugTouched = useRef(!isNew);

    useEffect(() => {
        setForm(initial);
        try {
            const raw = localStorage.getItem(draftKey);
            const d = raw ? (JSON.parse(raw) as Form) : null;
            setDraft(d && JSON.stringify(d) !== JSON.stringify(initial) ? d : null);
        } catch {
            setDraft(null);
        }
    }, [initial, draftKey]);

    const dirty = JSON.stringify(form) !== JSON.stringify(initial);

    // Autosave a local draft (this browser only) so a closed tab loses nothing.
    useEffect(() => {
        if (!dirty) return;
        const t = setTimeout(() => localStorage.setItem(draftKey, JSON.stringify(form)), 600);
        return () => clearTimeout(t);
    }, [form, dirty, draftKey]);

    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    if (!data) return null;
    if (routeSlug && !source)
        return (
            <div className="p-8">
                <p className="text-muted-foreground">المشروع مش موجود.</p>
                <Link to="/projects" className="mt-4 inline-block underline">
                    رجوع للمشاريع
                </Link>
            </div>
        );

    const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
    const setImg = <K extends keyof Form['images']>(k: K, v: Form['images'][K]) => setForm((f) => ({ ...f, images: { ...f.images, [k]: v } }));
    const setStudy = (k: keyof CaseStudyContent, v: string) => setForm((f) => ({ ...f, study: { ...f.study, [lang]: { ...f.study[lang], [k]: v } } }));
    const setSummary = (k: keyof ProjectSummary, v: string) => setForm((f) => ({ ...f, summary: { ...f.summary, [lang]: { ...f.summary[lang], [k]: v } } }));

    const upload: Uploader = async (files) => {
        if (!SLUG_RE.test(form.slug)) {
            toast.error('اكتب رابط المشروع (slug) بالإنجليزي قبل رفع الصور.');
            return [];
        }
        const done: Upload[] = [];
        for (const file of files) {
            try {
                done.push(await uploadImage(file, form.slug));
            } catch (e) {
                toast.error(`${file.name}: ${(e as Error).message}`);
            }
        }
        setUploads((u) => [...u, ...done]);
        return done.map((u) => u.path);
    };

    const publish = async () => {
        setSaving(true);
        try {
            const project = toProject(form);
            // Only commit uploads the project still uses.
            const used = new Set([project.images.cover, project.images.thumb, project.images.card, ...(project.images.gallery ?? [])]);
            const res = await save({
                ops: [{ op: 'upsert', originalSlug: isNew ? null : routeSlug!, project }],
                uploads: uploads.filter((u) => used.has(u.path)),
                message: `${isNew ? 'إضافة' : 'تعديل'} مشروع ${project.title}`,
            });
            localStorage.removeItem(draftKey);
            setUploads([]);
            toast.success('تم النشر', { description: res.commitUrl ? 'الموقع بيتحدّث خلال دقيقة أو دقيقتين.' : 'انحفظ بمجلد portfolio على جهازك.' });
            if (isNew || project.slug !== routeSlug) navigate(`/projects/${project.slug}`, { replace: true });
        } catch (e) {
            toast.error((e as Error).message);
        } finally {
            setSaving(false);
        }
    };

    const ltr = lang === 'en' ? 'ltr' : 'rtl';
    const study = form.study[lang];
    const summary = form.summary[lang];

    return (
        <div className="max-w-page mx-auto flex w-full flex-col gap-5 p-4 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <Button variant="ghost" size="icon" asChild>
                        <Link to="/projects" aria-label="رجوع للمشاريع">
                            <ArrowRight />
                        </Link>
                    </Button>
                    <div className="min-w-0">
                        <h1 className="truncate text-2xl font-bold">{form.title || (isNew ? 'مشروع جديد' : routeSlug)}</h1>
                        <p className="text-muted-foreground text-sm">{dirty ? 'تعديلات غير منشورة' : isNew ? 'مسودة جديدة' : 'كل التعديلات منشورة'}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {!isNew && !source?.hidden && !source?.nda && (
                        <Button variant="outline" asChild>
                            <a href={siteLink(data.siteUrl, routeSlug)} target="_blank" rel="noreferrer">
                                عرض في الموقع <ExternalLink />
                            </a>
                        </Button>
                    )}
                    <Button onClick={publish} disabled={saving || (!dirty && !isNew)}>
                        {saving && <Loader2 className="animate-spin" />} نشر
                    </Button>
                </div>
            </div>

            {draft && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    <RotateCcw className="size-4" />
                    <span className="flex-1">في مسودة محفوظة على هالمتصفح لهالمشروع ما انحفظت بالموقع.</span>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                            setForm(draft);
                            setDraft(null);
                        }}
                    >
                        استرجاع المسودة
                    </Button>
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                            localStorage.removeItem(draftKey);
                            setDraft(null);
                        }}
                    >
                        تجاهل
                    </Button>
                </div>
            )}

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="flex flex-col gap-5">
                    <Card title="المعلومات الأساسية">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="اسم المشروع">
                                <Input
                                    value={form.title}
                                    onChange={(e) => {
                                        const title = e.target.value;
                                        setForm((f) => ({ ...f, title, slug: slugTouched.current ? f.slug : slugify(title) }));
                                    }}
                                />
                            </Field>
                            <Field label="الرابط (slug)" hint={`بيظهر هيك: /work/${form.slug || '…'}`}>
                                <Input
                                    dir="ltr"
                                    value={form.slug}
                                    aria-invalid={!!form.slug && !SLUG_RE.test(form.slug)}
                                    onChange={(e) => {
                                        slugTouched.current = true;
                                        set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                                    }}
                                />
                            </Field>
                            <Field label="النوع">
                                <select
                                    value={form.type}
                                    onChange={(e) => set('type', e.target.value as ProjectType)}
                                    className="border-input bg-card h-10 rounded-md border px-3 text-sm"
                                >
                                    {Object.entries(TYPE_LABELS).map(([v, l]) => (
                                        <option key={v} value={v}>
                                            {l}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="السنة">
                                <Input type="number" dir="ltr" value={form.year} onChange={(e) => set('year', e.target.value)} />
                            </Field>
                        </div>
                    </Card>

                    <Card title="المحتوى" description="التصنيف بيظهر بالشبكة، ودراسة الحالة بتطلع بصفحة المشروع.">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <Segmented
                                value={form.mode}
                                onChange={(v) => set('mode', v)}
                                options={[
                                    ['study', 'دراسة حالة كاملة'],
                                    ['summary', 'بدون دراسة حالة'],
                                ]}
                            />
                            <Segmented
                                value={lang}
                                onChange={setLang}
                                options={[
                                    ['ar', 'العربية'],
                                    ['en', 'English'],
                                ]}
                            />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label={lang === 'ar' ? 'التصنيف' : 'Category'} hint={lang === 'ar' ? 'بيظهر على بطاقة المشروع بالشبكة.' : undefined}>
                                <Input
                                    dir={ltr}
                                    value={summary.category}
                                    onChange={(e) => setSummary('category', e.target.value)}
                                    placeholder={lang === 'ar' ? 'تطبيق موبايل · عقارات' : 'Mobile app · Real estate'}
                                />
                            </Field>
                            <Field
                                label={lang === 'ar' ? 'ملخص قصير' : 'Short summary'}
                                hint={form.mode === 'study' && lang === 'ar' ? 'اختياري: إذا فاضي بتنعرض الجملة التعريفية.' : undefined}
                            >
                                <Input dir={ltr} value={summary.summary} onChange={(e) => setSummary('summary', e.target.value)} />
                            </Field>
                        </div>
                        {form.mode === 'study' && (
                            <>
                                <Field label={lang === 'ar' ? 'الجملة التعريفية' : 'Tagline'}>
                                    <Textarea dir={ltr} rows={2} value={study.tagline} onChange={(e) => setStudy('tagline', e.target.value)} />
                                </Field>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Field label={lang === 'ar' ? 'دوري' : 'Role'}>
                                        <Input dir={ltr} value={study.role} onChange={(e) => setStudy('role', e.target.value)} />
                                    </Field>
                                    <Field label={lang === 'ar' ? 'الأدوات' : 'Tools'}>
                                        <Input dir={ltr} value={study.tools} onChange={(e) => setStudy('tools', e.target.value)} placeholder="Figma · Adobe XD" />
                                    </Field>
                                    <Field label={lang === 'ar' ? 'الفريق' : 'Team'}>
                                        <Input dir={ltr} value={study.team} onChange={(e) => setStudy('team', e.target.value)} />
                                    </Field>
                                </div>
                                <Field label={lang === 'ar' ? 'نظرة عامة' : 'Overview'}>
                                    <Textarea dir={ltr} rows={7} value={study.overview} onChange={(e) => setStudy('overview', e.target.value)} />
                                </Field>
                            </>
                        )}
                    </Card>

                    <Card title="الصور" description="الصور بتتحوّل لـ WebP تلقائيًا قبل الرفع.">
                        <div className="grid gap-5 md:grid-cols-3">
                            <ImageField label="الغلاف" required value={form.images.cover} onChange={(v) => setImg('cover', v)} upload={upload} />
                            <ImageField
                                label="غلاف الشبكة"
                                hint="اختياري"
                                value={form.images.thumb}
                                onChange={(v) => setImg('thumb', v)}
                                upload={upload}
                            />
                            <ImageField
                                label="صورة البطاقة"
                                hint="اختياري"
                                value={form.images.card}
                                onChange={(v) => setImg('card', v)}
                                upload={upload}
                            />
                        </div>
                        <Field label="موضع صورة البطاقة">
                            <select
                                value={form.images.cardPosition}
                                onChange={(e) => setImg('cardPosition', e.target.value)}
                                className="border-input bg-card h-10 max-w-60 rounded-md border px-3 text-sm"
                            >
                                {POSITIONS.map(([v, l]) => (
                                    <option key={v} value={v}>
                                        {l}
                                    </option>
                                ))}
                                {!POSITIONS.some(([v]) => v === form.images.cardPosition) && <option value={form.images.cardPosition}>{form.images.cardPosition}</option>}
                            </select>
                        </Field>
                        <div className="flex flex-col gap-2">
                            <Label>معرض دراسة الحالة</Label>
                            <p className="text-muted-foreground -mt-1 text-xs">اسحب الصور لترتيبها، أو اسحب ملفات من جهازك لهون.</p>
                            <GalleryField value={form.images.gallery} onChange={(v) => setImg('gallery', v)} upload={upload} />
                        </div>
                    </Card>
                </div>

                <div className="flex flex-col gap-5 lg:sticky lg:top-6">
                    <Card title="الظهور">
                        <label className="flex items-center justify-between gap-3">
                            <span>
                                <span className="block text-sm font-medium">ظاهر بالموقع</span>
                                <span className="text-muted-foreground text-xs">المخفي بيضل محفوظ هون بس.</span>
                            </span>
                            <Switch checked={!form.hidden} onCheckedChange={(v) => set('hidden', !v)} />
                        </label>
                        <label className="flex items-center justify-between gap-3">
                            <span>
                                <span className="block text-sm font-medium">مشروع مميّز</span>
                                <span className="text-muted-foreground text-xs">بياخد شارة «مميّز» بالشبكة.</span>
                            </span>
                            <Switch checked={form.featured} onCheckedChange={(v) => set('featured', v)} />
                        </label>
                        <label className="flex items-center justify-between gap-3">
                            <span>
                                <span className="block text-sm font-medium">تحت NDA</span>
                                <span className="text-muted-foreground text-xs">الغلاف بيتخبّى ورا كلمة سر وما إله صفحة.</span>
                            </span>
                            <Switch checked={form.nda} onCheckedChange={(v) => set('nda', v)} />
                        </label>
                    </Card>

                    <Card title="الروابط" description="بتطلع كأيقونات بصفحة المشروع.">
                        {LINK_KEYS.map((k) => (
                            <Field key={k} label={LINK_LABELS[k]}>
                                <Input
                                    dir="ltr"
                                    type="url"
                                    placeholder="https://"
                                    value={form.links[k] ?? ''}
                                    onChange={(e) => set('links', { ...form.links, [k]: e.target.value })}
                                />
                            </Field>
                        ))}
                    </Card>
                </div>
            </div>
        </div>
    );
}
