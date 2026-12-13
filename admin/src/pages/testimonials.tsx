import { CollectionPage, type CollectionConfig } from '@/components/collection-page';
import { Field } from '@/components/form-field';
import { ImageField, Thumb } from '@/components/image-field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { uploadImage } from '@/lib/images';
import { Quote } from 'lucide-react';
import type { TestimonialData } from '../../shared/extras';

const upload = (files: File[]) => Promise.all(files.map((f) => uploadImage(f, '', 'testimonials')));

const cfg: CollectionConfig<TestimonialData> = {
    table: 'testimonials',
    title: 'آراء العملاء',
    description: 'الكروت اللي بقسم «قالوا عنّي» بالصفحة الرئيسية. الكرت الثاني بيطلع مميّز بالنص.',
    addLabel: 'إضافة رأي',
    emptyText: 'لسا ما في آراء. لما يوصلك تقييم حلو من عميل (مستقل، واتساب...) ضيفه هون.',
    layout: 'list',
    blank: () => ({ name: '', company: '', role: { ar: '', en: '' }, quote: { ar: '', en: '' }, photo: '', logo: '' }),
    label: (d) => d.name || 'رأي',
    validate: (d) => (!d.name.trim() ? 'اكتب اسم العميل.' : !d.quote.ar.trim() && !d.quote.en.trim() ? 'اكتب كلام العميل.' : null),
    preview: (d) => (
        <div className="flex gap-4">
            {d.photo ? (
                <Thumb path={d.photo} className="size-12 shrink-0 rounded-full" />
            ) : (
                <div className="bg-muted text-muted-foreground flex size-12 shrink-0 items-center justify-center rounded-full">
                    <Quote className="size-5" />
                </div>
            )}
            <div className="min-w-0 flex-1">
                <div className="font-semibold">
                    {d.name}
                    <span className="text-muted-foreground font-normal">
                        {' '}
                        · {[d.role.ar, d.company].filter(Boolean).join('، ')}
                    </span>
                </div>
                <p className="text-muted-foreground mt-1 line-clamp-3 text-sm">{d.quote.ar || d.quote.en}</p>
            </div>
        </div>
    ),
    form: (d, set) => (
        <div className="flex flex-col gap-4">
            <div className="grid gap-4 md:grid-cols-2">
                <Field label="اسم العميل">
                    <Input value={d.name} onChange={(e) => set({ ...d, name: e.target.value })} />
                </Field>
                <Field label="الشركة / الجهة">
                    <Input value={d.company} onChange={(e) => set({ ...d, company: e.target.value })} />
                </Field>
                <Field label="المنصب (عربي)">
                    <Input value={d.role.ar} onChange={(e) => set({ ...d, role: { ...d.role, ar: e.target.value } })} placeholder="مثلًا: المؤسس" />
                </Field>
                <Field label="المنصب (إنجليزي)">
                    <Input dir="ltr" value={d.role.en} onChange={(e) => set({ ...d, role: { ...d.role, en: e.target.value } })} placeholder="e.g. Founder" />
                </Field>
                <Field label="الرأي (عربي)">
                    <Textarea rows={4} value={d.quote.ar} onChange={(e) => set({ ...d, quote: { ...d.quote, ar: e.target.value } })} />
                </Field>
                <Field label="الرأي (إنجليزي)" hint="إذا تركته فاضي، بيظهر النص العربي بالنسخة الإنجليزية.">
                    <Textarea dir="ltr" rows={4} value={d.quote.en} onChange={(e) => set({ ...d, quote: { ...d.quote, en: e.target.value } })} />
                </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:max-w-xl">
                <ImageField label="صورة العميل" hint="اختياري" value={d.photo} onChange={(photo) => set({ ...d, photo })} upload={upload} aspect="aspect-square" />
                <ImageField label="شعار الشركة" hint="اختياري" value={d.logo} onChange={(logo) => set({ ...d, logo })} upload={upload} aspect="aspect-square" />
            </div>
        </div>
    ),
};

export default function Testimonials() {
    return <CollectionPage cfg={cfg} />;
}
