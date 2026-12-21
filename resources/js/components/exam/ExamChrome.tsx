import { Button, ChevronLeftIcon, ChevronRightIcon, DoubtfulButton, GridIcon, LogOutIcon, SidebarIcon, SimulationTag, TimerPill } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { SaveStatus } from '@/lib/exam/answerQueue';
import type { ExamCounts } from '@/lib/exam/counts';
import type { ExamSession, SkdSubtestRules, User } from '@/types/api';
import { SaveStatusIndicator } from './QuestionView';

interface TopBarProps {
    user: User;
    session: ExamSession;
    remainingSeconds: number;
    panelOpen: boolean;
    onTogglePanel: () => void;
    onOpenList: () => void;
}

/**
 * Header ujian. Mobile: timer, SIMULASI, tombol Daftar Soal. Tablet: tombol
 * panel, merek, peserta ringkas, timer. Desktop: merek, data peserta, timer berlabel.
 */
export function ExamTopBar({ user, session, remainingSeconds, panelOpen, onTogglePanel, onOpenList }: TopBarProps) {
    const timer = (
        <TimerPill
            remainingSeconds={remainingSeconds}
            warningSeconds={session.rules.warning_seconds}
            labeled
            className="max-md:py-[5px] max-md:pr-3 max-md:pl-2.5 md:py-1.5 md:max-lg:[&_.text-timer]:text-[22px]"
        />
    );

    return (
        <header className="flex h-[60px] flex-none items-center justify-between bg-header pr-3 pl-4 text-white md:pr-4 md:pl-2 lg:h-16 lg:px-6">
            {/* Mobile */}
            <div className="contents md:hidden">
                {timer}
                <SimulationTag dark />
                <button
                    type="button"
                    onClick={onOpenList}
                    aria-haspopup="dialog"
                    className="flex h-11 items-center gap-2 rounded-md border border-header-control px-3 text-sm font-semibold text-white"
                >
                    <GridIcon />
                    Daftar Soal
                </button>
            </div>

            {/* Tablet & desktop */}
            <div className="hidden items-center gap-2 md:flex lg:w-[276px] lg:gap-2.5">
                <button
                    type="button"
                    onClick={onTogglePanel}
                    aria-expanded={panelOpen}
                    aria-label={panelOpen ? 'Sembunyikan daftar soal' : 'Tampilkan daftar soal'}
                    className="flex size-11 items-center justify-center rounded-md text-white hover:bg-white/10 lg:hidden"
                >
                    <SidebarIcon size={22} />
                </button>
                <span className="text-[15px] font-bold tracking-[0.3px] lg:text-base">SIMULASI CAT SKD</span>
                <SimulationTag dark />
            </div>

            <dl className="hidden items-center text-sm lg:flex">
                {[
                    { label: 'Nama peserta', value: user.name },
                    { label: 'Nomor peserta', value: user.participant_number, tabular: true },
                    { label: 'Sesi ujian', value: `Sesi ${session.sequence} · SKD CPNS` },
                ].map((item, i) => (
                    <div key={item.label} className={cn('flex flex-col gap-0.5 px-6', i > 0 && 'border-l border-header-divider')}>
                        <dt className="text-xs text-header-ink-3">{item.label}</dt>
                        <dd className={cn('font-semibold', item.tabular && 'tabular-nums')}>{item.value}</dd>
                    </div>
                ))}
            </dl>

            {/* Desktop: lebar tetap seperti blok merek, supaya data peserta tidak bergeser saat lebar timer berubah. */}
            <div className="hidden items-center justify-end gap-4 md:flex lg:w-[276px]">
                <div className="flex flex-col items-end gap-px text-[13px] lg:hidden">
                    <span className="font-semibold">{user.name}</span>
                    <span className="text-xs text-header-ink-3 tabular-nums">
                        {user.participant_number} · Sesi {session.sequence}
                    </span>
                </div>
                {timer}
            </div>
        </header>
    );
}

