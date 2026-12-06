import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';

/**
 * `npm run dev` runs the api/*.ts functions in-process, the same way Vercel
 * runs them in production (Web Request → Response), so no `vercel dev` needed.
 * Without GITHUB_TOKEN in .env.local they read/write ../portfolio directly.
 */
function devApi(): Plugin {
    const portfolioPublic = path.resolve(__dirname, '../portfolio/public');
    return {
        name: 'portfolio-admin-dev-api',
        apply: 'serve',
        configureServer(server: ViteDevServer) {
            server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
                const url = new URL(req.url ?? '/', 'http://localhost');

                // Images of the local site, for previews in local mode.
                if (url.pathname.startsWith('/__portfolio_public/')) {
                    const file = path.join(portfolioPublic, decodeURIComponent(url.pathname.slice('/__portfolio_public/'.length)));
                    if (!file.startsWith(portfolioPublic + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
                        res.statusCode = 404;
                        return res.end();
                    }
                    return createReadStream(file).pipe(res);
                }

                const m = url.pathname.match(/^\/api\/([a-z-]+)$/);
                if (!m) return next();
                try {
                    const mod = (await server.ssrLoadModule(`/api/${m[1]}.ts`)) as { default: { fetch: (r: Request) => Promise<Response> | Response } };
                    const chunks: Buffer[] = [];
                    for await (const c of req) chunks.push(c as Buffer);
                    const headers = new Headers();
                    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
                    const response = await mod.default.fetch(
                        new Request(url, { method: req.method, headers, body: ['GET', 'HEAD'].includes(req.method ?? 'GET') ? undefined : Buffer.concat(chunks) }),
                    );
                    res.statusCode = response.status;
                    response.headers.forEach((v, k) => res.setHeader(k, v));
                    res.end(Buffer.from(await response.arrayBuffer()));
                } catch (e) {
                    server.ssrFixStacktrace(e as Error);
                    console.error(e);
                    res.statusCode = 500;
                    res.end(JSON.stringify({ error: String(e) }));
                }
            });
        },
    };
}

export default defineConfig(({ mode }) => {
    if (mode === 'development') {
        Object.assign(process.env, loadEnv(mode, __dirname, ''), { ADMIN_LOCAL_DEV: '1' });
    }
    return {
        plugins: [react(), tailwindcss(), devApi()],
        resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
        server: { port: 4331 },
        build: { chunkSizeWarningLimit: 800 },
    };
});
