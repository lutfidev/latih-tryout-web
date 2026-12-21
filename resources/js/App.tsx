import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider, RequireAuth } from '@/lib/auth';
import { HasilPage } from '@/pages/HasilPage';
import { KomponenPage } from '@/pages/KomponenPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PersiapanPage } from '@/pages/PersiapanPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { RiwayatPage } from '@/pages/RiwayatPage';
import { UjianPage } from '@/pages/UjianPage';

/** Router SPA. */
export function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/masuk" element={<LoginPage />} />
                    <Route path="/daftar" element={<RegisterPage />} />
                    <Route
                        path="/persiapan"
                        element={
                            <RequireAuth>
                                <PersiapanPage />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/ujian/:id"
                        element={
                            <RequireAuth>
                                <UjianPage />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/hasil/:id"
                        element={
                            <RequireAuth>
                                <HasilPage />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/riwayat"
                        element={
                            <RequireAuth>
                                <RiwayatPage />
                            </RequireAuth>
                        }
                    />
                    {import.meta.env.DEV && <Route path="/komponen" element={<KomponenPage />} />}
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
