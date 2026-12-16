import type { ScaleRegime } from './types';

/**
 * Continuous logarithmic scale space from km (10^3.2 m) down to nm (10^-9.2 m).
 * logScale = log10(fieldOfViewMeters).
 */
export const MIN_LOG_SCALE = -8.6; // ~0.5 nm scale bar
export const MAX_LOG_SCALE = 3.9; // ~1 km scale bar
export const DEFAULT_LOG_SCALE = MAX_LOG_SCALE; // Widest volcanic island overview by default

export interface ScalePreset {
  id: ScaleRegime;
  label: string;
  unitLabel: string;
  targetLogScale: number;
  anchorLogScale: number;
  minVisible: number;
  maxVisible: number;
  shortcut: string;
}

export const SCALE_PRESETS: ScalePreset[] = [
  {
    id: 'landscape',
    label: 'Volcanic Island',
    unitLabel: 'km',
    targetLogScale: 3.65,
    anchorLogScale: 3.2,
    minVisible: 0.4,
    maxVisible: 4.2,
    shortcut: '1',
  },
  {
    id: 'pond',
    label: 'Hydrothermal Pond',
    unitLabel: 'm',
    targetLogScale: 1.25,
    anchorLogScale: 1.1,
    minVisible: -2.0,
    maxVisible: 2.9,
    shortcut: '2',
  },
  {
    id: 'mineral',
    label: 'Mineral Film',
    unitLabel: 'mm',
    targetLogScale: -2.05,
    anchorLogScale: -2.05,
    minVisible: -4.6,
    maxVisible: -0.2,
    shortcut: '3',
  },
  {
    id: 'protocell',
    label: 'Protocells',
    unitLabel: 'µm',
    targetLogScale: -5.05,
    anchorLogScale: -5.05,
    minVisible: -7.4,
    maxVisible: -3.2,
    shortcut: '4',
  },
  {
    id: 'molecular',
    label: 'Molecules',
    unitLabel: 'nm',
    targetLogScale: -7.95,
    anchorLogScale: -7.95,
    minVisible: -9.0,
    maxVisible: -6.2,
    shortcut: '5',
  },
];

export function clampLogScale(value: number): number {
  return Math.max(MIN_LOG_SCALE, Math.min(MAX_LOG_SCALE, value));
}

export function getDominantScaleRegime(logScale: number): ScaleRegime {
  if (logScale >= 2.25) return 'landscape';
  if (logScale >= -0.5) return 'pond';
  if (logScale >= -3.6) return 'mineral';
  if (logScale >= -6.6) return 'protocell';
  return 'molecular';
}

function smoothWindow(x: number, edge0: number, peak0: number, peak1: number, edge1: number): number {
  if (x <= edge0 || x >= edge1) return 0;
  if (x >= peak0 && x <= peak1) return 1;
  if (x < peak0) {
    const t = (x - edge0) / (peak0 - edge0);
    return t * t * (3 - 2 * t);
  }
  const t = (edge1 - x) / (edge1 - peak1);
  return t * t * (3 - 2 * t);
}

export interface LayerWeights {
  landscape: number;
  pond: number;
  mineral: number;
  protocell: number;
  molecular: number;
}

/**
 * Overlapping smooth blend weights so adjacent scale worlds remain co-registered
 * during continuous zoom without abrupt scene cuts.
 */
export function getScaleLayerWeights(logScale: number): LayerWeights {
  return {
    landscape: smoothWindow(logScale, 0.65, 1.95, 4.2, 4.6),
    pond: smoothWindow(logScale, -1.15, -0.35, 2.5, 3.9),
    mineral: smoothWindow(logScale, -4.2, -3.4, -1.15, -0.35),
    protocell: smoothWindow(logScale, -7.0, -6.2, -4.2, -3.4),
    molecular: smoothWindow(logScale, -9.2, -8.8, -7.0, -6.2),
  };
}

export interface ScaleBarReadout {
  meters: number;
  formatted: string;
  barWidthPx: number;
  regime: ScaleRegime;
  regimeLabel: string;
  orderOfMagnitudeLabel: string;
}

const NICE_STEPS = [1, 2, 5];

/**
 * Computes a clean engineering scale bar (e.g. "500 m", "2 mm", "10 µm", "5 nm")
 * whose pixel width accurately corresponds to the current logarithmic field of view.
 */
export function computeScaleBar(logScale: number, viewportWidthPx = 1440): ScaleBarReadout {
  const fovMeters = Math.pow(10, logScale);
  // Target bar ~ 9% to 16% of viewport width (clamped 72..168 px)
  const targetFraction = 0.12;
  const rawMeters = fovMeters * targetFraction;

  const exponent = Math.floor(Math.log10(rawMeters));
  const base = Math.pow(10, exponent);
  const mantissa = rawMeters / base;

  let chosenStep = NICE_STEPS[0];
  let bestDiff = Infinity;
  for (const step of NICE_STEPS) {
    const diff = Math.abs(mantissa - step);
    if (diff < bestDiff) {
      bestDiff = diff;
      chosenStep = step;
    }
  }
  if (Math.abs(mantissa - 10) < bestDiff) {
    chosenStep = 10;
  }

  const meters = chosenStep * base;
  const fractionOfView = meters / fovMeters;
  const barWidthPx = Math.round(Math.max(54, Math.min(180, fractionOfView * Math.min(viewportWidthPx, 1440))));

  const formatted = formatPhysicalLength(meters);
  const regime = getDominantScaleRegime(logScale);
  const preset = SCALE_PRESETS.find((p) => p.id === regime) ?? SCALE_PRESETS[1];
  const power = Math.round(logScale);
  const orderOfMagnitudeLabel = `10^${power} m`;

  return {
    meters,
    formatted,
    barWidthPx,
    regime,
    regimeLabel: preset.label,
    orderOfMagnitudeLabel,
  };
}

export function formatPhysicalLength(meters: number): string {
  if (meters >= 1000) {
    const v = meters / 1000;
    return `${formatNiceNumber(v)} km`;
  }
  if (meters >= 1) {
    return `${formatNiceNumber(meters)} m`;
  }
  if (meters >= 1e-2) {
    return `${formatNiceNumber(meters * 100)} cm`;
  }
  if (meters >= 1e-3) {
    return `${formatNiceNumber(meters * 1e3)} mm`;
  }
  if (meters >= 1e-6) {
    return `${formatNiceNumber(meters * 1e6)} µm`;
  }
  if (meters >= 1e-9) {
    return `${formatNiceNumber(meters * 1e9)} nm`;
  }
  return `${formatNiceNumber(meters * 1e10)} Å`;
}

function formatNiceNumber(v: number): string {
  const rounded = Math.round(v * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.01) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(1);
}
