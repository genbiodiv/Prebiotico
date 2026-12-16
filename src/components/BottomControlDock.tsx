import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  FastForward,
  Pause,
  Play,
  Rewind,
  RotateCcw,
} from 'lucide-react';
import {
  formatEpisodeLabel,
  formatMilestoneCopy,
  getDepthOptions,
} from '../simulation/annotations';
import { getScalePresetLabel, getUiStrings } from '../simulation/i18n';
import {
  MAX_LOG_SCALE,
  MIN_LOG_SCALE,
  SCALE_PRESETS,
  getDominantScaleRegime,
} from '../simulation/scales';
import type {
  EnvironmentalEpisode,
  ExplanationDepth,
  Language,
  ProgressionMilestone,
} from '../simulation/types';

interface BottomControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  timeCycles: number;
  maxTimelineCycles: number;
  isPlaying: boolean;
  playbackSpeed: number; // negative = rewind, positive = forward
  episode: EnvironmentalEpisode;
  milestones: ProgressionMilestone[];
  depth: ExplanationDepth;
  lang: Language;
  logScale: number;
  onChangeDepth: (next: ExplanationDepth) => void;
  onTogglePlay: () => void;
  onRewind: () => void;
  onFastForward: () => void;
  onSetSpeed: (speed: number) => void;
  onScrubTime: (nextCycles: number) => void;
  onSetLogScale: (nextLogScale: number) => void;
  onResetCamera: () => void;
}

const SPEED_OPTIONS = [0.5, 1, 2.5, 6];

const EPISODE_COLOR: Record<EnvironmentalEpisode, string> = {
  rain: 'text-[#84b7c2]',
  volcanic: 'text-[#de8a54]',
  'solar-drying': 'text-[#d9a85b]',
  migration: 'text-[#6ec4a6]',
};

