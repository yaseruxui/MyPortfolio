import { BUCKET, REPO_PUBLIC, supabase } from './supabase';

/** URL to show a project image: an uploaded image (https) or a path under the site's /public. */
export function imageUrl(path: string | undefined | null): string {
    if (!path) return '';
    if (/^https?:\/\//.test(path)) return path;
    return REPO_PUBLIC + path.replace(/^\/+/, '');
}

const MAX_SIDE = 2400;

/**
 * Re-encodes photos as WebP (max 2400px on the long side) in the browser, the
 * same format the site already uses. SVG and GIF are uploaded as they are.
 */
async function prepare(file: File): Promise<Blob> {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86));
    // Keep the original when the browser can't encode WebP or it came out bigger.
    return blob && blob.type === 'image/webp' && blob.size < file.size * 1.1 ? blob : file;
}

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/svg+xml': 'svg', 'image/gif': 'gif' };

/** Uploads to Storage (<folder>/<name>-<random>.<ext>, folder defaults to work/<slug>) and returns the public URL. */
export async function uploadImage(file: File, slug: string, folder = `work/${slug}`): Promise<string> {
    const blob = await prepare(file);
    const type = blob.type || file.type;
    const ext = EXT[type];
    if (!ext) throw new Error('نوع الصورة غير مدعوم (WebP, JPG, PNG, SVG, GIF).');
    const base =
        file.name
            .toLowerCase()
            .replace(/\.[a-z0-9]+$/, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40) || 'image';
    const path = `${folder}/${base}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000' });
    if (error) throw new Error(error.message);
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
