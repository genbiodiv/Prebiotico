import type { EnvironmentalEpisode, ScaleRegime } from '../simulation/types';

export interface AmbientChord {
  id: string;
  name: string;
  /** Fundamental bass frequency in Hz */
  bassHz: number;
  /** Warm mid-register pad voice frequencies in Hz */
  padHz: readonly number[];
  /** Delicate upper-register chime frequencies in Hz */
  chimeHz: readonly number[];
}

export interface AmbientMoodProfile {
  /** Low-pass filter cutoff for pad voices (Hz) */
  padCutoffHz: number;
  /** Relative gain for the warm harmonic pad (0..1) */
  padGain: number;
  /** Relative gain for sparse crystalline chimes (0..1) */
  chimeGain: number;
  /** Average seconds between sparse chime notes */
  chimeIntervalSec: number;
  /** Subtle filtered rain/air bed gain (0..1) */
  atmosphereGain: number;
  /** Bandpass center frequency for the atmospheric air/rain bed (Hz) */
  atmosphereCutoffHz: number;
}

// Convert MIDI note number to frequency in Hz (A4 = 440 Hz)
export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Contemplative 4-chord D Lydian ambient cycle:
 * Dmaj9 -> Gmaj7#11 -> Bm9 -> Aadd9
 * Warm, open intervals with no harsh dissonances, suitable for infinite looping.
 */
export const AMBIENT_CHORDS: readonly AmbientChord[] = [
  {
    id: 'dmaj9',
    name: 'Dmaj9',
    bassHz: midiToHz(38), // D2 (73.4 Hz)
    padHz: [midiToHz(50), midiToHz(57), midiToHz(61), midiToHz(64)], // D3, A3, C#4, E4
    chimeHz: [midiToHz(66), midiToHz(69), midiToHz(73), midiToHz(74), midiToHz(76)], // F#4, A4, C#5, D5, E5
  },
  {
    id: 'gmaj7s11',
    name: 'Gmaj7#11',
    bassHz: midiToHz(43), // G2 (98.0 Hz)
    padHz: [midiToHz(55), midiToHz(59), midiToHz(61), midiToHz(66)], // G3, B3, C#4, F#4
    chimeHz: [midiToHz(67), midiToHz(71), midiToHz(73), midiToHz(74), midiToHz(78)], // G4, B4, C#5, D5, F#5
  },
  {
    id: 'bm9',
    name: 'Bm9',
    bassHz: midiToHz(35), // B1 (61.7 Hz)
    padHz: [midiToHz(47), midiToHz(54), midiToHz(57), midiToHz(61)], // B2, F#3, A3, C#4
    chimeHz: [midiToHz(62), midiToHz(66), midiToHz(69), midiToHz(73), midiToHz(76)], // D4, F#4, A4, C#5, E5
  },
  {
    id: 'aadd9',
    name: 'Aadd9',
    bassHz: midiToHz(45), // A2 (110.0 Hz)
    padHz: [midiToHz(52), midiToHz(57), midiToHz(59), midiToHz(64)], // E3, A3, B3, E4
    chimeHz: [midiToHz(64), midiToHz(66), midiToHz(69), midiToHz(71), midiToHz(76)], // E4, F#4, A4, B4, E5
  },
];

/**
 * Deterministic next chord selection biased gently by the active environmental episode
 * so the harmonic loop feels alive while never sounding abrupt.
 */
export function selectAmbientChord(stepIndex: number, episode: EnvironmentalEpisode): AmbientChord {
  const safeIndex = Math.abs(Math.floor(stepIndex));
  if (episode === 'rain') {
    // Rain lingers softly on Bm9 and Gmaj7#11 before resolving to Dmaj9
    const rainOrder = [0, 2, 1, 3];
    return AMBIENT_CHORDS[rainOrder[safeIndex % rainOrder.length]];
  }
  if (episode === 'migration') {
    // Migration favors bright open Lydian lift (Dmaj9 -> Aadd9 -> Gmaj7#11 -> Dmaj9)
    const migrationOrder = [0, 3, 1, 0];
    return AMBIENT_CHORDS[migrationOrder[safeIndex % migrationOrder.length]];
  }
  return AMBIENT_CHORDS[safeIndex % AMBIENT_CHORDS.length];
}

