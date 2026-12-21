import { useState } from 'react';
import {
    AnswerOption,
    Badge,
    Button,
    Card,
    DoubtfulButton,
    Modal,
    QuestionNumberTile,
    ScoreBar,
    SectionLabel,
    StatusBanner,
    TextField,
    TimerPill,
} from '@/components/ui';

/**
 * Katalog komponen, cermin artboard "Komponen". Hanya tersedia di mode
 * pengembangan (route didaftarkan bila import.meta.env.DEV).
 */
export function KomponenPage() {
    const [selected, setSelected] = useState('C');
    const [doubtful, setDoubtful] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);

    return (
        <main className="mx-auto flex max-w-[1440px] flex-col gap-8 px-4 py-12 md:px-16">
            <div className="flex flex-col gap-1.5">
                <h1 className="text-title font-bold">Komponen</h1>
                <p className="text-[15px] text-ink-2">Inter · grid 8px · radius 6–8px · bayangan hanya pada modal.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="flex flex-col gap-4 p-6">
                    <SectionLabel>Tombol · tinggi 44px</SectionLabel>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button>Selanjutnya</Button>
                        <Button variant="secondary">Sebelumnya</Button>
                        <Button disabled>Nonaktif</Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <DoubtfulButton pressed={false} />
                        <DoubtfulButton pressed>Ragu-ragu (aktif)</DoubtfulButton>
                        <Button variant="danger" onClick={() => setModalOpen(true)}>
                            Selesai Ujian
                        </Button>
                        <DoubtfulButton pressed={doubtful} onClick={() => setDoubtful((v) => !v)}>
                            Coba toggle
                        </DoubtfulButton>
                    </div>
                </Card>

                <Card className="flex flex-col gap-4 p-6">
                    <SectionLabel>Nomor soal · 38px desktop, 44px mobile</SectionLabel>
                    <div className="grid grid-cols-5 gap-4 text-center text-xs text-ink-2">
                        {(
                            [
                                [14, 'empty', false, 'Belum dijawab'],
                                [15, 'answered', false, 'Sudah dijawab'],
                                [17, 'doubtful', false, 'Ragu-ragu'],
                                [23, 'answered-doubtful', false, 'Dijawab + ragu'],
                                [42, 'empty', true, 'Soal aktif'],
                            ] as const
                        ).map(([n, status, active, label]) => (
                            <div key={n} className="flex flex-col items-center gap-2">
                                <QuestionNumberTile number={n} status={status} active={active} size="lg" className="w-12" />
                                {label}
                            </div>
                        ))}
                    </div>
                </Card>

                <Card className="flex flex-col gap-3 p-6">
                    <SectionLabel>Pilihan jawaban</SectionLabel>
                    <div role="radiogroup" aria-label="Contoh pilihan" className="flex flex-col gap-3">
                        {['A', 'B', 'C'].map((l) => (
                            <AnswerOption key={l} label={l} selected={selected === l} onClick={() => setSelected(l)}>
                                Pilihan {l}
                            </AnswerOption>
                        ))}
                    </div>
                </Card>

                <Card className="flex flex-col gap-4 p-6">
                    <SectionLabel>Badge · timer · status</SectionLabel>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge>TWK</Badge>
                        <Badge>TIU</Badge>
                        <Badge>TKP</Badge>
                        <Badge tone="success">Benar · +5</Badge>
                        <Badge tone="danger">Salah · 0</Badge>
                        <Badge tone="neutral">Tidak dijawab · 0</Badge>
                        <Badge tone="info">4 dari 5 poin</Badge>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <div className="rounded-md bg-header px-3.5 py-2.5">
                            <TimerPill remainingSeconds={2832} warningSeconds={300} />
                        </div>
                        <div className="rounded-md bg-header px-3.5 py-2.5">
                            <TimerPill remainingSeconds={299} warningSeconds={300} />
                        </div>
                    </div>
                    <StatusBanner passed title="Memenuhi Nilai Ambang Batas" />
                    <StatusBanner passed={false} title="Tidak Memenuhi Nilai Ambang Batas" detail="TIU 75, di bawah ambang 80" />
                </Card>

                <Card className="flex flex-col gap-4 p-6">
                    <SectionLabel>Bar nilai dengan ambang batas</SectionLabel>
                    <ScoreBar label="TIU" score={75} maxScore={175} passingGrade={80} />
                    <ScoreBar label="TWK" score={110} maxScore={150} passingGrade={65} />
                </Card>

                <Card className="flex flex-col gap-4 p-6">
                    <SectionLabel>Input</SectionLabel>
                    <TextField label="Email" placeholder="nama@contoh.id" />
                    <TextField label="Kata sandi" type="password" error="Email atau kata sandi salah." />
                </Card>
            </div>

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Judul konfirmasi"
                footer={
                    <>
                        <Button variant="secondary" className="h-9 px-4 text-sm" onClick={() => setModalOpen(false)}>
                            Kembali
                        </Button>
                        <Button variant="danger" className="h-9 px-4 text-sm" onClick={() => setModalOpen(false)}>
                            Ya, Selesai
                        </Button>
                    </>
                }
            >
                Isi ringkas dan peringatan yang tidak dapat dibatalkan.
            </Modal>
        </main>
    );
}
