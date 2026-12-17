import React, { useEffect, useMemo } from 'react';
import { BookOpen, Download, X } from 'lucide-react';
import readmeRaw from '../../README.md?raw';
import { getUiStrings } from '../simulation/i18n';
import type { Language } from '../simulation/types';

interface ReadmeModalProps {
  lang: Language;
  onClose: () => void;
}

type MarkdownBlock =
  | { type: 'h1' | 'h2' | 'h3'; text: string }
  | { type: 'hr' }
  | { type: 'quote'; text: string }
  | { type: 'code'; code: string }
  | { type: 'list'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'paragraph'; text: string };

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?\s*$/.test(line);
}

function parseMarkdownBlocks(src: string): MarkdownBlock[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      blocks.push({ type: 'code', code: codeLines.join('\n') });
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4) });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3) });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h1', text: trimmed.slice(2) });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') });
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered or ordered list
    if (/^(- |\* |\d+\. )/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^(- |\* |\d+\. )/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(- |\* |\d+\. )/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // Regular paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('> ') &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^(- |\* |\d+\. )/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

/**
 * Safe inline markdown formatting (bold, italic, inline code, markdown links stripped to text, <br> line splits).
 * Never injects raw HTML.
 */
function renderInline(text: string): React.ReactNode[] {
  const cleaned = text
    .replace(/\[([^\]]+)\]\((#[^)]+)\)/g, '$1')
    .replace(/<br\s*\/?>/gi, ' · ');

  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = cleaned.split(tokenRegex);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#f3ede2]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-[#ede8df]/10 font-mono-tabular text-[11px] text-[#e8be7d]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ReadmeModal: React.FC<ReadmeModalProps> = ({ lang, onClose }) => {
  const ui = getUiStrings(lang);
  const c = ui.credits;
  const blocks = useMemo(() => parseMarkdownBlocks(readmeRaw), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const handleDownloadReadme = () => {
    try {
      const blob = new Blob([readmeRaw], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Antes-de-la-Vida-README.md';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      // Ignore download restrictions
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="readme-modal-title"
      data-testid="readme-modal"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#0a0c0f]/82 px-3 py-4 sm:p-6"
    >
      <div className="w-full max-w-[860px] max-h-[calc(100dvh-32px)] flex flex-col overflow-hidden bg-[#101215]/96 border border-[#ede8df]/18 rounded-md text-[#ede8df]">
        {/* Sticky Header */}
        <div className="shrink-0 flex items-start justify-between gap-3 px-5 py-4 sm:px-7 border-b border-[#ede8df]/12">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#d6a25e] shrink-0" aria-hidden="true" />
              <h2
                id="readme-modal-title"
                className="font-display text-2xl leading-tight font-medium text-[#f5efe4]"
              >
                {c.modalTitle}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#a9a296]">{c.modalSubtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadReadme}
              data-testid="btn-download-readme"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium border border-[#ede8df]/18 hover:border-[#ede8df]/34 bg-[#181b20]/80 hover:bg-[#1e2229] text-[#ede8df] rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{c.downloadReadme}</span>
              <span className="sm:hidden">README.md</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={c.closeAria}
              data-testid="btn-close-readme"
              className="inline-flex items-center justify-center p-1.5 min-w-[32px] min-h-[32px] text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Credits Card + Full Rendered README.md */}
        <div
          data-testid="readme-scroll-body"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y sim-scroll px-5 py-5 sm:px-7 sm:py-6 space-y-5"
        >
          {/* Academic Credits Attribution Card */}
          <section
            data-testid="academic-credits-card"
            className="rounded border border-[#ede8df]/16 bg-[#181b20]/70 px-4 py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs"
          >
            <div>
              <div className="text-[10px] font-mono-tabular uppercase tracking-[0.06em] text-[#9e978b]">
                {c.authorLabel}
              </div>
              <div className="mt-0.5 font-medium text-[#f2ece1]">{c.authorValue}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono-tabular uppercase tracking-[0.06em] text-[#9e978b]">
                {c.courseLabel}
              </div>
              <div className="mt-0.5 font-medium text-[#f2ece1]">{c.courseValue}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono-tabular uppercase tracking-[0.06em] text-[#9e978b]">
                {c.institutionLabel}
              </div>
              <div className="mt-0.5 font-medium text-[#f2ece1]">{c.institutionValue}</div>
            </div>
            <div>
              <div className="text-[10px] font-mono-tabular uppercase tracking-[0.06em] text-[#9e978b]">
                {c.referenceLabel}
              </div>
              <div className="mt-0.5 text-[#cfc8bb]">{c.referenceValue}</div>
            </div>
          </section>

          {/* Full README.md Content */}
          <article className="space-y-3.5 text-[13px] leading-relaxed text-[#cfc8bb]">
            {blocks.map((block, idx) => {
              switch (block.type) {
                case 'h1':
                  return (
                    <h1
                      key={idx}
                      className="font-display text-2xl sm:text-3xl font-medium text-[#f5efe4] pt-1"
                    >
                      {renderInline(block.text)}
                    </h1>
                  );
                case 'h2':
                  return (
                    <h2
                      key={idx}
                      className="font-display text-lg sm:text-xl font-medium text-[#f2ece1] pt-3 pb-1 border-b border-[#ede8df]/10"
                    >
                      {renderInline(block.text)}
                    </h2>
                  );
                case 'h3':
                  return (
                    <h3 key={idx} className="text-sm font-semibold text-[#e6dccb] pt-2">
                      {renderInline(block.text)}
                    </h3>
                  );
                case 'hr':
                  return <hr key={idx} className="border-[#ede8df]/12 my-3" />;
                case 'quote':
                  return (
                    <blockquote
                      key={idx}
                      className="border-l-2 border-[#d6a25e]/70 pl-3.5 py-1 text-xs sm:text-[13px] text-[#e2d9c9]"
                    >
                      {renderInline(block.text)}
                    </blockquote>
                  );
                case 'code':
                  return (
                    <pre
                      key={idx}
                      className="overflow-x-auto rounded border border-[#ede8df]/12 bg-[#0c0e11]/85 p-3 text-[11px] font-mono-tabular leading-relaxed text-[#cfc8bb]"
                    >
                      <code>{block.code}</code>
                    </pre>
                  );
                case 'list':
                  return (
                    <ul key={idx} className="list-disc pl-5 space-y-1.5">
                      {block.items.map((item, li) => (
                        <li key={li}>{renderInline(item)}</li>
                      ))}
                    </ul>
                  );
                case 'table':
                  return (
                    <div key={idx} className="overflow-x-auto rounded border border-[#ede8df]/12">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#ede8df]/14 bg-[#181b20]/75">
                            {block.headers.map((h, hi) => (
                              <th
                                key={hi}
                                className="px-3 py-2 font-semibold text-[#ede8df] whitespace-nowrap"
                              >
                                {renderInline(h)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ede8df]/10">
                          {block.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-3 py-2 align-top text-[#c8c1b4]">
                                  {renderInline(cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                case 'paragraph':
                default:
                  return <p key={idx}>{renderInline(block.text)}</p>;
              }
            })}
          </article>
        </div>
      </div>
    </div>
  );
};
