import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api, ApiError, ensureCsrfCookie } from '@/lib/api';
import type { AuthResponse, Data, User } from '@/types/api';

interface RegisterInput {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
}

interface AuthState {
    /** undefined = masih memeriksa sesi, null = tamu. */
    user: User | null | undefined;
    login: (email: string, password: string, remember: boolean) => Promise<User>;
    register: (input: RegisterInput) => Promise<User>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Sesi peserta lewat cookie Sanctum. Status awal dari GET /auth/me. */
export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null | undefined>(undefined);

    useEffect(() => {
        api.get<Data<User>>('/auth/me')
            .then((res) => setUser(res.data))
            .catch((e: unknown) => {
                if (e instanceof ApiError && e.status === 401) {
                    setUser(null);
                    return;
                }
                setUser(null);
            });
    }, []);

    const login = useCallback(async (email: string, password: string, remember: boolean) => {
        await ensureCsrfCookie();
        const res = await api.post<AuthResponse>('/auth/login', { email, password, remember });
        setUser(res.user);
        return res.user;
    }, []);

    const register = useCallback(async (input: RegisterInput) => {
        await ensureCsrfCookie();
        const res = await api.post<AuthResponse>('/auth/register', input);
        setUser(res.user);
        return res.user;
    }, []);

    const logout = useCallback(async () => {
        await api.post('/auth/logout');
        setUser(null);
        // Laravel mengganti token CSRF setelah logout; ambil yang baru.
        await ensureCsrfCookie();
    }, []);

    const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>.');
    return ctx;
}

/** Halaman khusus peserta: tamu diarahkan ke /masuk lalu kembali ke halaman ini. */
export function RequireAuth({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const location = useLocation();

    if (user === undefined) {
        return <PageLoading />;
    }

    if (user === null) {
        const next = location.pathname + location.search;
        return <Navigate to={`/masuk?next=${encodeURIComponent(next)}`} replace />;
    }

    return children;
}

export function PageLoading({ label = 'Memuat…' }: { label?: string }) {
    return (
        <div role="status" className="flex min-h-[50vh] items-center justify-center text-ink-2">
            {label}
        </div>
    );
}

/** Hanya izinkan tujuan internal pada ?next= (cegah open redirect). */
export function safeNext(next: string | null): string {
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/persiapan';
}
