/**
 * Session = signed httpOnly cookie "<expiryMs>.<hmac>". The signing key comes
 * from ADMIN_PASSWORD, so changing the password signs every session out.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from './env.js';

export const SESSION_COOKIE = 'admin_session';
const SESSION_DAYS = 14;

const sha = (v: string) => createHash('sha256').update(v).digest();
const key = () => sha(`portfolio-admin:${env.adminPassword()}`);

export function checkPassword(input: string): boolean {
    const pw = env.adminPassword();
    if (!pw) return false;
    return timingSafeEqual(sha(input), sha(pw));
}

function sign(exp: number): string {
    return `${exp}.${createHmac('sha256', key()).update(String(exp)).digest('hex')}`;
}

function verify(token: string | undefined): boolean {
    if (!token || !env.adminPassword()) return false;
    const [expRaw = '', sig = ''] = token.split('.');
    const exp = Number(expRaw);
    if (!Number.isFinite(exp) || exp <= Date.now()) return false;
    const expected = sign(exp).split('.')[1]!;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(req: Request, name: string): string | undefined {
    const header = req.headers.get('cookie') ?? '';
    for (const part of header.split(';')) {
        const [k, ...v] = part.trim().split('=');
        if (k === name) return decodeURIComponent(v.join('='));
    }
    return undefined;
}

export function isAuthed(req: Request): boolean {
    return verify(readCookie(req, SESSION_COOKIE));
}

function cookie(value: string, maxAge: number): string {
    const secure = env.isLocalDev() ? '' : '; Secure';
    return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export function sessionCookie(): string {
    const exp = Date.now() + SESSION_DAYS * 86400_000;
    return cookie(sign(exp), SESSION_DAYS * 86400);
}

export function clearedCookie(): string {
    return cookie('', 0);
}
