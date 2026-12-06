import type { ProjectsResponse } from '../shared/content.js';
import { env } from '../server/env.js';
import { guarded, json, route } from '../server/http.js';
import { parseProjects } from '../server/projects.js';
import { getStore } from '../server/store.js';

const GET = guarded(async () => {
    const store = getStore();
    const [raw, history] = await Promise.all([store.readJson(), store.history().catch(() => [])]);
    const body: ProjectsResponse = {
        projects: parseProjects(raw),
        mode: store.mode,
        assetBase: store.assetBase,
        siteUrl: env.siteUrl(),
        repoUrl: store.repoUrl,
        history,
    };
    return json(body);
});

export default route({ GET });
