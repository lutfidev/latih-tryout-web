/**
 * Klien REST API /api/v1 untuk SPA.
 *
 * SPA memakai sesi cookie Sanctum: panggil `ensureCsrfCookie()` sekali sebelum
 * login/register, lalu setiap request mengirim cookie dan header X-XSRF-TOKEN.
 */

const API_BASE = '/api/v1';

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        /** Kode stabil dari server, contoh "session_finished". */
        public readonly code?: string,
        public readonly errors?: Record<string, string[]>,
        public readonly details?: Record<string, unknown>,
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

function readCookie(name: string): string | undefined {
    const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.split('=')[1]) : undefined;
}

export async function ensureCsrfCookie(): Promise<void> {
    await fetch('/sanctum/csrf-cookie', { credentials: 'include' });
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

export async function apiRequest<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const xsrf = readCookie('XSRF-TOKEN');
    if (xsrf && method !== 'GET') {
        headers['X-XSRF-TOKEN'] = xsrf;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers,
        credentials: 'include',
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new ApiError(
            response.status,
            payload.message ?? 'Terjadi kesalahan.',
            payload.code,
            payload.errors,
            payload.details,
        );
    }

    return payload as T;
}

export const api = {
    get: <T>(path: string) => apiRequest<T>('GET', path),
    post: <T>(path: string, body?: unknown) => apiRequest<T>('POST', path, body),
    put: <T>(path: string, body?: unknown) => apiRequest<T>('PUT', path, body),
};
