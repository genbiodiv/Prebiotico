import React from 'react';
import { BookOpen, Flame, FlaskConical, HelpCircle, Maximize2, PenTool, Thermometer, Volume2, VolumeX } from 'lucide-react';
import { formatEpisodeLabel } from '../simulation/annotations';
import { getScalePresetLabel, getUiStrings } from '../simulation/i18n';
import type { ScaleBarReadout } from '../simulation/scales';
import {
  TRAJECTORY_PRESETS,
  type EnvironmentalConditions,
  type EnvironmentalEpisode,
  type ExplanationDepth,
  type Language,
  type VisualAesthetic,
} from '../simulation/types';

interface TopBarOverlayProps {
  cycleTime: number;
  env: EnvironmentalConditions;
  scaleBar: ScaleBarReadout;
  seed: string;
  depth: ExplanationDepth;
  lang: Language;
  aesthetic: VisualAesthetic;
  showConditions: boolean;
  showTrajectories: boolean;
  musicEnabled: boolean;
  onChangeLang: (next: Language) => void;
  onToggleAesthetic: () => void;
  onEnterFullscreen: () => void;
  onOpenReadme: () => void;
  onOpenGuide: () => void;
  onToggleMusic: () => void;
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
  depth,
  lang,
  aesthetic,
  showConditions,
  showTrajectories,
  musicEnabled,
  onChangeLang,
  onToggleAesthetic,
  onEnterFullscreen,
  onOpenReadme,
  onOpenGuide,
  onToggleMusic,
  onToggleConditions,
  onToggleTrajectories,
}) => {
  const ui = getUiStrings(lang);
  const cycleDisplay = Math.floor(cycleTime) + 1;
  const waterPct = Math.round(env.waterLevel * 100);
  const episodeLabel = formatEpisodeLabel(env.episode, depth, false, lang);
  const episodeColor = EPISODE_COLOR[env.episode];
  const regimeLabel = getScalePresetLabel(scaleBar.regime, lang);

  const matchedPreset = TRAJECTORY_PRESETS.find(
    (p) => p.seed.toLowerCase() === seed.toLowerCase(),
  );
  const activeExperimentLabel = matchedPreset
    ? (ui.trajectoryDrawer.presetLabels[matchedPreset.id] ?? matchedPreset.label)
    : seed;

  const uvText =
    env.uvFlux >= 0.72
      ? ui.uvLevel.high
      : env.uvFlux >= 0.42
        ? ui.uvLevel.mod
        : ui.uvLevel.low;

  const oxygenDisplay =
    env.oxygenPercent % 1 === 0 ? env.oxygenPercent.toFixed(0) : env.oxygenPercent.toFixed(1);

  return (
    <header className="pointer-events-none shrink-0 w-full flex flex-wrap md:flex-nowrap items-start justify-between gap-2.5">
      {/* Top-Left: Compact Editorial Identity + Quiet Utilities */}
      <div
        onWheel={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="pointer-events-auto select-none bg-[#0f1114]/84 border border-[#ede8df]/13 rounded-md px-3 py-2 shrink-0 max-w-full"
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-xl sm:text-[22px] leading-none font-medium tracking-[0.02em] text-[#f2ece1] whitespace-nowrap">
            {ui.appTitle}
          </h1>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleAesthetic}
              aria-pressed={aesthetic === 'sketch'}
              aria-label={
                aesthetic === 'sketch'
                  ? ui.topBar.aestheticToVolcanicTitle
                  : ui.topBar.aestheticToSketchTitle
              }
              data-testid="btn-aesthetic-toggle"
              className={`inline-flex items-center justify-center p-1 min-w-[26px] min-h-[26px] rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
                aesthetic === 'sketch'
                  ? 'bg-[#c8924a]/22 text-[#f0d3a8] hover:bg-[#c8924a]/32'
                  : 'text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10'
              }`}
              title={
                aesthetic === 'sketch'
                  ? ui.topBar.aestheticToVolcanicTitle
                  : ui.topBar.aestheticToSketchTitle
              }
            >
              {aesthetic === 'sketch' ? (
                <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              aria-pressed={musicEnabled}
              aria-label={musicEnabled ? ui.topBar.musicOn : ui.topBar.musicOff}
              data-testid="btn-music-toggle"
              className={`inline-flex items-center justify-center p-1 min-w-[26px] min-h-[26px] rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] ${
                musicEnabled
                  ? 'bg-[#c8924a]/22 text-[#f0d3a8] hover:bg-[#c8924a]/32'
                  : 'text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10'
              }`}
              title={musicEnabled ? ui.topBar.musicOnTitle : ui.topBar.musicOffTitle}
            >
              {musicEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onEnterFullscreen}
              aria-label={ui.topBar.fullscreenEnter}
              data-testid="btn-fullscreen-enter"
              className="inline-flex items-center justify-center p-1 min-w-[26px] min-h-[26px] text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e]"
              title={ui.topBar.fullscreenEnterTitle}
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenReadme}
              aria-label={ui.topBar.readme}
              data-testid="btn-readme"
              className="inline-flex items-center justify-center p-1 min-w-[26px] min-h-[26px] text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e]"
              title={ui.topBar.readmeTitle}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              aria-label={ui.topBar.guide}
              data-testid="btn-guide"
              className="inline-flex items-center justify-center p-1 min-w-[26px] min-h-[26px] text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e]"
              title={ui.topBar.guideTitle}
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <div
              role="group"
              aria-label={ui.topBar.languageLabel}
              data-testid="topbar-language-switcher"
              className="inline-flex items-center border border-[#ede8df]/14 rounded p-0.5 bg-[#0c0e11]/75"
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

        <div className="mt-1 flex items-center gap-x-1.5 text-[10.5px] text-[#b7b0a3] font-mono-tabular whitespace-nowrap">
          <span className="hidden xl:inline shrink-0">{ui.epochLabel}</span>
          <span aria-hidden="true" className="hidden xl:inline text-[#ede8df]/30 shrink-0">
            ·
          </span>
          <span className="text-[#e6dccb] shrink-0" data-testid="cycle-counter">
            {ui.cycleWord} {cycleDisplay}
          </span>
          <span aria-hidden="true" className="text-[#ede8df]/30 shrink-0">
            ·
          </span>
          <span className={`${episodeColor}`} data-testid="phase-label">
            {episodeLabel}
          </span>
        </div>
      </div>

      {/* Quiet Top-Center Scale Compass (Flex sibling — only shown at xl+ where wide open sky is guaranteed) */}
      <div
        className="pointer-events-none hidden xl:flex items-center gap-2.5 bg-[#0f1114]/76 border border-[#ede8df]/12 rounded-md px-3 py-1.5 select-none shrink-0"
        aria-label={ui.topBar.scaleBarAria}
      >
        <div className="flex flex-col items-end">
          <span
            className="text-[11px] font-medium text-[#ede8df] leading-tight whitespace-nowrap"
            data-testid="scale-regime"
          >
            {regimeLabel}
          </span>
          <span
            className="text-[10.5px] font-mono-tabular text-[#b7b0a3] leading-tight whitespace-nowrap"
            data-testid="scale-bar-value"
          >
            {scaleBar.formatted}
          </span>
        </div>
        <div
          className="relative h-3 flex items-end shrink-0"
          style={{ width: `${Math.min(scaleBar.barWidthPx, 72)}px` }}
          aria-hidden="true"
        >
          <div className="w-full h-[1.5px] bg-[#e5dccb]" />
          <div className="absolute left-0 bottom-0 w-[1.5px] h-2 bg-[#e5dccb]" />
          <div className="absolute right-0 bottom-0 w-[1.5px] h-2 bg-[#e5dccb]" />
        </div>
      </div>

      {/* Top-Right Focal Pair: Las Condiciones + Los Experimentos (Flex siblings — cannot collide with Left or Center!) */}
      <div
        onWheel={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        className="pointer-events-auto flex items-stretch gap-2 min-w-0 shrink-0"
      >
        {/* FOCAL POINT: Las Condiciones */}
        <button
          type="button"
          onClick={onToggleConditions}
          aria-pressed={showConditions}
          data-testid="btn-conditions"
          title={ui.topBar.conditionsTitle}
          className={`text-left rounded-md px-3 py-1.5 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] flex flex-col justify-center ${
            showConditions
              ? 'bg-[#191612]/92 border-[#c8924a]/60 text-[#f5efe4]'
              : 'bg-[#0f1114]/86 border-[#ede8df]/14 hover:border-[#ede8df]/28 text-[#ede8df]'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#e6dccb] whitespace-nowrap">
              <Thermometer
                className={`w-3.5 h-3.5 ${showConditions ? 'text-[#e2b36f]' : 'text-[#b7b0a3]'}`}
                aria-hidden="true"
              />
              <span>{ui.topBar.conditions}</span>
            </span>
            <span
              className="hidden 2xl:inline text-[10px] font-mono-tabular text-[#9e978b] whitespace-nowrap"
              title={ui.topBar.uvTitle}
            >
              UV {uvText}
            </span>
          </div>

          <div
            className="hidden sm:flex mt-1 items-center gap-x-1.5 text-[10.5px] font-mono-tabular text-[#c8c1b4] whitespace-nowrap"
            aria-label={ui.topBar.envAria}
          >
            <span title={ui.topBar.tempTitle}>{env.temperatureC.toFixed(0)} °C</span>
            <span aria-hidden="true" className="text-[#ede8df]/25">
              ·
            </span>
            <span title={ui.topBar.waterTitle}>H₂O {waterPct}%</span>
            <span aria-hidden="true" className="hidden lg:inline text-[#ede8df]/25">
              ·
            </span>
            <span
              title={ui.topBar.co2Title}
              className={`hidden lg:inline ${env.episode === 'volcanic' ? 'text-[#e0a272]' : ''}`}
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
              O₂ {oxygenDisplay}%
            </span>
            {env.seaLevelOffsetM !== 0 && (
              <>
                <span aria-hidden="true" className="hidden lg:inline text-[#ede8df]/25">
                  ·
                </span>
                <span
                  title={ui.topBar.seaTitle}
                  className={`hidden lg:inline ${env.seaLevelOffsetM >= 16 ? 'text-[#7bc2d1]' : 'text-[#89b9c7]'}`}
                  data-testid="sealevel-readout"
                >
                  {ui.seaShort}{' '}
                  {env.seaLevelOffsetM > 0 ? `+${env.seaLevelOffsetM}` : env.seaLevelOffsetM}m
                </span>
              </>
            )}
          </div>
        </button>

        {/* FOCAL POINT: Los Experimentos */}
        <button
          type="button"
          onClick={onToggleTrajectories}
          aria-pressed={showTrajectories}
          data-testid="btn-seeds"
          title={ui.topBar.experimentsTitle(seed)}
          className={`text-left rounded-md px-3 py-1.5 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#d6a25e] flex flex-col justify-center max-w-[172px] ${
            showTrajectories
              ? 'bg-[#191612]/92 border-[#c8924a]/60 text-[#f5efe4]'
              : 'bg-[#0f1114]/86 border-[#ede8df]/14 hover:border-[#ede8df]/28 text-[#ede8df]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#e6dccb] whitespace-nowrap">
            <FlaskConical
              className={`w-3.5 h-3.5 ${showTrajectories ? 'text-[#e2b36f]' : 'text-[#b7b0a3]'}`}
              aria-hidden="true"
            />
            <span>{ui.topBar.experiments}</span>
          </span>

          <span
            className="hidden sm:block mt-1 text-[10.5px] font-mono-tabular text-[#c8c1b4] truncate w-full"
            data-testid="active-experiment-label"
          >
            {activeExperimentLabel}
          </span>
        </button>
      </div>
    </header>
  );
};