export const BottomControlDock: React.FC<BottomControlDockProps> = ({
  collapsed,
  onToggleCollapsed,
  timeCycles,
  maxTimelineCycles,
  isPlaying,
  playbackSpeed,
  episode,
  milestones,
  depth,
  lang,
  logScale,
  onChangeDepth,
  onTogglePlay,
  onRewind,
  onFastForward,
  onSetSpeed,
  onScrubTime,
  onSetLogScale,
  onResetCamera,
}) => {
  const ui = getUiStrings(lang);
  const depthOptions = getDepthOptions(lang);
  const activeRegime = getDominantScaleRegime(logScale);
  const absSpeed = Math.abs(playbackSpeed);
  const isReversing = playbackSpeed < 0 && isPlaying;
  const epLabel = formatEpisodeLabel(episode, depth, true, lang);
  const epColor = EPISODE_COLOR[episode];

  // Invert slider value so dragging RIGHT zooms IN (km -> nm), intuitive for microscopes!
  const zoomProgress = ((MAX_LOG_SCALE - logScale) / (MAX_LOG_SCALE - MIN_LOG_SCALE)) * 100;

  return (
    <div
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className="pointer-events-none shrink-0 w-full flex flex-col items-center"
    >
      {/* Collapse / Expand Cinema Toggle Tab */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-[#cfc8bb] hover:text-[#f5efe4] bg-[#101215]/86 border border-[#ede8df]/14 border-b-0 rounded-t-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6a25e]"
        title={ui.dock.toggleControlsTitle}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ui.dock.showControls}</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ui.dock.hideControls}</span>
          </>
        )}
      </button>

      {/* Unified Horizontal Scientific Control Dock (No backdrop-blur over WebGL) */}
      {!collapsed && (
        <section
          aria-label={ui.dock.dockAria}
          data-testid="time-cycles-board"
          className="pointer-events-auto w-[min(880px,100%)] bg-[#101215]/88 border border-[#ede8df]/15 rounded-md px-3.5 py-2 sm:px-4 sm:py-2.5 flex flex-col gap-2"
        >
          {/* Progression Recap Strip + 3-Tier Explanation Depth Switcher */}
          <div className="flex items-center justify-between gap-2.5">
            <div
              className="flex items-center gap-1 overflow-x-auto pb-0.5 text-[11px] font-mono-tabular min-w-0"
              aria-label={ui.dock.progressionAria}
              data-testid="progression-strip"
            >
              {milestones.map((m, idx) => {
                const isExt = m.id === 'extinction';
                const copy = formatMilestoneCopy(m, depth, lang);
                return (
                  <React.Fragment key={m.id}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#ede8df]/22 select-none">
                        →
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onScrubTime(m.targetCycleHint)}
                      aria-current={m.active ? 'step' : undefined}
                      className={`px-1.5 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        m.active
                          ? isExt
                            ? 'bg-[#c9725b]/22 text-[#e89d87] border border-[#c9725b]/45'
                            : 'bg-[#c8924a]/22 text-[#f4d8ad] border border-[#c8924a]/45'
                          : m.completed
                            ? 'text-[#8fc0b1] hover:bg-[#ede8df]/8 border border-transparent'
                            : 'text-[#8e887d] hover:text-[#d4cdc0] hover:bg-[#ede8df]/6 border border-transparent'
                      }`}
                      title={copy.summary}
                    >
                      <span>
                        {m.order}. {copy.shortLabel}
                      </span>
                      {m.cycleReached !== null && (
                        <span className="ml-1 opacity-65">c{m.cycleReached + 1}</span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Compact 3-Tier Depth Selector (Simple | Process | Molecular) */}
            <div
              className="hidden sm:inline-flex items-center border border-[#ede8df]/12 rounded p-0.5 shrink-0"
              role="group"
              aria-label={ui.dock.languageDepthAria}
              data-testid="dock-depth-switcher"
            >
              {depthOptions.map((opt) => {
                const selected = depth === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDepth(opt.id)}
                    aria-pressed={selected}
                    title={ui.dock.languageDepthTitle(opt.label, opt.description)}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#c8924a]/24 text-[#f4d8ad]'
                        : 'text-[#9e978b] hover:text-[#ede8df]'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 1: Reversible Temporal Exploration */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onRewind}
                aria-label={ui.dock.rewindAria}
                className={`p-2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6a25e] ${
                  isReversing
                    ? 'bg-[#c8924a]/25 text-[#f2d6ab]'
                    : 'text-[#cfc8bb] hover:text-[#f5efe4] hover:bg-[#ede8df]/10'
                }`}
                title={ui.dock.rewindTitle}
              >
                <Rewind className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? ui.dock.pauseAria : ui.dock.playAria}
                data-testid="btn-play-pause"
                className="p-2 min-w-[36px] min-h-[34px] inline-flex items-center justify-center rounded bg-[#ede8df]/12 hover:bg-[#ede8df]/20 text-[#f5efe4] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6a25e]"
                title={ui.dock.playPauseTitle}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onFastForward}
                aria-label={ui.dock.fastForwardAria}
                className={`p-2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6a25e] ${
                  isPlaying && playbackSpeed > 1.5
                    ? 'bg-[#c8924a]/25 text-[#f2d6ab]'
                    : 'text-[#cfc8bb] hover:text-[#f5efe4] hover:bg-[#ede8df]/10'
                }`}
                title={ui.dock.fastForwardTitle}
              >
                <FastForward className="w-4 h-4" />
              </button>

              {/* Speed Multiplier Selector */}
              <div className="ml-1 flex items-center border border-[#ede8df]/12 rounded p-0.5">
                {SPEED_OPTIONS.map((spd) => {
                  const selected = Math.abs(absSpeed - spd) < 0.1;
                  return (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onSetSpeed(playbackSpeed < 0 ? -spd : spd)}
                      className={`px-1.5 py-1 text-[11px] font-mono-tabular rounded transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-[#c8924a]/24 text-[#f4d8ad]'
                          : 'text-[#a39d92] hover:text-[#ede8df]'
                      }`}
                      aria-label={ui.dock.setSpeedAria(spd)}
                    >
                      {spd}×
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Continuous Reversible Timeline Scrubber */}
            <div className="flex-1 flex items-center gap-3 min-w-0">
              <label htmlFor="timeline-scrubber" className="sr-only">
                {ui.dock.timelineLabel}
              </label>
              <input
                id="timeline-scrubber"
                type="range"
                min={0}
                max={maxTimelineCycles}
                step={0.02}
                value={Math.min(maxTimelineCycles, timeCycles)}
                onChange={(e) => onScrubTime(parseFloat(e.target.value))}
                className="sim-slider flex-1 min-w-0"
              />
              <div className="text-[11px] font-mono-tabular text-[#c8c1b4] whitespace-nowrap shrink-0 flex items-center gap-2">
                <span>
                  {(timeCycles + 1).toFixed(1)} {ui.cycleAbbrev}
                </span>
                <span aria-hidden="true" className="text-[#ede8df]/25">
                  ·
                </span>
                <span className={`${epColor} min-w-[66px] text-right`}>{epLabel}</span>
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-[#ede8df]/10" aria-hidden="true" />

          {/* Row 2: Continuous Logarithmic Spatial Zoom (km -> nm) */}
          <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
            {/* 5 Scale Regime Direct Jump Buttons */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 md:pb-0">
              {SCALE_PRESETS.map((preset) => {
                const isActive = activeRegime === preset.id;
                const localizedLabel = getScalePresetLabel(preset.id, lang);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSetLogScale(preset.targetLogScale)}
                    aria-pressed={isActive}
                    data-testid={`scale-btn-${preset.id}`}
                    className={`px-2.5 py-1.5 min-h-[32px] text-xs rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#d6a25e] ${
                      isActive
                        ? 'bg-[#c8924a]/24 text-[#f5dab0] border border-[#c8924a]/45'
                        : 'text-[#c2bbb0] hover:text-[#f5efe4] hover:bg-[#ede8df]/8 border border-transparent'
                    }`}
                    title={ui.dock.zoomToTitle(localizedLabel, preset.shortcut)}
                  >
                    <span>{localizedLabel}</span>
                    <span className="ml-1.5 text-[10px] font-mono-tabular opacity-75">
                      {preset.unitLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Logarithmic Zoom Scrubber + View Reset */}
            <div className="flex-1 flex items-center gap-2.5 min-w-0">
              <span className="text-[10px] font-mono-tabular text-[#9b9589] shrink-0">km</span>
              <label htmlFor="spatial-scale-scrubber" className="sr-only">
                {ui.dock.zoomLabel}
              </label>
              <input
                id="spatial-scale-scrubber"
                type="range"
                min={0}
                max={100}
                step={0.25}
                value={zoomProgress}
                onChange={(e) => {
                  const pct = parseFloat(e.target.value) / 100;
                  const nextLog = MAX_LOG_SCALE - pct * (MAX_LOG_SCALE - MIN_LOG_SCALE);
                  onSetLogScale(nextLog);
                }}
                className="sim-slider flex-1 min-w-0"
              />
              <span className="text-[10px] font-mono-tabular text-[#9b9589] shrink-0">nm</span>

              <button
                type="button"
                onClick={onResetCamera}
                aria-label={ui.dock.resetCameraAria}
                title={ui.dock.resetCameraTitle}
                className="p-1.5 text-[#a39d92] hover:text-[#ede8df] rounded transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
