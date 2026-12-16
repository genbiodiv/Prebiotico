import React from 'react';
import { Compass, RotateCcw, X } from 'lucide-react';
import { formatControlLabels, formatPondCopy } from '../simulation/annotations';
import { getUiStrings } from '../simulation/i18n';
import {
  DEFAULT_ENVIRONMENTAL_CONTROLS,
  type EnvironmentalConditions,
  type EnvironmentalControls,
  type ExplanationDepth,
  type Language,
  type PondId,
  type PondState,
} from '../simulation/types';

interface ConditionsPanelProps {
  controls: EnvironmentalControls;
  env: EnvironmentalConditions;
  ponds: PondState[];
  focusedPond: PondId;
  depth: ExplanationDepth;
  lang: Language;
  dockCollapsed: boolean;
  onChangeControls: (next: EnvironmentalControls) => void;
  onSelectPond: (pondId: PondId) => void;
  onClose: () => void;
}

const POND_ACCENT: Record<PondId, string> = {
  'phosphate-terrace': 'bg-[#c29d57]',
  'amphiphile-basin': 'bg-[#73b0a6]',
  'peptide-clay': 'bg-[#6c96bd]',
  'primordial-sea': 'bg-[#5ec49f]',
};

export const ConditionsPanel: React.FC<ConditionsPanelProps> = ({
  controls,
  env,
  ponds,
  focusedPond,
  depth,
  lang,
  dockCollapsed,
  onChangeControls,
  onSelectPond,
  onClose,
}) => {
  const ui = getUiStrings(lang);
  const labels = formatControlLabels(depth, lang);
  const isDefault =
    controls.temperatureOffsetC === DEFAULT_ENVIRONMENTAL_CONTROLS.temperatureOffsetC &&
    Math.abs(controls.uvMultiplier - DEFAULT_ENVIRONMENTAL_CONTROLS.uvMultiplier) < 0.01 &&
    Math.abs(controls.rainMultiplier - DEFAULT_ENVIRONMENTAL_CONTROLS.rainMultiplier) < 0.01 &&
    Math.abs(controls.volcanicAshMultiplier - DEFAULT_ENVIRONMENTAL_CONTROLS.volcanicAshMultiplier) < 0.01 &&
    controls.seaLevelOffsetM === DEFAULT_ENVIRONMENTAL_CONTROLS.seaLevelOffsetM &&
    Math.abs(controls.oxygenPercent - DEFAULT_ENVIRONMENTAL_CONTROLS.oxygenPercent) < 0.01;

  return (
    <aside
      aria-label={ui.conditionsPanel.panelAria}
      data-testid="conditions-panel"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      className={`pointer-events-auto fixed right-4 sm:right-6 top-[78px] sm:top-[82px] z-30 w-[min(368px,calc(100vw-32px))] bg-[#101215]/94 border border-[#ede8df]/16 rounded-md text-[#ede8df] flex flex-col overflow-hidden transition-all duration-150 ${
        dockCollapsed
          ? 'max-h-[min(620px,calc(100dvh-144px))]'
          : 'max-h-[min(560px,calc(100dvh-248px))]'
      }`}
    >
      {/* Sticky Header */}
      <div className="px-4 py-2.5 border-b border-[#ede8df]/10 shrink-0 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#e5dccb]">
            {labels.panelTitle}
          </h2>
          <p className="text-[11px] text-[#9b9589]">{labels.panelSubtitle}</p>
        </div>
        <div className="flex items-center gap-1">
          {!isDefault && (
            <button
              type="button"
              onClick={() => onChangeControls({ ...DEFAULT_ENVIRONMENTAL_CONTROLS })}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#c8c1b4] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer"
              title={ui.conditionsPanel.resetTitle}
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{ui.conditionsPanel.reset}</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={ui.conditionsPanel.closeAria}
            className="p-1.5 min-w-[30px] min-h-[30px] inline-flex items-center justify-center text-[#b7b0a3] hover:text-[#f5efe4] hover:bg-[#ede8df]/10 rounded transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#d6a25e]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        data-testid="conditions-scroll-body"
        className="flex-1 min-h-0 px-4 py-2.5 overflow-y-auto overscroll-contain touch-pan-y sim-scroll space-y-3"
      >
        {/* 6 Environmental Condition Sliders */}
        <section aria-label={ui.conditionsPanel.paramsAria} className="space-y-2">
          {/* Temperature */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-temp" className="font-medium text-[#dfd7c9]">
                {labels.temperature}
              </label>
              <span className="font-mono-tabular text-[#e2b472]" data-testid="control-temp-readout">
                {env.temperatureC.toFixed(0)} °C ({controls.temperatureOffsetC >= 0 ? '+' : ''}
                {controls.temperatureOffsetC}°)
              </span>
            </div>
            <input
              id="cond-temp"
              type="range"
              min={-18}
              max={22}
              step={1}
              value={controls.temperatureOffsetC}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  temperatureOffsetC: parseInt(e.target.value, 10),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>

          {/* UV Radiation */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-uv" className="font-medium text-[#dfd7c9]">
                {labels.uv}
              </label>
              <span className="font-mono-tabular text-[#d9a85b]" data-testid="control-uv-readout">
                {controls.uvMultiplier.toFixed(1)}×
              </span>
            </div>
            <input
              id="cond-uv"
              type="range"
              min={0.1}
              max={1.8}
              step={0.1}
              value={controls.uvMultiplier}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  uvMultiplier: parseFloat(e.target.value),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>

          {/* Rain & Overflow */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-rain" className="font-medium text-[#dfd7c9]">
                {labels.rain}
              </label>
              <span className="font-mono-tabular text-[#84b7c2]" data-testid="control-rain-readout">
                {controls.rainMultiplier.toFixed(1)}×
              </span>
            </div>
            <input
              id="cond-rain"
              type="range"
              min={0.2}
              max={1.8}
              step={0.1}
              value={controls.rainMultiplier}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  rainMultiplier: parseFloat(e.target.value),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>

          {/* Volcanic Ash & CO2 */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-ash" className="font-medium text-[#dfd7c9]">
                {labels.ash}
              </label>
              <span className="font-mono-tabular text-[#de8a54]" data-testid="control-ash-readout">
                {controls.volcanicAshMultiplier.toFixed(1)}×
              </span>
            </div>
            <input
              id="cond-ash"
              type="range"
              min={0.1}
              max={1.8}
              step={0.1}
              value={controls.volcanicAshMultiplier}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  volcanicAshMultiplier: parseFloat(e.target.value),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>

          {/* Sea Level Offset */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-sealevel" className="font-medium text-[#dfd7c9]">
                {labels.seaLevel}
              </label>
              <span
                className={`font-mono-tabular ${controls.seaLevelOffsetM >= 16 ? 'text-[#7bc2d1]' : 'text-[#89b9c7]'}`}
                data-testid="control-sealevel-readout"
              >
                {controls.seaLevelOffsetM > 0 ? `+${controls.seaLevelOffsetM}` : controls.seaLevelOffsetM} m
              </span>
            </div>
            <input
              id="cond-sealevel"
              type="range"
              min={-12}
              max={38}
              step={1}
              value={controls.seaLevelOffsetM}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  seaLevelOffsetM: parseInt(e.target.value, 10),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>

          {/* Atmospheric Oxygen (O2: 0% to 20%, default 0%) */}
          <div>
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="cond-oxygen" className="font-medium text-[#dfd7c9]">
                {labels.oxygen}
              </label>
              <span
                className={`font-mono-tabular ${controls.oxygenPercent > 0 ? 'text-[#8ecbe6]' : 'text-[#b7b0a3]'}`}
                data-testid="control-oxygen-readout"
              >
                {controls.oxygenPercent < 0.05
                  ? `0.0% · ${labels.oxygenAnoxicTag}`
                  : `${controls.oxygenPercent.toFixed(1)}%`}
              </span>
            </div>
            <input
              id="cond-oxygen"
              type="range"
              min={0}
              max={20}
              step={0.5}
              value={controls.oxygenPercent}
              onChange={(e) =>
                onChangeControls({
                  ...controls,
                  oxygenPercent: parseFloat(e.target.value),
                })
              }
              className="sim-slider mt-1.5 w-full"
            />
          </div>
        </section>

        {/* Multi-Pond Specialized Chemistry & Camera Focus Selector */}
        <section
          aria-label={ui.conditionsPanel.pondsAria}
          className="pt-3 border-t border-[#ede8df]/12"
          data-testid="ponds-overview"
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#d6cec0]">
              {labels.pondsTitle}
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#9b9589]">
              <Compass className="w-3 h-3" aria-hidden="true" />
              {labels.clickToFocus}
            </span>
          </div>

          <div className="space-y-1.5">
            {ponds.map((pond) => {
              const copy = formatPondCopy(pond.id, depth, lang);
              const isSelected = focusedPond === pond.id;
              const dominantPct =
                pond.id === 'phosphate-terrace'
                  ? Math.round(pond.nucleotideLevel * 100)
                  : pond.id === 'amphiphile-basin'
                    ? Math.round(pond.amphiphileLevel * 100)
                    : pond.id === 'peptide-clay'
                      ? Math.round(pond.peptideLevel * 100)
                      : pond.marineCellCount;

              const singularUnit = copy.singularUnit ?? copy.unitLabel.replace(/s$/, '');
              const countUnit =
                pond.id === 'primordial-sea'
                  ? pond.marineCellCount === 1
                    ? singularUnit
                    : copy.unitLabel
                  : pond.vesicleCount === 1
                    ? singularUnit
                    : copy.unitLabel;

              return (
                <button
                  key={pond.id}
                  type="button"
                  onClick={() => onSelectPond(pond.id)}
                  aria-pressed={isSelected}
                  data-testid={`pond-card-${pond.id}`}
                  className={`w-full text-left px-2.5 py-2 rounded border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#c8924a]/16 border-[#c8924a]/50'
                      : 'bg-[#ede8df]/[0.03] border-[#ede8df]/10 hover:bg-[#ede8df]/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${POND_ACCENT[pond.id]}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-[#f2ece1] truncate">
                        {copy.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#b8b1a4] shrink-0">
                      {pond.submergedBySea ? (
                        <span className="text-[#7bc2d1]">{labels.seaFloodedTag}</span>
                      ) : (
                        `${pond.temperatureC.toFixed(0)} °C`
                      )}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="text-[#c6bfb2] truncate">{copy.moleculeLabel}</span>
                    <span className="text-[#e6dccb] shrink-0">
                      {pond.id === 'primordial-sea'
                        ? `${pond.marineCellCount} ${countUnit}`
                        : `${dominantPct}% · ${pond.vesicleCount} ${countUnit}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
