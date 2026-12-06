import type { SaveRequest, SaveResponse } from '../shared/content.js';
import { guarded, HttpError, json, route } from '../server/http.js';
import { applyOps, parseProjects, serialize } from '../server/projects.js';
import { getStore, StaleError } from '../server/store.js';

/**
 * Applies the ops to the LATEST projects.json (so two edits from different
 * tabs don't overwrite each other) and writes it with the uploaded images in
 * one commit. Retries once when the branch moved in between.
 */
const POST = guarded(async (req) => {
    const body = (await req.json()) as SaveRequest;
    if (!Array.isArray(body.ops) || body.ops.length === 0) throw new HttpError(400, 'ما في تغييرات للحفظ.');
    const uploads = Array.isArray(body.uploads) ? body.uploads : [];
    const store = getStore();

    for (let attempt = 0; ; attempt++) {
        const raw = await store.readJson();
        const projects = applyOps(parseProjects(raw), body.ops);
        const message = (body.message || 'تحديث المشاريع').slice(0, 120) + ' (من لوحة التحكم)';
        try {
            const commitUrl = await store.commit(serialize(projects), uploads, message, raw);
            return json({ projects, commitUrl } satisfies SaveResponse);
        } catch (e) {
            if (e instanceof StaleError && attempt === 0) continue;
            if (e instanceof StaleError) throw new HttpError(409, 'الملف تغيّر من مكان ثاني بنفس اللحظة. جرّب الحفظ مرة ثانية.');
            throw e;
        }
    }
});

export default route({ POST });
