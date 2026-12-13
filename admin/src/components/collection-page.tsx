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
import { Switch } from '@/components/ui/switch';
import { type Item, useCollection } from '@/lib/collection';
import { cn } from '@/lib/utils';
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

export interface CollectionConfig<T> {
    table: 'clients' | 'testimonials';
    title: string;
    description: string;
    addLabel: string;
    emptyText: string;
    /** a new, empty item */
    blank: () => T;
    /** short name for dialogs and toasts */
    label: (d: T) => string;
    /** read-only card body */
    preview: (d: T) => ReactNode;
    /** edit form; call set with the whole updated value */
    form: (d: T, set: (d: T) => void) => ReactNode;
    /** error message when the item can't be saved yet */
    validate: (d: T) => string | null;
    /** grid of small cards (logos) or a list of wide ones (quotes) */
    layout: 'grid' | 'list';
}

function Editor<T>({
    cfg,
    initial,
    onSave,
    onCancel,
}: {
    cfg: CollectionConfig<T>;
    initial: T;
    onSave: (d: T) => Promise<void>;
    onCancel: () => void;
}) {
    const [d, setD] = useState<T>(initial);
    const [busy, setBusy] = useState(false);
    const submit = async () => {
        const err = cfg.validate(d);
        if (err) return toast.error(err);
        setBusy(true);
        try {
            await onSave(d);
            toast.success('تم الحفظ', { description: 'بيظهر بالموقع مع أول تحديث للصفحة.' });
        } catch (e) {
            toast.error((e as Error).message);
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="flex flex-col gap-4">
            {cfg.form(d, setD)}
            <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={onCancel} disabled={busy}>
                    إلغاء
                </Button>
                <Button onClick={() => void submit()} disabled={busy}>
                    {busy && <Loader2 className="animate-spin" />} حفظ
                </Button>
            </div>
        </div>
    );
}

function Row<T>({
    cfg,
    item,
    sortable,
    onEdit,
    onHide,
    onDelete,
}: {
    cfg: CollectionConfig<T>;
    item: Item<T>;
    sortable: boolean;
    onEdit: () => void;
    onHide: (hidden: boolean) => void;
    onDelete: () => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !sortable });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn('bg-card flex flex-col gap-3 rounded-xl border p-4', isDragging && 'relative z-10 shadow-lg', item.hidden && 'opacity-60')}
        >
            <div className={cn('min-w-0 flex-1')}>{cfg.preview(item.data)}</div>
            <div className="flex items-center justify-between gap-2 border-t pt-3">
                <div className="flex items-center gap-1">
                    {sortable && (
                        <button
                            type="button"
                            {...attributes}
                            {...listeners}
                            aria-label={`اسحب لترتيب ${cfg.label(item.data)}`}
                            className="text-muted-foreground hover:bg-muted flex size-8 cursor-grab items-center justify-center rounded-md"
                        >
                            <GripVertical className="size-4" />
                        </button>
                    )}
                    <label className="text-muted-foreground flex items-center gap-2 text-xs">
                        <Switch checked={!item.hidden} onCheckedChange={(v) => onHide(!v)} aria-label="ظاهر بالموقع" />
                        {item.hidden ? 'مخفي' : 'ظاهر'}
                    </label>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`تعديل ${cfg.label(item.data)}`}>
                        <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive" onClick={onDelete} aria-label={`حذف ${cfg.label(item.data)}`}>
                        <Trash2 />
                    </Button>
                </div>
            </div>
        </div>
    );
}

/** A page that lists one Supabase list table: add, edit inline, hide, delete, drag to reorder. */
export function CollectionPage<T>({ cfg }: { cfg: CollectionConfig<T> }) {
    const { items, error, reload, save, setHidden, remove, reorder } = useCollection<T>(cfg.table);
    const [editing, setEditing] = useState<string | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Item<T> | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const fail = (e: unknown) => {
        toast.error((e as Error).message);
        void reload();
    };
    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (!items || !over || active.id === over.id) return;
        const ids = items.map((i) => i.id);
        reorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))).catch(fail);
    };

    const grid = cfg.layout === 'grid' ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'flex flex-col gap-3';

    return (
        <div className="max-w-page mx-auto flex w-full flex-col gap-5 p-4 md:p-8">
            <PageHeader
                title={cfg.title}
                description={cfg.description}
                actions={
                    <Button onClick={() => setEditing('new')} disabled={editing === 'new'}>
                        <Plus /> {cfg.addLabel}
                    </Button>
                }
            />

            {editing === 'new' && (
                <div className="bg-card rounded-xl border p-4 md:p-5">
                    <Editor
                        cfg={cfg}
                        initial={cfg.blank()}
                        onCancel={() => setEditing(null)}
                        onSave={async (data) => {
                            await save({ data });
                            setEditing(null);
                        }}
                    />
                </div>
            )}

            {error && !items && (
                <p className="text-destructive text-sm">
                    {error}{' '}
                    <button className="underline" onClick={() => void reload()}>
                        جرّب مرة ثانية
                    </button>
                </p>
            )}
            {!items && !error && <Loader2 className="text-muted-foreground mx-auto size-6 animate-spin" />}
            {items && !items.length && editing !== 'new' && (
                <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">{cfg.emptyText}</div>
            )}

            {items && items.length > 0 && (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                    <SortableContext items={items.map((i) => i.id)} strategy={cfg.layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}>
                        <div className={grid}>
                            {items.map((item) =>
                                editing === item.id ? (
                                    <div key={item.id} className={cn('bg-card rounded-xl border p-4 md:p-5', cfg.layout === 'grid' && 'sm:col-span-2 xl:col-span-3')}>
                                        <Editor
                                            cfg={cfg}
                                            initial={item.data}
                                            onCancel={() => setEditing(null)}
                                            onSave={async (data) => {
                                                await save({ id: item.id, data, hidden: item.hidden });
                                                setEditing(null);
                                            }}
                                        />
                                    </div>
                                ) : (
                                    <Row
                                        key={item.id}
                                        cfg={cfg}
                                        item={item}
                                        sortable={!editing}
                                        onEdit={() => setEditing(item.id)}
                                        onHide={(h) => setHidden(item.id, h).catch(fail)}
                                        onDelete={() => setDeleting(item)}
                                    />
                                ),
                            )}
                        </div>
                    </SortableContext>
                </DndContext>
            )}

            <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>حذف «{deleting && cfg.label(deleting.data)}»؟</AlertDialogTitle>
                        <AlertDialogDescription>بينشال من الموقع على طول. إذا بدك ترجعه لاحقًا، الأفضل تخفيه بدل ما تحذفه.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                const id = deleting!.id;
                                setDeleting(null);
                                remove(id).catch(fail);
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
