import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Markdown sederhana untuk isi soal (lihat database/seeders/data/soal-contoh.php):
 * paragraf dipisah baris kosong, **tebal**, baris baru tunggal, dan tabel
 * bergaya GFM (`| a | b |` + baris pemisah `|---|`). Dirender sebagai elemen
 * React, tidak pernah sebagai HTML mentah.
 */

type Block = { type: 'paragraph'; text: string } | { type: 'table'; header: string[]; rows: string[][] };

function splitRow(line: string): string[] {
    return line
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());
}

const isSeparator = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

export function parseBlocks(source: string): Block[] {
    return source
        .replace(/\r\n/g, '\n')
        .split(/\n{2,}/)
        .map((chunk) => chunk.trim())
        .filter(Boolean)
        .map((chunk): Block => {
            const lines = chunk.split('\n');
            if (lines.length >= 2 && lines[0].trim().startsWith('|') && isSeparator(lines[1])) {
                return { type: 'table', header: splitRow(lines[0]), rows: lines.slice(2).map(splitRow) };
            }
            return { type: 'paragraph', text: chunk };
        });
}

function inline(text: string): ReactNode[] {
    return text.split('\n').flatMap((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                <strong key={j} className="font-semibold">
                    {part.slice(2, -2)}
                </strong>
            ) : (
                <Fragment key={j}>{part}</Fragment>
            ),
        );
        return i === 0 ? parts : [<br key={`br${i}`} />, ...parts];
    });
}

/** Angka seperti "1.240", "15%", "-3,5" rata kanan di tabel. */
const numeric = (cell: string) => /^[-+]?[\d.,]+\s*%?$/.test(cell);

/** `sizeClassName` mengganti ukuran teks bawaan (18/1.6), contoh di Pembahasan. */
export function RichText({ source, className, sizeClassName = 'text-question' }: { source: string; className?: string; sizeClassName?: string }) {
    const blocks = parseBlocks(source);
    const lastParagraph = blocks.length > 1 ? blocks.map((b) => b.type).lastIndexOf('paragraph') : -1;

    return (
        <div className={cn('flex flex-col gap-4 md:gap-5', sizeClassName, className)}>
            {blocks.map((block, i) =>
                block.type === 'paragraph' ? (
                    // Kalimat tanya di akhir soal bertabel/berparagraf ditebalkan sedikit, seperti design.
                    <p key={i} className={cn('m-0', i === lastParagraph && 'font-medium')}>
                        {inline(block.text)}
                    </p>
                ) : (
                    <div key={i} className="max-w-full overflow-x-auto">
                        <table className="border-collapse border border-line text-option leading-normal tabular-nums">
                            <thead>
                                <tr className="bg-canvas">
                                    {block.header.map((cell, c) => (
                                        <th
                                            key={c}
                                            scope="col"
                                            className={cn('border-b border-line px-3.5 py-[9px] font-semibold', c > 0 && 'border-l', c > 0 && numeric(block.rows[0]?.[c] ?? '') ? 'text-right' : 'text-left')}
                                        >
                                            {inline(cell)}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {block.rows.map((row, r) => (
                                    <tr key={r} className={cn(r < block.rows.length - 1 && 'border-b border-line')}>
                                        {row.map((cell, c) =>
                                            c === 0 ? (
                                                <th key={c} scope="row" className="px-3.5 py-[9px] text-left font-normal">
                                                    {inline(cell)}
                                                </th>
                                            ) : (
                                                <td key={c} className={cn('border-l border-line px-3.5 py-[9px]', numeric(cell) ? 'text-right' : 'text-left')}>
                                                    {inline(cell)}
                                                </td>
                                            ),
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ),
            )}
        </div>
    );
}