/** Baris di bawah header mobile: subtes, nomor, ringkasan/status simpan, dan bilah progres. */
export function MobileQuestionBar({
    number,
    total,
    subtest,
    counts,
    saveStatus,
    unsent,
    onRetrySave,
}: {
    number: number;
    total: number;
    subtest: SkdSubtestRules | undefined;
    counts: ExamCounts;
    saveStatus: SaveStatus;
    unsent: number;
    onRetrySave: () => void;
}) {
    const progress = total > 0 ? (counts.answered / total) * 100 : 0;

    return (
        <div className="flex-none md:hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2.5">
                <div className="flex items-center gap-2.5">
                    {subtest && <span className="rounded-sm bg-selected px-2 py-[3px] text-xs font-semibold text-primary">{subtest.code}</span>}
                    <h1 className="text-[15px] font-semibold whitespace-nowrap">
                        Soal {number} <span className="font-normal text-ink-2">dari {total}</span>
                    </h1>
                </div>
                {/* Ringkasan seperti design saat semua tersimpan; status simpan saat ada yang belum terkirim. */}
                {saveStatus === 'saved' ? (
                    <span className="text-[13px] text-ink-2 tabular-nums">
                        {counts.answered} dijawab · {counts.doubtful} ragu
                    </span>
                ) : (
                    <SaveStatusIndicator status={saveStatus} unsent={unsent} onRetry={onRetrySave} compact />
                )}
            </div>
            <div aria-hidden="true" className="h-[3px] bg-q-empty">
                <div className="h-[3px] bg-q-answered transition-[width]" style={{ width: `${progress}%` }} />
            </div>
        </div>
    );
}

interface ActionBarProps {
    number: number;
    total: number;
    doubtful: boolean;
    disabled: boolean;
    onPrev: () => void;
    onNext: () => void;
    onToggleDoubtful: () => void;
    onFinish: () => void;
}

/** Bilah aksi bawah. Mobile: tiga tombol sama lebar (Selesai ada di Daftar Soal). */
export function ExamActionBar({ number, total, doubtful, disabled, onPrev, onNext, onToggleDoubtful, onFinish }: ActionBarProps) {
    return (
        <nav
            aria-label="Aksi soal"
            className="grid flex-none grid-cols-3 gap-2 border-t border-line bg-surface px-3 pt-2.5 pb-3.5 md:flex md:items-center md:justify-between md:px-6 md:py-3 lg:h-[76px] lg:px-8 lg:py-0"
        >
            <div className="contents md:flex md:items-center md:gap-2 lg:gap-3">
                <Button
                    variant="secondary"
                    onClick={onPrev}
                    disabled={number <= 1}
                    className="max-md:h-12 max-md:gap-0.5 max-md:px-0 max-md:text-sm md:gap-1 md:pr-3.5 md:pl-2 lg:gap-1.5 lg:pr-[18px] lg:pl-3"
                >
                    <ChevronLeftIcon />
                    Sebelumnya
                </Button>
                <DoubtfulButton pressed={doubtful} disabled={disabled} onClick={onToggleDoubtful} className="max-lg:gap-1.5 max-md:h-12 max-md:px-0 max-md:text-sm md:max-lg:px-3.5" />
                <Button onClick={onNext} disabled={number >= total} className="max-md:h-12 max-md:gap-0.5 max-md:px-0 max-md:text-sm md:gap-1 md:pr-2 md:pl-4 lg:gap-1.5 lg:pr-3 lg:pl-5">
                    Selanjutnya
                    <ChevronRightIcon />
                </Button>
            </div>
            <Button variant="danger" onClick={onFinish} disabled={disabled} className="max-md:hidden md:px-3.5 lg:gap-2 lg:px-[22px]">
                <LogOutIcon size={16} className="hidden lg:block" />
                Selesai Ujian
            </Button>
        </nav>
    );
}
