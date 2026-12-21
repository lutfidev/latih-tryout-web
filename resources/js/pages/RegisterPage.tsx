import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Alert, Button, TextField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { PageLoading, safeNext, useAuth } from '@/lib/auth';

export function RegisterPage() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const next = safeNext(params.get('next'));

    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [errors, setErrors] = useState<Record<string, string[]>>({});
    const [message, setMessage] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    if (user === undefined) return <PageLoading />;
    if (user && !busy) return <Navigate to={next} replace />;

    const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

    async function submit(e: FormEvent) {
        e.preventDefault();
        setBusy(true);
        setErrors({});
        setMessage(null);
        try {
            await register(form);
            navigate(next, { replace: true });
        } catch (err) {
            setBusy(false);
            if (err instanceof ApiError && err.errors) {
                setErrors(err.errors);
            } else {
                setMessage(err instanceof ApiError ? err.message : 'Gagal mendaftar. Periksa koneksi Anda.');
            }
        }
    }

    return (
        <AuthLayout title="Daftar" subtitle="Buat akun peserta untuk menyimpan sesi dan nilai simulasi Anda.">
            <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                {message && <Alert tone="danger">{message}</Alert>}
                <TextField label="Nama lengkap" autoComplete="name" required value={form.name} onChange={set('name')} error={errors.name?.[0]} />
                <TextField label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={errors.email?.[0]} />
                <TextField
                    label="Kata sandi"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={form.password}
                    onChange={set('password')}
                    error={errors.password?.[0]}
                    hint="Minimal 8 karakter."
                />
                <TextField
                    label="Ulangi kata sandi"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={form.password_confirmation}
                    onChange={set('password_confirmation')}
                    error={errors.password_confirmation?.[0]}
                />
                <Button type="submit" size="lg" fullWidth loading={busy}>
                    {busy ? 'Memproses…' : 'Daftar'}
                </Button>
                <p className="text-center text-[15px] text-ink-2">
                    Sudah punya akun?{' '}
                    <Link to={`/masuk${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold text-primary hover:text-primary-hover">
                        Masuk
                    </Link>
                </p>
            </form>
        </AuthLayout>
    );
}
