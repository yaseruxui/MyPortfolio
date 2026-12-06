import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
            if (error) throw new Error(error.message === 'Invalid login credentials' ? 'الإيميل أو كلمة السر غلط.' : error.message);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="bg-muted/40 flex min-h-svh items-center justify-center p-4">
            <form onSubmit={submit} className="bg-card flex w-full max-w-sm flex-col gap-5 rounded-xl border p-6 shadow-sm">
                <div className="flex flex-col items-center gap-3 text-center">
                    <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-xl text-xl font-bold">ي</div>
                    <div>
                        <h1 className="text-xl font-bold">لوحة البورتفوليو</h1>
                        <p className="text-muted-foreground mt-1 text-sm">سجّل دخولك لإدارة المشاريع</p>
                    </div>
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="email">الإيميل</Label>
                    <Input id="email" type="email" dir="ltr" autoFocus autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="flex flex-col gap-2">
                    <Label htmlFor="password">كلمة السر</Label>
                    <Input id="password" type="password" dir="ltr" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                    {error && <p className="text-destructive text-sm">{error}</p>}
                </div>
                <Button type="submit" disabled={busy || !password || !email}>
                    {busy && <Loader2 className="animate-spin" />} دخول
                </Button>
            </form>
        </div>
    );
}
