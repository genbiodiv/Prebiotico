import React from 'react';
import { BookOpen, HelpCircle, SlidersHorizontal, Thermometer } from 'lucide-react';
import { formatEpisodeLabel } from '../simulation/annotations';
import { getScalePresetLabel, getUiStrings } from '../simulation/i18n';
import type { ScaleBarReadout } from '../simulation/scales';
import type {
  EnvironmentalConditions,
  EnvironmentalEpisode,
  ExplanationDepth,
  Language,
  TrajectoryStatus,
} from '../simulation/types';

interface TopBarOverlayProps {
  cycleTime: number;
  env: EnvironmentalConditions;
  scaleBar: ScaleBarReadout;
  seed: string;
  status: TrajectoryStatus;
  depth: ExplanationDepth;
  lang: Language;
  showAnnotations: boolean;
  showConditions: boolean;
  showTrajectories: boolean;
  onChangeLang: (next: Language) => void;
  onOpenGuide: () => void;
  onToggleAnnotations: () => void;
  onToggleConditions: () => void;
  onToggleTrajectories: () => void;
}

const EPISODE_COLOR: Record<EnvironmentalEpisode, string> = {
  rain: 'text-[#84b7c2]',
  volcanic: 'text-[#de8a54]',
  'solar-drying': 'text-[#d9a85b]',
  migration: 'text-[#6ec4a6]',
};

