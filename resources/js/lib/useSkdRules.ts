import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { Data, SkdRules } from '@/types/api';

let cache: Promise<SkdRules> | null = null;

function fetchRules(): Promise<SkdRules> {
    cache ??= api.get<Data<SkdRules>>('/skd/rules').then((res) => res.data);
    cache.catch(() => {
        cache = null;
    });
    return cache;
}

/** Aturan SKD dari GET /api/v1/skd/rules (satu kali per muat halaman). */
export function useSkdRules() {
    const [rules, setRules] = useState<SkdRules | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let alive = true;
        fetchRules()
            .then((r) => alive && setRules(r))
            .catch((e: unknown) => alive && setError(e instanceof ApiError ? e.message : 'Gagal memuat aturan SKD.'));
        return () => {
            alive = false;
        };
    }, []);

    return { rules, error };
}
