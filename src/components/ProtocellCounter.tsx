import React from 'react';
import { BookOpen } from 'lucide-react';
import { formatTrajectoryStatus } from '../simulation/annotations';
import { getUiStrings } from '../simulation/i18n';
import type { ExplanationDepth, Language, SimulationState } from '../simulation/types';

interface ProtocellCounterProps {
  metrics: SimulationState['metrics'];
  polymerCount: number;
  depth: ExplanationDepth;
  lang: Language;
  showAnnotations: boolean;
  onToggleAnnotations: () => void;
}

export const ProtocellCounter: React.FC<ProtocellCounterProps> = ({
  metrics,
  polymerCount,
  depth,
  lang,
  showAnnotations,
  onToggleAnnotations,
}) => {
  const ui = getUiStrings(lang);
  const statusInfo = formatTrajectoryStatus(metrics.status, depth, lang);

  return (
    <section
      aria-label={ui.counter.ariaLabel}
      data-testid="protocell-counter"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="pointer-events-auto shrink-0 w-[min(308px,calc(100vw-24px))] bg-[#0f1114]/86 border border-[#ede8df]/14 rounded-md px-3 py-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-mono-tabular uppercase tracking-[0.1em] text-[#b7b0a3] whitespace-nowrap">
          {ui.counter.title}
        </h2>

        <button
          type="button"
          onClick={onToggleAnnotations}
          aria-pressed={showAnnotations}
          data-testid="btn-notes"
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
            showAnnotations
              ? 'bg-[#c8924a]/24 text-[#f4d8ad] border border-[#c8924a]/45'
              : 'text-[#d4cdc0] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 border border-transparent'
          }`}
          title={ui.topBar.notesTitle}
        >
          <BookOpen className="w-3 h-3" aria-hidden="true" />
          <span>{ui.counter.notesAction}</span>
        </button>
      </div>

      <div className="mt-1.5 grid grid-cols-[1fr_1.18fr_0.82fr] gap-2 font-mono-tabular">
        <div className="min-w-0">
          <div
            className="text-base sm:text-[17px] leading-none font-semibold text-[#f5efe4]"
            data-testid="counter-protocells"
          >
            {metrics.protocellCount}
          </div>
          <div className="mt-0.5 text-[10px] text-[#9e978b] whitespace-nowrap">
            {ui.counter.protocells}
          </div>
        </div>

        <div className="min-w-0 border-l border-[#ede8df]/10 pl-2">
          <div
            className="text-base sm:text-[17px] leading-none font-semibold text-[#7bc9ad]"
            data-testid="counter-marine-cells"
          >
            {metrics.marineCellCount}
          </div>
          <div className="mt-0.5 text-[10px] text-[#9e978b] whitespace-nowrap">
            {ui.counter.marineCells}
          </div>
        </div>

        <div className="min-w-0 border-l border-[#ede8df]/10 pl-2">
          <div
            className="text-base sm:text-[17px] leading-none font-semibold text-[#e2b36f]"
            data-testid="counter-polymers"
          >
            {polymerCount}
          </div>
          <div className="mt-0.5 text-[10px] text-[#9e978b] whitespace-nowrap">
            {ui.counter.polymers}
          </div>
        </div>
      </div>

      <div className="mt-1.5 pt-1 border-t border-[#ede8df]/10 flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
        <span
          className={
            metrics.status === 'population-extinct'
              ? 'text-[#d9846c] truncate'
              : 'text-[#b7b0a3] truncate'
          }
          data-testid="counter-status"
        >
          {statusInfo.label}
        </span>
        {metrics.status === 'population-extinct' && (
          <span className="text-[#c9725b] shrink-0">{ui.extinctShort[depth]}</span>
        )}
      </div>
    </section>
  );
};
