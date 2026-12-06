import type { Upload } from '../../shared/content';
import { api } from './api';

/** Previews of images uploaded in this tab (not on GitHub/raw yet). */
const localPreviews = new Map<string, string>();

let assetBase = '/';
export function setAssetBase(base: string) {
    assetBase = base;
}

/** URL to show a project image (a path under portfolio/public). */
export function imageUrl(path: string | undefined | null): string {
    if (!path) return '';
    if (/^https?:\/\//.test(path)) return path;
    return localPreviews.get(path) ?? assetBase + path.replace(/^\/+/, '');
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

export async function uploadImage(file: File, slug: string): Promise<Upload> {
    const blob = await prepare(file);
    const upload = await api<Upload>(`/api/upload?slug=${encodeURIComponent(slug)}&name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        headers: { 'content-type': blob.type || file.type },
        body: blob,
    });
    localPreviews.set(upload.path, URL.createObjectURL(blob));
    return upload;
}
