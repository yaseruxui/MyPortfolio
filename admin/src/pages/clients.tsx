import { CollectionPage, type CollectionConfig } from '@/components/collection-page';
import { Field } from '@/components/form-field';
import { ImageField, Thumb } from '@/components/image-field';
import { Input } from '@/components/ui/input';
import { uploadImage } from '@/lib/images';
import type { ClientData } from '../../shared/extras';

const upload = (files: File[]) => Promise.all(files.map((f) => uploadImage(f, '', 'clients')));

const cfg: CollectionConfig<ClientData> = {
    table: 'clients',
    title: 'شعارات العملاء',
    description: 'الشعارات اللي بتتحرك بشريط «شركاء النجاح» بالصفحة الرئيسية. اسحبها لترتيبها.',
    addLabel: 'إضافة شعار',
    emptyText: 'لسا ما في شعارات. اضغط «إضافة شعار» وارفع أول واحد.',
    layout: 'grid',
    blank: () => ({ name: { ar: '', en: '' }, logo: '' }),
    label: (d) => d.name.ar || d.name.en || 'شعار',
    validate: (d) => (!d.logo ? 'ارفع الشعار أول.' : !d.name.ar.trim() && !d.name.en.trim() ? 'اكتب اسم العميل.' : null),
    preview: (d) => (
        <div className="flex items-center gap-3">
            <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-lg border bg-white p-2">
                <Thumb path={d.logo} className="max-h-full max-w-full bg-transparent object-contain" />
            </div>
            <div className="min-w-0">
                <div className="truncate font-semibold">{d.name.ar || d.name.en}</div>
                <div className="text-muted-foreground truncate text-sm" dir="ltr">
                    {d.name.en}
                </div>
            </div>
        </div>
    ),
    form: (d, set) => (
        <div className="grid gap-4 md:grid-cols-[minmax(0,280px)_1fr]">
            <ImageField
                label="الشعار"
                hint="PNG أو SVG بخلفية شفافة"
                value={d.logo}
                onChange={(logo) => set({ ...d, logo })}
                upload={upload}
                aspect="aspect-[16/9]"
                required
            />
            <div className="flex flex-col gap-4">
                <Field label="اسم العميل (عربي)">
                    <Input value={d.name.ar} onChange={(e) => set({ ...d, name: { ...d.name, ar: e.target.value } })} placeholder="مثلًا: لمسة حبر" />
                </Field>
                <Field label="اسم العميل (إنجليزي)">
                    <Input dir="ltr" value={d.name.en} onChange={(e) => set({ ...d, name: { ...d.name, en: e.target.value } })} placeholder="e.g. Lamset Hebr" />
                </Field>
                <p className="text-muted-foreground text-xs">بالموقع الشعار بيظهر أبيض باهت، وبيرجع لألوانه الأصلية على خلفية فاتحة لما الزائر يمرّر الماوس عليه.</p>
            </div>
        </div>
    ),
};

export default function Clients() {
    return <CollectionPage cfg={cfg} />;
}
