import type { EnvironmentalEpisode, ScaleRegime } from '../simulation/types';
import {
  computeAmbientMood,
  pickChimeFrequency,
  selectAmbientChord,
  selectSimplePadTones,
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
 * Ultra-lightweight, mobile-safe Web Audio API ambient soundtrack engine.
 *
 * Designed specifically to avoid audio buffer underruns, clipping, and crackling
 * on mobile phones while WebGL is rendering:
 *  - Requests `{ latencyHint: 'playback' }` for a generous, glitch-free OS buffer
 *  - Uses only 3 persistent pure sine-wave pad oscillators whose pitches glide smoothly
 *    between warm D-Lydian chords via `setTargetAtTime` (zero oscillator churn)
 *  - Adds at most 1 monophonic soft sine chime at a time (never overlaps or stacks)
 *  - Zero heavy ConvolverNode FFT reverb, zero looping noise static, zero feedback loops
 *  - Throttles AudioParam mood updates and safely suspends/resumes on tab backgrounding
 */
export class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padBus: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private chimeBus: GainNode | null = null;

  private padOscs: OscillatorNode[] = [];
  private activeChimeOsc: OscillatorNode | null = null;
  private activeChimeEnv: GainNode | null = null;

  private chordTimer: number | null = null;
  private chimeTimer: number | null = null;
  private suspendTimer: number | null = null;
  private chimeBusyUntilMs = 0;
  private lastMoodUpdateMs = 0;
  private lastAppliedPadCutoff = -1;
  private lastAppliedPadGain = -1;
  private lastAppliedChimeGain = -1;

  private isEnabled = false;
  private isDisposed = false;
  private chordStep = 0;
  private chimeStep = 0;
  private currentChord: AmbientChord = selectAmbientChord(0, 'rain');
  private sceneContext: AmbientSceneContext = { ...DEFAULT_CONTEXT };
  private masterVolume = 0.36;

  private readonly handleVisibilityChange = () => {
    if (!this.isEnabled || this.isDisposed || !this.ctx || !this.masterGain) return;
    if (document.hidden) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.15);
      const ctxRef = this.ctx;
      this.clearSuspendTimer();
      this.suspendTimer = window.setTimeout(() => {
        if (document.hidden && !this.isDisposed && ctxRef.state === 'running') {
          ctxRef.suspend().catch(() => {
            // Ignore suspend errors
          });
        }
      }, 450);
    } else {
      this.clearSuspendTimer();
      this.ctx
        .resume()
        .then(() => {
          if (this.isEnabled && !this.isDisposed && this.ctx && this.masterGain) {
            const now = this.ctx.currentTime;
            this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.45);
          }
        })
        .catch(() => {
          // Ignore resume errors without gesture
        });
    }
  };

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVolume(next: number): void {
    this.masterVolume = Math.max(0, Math.min(0.6, next));
    if (this.ctx && this.masterGain && this.isEnabled) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.25);
    }
  }

  public updateContext(next: AmbientSceneContext): void {
    const episodeChanged = next.episode !== this.sceneContext.episode;
    const scaleChanged = next.scaleRegime !== this.sceneContext.scaleRegime;
    const playingChanged = next.isPlaying !== this.sceneContext.isPlaying;
    this.sceneContext = next;

    if (!this.ctx || !this.isEnabled) return;

    // Rate-limit continuous rain/tick updates so AudioParam queues never bloat on mobile
    const nowMs = performance.now();
    if (!episodeChanged && !scaleChanged && !playingChanged && nowMs - this.lastMoodUpdateMs < 1600) {
      return;
    }
    this.lastMoodUpdateMs = nowMs;
    this.applyMoodToGraph(1.6);
  }

  /**
   * Starts or smoothly fades in the minimalist ambient engine.
   * Must be called inside a user gesture to satisfy mobile AudioContext autoplay rules.
   */
  public async start(): Promise<boolean> {
    if (this.isDisposed) return false;
    this.clearSuspendTimer();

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
    this.masterGain.gain.setTargetAtTime(this.masterVolume, now, wasEnabled ? 0.35 : 0.9);

    this.lastMoodUpdateMs = performance.now();
    this.applyMoodToGraph(1.0);

    if (!wasEnabled) {
      this.glideToNextChord(true);
      this.scheduleNextChord();
      this.scheduleNextChime(2.6);
    }

    return true;
  }

  /**
   * Smoothly fades out and suspends the ambient engine without any clicks or pops.
   */
  public stop(): void {
    this.isEnabled = false;
    this.clearTimers();

    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.14);

    const ctxRef = this.ctx;
    this.clearSuspendTimer();
    this.suspendTimer = window.setTimeout(() => {
      if (!this.isEnabled && !this.isDisposed && ctxRef.state === 'running') {
        ctxRef.suspend().catch(() => {
          // Ignore suspend errors in sandboxed iframes
        });
      }
    }, 650);
  }

  public dispose(): void {
    this.isDisposed = true;
    this.isEnabled = false;
    this.clearTimers();
    this.clearSuspendTimer();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }

    for (const osc of this.padOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.padOscs = [];

    if (this.activeChimeOsc) {
      try {
        this.activeChimeOsc.stop();
        this.activeChimeOsc.disconnect();
      } catch {
        // Ignore
      }
      this.activeChimeOsc = null;
    }
    if (this.activeChimeEnv) {
      try {
        this.activeChimeEnv.disconnect();
      } catch {
        // Ignore
      }
      this.activeChimeEnv = null;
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
      // Request 'playback' latency so mobile phones allocate a large, crackle-free audio buffer
      let ctx: AudioContext;
      try {
        ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        ctx = new AudioCtx();
      }
      this.ctx = ctx;

      // Single clean master gain straight to destination (ample headroom, zero compressor pumping)
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
      this.masterGain = masterGain;

      // Gentle single low-pass filter to keep the 3 sine voices soft and warm
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 560;
      padFilter.Q.value = 0.5;
      padFilter.connect(masterGain);
      this.padFilter = padFilter;

      const padBus = ctx.createGain();
      padBus.gain.value = 0.22;
      padBus.connect(padFilter);
      this.padBus = padBus;

      // 3 persistent pure sine-wave oscillators (bass + 2 open chord tones)
      // Frequencies glide smoothly on chord changes; oscillators are NEVER recreated.
      const initialTones = selectSimplePadTones(this.currentChord);
      const voiceWeights = [0.42, 0.31, 0.27];
      this.padOscs = initialTones.map((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = hz;

        const voiceGain = ctx.createGain();
        voiceGain.gain.value = voiceWeights[idx] ?? 0.28;

        osc.connect(voiceGain);
        voiceGain.connect(padBus);
        osc.start();
        return osc;
      });

      // Quiet single-voice chime bus (pure sine, zero delay feedback, zero reverb CPU load)
      const chimeBus = ctx.createGain();
      chimeBus.gain.value = 0.14;
      chimeBus.connect(masterGain);
      this.chimeBus = chimeBus;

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

    const targetCutoff = Math.round(mood.padCutoffHz);
    const targetPadGain = Number((mood.padGain * 0.92).toFixed(3));
    const targetChimeGain = Number((mood.chimeGain * 0.85).toFixed(3));
    const now = this.ctx.currentTime;

    if (Math.abs(targetCutoff - this.lastAppliedPadCutoff) >= 12) {
      this.padFilter.frequency.setTargetAtTime(targetCutoff, now, timeConstantSec);
      this.lastAppliedPadCutoff = targetCutoff;
    }
    if (Math.abs(targetPadGain - this.lastAppliedPadGain) >= 0.01) {
      this.padBus.gain.setTargetAtTime(targetPadGain, now, timeConstantSec);
      this.lastAppliedPadGain = targetPadGain;
    }
    if (Math.abs(targetChimeGain - this.lastAppliedChimeGain) >= 0.01) {
      this.chimeBus.gain.setTargetAtTime(targetChimeGain, now, timeConstantSec);
      this.lastAppliedChimeGain = targetChimeGain;
    }
  }

  private glideToNextChord(immediate: boolean): void {
    if (!this.ctx || !this.isEnabled || this.padOscs.length === 0) return;
    const chord = selectAmbientChord(this.chordStep, this.sceneContext.episode);
    this.currentChord = chord;
    this.chordStep += 1;

    const tones = selectSimplePadTones(chord);
    const now = this.ctx.currentTime;
    const glideTimeConstant = immediate ? 0.15 : 1.75;

    for (let i = 0; i < this.padOscs.length; i += 1) {
      const targetHz = tones[i] ?? tones[0];
      this.padOscs[i].frequency.setTargetAtTime(targetHz, now, glideTimeConstant);
    }
  }

  private triggerSingleChime(): void {
    if (!this.ctx || !this.chimeBus || !this.isEnabled || document.hidden) return;

    // Strictly monophonic guard: never stack a second chime if one is still sounding
    const nowMs = performance.now();
    if (nowMs < this.chimeBusyUntilMs) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freq = pickChimeFrequency(
      this.currentChord,
      this.chimeStep,
      this.sceneContext.scaleRegime,
    );
    this.chimeStep += 1;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    // Soft bell-like swell (no sharp click transient) + calm decay to silence
    env.gain.setTargetAtTime(0.42, now, 0.12);
    env.gain.setTargetAtTime(0.0001, now + 0.42, 0.78);

    osc.connect(env);
    env.connect(this.chimeBus);

    const durationSec = 4.2;
    osc.start(now);
    osc.stop(now + durationSec);

    this.activeChimeOsc = osc;
    this.activeChimeEnv = env;
    this.chimeBusyUntilMs = nowMs + durationSec * 1000 + 250;

    osc.onended = () => {
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      if (this.activeChimeOsc === osc) {
        this.activeChimeOsc = null;
        this.activeChimeEnv = null;
      }
    };
  }

  private scheduleNextChord(): void {
    if (!this.isEnabled || this.isDisposed) return;
    const chordDurationMs = 11500; // Calm ~11.5s harmonic drift
    this.chordTimer = window.setTimeout(() => {
      if (!this.isEnabled || this.isDisposed) return;
      this.glideToNextChord(false);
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
    // Unhurried, sparse chimes (~5–8s apart) so at most 1 delicate note plays at a time
    const sway = 1.25 + 0.45 * Math.abs(Math.sin(this.chimeStep * 1.618));
    const delayMs = Math.round(Math.max(4.6, delaySecOverride ?? mood.chimeIntervalSec * sway) * 1000);

    this.chimeTimer = window.setTimeout(() => {
      if (!this.isEnabled || this.isDisposed) return;
      this.triggerSingleChime();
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

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }
}
