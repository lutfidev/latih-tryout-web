import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Alert, Button, Checkbox, TextField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { PageLoading, safeNext, useAuth } from '@/lib/auth';

export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = safeNext(params.get('next'));

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [message, setMessage] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    if (user === undefined) return <PageLoading />;
    if (user && !busy) return <Navigate to={next} replace />;

    async function submit(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setErrors({});
        setMessage(null);
        try {
            await login(email, password, remember);
            navigate(next, { replace: true });
        } catch (err) {
            setBusy(false);
            if (err instanceof ApiError && err.errors) {
                setErrors(err.errors);
            } else {
                setMessage(err instanceof ApiError ? err.message : 'Gagal masuk. Periksa koneksi Anda.');
            }
        }
    }

    return (
        <AuthLayout title="Masuk" subtitle="Masuk untuk memulai simulasi dan melihat riwayat nilai Anda.">
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                {message && <Alert tone="danger">{message}</Alert>}
                <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} />
                <TextField
                    label="Kata sandi"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password?.[0]}
                />
                <Checkbox label="Ingat saya di perangkat ini" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="text-[15px]" />
                <Button type="submit" size="lg" fullWidth loading={busy}>
                    {busy ? 'Memproses…' : 'Masuk'}
                </Button>
                <p className="text-center text-[15px] text-ink-2">
                    Belum punya akun?{' '}
                    <Link to={`/daftar${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:text-primary-hover">
                        Daftar
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}
