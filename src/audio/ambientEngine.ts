import type { EnvironmentalEpisode, ScaleRegime } from '../simulation/types';
import {
  computeAmbientMood,
  pickChimeFrequency,
  selectAmbientChord,
  type AmbientChord,
} from './ambientScore';

export interface AmbientSceneContext {
  episode: EnvironmentalEpisode;
  scaleRegime: ScaleRegime;
  rainIntensity: number;
  isPlaying: boolean;
}

const DEFAULT_CONTEXT: AmbientSceneContext = {
  episode: 'rain',
  scaleRegime: 'pond',
  rainIntensity: 0.45,
  isPlaying: true,
};

/**
 * Procedural Web Audio API ambient soundtrack engine.
 * Synthesizes an infinite, seamless D-Lydian harmonic pad, sparse resonant glass chimes
 * routed through stereo delay + algorithmic reverb, and a whisper-soft atmospheric bed.
 */
export class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private chimeBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private atmosphereGain: GainNode | null = null;
  private atmosphereFilter: BiquadFilterNode | null = null;

  private activePadOscs: OscillatorNode[] = [];
  private activePadGains: GainNode[] = [];
  private lfoOsc: OscillatorNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;

  private chordTimer: number | null = null;
  private chimeTimer: number | null = null;

  private isEnabled = false;
  private isDisposed = false;
  private chordStep = 0;
  private chimeStep = 0;
  private currentChord: AmbientChord = selectAmbientChord(0, 'rain');
  private sceneContext: AmbientSceneContext = { ...DEFAULT_CONTEXT };
  private masterVolume = 0.58;

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVolume(next: number): void {
    this.masterVolume = Math.max(0, Math.min(1, next));
    if (this.ctx && this.masterGain && this.isEnabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.18);
    }
  }

  public updateContext(next: AmbientSceneContext): void {
    this.sceneContext = next;
    if (!this.ctx || !this.isEnabled) return;
    this.applyMoodToGraph(1.4);
  }

  /**
   * Starts or smoothly fades in the ambient music engine.
   * Must be called inside a user gesture to satisfy browser AudioContext autoplay rules.
   */
  public async start(): Promise<boolean> {
    if (this.isDisposed) return false;
    const ok = this.ensureGraph();
    if (!ok || !this.ctx || !this.masterGain) return false;

    try {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
    } catch {
      return false;
    }

    if (this.ctx.state !== 'running') {
      return false;
    }

    const wasEnabled = this.isEnabled;
    this.isEnabled = true;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.masterVolume, now + (wasEnabled ? 0.5 : 2.2));

    this.applyMoodToGraph(0.8);

    if (!wasEnabled) {
      this.triggerChordChange(true);
      this.scheduleNextChord();
      this.scheduleNextChime(1.8);
    }

    return true;
  }

  /**
   * Smoothly fades out and suspends the ambient music engine without clicks.
   */
  public stop(): void {
    this.isEnabled = false;
    this.clearTimers();

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);

    const ctxRef = this.ctx;
    window.setTimeout(() => {
      if (!this.isEnabled && !this.isDisposed && ctxRef.state === 'running') {
        ctxRef.suspend().catch(() => {
          // Ignore suspend errors in sandboxed iframes
        });
      }
    }, 580);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.isEnabled = false;
    this.clearTimers();

    for (const osc of this.activePadOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.activePadOscs = [];
    this.activePadGains = [];

    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
        this.lfoOsc.disconnect();
      } catch {
        // Ignore
      }
      this.lfoOsc = null;
    }

    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // Ignore
      }
      this.noiseSource = null;
    }

    if (this.ctx) {
      this.ctx.close().catch(() => {
        // Ignore close errors
      });
      this.ctx = null;
    }
  }

  private ensureGraph(): boolean {
    if (this.ctx) return true;
    if (typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft dynamics limiter/compressor so stacked harmonies never clip
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.04;
      compressor.release.value = 0.35;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = masterGain;

      // Algorithmic warm stereo reverb (3.8s gentle exponential tail)
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createReverbImpulse(ctx, 3.8, 2.6);
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.42;
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.65;
      reverbSend.connect(convolver);
      convolver.connect(reverbWet);
      reverbWet.connect(masterGain);
      this.reverbSend = reverbSend;

      // Subtle stereo ping-pong-like feedback delay for chimes
      const delay = ctx.createDelay(2.0);
      delay.delayTime.value = 0.62;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1450;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.32;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.28;

      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(delayWet);
      delayWet.connect(masterGain);
      delayWet.connect(reverbSend);

      // Warm harmonic pad bus + breathing low-pass filter
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 620;
      padFilter.Q.value = 0.85;

      const padBus = ctx.createGain();
      padBus.gain.value = 0.24;
      padBus.connect(padFilter);
      padFilter.connect(masterGain);
      padFilter.connect(reverbSend);
      this.padBus = padBus;
      this.padFilter = padFilter;

      // Ultra-slow breathing LFO (period ~16s) on pad filter cutoff
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.062;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 110;
      lfo.connect(lfoDepth);
      lfoDepth.connect(padFilter.frequency);
      lfo.start();
      this.lfoOsc = lfo;

      // Delicate chime bus -> dry + delay + reverb
      const chimeBus = ctx.createGain();
      chimeBus.gain.value = 0.15;
      chimeBus.connect(masterGain);
      chimeBus.connect(delay);
      chimeBus.connect(reverbSend);
      this.chimeBus = chimeBus;

      // Whisper-soft filtered pink noise atmospheric bed (rain / hydrothermal air)
      const noiseBuffer = this.createPinkNoiseBuffer(ctx, 4.0);
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const atmosphereFilter = ctx.createBiquadFilter();
      atmosphereFilter.type = 'bandpass';
      atmosphereFilter.frequency.value = 640;
      atmosphereFilter.Q.value = 0.7;

      const atmosphereGain = ctx.createGain();
      atmosphereGain.gain.value = 0.045;

      noiseSource.connect(atmosphereFilter);
      atmosphereFilter.connect(atmosphereGain);
      atmosphereGain.connect(masterGain);
      noiseSource.start();

      this.noiseSource = noiseSource;
      this.atmosphereFilter = atmosphereFilter;
      this.atmosphereGain = atmosphereGain;

      return true;
    } catch {
      return false;
    }
  }

  private applyMoodToGraph(timeConstantSec: number): void {
    if (!this.ctx || !this.padFilter || !this.padBus || !this.chimeBus) return;
    const mood = computeAmbientMood(
      this.sceneContext.episode,
      this.sceneContext.scaleRegime,
      this.sceneContext.rainIntensity,
      this.sceneContext.isPlaying,
    );
    const now = this.ctx.currentTime;
    this.padFilter.frequency.setTargetAtTime(mood.padCutoffHz, now, timeConstantSec);
    this.padBus.gain.setTargetAtTime(mood.padGain, now, timeConstantSec);
    this.chimeBus.gain.setTargetAtTime(mood.chimeGain, now, timeConstantSec);
    if (this.atmosphereGain && this.atmosphereFilter) {
      this.atmosphereGain.gain.setTargetAtTime(mood.atmosphereGain, now, timeConstantSec);
      this.atmosphereFilter.frequency.setTargetAtTime(mood.atmosphereCutoffHz, now, timeConstantSec);
    }
  }

  private triggerChordChange(immediate: boolean): void {
    if (!this.ctx || !this.padBus || !this.isEnabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const fadeOutSec = immediate ? 0.8 : 4.2;
    const fadeInSec = immediate ? 2.4 : 4.6;

    // Fade out previous pad voices smoothly
    const prevOscs = this.activePadOscs;
    const prevGains = this.activePadGains;
    for (const g of prevGains) {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
    }
    window.setTimeout(() => {
      for (const osc of prevOscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore
        }
      }
      for (const g of prevGains) {
        try {
          g.disconnect();
        } catch {
          // Ignore
        }
      }
    }, Math.ceil((fadeOutSec + 0.3) * 1000));

    const chord = selectAmbientChord(this.chordStep, this.sceneContext.episode);
    this.currentChord = chord;
    this.chordStep += 1;

    const nextOscs: OscillatorNode[] = [];
    const nextGains: GainNode[] = [];

    // 1. Deep warm sine sub-bass anchor
    const bassOsc = ctx.createOscillator();
    bassOsc.type = 'sine';
    bassOsc.frequency.value = chord.bassHz;
    const bassGain = ctx.createGain();
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.32, now + fadeInSec);
    bassOsc.connect(bassGain);
    bassGain.connect(this.padBus);
    bassOsc.start(now);
    nextOscs.push(bassOsc);
    nextGains.push(bassGain);

    // 2. Warm detuned dual-oscillator pad voices per chord tone
    const perVoiceGain = 0.22 / Math.max(1, chord.padHz.length);
    chord.padHz.forEach((hz, idx) => {
      const oscA = ctx.createOscillator();
      oscA.type = idx % 2 === 0 ? 'triangle' : 'sine';
      oscA.frequency.value = hz;
      oscA.detune.value = -4.5 + idx * 1.1;

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = hz;
      oscB.detune.value = 4.5 - idx * 0.9;

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(perVoiceGain, now + fadeInSec + idx * 0.25);

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      voiceGain.connect(this.padBus!);

      oscA.start(now);
      oscB.start(now);
      nextOscs.push(oscA, oscB);
      nextGains.push(voiceGain);
    });

    this.activePadOscs = nextOscs;
    this.activePadGains = nextGains;
  }

  private triggerChimeNote(): void {
    if (!this.ctx || !this.chimeBus || !this.isEnabled) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freq = pickChimeFrequency(
      this.currentChord,
      this.chimeStep,
      this.sceneContext.scaleRegime,
    );
    this.chimeStep += 1;

    // Soft glass/felt tone: fundamental sine + delicate octave harmonic
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.value = freq;

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.value = freq * 2;

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.14;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.45, now + 0.085);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

    // Subtle stereo panning across the soundfield
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.sin(this.chimeStep * 1.37) * 0.52;
    }

    fund.connect(env);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(env);

    if (pan) {
      env.connect(pan);
      pan.connect(this.chimeBus);
    } else {
      env.connect(this.chimeBus);
    }

    fund.start(now);
    harmonic.start(now);
    fund.stop(now + 4.6);
    harmonic.stop(now + 4.6);

    fund.onended = () => {
      try {
        fund.disconnect();
        harmonic.disconnect();
        harmonicGain.disconnect();
        env.disconnect();
        pan?.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };
  }

  private scheduleNextChord(): void {
    if (!this.isEnabled || this.isDisposed) return;
    const chordDurationMs = 9500; // Unhurried ~9.5 seconds per harmonic swell
    this.chordTimer = window.setTimeout(() => {
      if (!this.isEnabled || this.isDisposed) return;
      this.triggerChordChange(false);
      this.scheduleNextChord();
    }, chordDurationMs);
  }

  private scheduleNextChime(delaySecOverride?: number): void {
    if (!this.isEnabled || this.isDisposed) return;
    const mood = computeAmbientMood(
      this.sceneContext.episode,
      this.sceneContext.scaleRegime,
      this.sceneContext.rainIntensity,
      this.sceneContext.isPlaying,
    );
    // Gentle organic rhythmic variance (golden-ratio deterministic sway)
    const sway = 0.78 + 0.44 * Math.abs(Math.sin(this.chimeStep * 1.618));
    const delayMs = Math.round((delaySecOverride ?? mood.chimeIntervalSec * sway) * 1000);

    this.chimeTimer = window.setTimeout(() => {
      if (!this.isEnabled || this.isDisposed) return;
      this.triggerChimeNote();
      this.scheduleNextChime();
    }, delayMs);
  }

  private clearTimers(): void {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  private createReverbImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let seed = ch === 0 ? 1337 : 7919;
      for (let i = 0; i < length; i += 1) {
        // Simple deterministic LCG noise shaped with smooth exponential envelope
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const white = (seed / 0xffffffff) * 2 - 1;
        const t = i / length;
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (sampleRate * 0.04));
        data[i] = white * env * 0.35;
      }
    }
    return impulse;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let seed = 4099;
    for (let i = 0; i < length; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    return buffer;
  }
}
