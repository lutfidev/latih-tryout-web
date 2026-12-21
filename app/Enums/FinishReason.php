<?php

namespace App\Enums;

enum FinishReason: string
{
    /** Peserta menekan "Selesai Ujian". */
    case Submitted = 'submitted';

    /** Batas waktu server terlewati; jawaban dikirim otomatis. */
    case Timeout = 'timeout';
}
