/**
 * Where projects.json and images live.
 *  - github: the repository on GitHub (production). A save is ONE commit with
 *    the JSON and every image uploaded during the edit; Vercel then redeploys.
 *  - local: the ../portfolio folder on this machine (only under `npm run dev`).
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { HistoryEntry, StoreMode, Upload } from '../shared/content.js';
import { env, PROJECTS_JSON, PUBLIC_DIR } from './env.js';
import { HttpError } from './http.js';

export interface Store {
    mode: StoreMode;
    assetBase: string;
    repoUrl: string | null;
    readJson(): Promise<string>;
    /** Store one image; GitHub mode returns its blob sha (committed later). */
    putImage(publicPath: string, bytes: Buffer): Promise<Upload>;
    /** Write projects.json (+ uploaded images). Returns the commit URL in GitHub mode. */
    commit(json: string, uploads: Upload[], message: string, expectedJson: string): Promise<string | null>;
    history(): Promise<HistoryEntry[]>;
}

export function getStore(): Store {
    if (env.isLocalDev() && !env.githubToken()) return localStore();
    return githubStore();
}

const NO_TOKEN = 'النشر مش شغّال بعد: ضيف GITHUB_TOKEN بإعدادات مشروع اللوحة على فيرسل. (العرض شغّال بدونه.)';

/* ---------------------------------------------------------------- GitHub */

/** Thrown when someone else changed projects.json between read and write. */
export class StaleError extends Error {}

function githubStore(): Store {
    const repo = env.githubRepo();
    const branch = env.githubBranch();
    const api = async <T>(p: string, init: RequestInit = {}): Promise<T> => {
        const res = await fetch(`${env.githubApi()}/repos/${repo}${p}`, {
            ...init,
            headers: {
                accept: 'application/vnd.github+json',
                authorization: `Bearer ${env.githubToken()}`,
                'x-github-api-version': '2022-11-28',
                'user-agent': 'portfolio-admin',
                ...(init.body ? { 'content-type': 'application/json' } : {}),
            },
        });
        if (!res.ok) {
            const body = await res.text();
            if (res.status === 422 && p.startsWith('/git/refs/')) throw new StaleError(body);
            if (res.status === 401 || res.status === 403)
                throw new HttpError(502, 'GitHub رفض الطلب: تأكّد إن GITHUB_TOKEN صالح وعنده صلاحية Contents: Read and write.');
            throw new Error(`GitHub ${init.method ?? 'GET'} ${p} → ${res.status}: ${body.slice(0, 300)}`);
        }
        return (await res.json()) as T;
    };

    const readOnly = !env.githubToken();

    const readJson = async () => {
        if (readOnly) {
            // Public repo: read the file without a token (write needs one).
            const res = await fetch(`https://raw.githubusercontent.com/${repo}/${branch}/${PROJECTS_JSON}?t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) throw new HttpError(502, `ما قدرت أقرأ projects.json من GitHub (${res.status}).`);
            return res.text();
        }
        const file = await api<{ content: string; encoding: string }>(`/contents/${PROJECTS_JSON}?ref=${encodeURIComponent(branch)}`);
        return Buffer.from(file.content, 'base64').toString('utf8');
    };

    return {
        mode: readOnly ? 'readonly' : 'github',
        assetBase: `https://raw.githubusercontent.com/${repo}/${branch}/${PUBLIC_DIR}/`,
        repoUrl: `https://github.com/${repo}`,
        readJson,

        async putImage(publicPath, bytes) {
            if (readOnly) throw new HttpError(503, NO_TOKEN);
            const blob = await api<{ sha: string }>('/git/blobs', {
                method: 'POST',
                body: JSON.stringify({ content: bytes.toString('base64'), encoding: 'base64' }),
            });
            return { path: publicPath, blob: blob.sha };
        },

        async commit(json, uploads, message, expectedJson) {
            if (readOnly) throw new HttpError(503, NO_TOKEN);
            const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${branch}`);
            const head = await api<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
            // The JSON at this exact commit must be the one the ops were applied to.
            const file = await api<{ content: string }>(`/contents/${PROJECTS_JSON}?ref=${ref.object.sha}`);
            if (Buffer.from(file.content, 'base64').toString('utf8') !== expectedJson) throw new StaleError('projects.json moved');

            const tree = await api<{ sha: string }>('/git/trees', {
                method: 'POST',
                body: JSON.stringify({
                    base_tree: head.tree.sha,
                    tree: [
                        { path: PROJECTS_JSON, mode: '100644', type: 'blob', content: json },
                        ...uploads
                            .filter((u) => u.blob)
                            .map((u) => ({ path: `${PUBLIC_DIR}/${u.path}`, mode: '100644', type: 'blob', sha: u.blob })),
                    ],
                }),
            });
            const commit = await api<{ sha: string; html_url: string }>('/git/commits', {
                method: 'POST',
                body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }),
            });
            await api(`/git/refs/heads/${branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
            return commit.html_url;
        },

        async history() {
            if (readOnly) return [];
            const commits = await api<{ sha: string; html_url: string; commit: { message: string; author: { date: string } } }[]>(
                `/commits?sha=${encodeURIComponent(branch)}&path=${PROJECTS_JSON}&per_page=6`,
            );
            return commits.map((c) => ({
                sha: c.sha,
                url: c.html_url,
                message: c.commit.message.split('\n')[0] ?? '',
                date: c.commit.author.date,
            }));
        },
    };
}

/* ----------------------------------------------------------------- local */

function localStore(): Store {
    // admin/ sits next to portfolio/ in the repository.
    const root = path.resolve(process.cwd(), '..');
    const jsonFile = path.join(root, PROJECTS_JSON);
    const publicDir = path.join(root, PUBLIC_DIR);
    return {
        mode: 'local',
        assetBase: '/__portfolio_public/',
        repoUrl: null,
        readJson: () => fs.readFile(jsonFile, 'utf8'),
        async putImage(publicPath, bytes) {
            const file = path.join(publicDir, publicPath);
            if (!file.startsWith(publicDir + path.sep)) throw new HttpError(400, 'مسار غير صالح.');
            await fs.mkdir(path.dirname(file), { recursive: true });
            await fs.writeFile(file, bytes);
            return { path: publicPath };
        },
        async commit(json, _uploads, _message, expectedJson) {
            if ((await fs.readFile(jsonFile, 'utf8')) !== expectedJson) throw new StaleError('projects.json moved');
            await fs.writeFile(jsonFile, json);
            return null;
        },
        history: async () => [],
    };
}
