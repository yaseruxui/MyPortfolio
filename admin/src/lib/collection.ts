import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

/** A row of a simple ordered list table (clients, testimonials): same shape as `projects`, keyed by uuid. */
export interface Item<T> {
    id: string;
    position: number;
    hidden: boolean;
    data: T;
}

/**
 * Loads one list table and writes changes straight to Supabase. The site reads
 * these tables on every request, so a save shows on the next page load.
 */
export function useCollection<T>(table: 'clients' | 'testimonials') {
    const [items, setItems] = useState<Item<T>[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const reload = useCallback(async () => {
        const { data, error } = await supabase.from(table).select('id, position, hidden, data').order('position').order('created_at');
        if (error) return setError(error.message);
        setItems(data as Item<T>[]);
        setError(null);
    }, [table]);

    useEffect(() => {
        void reload();
    }, [reload]);

    const check = <R,>(res: { error: { message: string } | null; data?: R }) => {
        if (res.error) throw new Error(res.error.message);
        return res.data as R;
    };

    /** Insert (no id) or update an item; new items go to the end. */
    const save = async (item: { id?: string; data: T; hidden?: boolean }) => {
        if (item.id) {
            check(await supabase.from(table).update({ data: item.data, hidden: !!item.hidden }).eq('id', item.id));
        } else {
            const last = items?.reduce((m, i) => Math.max(m, i.position), 0) ?? 0;
            check(await supabase.from(table).insert({ data: item.data, hidden: !!item.hidden, position: last + 10 }));
        }
        await reload();
    };

    const setHidden = async (id: string, hidden: boolean) => {
        setItems((l) => l?.map((i) => (i.id === id ? { ...i, hidden } : i)) ?? l);
        check(await supabase.from(table).update({ hidden }).eq('id', id));
    };

    const remove = async (id: string) => {
        check(await supabase.from(table).delete().eq('id', id));
        await reload();
    };

    /** Saves a new order (ids in display order); updates only rows whose position changed. */
    const reorder = async (ids: string[]) => {
        const prev = new Map(items?.map((i) => [i.id, i.position]));
        setItems((l) => (l ? ids.map((id, n) => ({ ...l.find((i) => i.id === id)!, position: (n + 1) * 10 })) : l));
        const changed = ids.map((id, n) => ({ id, position: (n + 1) * 10 })).filter((r) => prev.get(r.id) !== r.position);
        await Promise.all(changed.map(async (r) => check(await supabase.from(table).update({ position: r.position }).eq('id', r.id))));
    };

    return { items, error, reload, save, setHidden, remove, reorder };
}
