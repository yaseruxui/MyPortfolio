import { checkPassword, clearedCookie, isAuthed, sessionCookie } from '../server/auth.js';
import { env } from '../server/env.js';
import { fail, json, route } from '../server/http.js';

/** GET: am I signed in? */
function GET(req: Request) {
    return json({ authed: isAuthed(req), configured: Boolean(env.adminPassword()) });
}

/** POST { password }: sign in. */
async function POST(req: Request) {
    if (req.headers.get('x-admin') !== '1') return fail('طلب غير صالح.', 403);
    if (!env.adminPassword()) return fail('ما في كلمة سر للوحة بعد: ضيف ADMIN_PASSWORD في إعدادات فيرسل.', 503);
    const { password } = (await req.json().catch(() => ({}))) as { password?: string };
    if (typeof password !== 'string' || !checkPassword(password)) {
        await new Promise((r) => setTimeout(r, 600)); // slow down guessing
        return fail('كلمة السر غلط.', 401);
    }
    return json({ authed: true }, 200, { 'set-cookie': sessionCookie() });
}

/** DELETE: sign out. */
function DELETE() {
    return json({ authed: false }, 200, { 'set-cookie': clearedCookie() });
}

export default route({ GET, POST, DELETE });
