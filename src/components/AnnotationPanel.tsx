import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  formatEpistemicLabel,
  formatEventNote,
  formatMetricLabels,
  formatMilestoneCopy,
  formatTrajectoryStatus,
  getDepthOptions,
  selectAnnotation,
} from '../simulation/annotations';
import { getUiStrings } from '../simulation/i18n';
import type { ExplanationDepth, Language, ScaleRegime, SimulationState } from '../simulation/types';

interface AnnotationPanelProps {
  state: SimulationState;
  scaleRegime: ScaleRegime;
  depth: ExplanationDepth;
  lang: Language;
  dockCollapsed: boolean;
  onChangeDepth: (next: ExplanationDepth) => void;
  onJumpToCycle: (targetCycle: number) => void;
  onClose: () => void;
}

type PanelTab = 'context' | 'recap';

export const AnnotationPanel: React.FC<AnnotationPanelProps> = ({
  state,
  scaleRegime,
  depth,
  lang,
  dockCollapsed,
  onChangeDepth,
  onJumpToCycle,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('context');
  const ui = getUiStrings(lang);
  const depthOptions = getDepthOptions(lang);

  const annotation = selectAnnotation(
    scaleRegime,
    state.env.phase,
    state.metrics.status,
    state.env.episode,
    depth,
    lang,
  );
  const statusInfo = formatTrajectoryStatus(state.metrics.status, depth, lang);
  const metricLabels = formatMetricLabels(depth, lang);
  const eventNote = formatEventNote(state, depth, lang);
  const isExperimental = annotation.epistemic === 'experimental';

  // Compact SVG trajectory sparkline (Protocells & Max Polymer Length across cycles)
  const history = state.historySummary;
  const maxCyclesShown = Math.max(12, history.length);
  const w = 292;
  const h = 40;

  const cellPoints = history
    .map((pt, idx) => {
      const x = (idx / Math.max(1, maxCyclesShown - 1)) * w;
      const y = h - 4 - Math.min(1, pt.protocells / 40) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const polyPoints = history
    .map((pt, idx) => {
      const x = (idx / Math.max(1, maxCyclesShown - 1)) * w;
      const y = h - 4 - Math.min(1, pt.maxPolymerLength / 40) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const amphiphilePct = Math.round(state.metrics.amphiphileLevel * 100);
  const ashPct = Math.round(state.metrics.ashAccumulation * 100);

  return (
    <aside
      aria-label={ui.annotationsPanel.panelAria}
      data-testid="annotation-panel"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed left-4 sm:left-6 z-30 w-[min(372px,calc(100vw-32px))] bg-[#101215]/94 border border-[#ede8df]/16 rounded-md text-[#ede8df] flex flex-col overflow-hidden transition-all duration-150 ${
        dockCollapsed
          ? 'bottom-14 max-h-[min(620px,calc(100dvh-150px))]'
          : 'bottom-[198px] sm:bottom-[180px] max-h-[min(545px,calc(100dvh-276px))]'
      }`}
    >
      {/* Fixed Header: View Tabs + Close Button + 3-Tier Explanation Depth Switcher */}
      <div className="px-3.5 pt-2.5 pb-2 border-b border-[#ede8df]/10 shrink-0 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div role="tablist" aria-label={ui.annotationsPanel.tabsAria} className="flex items-center gap-1">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'context'}
              onClick={() => setActiveTab('context')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === 'context'
                  ? 'bg-[#c8924a]/22 text-[#f4d8ad]'
                  : 'text-[#a8a194] hover:text-[#f2ece1]'
              }`}
            >
              {ui.annotationsPanel.scaleNotesTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'recap'}
              onClick={() => setActiveTab('recap')}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                activeTab === 'recap'
                  ? 'bg-[#c8924a]/22 text-[#f4d8ad]'
                  : 'text-[#a8a194] hover:text-[#f2ece1]'
              }`}
            >
              {ui.annotationsPanel.cycleRecapTab}
            </button>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={ui.annotationsPanel.closeAria}
            className="p-1.5 min-w-[30px] min-h-[30px] inline-flex items-center justify-center text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#d6a25e]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Tier Scientific Depth Selector */}
        <div
          className="flex items-center justify-between gap-2"
          role="group"
          aria-label={ui.annotationsPanel.depthAria}
          data-testid="panel-depth-switcher"
        >
          <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8e887d]">
            {ui.annotationsPanel.depthLabel}
          </span>
          <div className="inline-flex items-center border border-[#ede8df]/12 rounded p-0.5 bg-[#0c0e11]/70">
            {depthOptions.map((opt) => {
              const selected = depth === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeDepth(opt.id)}
                  aria-pressed={selected}
                  title={opt.description}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#c8924a]/26 text-[#f4d8ad]'
                      : 'text-[#9e978b] hover:text-[#ede8df]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrollable Body (isolated from WebGL wheel zoom) */}
      <div
        data-testid="annotation-scroll-body"
        className="flex-1 min-h-0 px-4 py-3 overflow-y-auto overscroll-contain touch-pan-y sim-scroll"
      >
        {activeTab === 'context' ? (
          <>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular">
              <span
                className={isExperimental ? 'text-[#82b3a4]' : 'text-[#d9a459]'}
                data-testid="epistemic-classification"
              >
                {formatEpistemicLabel(annotation.epistemic, depth, false, lang)}
              </span>
            </div>
            <h2
              className="mt-1 text-sm font-semibold leading-snug text-[#f4eee3]"
              data-testid="annotation-title"
            >
              {annotation.title}
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-[#d7d0c3]" data-testid="annotation-summary">
              {annotation.summary}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#a8a194]">{annotation.mechanism}</p>
            <p className="mt-2 text-[11px] text-[#8d877b] italic">{annotation.citationNote}</p>

            {/* Live Causal Simulation State */}
            <div className="mt-3 pt-3 border-t border-[#ede8df]/12">
              <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#b8b1a4]">
                <span>{statusInfo.label}</span>
                <span
                  className={
                    statusInfo.epistemic === 'experimental' ? 'text-[#82b3a4]' : 'text-[#d9a459]'
                  }
                >
                  {formatEpistemicLabel(statusInfo.epistemic, depth, true, lang)}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-2 text-[11px] font-mono-tabular">
                <div>
                  <div className="text-[#8e887d]">{metricLabels.amphiphiles}</div>
                  <div className="text-sm font-medium text-[#f2ece1]" data-testid="metric-amphiphiles">
                    {amphiphilePct}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8e887d]">{metricLabels.vesicles}</div>
                  <div className="text-sm font-medium text-[#f2ece1]" data-testid="metric-protocells">
                    {state.metrics.protocellCount}
                  </div>
                </div>
                <div>
                  <div className="text-[#8e887d]">{metricLabels.polymers}</div>
                  <div className="text-sm font-medium text-[#f2ece1]" data-testid="metric-polymers">
                    {state.polymers.length}
                  </div>
                </div>
                <div>
                  <div className="text-[#8e887d]">{metricLabels.maxLength}</div>
                  <div className="text-sm font-medium text-[#f2ece1]" data-testid="metric-max-length">
                    {state.metrics.maxPolymerLength}
                  </div>
                </div>
              </div>

              {history.length > 1 && (
                <div className="mt-2.5">
                  <svg
                    viewBox={`0 0 ${w} ${h}`}
                    className="w-full h-10 overflow-visible"
                    role="img"
                    aria-label={ui.annotationsPanel.sparklineAria}
                  >
                    <line
                      x1="0"
                      y1={h - 4}
                      x2={w}
                      y2={h - 4}
                      stroke="rgba(237,232,223,0.14)"
                      strokeWidth="1"
                    />
                    <polyline
                      fill="none"
                      stroke="#82b3a4"
                      strokeWidth="1.5"
                      points={cellPoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#d9a459"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                      points={polyPoints}
                    />
                  </svg>
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#8e887d]">
                    <span>
                      — {metricLabels.vesicles} ({state.metrics.protocellCount})
                    </span>
                    <span>
                      - - {metricLabels.maxLength} ({state.metrics.maxPolymerLength})
                    </span>
                  </div>
                </div>
              )}

              <p className="mt-2 text-[11px] leading-snug text-[#a59f93]">{eventNote}</p>
            </div>
          </>
        ) : (
          /* Chronological Progression Recap Across Cycles */
          <div data-testid="cycle-recap-view">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#b8b1a4] pb-2 border-b border-[#ede8df]/10">
              <span>
                {metricLabels.rainLabel}: {state.metrics.rainEpisodesCount}
              </span>
              <span>
                {metricLabels.volcanicLabel}: {state.metrics.volcanicEpisodesCount}
              </span>
              <span>
                {metricLabels.ashLabel}: {ashPct}%
              </span>
              <span className="text-[#6ec4a6]" data-testid="recap-marine-cells">
                {metricLabels.marineLabel}: {state.metrics.marineCellCount}
              </span>
            </div>

            <p className="mt-2 text-[11px] text-[#a59f93] leading-relaxed">
              {ui.annotationsPanel.recapHint[depth]}
            </p>

            <ol className="mt-2.5 space-y-2">
              {state.milestones.map((m) => {
                const isExtinction = m.id === 'extinction';
                const copy = formatMilestoneCopy(m, depth, lang);
                const reachedLabel =
                  m.cycleReached !== null
                    ? `${ui.annotationsPanel.cyclePrefix} ${m.cycleReached + 1}`
                    : `~${ui.annotationsPanel.cyclePrefix} ${Math.floor(m.targetCycleHint) + 1}`;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToCycle(m.targetCycleHint)}
                      className={`w-full text-left p-2.5 rounded border transition-colors cursor-pointer ${
                        m.active
                          ? isExtinction
                            ? 'bg-[#c9725b]/16 border-[#c9725b]/50'
                            : 'bg-[#c8924a]/16 border-[#c8924a]/45'
                          : m.completed
                            ? 'bg-[#ede8df]/5 border-[#ede8df]/14 hover:bg-[#ede8df]/9'
                            : 'bg-transparent border-[#ede8df]/8 hover:bg-[#ede8df]/6 opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span
                          className={
                            isExtinction
                              ? 'text-[#d9846c]'
                              : m.active
                                ? 'text-[#f2d3a2]'
                                : m.completed
                                  ? 'text-[#82b3a4]'
                                  : 'text-[#8e887d]'
                          }
                        >
                          {m.order}. {copy.shortLabel}
                        </span>
                        <span className="text-[#a8a194]">
                          {m.cycleReached !== null
                            ? `${ui.annotationsPanel.reachedPrefix} ${reachedLabel}`
                            : `${ui.annotationsPanel.estimatedPrefix} ${reachedLabel}`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#cbc4b7]">{copy.summary}</p>
                      <div className="mt-1 text-[10px] font-mono-tabular text-[#8e887d]">
                        {formatEpistemicLabel(m.epistemic, depth, false, lang)}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </aside>
  );
};
