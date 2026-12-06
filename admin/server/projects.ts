import { LINK_KEYS, LOCALES, PROJECT_TYPES, SLUG_RE, type Project, type ProjectSummary, type SaveOp } from '../shared/content.js';
import { HttpError } from './http.js';

export function parseProjects(json: string): Project[] {
    const data = JSON.parse(json) as unknown;
    if (!Array.isArray(data)) throw new Error('projects.json is not an array');
    return data as Project[];
}

/** Same formatting as the hand-written file: 2 spaces, trailing newline. */
export function serialize(projects: Project[]): string {
    return `${JSON.stringify(projects, null, 2)}\n`;
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** A path under /public: relative, no "..", no scheme. */
function imagePath(v: unknown, field: string): string {
    const p = str(v).replace(/^\/+/, '');
    if (!p) return '';
    if (p.includes('..') || /^[a-z]+:/i.test(p)) throw new HttpError(422, `مسار الصورة غير صالح (${field}).`);
    return p;
}

/**
 * Cleans a project coming from the editor: trims text, drops empty optional
 * fields, and writes keys in the same order the existing entries use.
 */
export function normalize(input: Project): Project {
    const slug = str(input.slug);
    const title = str(input.title);
    if (!SLUG_RE.test(slug)) throw new HttpError(422, 'الرابط (slug) لازم يكون حروف إنجليزية صغيرة وأرقام وشرطات فقط.');
    if (!title) throw new HttpError(422, 'اسم المشروع مطلوب.');
    if (!PROJECT_TYPES.includes(input.type)) throw new HttpError(422, 'نوع المشروع غير صالح.');
    const year = Number(input.year);
    if (!Number.isInteger(year) || year < 1990 || year > 2100) throw new HttpError(422, 'السنة غير صالحة.');

    const img = input.images ?? ({} as Project['images']);
    const cover = imagePath(img.cover, 'cover');
    if (!cover) throw new HttpError(422, 'صورة الغلاف مطلوبة.');
    const images: Project['images'] = { cover };
    const thumb = imagePath(img.thumb, 'thumb');
    const card = imagePath(img.card, 'card');
    if (thumb) images.thumb = thumb;
    if (card) images.card = card;
    if (str(img.cardPosition)) images.cardPosition = str(img.cardPosition);
    const gallery = (img.gallery ?? []).map((g, i) => imagePath(g, `gallery ${i + 1}`)).filter(Boolean);
    if (gallery.length) images.gallery = gallery;

    // Key order matches the existing entries (slug, type, title, year, flags, images, content, links).
    const out = { slug, type: input.type, title, year } as Project;
    if (input.featured) out.featured = true;
    if (input.nda) out.nda = true;
    if (input.hidden) out.hidden = true;
    out.images = images;

    if (input.study) {
        const study = {} as NonNullable<Project['study']>;
        for (const l of LOCALES) {
            const s = input.study[l] ?? ({} as NonNullable<Project['study']>[typeof l]);
            study[l] = { tagline: str(s.tagline), role: str(s.role), tools: str(s.tools), team: str(s.team), overview: str(s.overview) };
        }
        out.study = study;
    }
    // Category / short summary per language; kept next to a study too (the grid shows the category).
    for (const l of LOCALES) {
        const s = input[l];
        const summary: ProjectSummary = {};
        if (str(s?.category)) summary.category = str(s?.category);
        if (str(s?.summary)) summary.summary = str(s?.summary);
        if (Object.keys(summary).length) out[l] = summary;
    }

    const links: NonNullable<Project['links']> = {};
    for (const k of LINK_KEYS) {
        const url = str(input.links?.[k]);
        if (!url) continue;
        if (!/^https?:\/\//i.test(url)) throw new HttpError(422, `الرابط ${k} لازم يبدأ بـ https://`);
        links[k] = url;
    }
    if (Object.keys(links).length) out.links = links;
    return out;
}

export function applyOps(list: Project[], ops: SaveOp[]): Project[] {
    let projects = [...list];
    const find = (slug: string) => {
        const i = projects.findIndex((p) => p.slug === slug);
        if (i < 0) throw new HttpError(409, `المشروع «${slug}» مش موجود (يمكن انحذف من مكان ثاني). حدّث الصفحة.`);
        return i;
    };

    for (const op of ops) {
        switch (op.op) {
            case 'upsert': {
                const p = normalize(op.project);
                const at = op.originalSlug ? find(op.originalSlug) : -1;
                if (projects.some((x, i) => x.slug === p.slug && i !== at)) throw new HttpError(422, `في مشروع ثاني بنفس الرابط «${p.slug}».`);
                if (at >= 0) projects[at] = p;
                else projects.unshift(p); // new projects go first; reorder from the list
                break;
            }
            case 'delete':
                projects.splice(find(op.slug), 1);
                break;
            case 'patch': {
                const i = find(op.slug);
                const p = { ...projects[i]! };
                for (const k of ['hidden', 'featured'] as const) {
                    if (!(k in op.fields)) continue;
                    if (op.fields[k]) p[k] = true;
                    else delete p[k];
                }
                projects[i] = normalize(p);
                break;
            }
            case 'order': {
                const rank = new Map(op.slugs.map((s, i) => [s, i]));
                projects = projects
                    .map((p, i) => ({ p, r: rank.get(p.slug) ?? op.slugs.length + i }))
                    .sort((a, b) => a.r - b.r)
                    .map((x) => x.p);
                break;
            }
        }
    }
    return projects;
}
