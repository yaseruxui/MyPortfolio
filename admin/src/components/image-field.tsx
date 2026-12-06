import { Button } from '@/components/ui/button';
import { imageUrl } from '@/lib/images';
import { cn } from '@/lib/utils';
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ImageOff, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

export type Uploader = (files: File[]) => Promise<string[]>;

export function Thumb({ path, className, position }: { path?: string; className?: string; position?: string }) {
    const [broken, setBroken] = useState(false);
    if (!path || broken)
        return (
            <div className={cn('bg-muted text-muted-foreground flex items-center justify-center', className)}>
                <ImageOff className="size-5" />
            </div>
        );
    return (
        <img
            src={imageUrl(path)}
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
            className={cn('bg-muted object-cover', className)}
            style={position ? { objectPosition: position } : undefined}
        />
    );
}

function usePicker(upload: Uploader, multiple: boolean, onDone: (paths: string[]) => void) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const run = async (files: File[]) => {
        const images = files.filter((f) => f.type.startsWith('image/'));
        if (!images.length) return;
        setBusy(true);
        try {
            onDone(await upload(multiple ? images : images.slice(0, 1)));
        } finally {
            setBusy(false);
        }
    };
    const el = (
        <input
            ref={input}
            type="file"
            accept="image/*"
            multiple={multiple}
            hidden
            onChange={(e) => {
                void run(Array.from(e.target.files ?? []));
                e.target.value = '';
            }}
        />
    );
    return { open: () => input.current?.click(), busy, run, el };
}

/** One image (cover / thumb / card): preview, replace, remove, drop a file on it. */
export function ImageField({
    label,
    hint,
    value,
    onChange,
    upload,
    aspect = 'aspect-video',
    required,
}: {
    label: string;
    hint?: string;
    value?: string;
    onChange: (path: string) => void;
    upload: Uploader;
    aspect?: string;
    required?: boolean;
}) {
    const picker = usePicker(upload, false, (p) => p[0] && onChange(p[0]));
    const [over, setOver] = useState(false);
    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">
                    {label}
                    {required && <span className="text-destructive"> *</span>}
                </span>
                {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
            </div>
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setOver(false);
                    void picker.run(Array.from(e.dataTransfer.files));
                }}
                className={cn('group relative overflow-hidden rounded-lg border', aspect, over && 'ring-ring ring-2')}
            >
                {value ? (
                    <Thumb path={value} className="size-full" />
                ) : (
                    <button
                        type="button"
                        onClick={picker.open}
                        className="text-muted-foreground hover:bg-muted/60 flex size-full flex-col items-center justify-center gap-2 text-sm"
                    >
                        <ImagePlus className="size-6" />
                        اسحب صورة لهون أو اضغط للاختيار
                    </button>
                )}
                {value && (
                    <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                        <Button type="button" size="sm" variant="secondary" onClick={picker.open}>
                            <Upload /> تغيير
                        </Button>
                        <Button type="button" size="sm" variant="secondary" onClick={() => onChange('')} aria-label={`حذف ${label}`}>
                            <Trash2 />
                        </Button>
                    </div>
                )}
                {picker.busy && (
                    <div className="bg-background/70 absolute inset-0 flex items-center justify-center">
                        <Loader2 className="size-6 animate-spin" />
                    </div>
                )}
            </div>
            {value && <code className="text-muted-foreground truncate text-xs" dir="ltr">{value}</code>}
            {picker.el}
        </div>
    );
}

function SortableImage({ path, index, onRemove }: { path: string; index: number; onRemove: () => void }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: path });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('group bg-card relative overflow-hidden rounded-lg border', isDragging && 'z-10 shadow-lg')}
        >
            <Thumb path={path} className="aspect-[4/3] w-full" />
            <span className="bg-background/90 absolute end-2 top-2 rounded px-1.5 text-xs font-semibold">{index + 1}</span>
            <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label={`اسحب لترتيب الصورة ${index + 1}`}
                className="bg-background/90 absolute start-2 top-2 flex size-7 cursor-grab items-center justify-center rounded-md border opacity-0 transition group-hover:opacity-100 focus:opacity-100"
            >
                <GripVertical className="size-4" />
            </button>
            <button
                type="button"
                onClick={onRemove}
                aria-label={`حذف الصورة ${index + 1}`}
                className="bg-background/90 text-destructive absolute start-2 bottom-2 flex size-7 items-center justify-center rounded-md border opacity-0 transition group-hover:opacity-100 focus:opacity-100"
            >
                <Trash2 className="size-4" />
            </button>
        </div>
    );
}

/** The case-study gallery: add many, drag to reorder, remove. */
export function GalleryField({ value, onChange, upload }: { value: string[]; onChange: (v: string[]) => void; upload: Uploader }) {
    const picker = usePicker(upload, true, (p) => onChange([...value, ...p]));
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );
    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        onChange(arrayMove(value, value.indexOf(String(active.id)), value.indexOf(String(over.id))));
    };
    return (
        <div
            className="flex flex-col gap-3"
            onDragOver={(e) => e.dataTransfer.types.includes('Files') && e.preventDefault()}
            onDrop={(e) => {
                if (!e.dataTransfer.files.length) return;
                e.preventDefault();
                void picker.run(Array.from(e.dataTransfer.files));
            }}
        >
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={value} strategy={rectSortingStrategy}>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                        {value.map((p, i) => (
                            <SortableImage key={p} path={p} index={i} onRemove={() => onChange(value.filter((x) => x !== p))} />
                        ))}
                        <button
                            type="button"
                            onClick={picker.open}
                            disabled={picker.busy}
                            className="text-muted-foreground hover:bg-muted/60 flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-sm"
                        >
                            {picker.busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
                            {picker.busy ? 'جاري الرفع…' : 'إضافة صور'}
                        </button>
                    </div>
                </SortableContext>
            </DndContext>
            {picker.el}
        </div>
    );
}
