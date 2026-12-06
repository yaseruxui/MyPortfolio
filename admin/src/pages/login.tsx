import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

export default function Login({ configured, onSignedIn }: { configured: boolean; onSignedIn: () => void }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await api('/api/session', { method: 'POST', json: { password } });
            onSignedIn();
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
                        <p className="text-muted-foreground mt-1 text-sm">ادخل كلمة السر لإدارة المشاريع</p>
                    </div>
                </div>
                {!configured && (
                    <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
                        ما في كلمة سر للوحة بعد. ضيف <code dir="ltr">ADMIN_PASSWORD</code> في إعدادات المشروع على فيرسل.
                    </p>
                )}
                <div className="flex flex-col gap-2">
                    <Label htmlFor="password">كلمة السر</Label>
                    <Input id="password" type="password" autoFocus autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                    {error && <p className="text-destructive text-sm">{error}</p>}
                </div>
                <Button type="submit" disabled={busy || !password}>
                    {busy && <Loader2 className="animate-spin" />} دخول
                </Button>
            </form>
        </div>
    );
}