/**
 * Picks a minimal, open 3-tone voicing (1 warm bass + 2 mid chord tones)
 * so mobile devices play a clean, uncluttered ambient bed without voice pile-up.
 */
export function selectSimplePadTones(chord: AmbientChord): readonly [number, number, number] {
  const bass = chord.bassHz;
  const lowMid = chord.padHz[0] ?? bass * 2;
  const highMid = chord.padHz[2] ?? chord.padHz[1] ?? lowMid * 1.5;
  return [bass, lowMid, highMid];
}

/**
 * Deterministic chime pitch picker from the current chord's upper register.
 */
export function pickChimeFrequency(chord: AmbientChord, noteIndex: number, scaleRegime: ScaleRegime): number {
  const idx = Math.abs(Math.floor(noteIndex * 3 + 1)) % chord.chimeHz.length;
  const baseHz = chord.chimeHz[idx];
  // Micro scales (protocell / molecular) occasionally shimmer one octave gentler & brighter
  if ((scaleRegime === 'protocell' || scaleRegime === 'molecular') && noteIndex % 3 === 0) {
    return baseHz * 1.5; // Pure fifth harmonic shimmer (keeps frequency gentle, < 1200 Hz)
  }
  return baseHz;
}

/**
 * Computes smooth, ear-safe synthesizer mix parameters from current scene state.
 * Always keeps levels gentle so the score stays strictly background ambience.
 */
export function computeAmbientMood(
  episode: EnvironmentalEpisode,
  scaleRegime: ScaleRegime,
  rainIntensity: number,
  isPlaying: boolean,
): AmbientMoodProfile {
  const clampedRain = Math.max(0, Math.min(1, Number.isFinite(rainIntensity) ? rainIntensity : 0));

  let padCutoffHz = 620;
  let padGain = 0.24;
  let chimeGain = 0.14;
  let chimeIntervalSec = 3.8;
  let atmosphereGain = 0.045;
  let atmosphereCutoffHz = 540;

  // Subtle adaptation to current environmental episode
  switch (episode) {
    case 'rain':
      padCutoffHz = 560;
      chimeIntervalSec = 3.2;
      atmosphereGain = 0.055 + clampedRain * 0.055;
      atmosphereCutoffHz = 780 + clampedRain * 380;
      break;
    case 'volcanic':
      padCutoffHz = 480;
      padGain = 0.27;
      chimeGain = 0.11;
      chimeIntervalSec = 4.6;
      atmosphereGain = 0.055;
      atmosphereCutoffHz = 320;
      break;
    case 'solar-drying':
      padCutoffHz = 690;
      chimeGain = 0.16;
      chimeIntervalSec = 3.6;
      atmosphereGain = 0.035;
      atmosphereCutoffHz = 640;
      break;
    case 'migration':
      padCutoffHz = 760;
      chimeGain = 0.18;
      chimeIntervalSec = 2.9;
      atmosphereGain = 0.05;
      atmosphereCutoffHz = 700;
      break;
  }

  // Subtle adaptation to spatial scale (km -> nm)
  if (scaleRegime === 'landscape') {
    padCutoffHz -= 80;
    chimeIntervalSec += 0.6;
  } else if (scaleRegime === 'protocell' || scaleRegime === 'molecular') {
    padCutoffHz += 120;
    chimeGain = Math.min(0.22, chimeGain + 0.035);
    chimeIntervalSec = Math.max(2.4, chimeIntervalSec - 0.5);
  }

  // When simulation clock is paused, let the pad breathe slightly quieter and slower
  if (!isPlaying) {
    padGain *= 0.85;
    chimeIntervalSec += 1.2;
  }

  return {
    padCutoffHz: Math.max(320, Math.min(1150, padCutoffHz)),
    padGain: Math.max(0.1, Math.min(0.35, padGain)),
    chimeGain: Math.max(0.05, Math.min(0.24, chimeGain)),
    chimeIntervalSec: Math.max(2.2, Math.min(6.5, chimeIntervalSec)),
    atmosphereGain: Math.max(0.02, Math.min(0.13, atmosphereGain)),
    atmosphereCutoffHz: Math.max(240, Math.min(1400, atmosphereCutoffHz)),
  };
}
