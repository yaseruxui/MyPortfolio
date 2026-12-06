import { useEffect, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';
const KEY = 'admin.appearance';

function apply(a: Appearance) {
    const dark = a === 'dark' || (a === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
}

export function useAppearance() {
    const [appearance, setState] = useState<Appearance>(() => (localStorage.getItem(KEY) as Appearance) || 'system');
    useEffect(() => {
        apply(appearance);
        localStorage.setItem(KEY, appearance);
        if (appearance !== 'system') return;
        const mq = matchMedia('(prefers-color-scheme: dark)');
        const on = () => apply('system');
        mq.addEventListener('change', on);
        return () => mq.removeEventListener('change', on);
    }, [appearance]);
    return [appearance, setState] as const;
}
