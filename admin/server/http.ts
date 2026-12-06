import { isAuthed } from './auth.js';

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
    });
}

export function fail(message: string, status = 400): Response {
    return json({ error: message }, status);
}

export class HttpError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message);
    }
}

/**
 * Wraps a handler: requires a valid session, and on writes the custom header
 * every dashboard request sends (a cross-site form can't set it).
 */
export function guarded(handler: (req: Request) => Promise<Response>) {
    return async (req: Request): Promise<Response> => {
        if (!isAuthed(req)) return fail('سجّل الدخول من جديد.', 401);
        if (req.method !== 'GET' && req.headers.get('x-admin') !== '1') return fail('طلب غير صالح.', 403);
        try {
            return await handler(req);
        } catch (e) {
            if (e instanceof HttpError) return fail(e.message, e.status);
            console.error(e);
            return fail('صار خطأ غير متوقّع، جرّب مرة ثانية.', 500);
        }
    };
}

type Handler = (req: Request) => Response | Promise<Response>;

/** Vercel's Web-signature function: `export default route({ GET, POST })`. */
export function route(handlers: Partial<Record<'GET' | 'POST' | 'DELETE', Handler>>) {
    return {
        fetch(req: Request): Response | Promise<Response> {
            const h = handlers[req.method as keyof typeof handlers];
            return h ? h(req) : fail('Method not allowed', 405);
        },
    };
}
