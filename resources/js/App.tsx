import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider, RequireAuth } from '@/lib/auth';
import { ExamPlaceholderPage } from '@/pages/ExamPlaceholderPage';
import { KomponenPage } from '@/pages/KomponenPage';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PersiapanPage } from '@/pages/PersiapanPage';
import { RegisterPage } from '@/pages/RegisterPage';

/** Router SPA. Layar Ujian dan Hasil & Pembahasan menyusul di fase berikutnya. */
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
                                <ExamPlaceholderPage />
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
