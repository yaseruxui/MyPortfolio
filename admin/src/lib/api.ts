export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
    ) {
        super(message);
    }
}

/** fetch() for /api/*: JSON in/out, Arabic error messages from the server, 401 → login. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
    const { json, ...rest } = init;
    const res = await fetch(path, {
        ...rest,
        credentials: 'same-origin',
        headers: {
            'x-admin': '1',
            ...(json !== undefined ? { 'content-type': 'application/json' } : {}),
            ...rest.headers,
        },
        body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
        if (res.status === 401 && !path.startsWith('/api/session')) window.dispatchEvent(new Event('admin:signed-out'));
        throw new ApiError(res.status, data.error ?? `خطأ ${res.status}`);
    }
    return data;
}