export const TopBarOverlay: React.FC<TopBarOverlayProps> = ({
  cycleTime,
  env,
  scaleBar,
  seed,
  status,
  depth,
  lang,
  showAnnotations,
  showConditions,
  showTrajectories,
  onChangeLang,
  onOpenGuide,
  onToggleAnnotations,
  onToggleConditions,
  onToggleTrajectories,
}) => {
  const ui = getUiStrings(lang);
  const cycleDisplay = Math.floor(cycleTime) + 1;
  const waterPct = Math.round(env.waterLevel * 100);
  const episodeLabel = formatEpisodeLabel(env.episode, depth, false, lang);
  const episodeColor = EPISODE_COLOR[env.episode];
  const regimeLabel = getScalePresetLabel(scaleBar.regime, lang);

  const uvText =
    env.uvFlux >= 0.72
      ? ui.uvLevel.high
      : env.uvFlux >= 0.42
        ? ui.uvLevel.mod
        : ui.uvLevel.low;

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex flex-wrap lg:flex-nowrap items-start justify-between gap-2.5 px-4 py-3.5 sm:px-6 sm:py-4">
      {/* Top-Left: Minimal Editorial Title & Unboxed Cycle / Episode Metadata */}
      <div className="pointer-events-auto select-none shrink-0">
        <div className="inline-block bg-[#0f1114]/78 border border-[#ede8df]/12 px-3 py-2 rounded-md">
          <h1 className="font-display text-2xl sm:text-[26px] leading-none font-medium tracking-[0.02em] text-[#f2ece1] whitespace-nowrap">
            {ui.appTitle}
          </h1>
          <div className="mt-1.5 flex items-center gap-x-1.5 text-[11px] text-[#b7b0a3] font-mono-tabular whitespace-nowrap">
            <span>{ui.epochLabel}</span>
            <span aria-hidden="true" className="text-[#ede8df]/30">
              /
            </span>
            <span className="text-[#e6dccb]" data-testid="cycle-counter">
              {ui.cycleWord} {cycleDisplay}
            </span>
            <span aria-hidden="true" className="text-[#ede8df]/30">
              ·
            </span>
            <span className={episodeColor} data-testid="phase-label">
              {episodeLabel}
            </span>
            {status === 'population-extinct' && (
              <>
                <span aria-hidden="true" className="text-[#ede8df]/30">
                  ·
                </span>
                <span className="text-[#c9725b]">{ui.extinctShort[depth]}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Top-Right: Precision Physical Scale Bar, Environmental Conditions & Utility Toggles */}
      <div className="pointer-events-auto flex flex-col items-end gap-2 min-w-0">
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-end gap-2 xl:gap-2.5 bg-[#0f1114]/84 border border-[#ede8df]/12 px-3 py-2 rounded-md">
          {/* Physical Scale Bar */}
          <div className="flex items-center gap-2" aria-label={ui.topBar.scaleBarAria}>
            <div className="flex flex-col items-end">
              <span
                className="text-[11px] font-medium text-[#ede8df] leading-tight whitespace-nowrap"
                data-testid="scale-regime"
              >
                {regimeLabel}
              </span>
              <span
                className="text-[11px] font-mono-tabular text-[#b7b0a3] leading-tight whitespace-nowrap"
                data-testid="scale-bar-value"
              >
                {scaleBar.formatted}
              </span>
            </div>
            <div
              className="relative h-3 flex items-end shrink-0"
              style={{ width: `${Math.min(scaleBar.barWidthPx, 86)}px` }}
              aria-hidden="true"
            >
              <div className="w-full h-[1.5px] bg-[#e5dccb]" />
              <div className="absolute left-0 bottom-0 w-[1.5px] h-2 bg-[#e5dccb]" />
              <div className="absolute right-0 bottom-0 w-[1.5px] h-2 bg-[#e5dccb]" />
            </div>
          </div>

          <div className="hidden xl:block h-6 w-px bg-[#ede8df]/14 shrink-0" aria-hidden="true" />

          {/* Unboxed Environmental Conditions (Desktop xl+) */}
          <div
            className="hidden xl:flex items-center gap-2 text-[11px] font-mono-tabular text-[#c8c1b4] whitespace-nowrap"
            aria-label={ui.topBar.envAria}
          >
            <span title={ui.topBar.tempTitle}>{env.temperatureC.toFixed(0)} °C</span>
            <span aria-hidden="true" className="text-[#ede8df]/25">
              ·
            </span>
            <span title={ui.topBar.waterTitle}>H₂O {waterPct}%</span>
            <span aria-hidden="true" className="text-[#ede8df]/25">
              ·
            </span>
            <span
              title={ui.topBar.co2Title}
              className={env.episode === 'volcanic' ? 'text-[#e0a272]' : undefined}
              data-testid="co2-readout"
            >
              CO₂ {env.co2Percent.toFixed(1)}%
            </span>
            <span aria-hidden="true" className="text-[#ede8df]/25">
              ·
            </span>
            <span
              title={ui.topBar.o2Title}
              className={env.oxygenPercent > 0 ? 'text-[#8ecbe6]' : undefined}
              data-testid="o2-readout"
            >
              O₂ {env.oxygenPercent % 1 === 0 ? env.oxygenPercent.toFixed(0) : env.oxygenPercent.toFixed(1)}%
            </span>
            {env.seaLevelOffsetM !== 0 && (
              <>
                <span aria-hidden="true" className="text-[#ede8df]/25">
                  ·
                </span>
                <span
                  title={ui.topBar.seaTitle}
                  className={env.seaLevelOffsetM >= 16 ? 'text-[#7bc2d1]' : 'text-[#89b9c7]'}
                  data-testid="sealevel-readout"
                >
                  {ui.seaShort}{' '}
                  {env.seaLevelOffsetM > 0 ? `+${env.seaLevelOffsetM}` : env.seaLevelOffsetM}m
                </span>
              </>
            )}
            <span aria-hidden="true" className="text-[#ede8df]/25">
              ·
            </span>
            <span title={ui.topBar.uvTitle}>UV {uvText}</span>
          </div>

          <div className="h-6 w-px bg-[#ede8df]/14 shrink-0" aria-hidden="true" />

          {/* Functional Overlay Toggles */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleConditions}
              aria-pressed={showConditions}
              data-testid="btn-conditions"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
                showConditions
                  ? 'bg-[#c8924a]/22 text-[#f0d3a8] border border-[#c8924a]/45'
                  : 'text-[#d4cdc0] hover:text-[#f5efe4] hover:bg-[#ede8df]/8 border border-transparent'
              }`}
              title={ui.topBar.conditionsTitle}
            >
              <Thermometer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.topBar.conditions}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAnnotations}
              aria-pressed={showAnnotations}
              data-testid="btn-notes"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
                showAnnotations
                  ? 'bg-[#c8924a]/22 text-[#f0d3a8] border border-[#c8924a]/45'
                  : 'text-[#d4cdc0] hover:text-[#f5efe4] hover:bg-[#ede8df]/8 border border-transparent'
              }`}
              title={ui.topBar.notesTitle}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.topBar.notes}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTrajectories}
              aria-pressed={showTrajectories}
              data-testid="btn-seeds"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
                showTrajectories
                  ? 'bg-[#c8924a]/22 text-[#f0d3a8] border border-[#c8924a]/45'
                  : 'text-[#d4cdc0] hover:text-[#f5efe4] hover:bg-[#ede8df]/8 border border-transparent'
              }`}
              title={ui.topBar.seedsTitle(seed)}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">{ui.topBar.seeds}</span>
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              aria-label={ui.topBar.guide}
              data-testid="btn-guide"
              className="inline-flex items-center justify-center p-1.5 min-w-[32px] min-h-[34px] text-[#c8c1b4] hover:text-[#f5efe4] hover:bg-[#ede8df]/8 rounded transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e]"
              title={ui.topBar.guideTitle}
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {/* Compact EN / ES Language Switcher */}
            <div
              role="group"
              aria-label={ui.topBar.languageLabel}
              data-testid="topbar-language-switcher"
              className="ml-0.5 inline-flex items-center border border-[#ede8df]/14 rounded p-0.5 bg-[#0c0e11]/70 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#9e978b] hover:text-[#ede8df]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                aria-pressed={lang === 'es'}
                className={`px-1.5 py-0.5 text-[10px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'es'
                    ? 'bg-[#c8924a]/26 text-[#f5dab0]'
                    : 'text-[#9e978b] hover:text-[#ede8df]'
                }`}
              >
                ES
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
