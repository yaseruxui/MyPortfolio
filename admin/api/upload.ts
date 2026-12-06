import { SLUG_RE } from '../shared/content.js';
import { guarded, HttpError, json, route } from '../server/http.js';
import { getStore } from '../server/store.js';

const TYPES: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/svg+xml': 'svg', 'image/gif': 'gif' };
const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB

/**
 * POST raw image bytes, ?slug=<project>&name=<file name>.
 * Stored as images/work/<slug>/<name>-<random>.<ext>; in GitHub mode only a
 * blob is created here, the save that follows commits it.
 */
const POST = guarded(async (req) => {
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug') ?? '';
    if (!SLUG_RE.test(slug)) throw new HttpError(422, 'اكتب رابط المشروع (slug) قبل رفع الصور.');
    const ext = TYPES[(req.headers.get('content-type') ?? '').split(';')[0]!.trim()];
    if (!ext) throw new HttpError(415, 'نوع الصورة غير مدعوم (WebP, JPG, PNG, SVG, GIF).');
    const bytes = Buffer.from(await req.arrayBuffer());
    if (bytes.length === 0) throw new HttpError(400, 'الملف فاضي.');
    if (bytes.length > MAX_BYTES) throw new HttpError(413, 'الصورة أكبر من 4 ميجا.');

    const base =
        (url.searchParams.get('name') ?? 'image')
            .toLowerCase()
            .replace(/\.[a-z0-9]+$/, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40) || 'image';
    const path = `images/work/${slug}/${base}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    return json(await getStore().putImage(path, bytes));
});

export default route({ POST });
