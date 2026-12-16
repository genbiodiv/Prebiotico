import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { formatPresetDescription } from '../simulation/annotations';
import { getUiStrings } from '../simulation/i18n';
import {
  TRAJECTORY_PRESETS,
  type ExplanationDepth,
  type Language,
  type TrajectoryPreset,
} from '../simulation/types';

interface TrajectoryDrawerProps {
  currentSeed: string;
  depth: ExplanationDepth;
  lang: Language;
  dockCollapsed: boolean;
  onSelectPreset: (preset: TrajectoryPreset) => void;
  onApplyCustomSeed: (seed: string) => void;
  onResetTimeline: () => void;
  onClose: () => void;
}

export const TrajectoryDrawer: React.FC<TrajectoryDrawerProps> = ({
  currentSeed,
  depth,
  lang,
  dockCollapsed,
  onSelectPreset,
  onApplyCustomSeed,
  onResetTimeline,
  onClose,
}) => {
  const [seedDraft, setSeedDraft] = useState(currentSeed);
  const ui = getUiStrings(lang);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = seedDraft.trim();
    if (cleaned) {
      onApplyCustomSeed(cleaned);
    }
  };

  return (
    <aside
      aria-label={ui.trajectoryDrawer.panelAria}
      data-testid="trajectory-drawer"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed right-4 sm:right-6 top-[78px] sm:top-[84px] z-30 w-[min(340px,calc(100vw-32px))] bg-[#101215]/94 border border-[#ede8df]/16 rounded-md text-[#ede8df] flex flex-col overflow-hidden transition-all duration-150 ${
        dockCollapsed
          ? 'max-h-[min(600px,calc(100dvh-144px))]'
          : 'max-h-[min(540px,calc(100dvh-250px))]'
      }`}
    >
      <div className="shrink-0 px-4 py-3 border-b border-[#ede8df]/10 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#f3ede2]">{ui.trajectoryDrawer.title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.trajectoryDrawer.closeAria}
          className="p-1 text-[#a39d92] hover:text-[#ede8df] rounded transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div
        data-testid="trajectory-scroll-body"
        className="flex-1 min-h-0 px-4 py-3 overflow-y-auto overscroll-contain touch-pan-y sim-scroll"
      >
        <p className="text-xs leading-relaxed text-[#a8a194]">
          {ui.trajectoryDrawer.intro[depth]}
        </p>

        <div className="mt-3 space-y-1.5">
          {TRAJECTORY_PRESETS.map((preset) => {
            const active = preset.seed.toLowerCase() === currentSeed.toLowerCase();
            const presetLabel = ui.trajectoryDrawer.presetLabels[preset.id] ?? preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSeedDraft(preset.seed);
                  onSelectPreset(preset);
                }}
                className={`w-full text-left px-3 py-2 rounded border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#c8924a]/18 border-[#c8924a]/50 text-[#f5efe4]'
                    : 'bg-[#181b20]/70 border-[#ede8df]/10 text-[#d4cdc0] hover:border-[#ede8df]/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">{presetLabel}</span>
                  <span className="text-[10px] font-mono-tabular text-[#9c968a]">{preset.seed}</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#9c968a]">
                  {formatPresetDescription(preset.id, depth, lang)}
                </p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-3 pt-3 border-t border-[#ede8df]/12">
          <label htmlFor="custom-seed-input" className="block text-[11px] text-[#a8a194] mb-1.5">
            {ui.trajectoryDrawer.customSeedLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="custom-seed-input"
              type="text"
              value={seedDraft}
              onChange={(e) => setSeedDraft(e.target.value)}
              placeholder={ui.trajectoryDrawer.customSeedPlaceholder}
              className="flex-1 min-w-0 bg-[#181b20] border border-[#ede8df]/18 rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#ede8df] focus:outline-none focus:border-[#d6a25e]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium bg-[#ede8df]/12 hover:bg-[#ede8df]/20 text-[#f4eee3] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {ui.trajectoryDrawer.apply}
            </button>
          </div>
        </form>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-[11px] font-mono-tabular text-[#8f897e]">
            {ui.trajectoryDrawer.activePrefix}: {currentSeed}
          </span>
          <button
            type="button"
            onClick={onResetTimeline}
            className="inline-flex items-center gap-1.5 text-xs text-[#c8c1b4] hover:text-[#f4eee3] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ui.trajectoryDrawer.resetToCycle1}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
