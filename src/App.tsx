import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnnotationPanel } from './components/AnnotationPanel';
import { BottomControlDock } from './components/BottomControlDock';
import { ConditionsPanel } from './components/ConditionsPanel';
import { SplashScreen } from './components/SplashScreen';
import { TopBarOverlay } from './components/TopBarOverlay';
import { TrajectoryDrawer } from './components/TrajectoryDrawer';
import { BeforeLifeScene } from './scene/BeforeLifeScene';
import {
  PrebioticSimulationEngine,
  configFromPreset,
  configFromSeed,
  type EngineConfig,
} from './simulation/engine';
import { getUiStrings } from './simulation/i18n';
import {
  DEFAULT_LOG_SCALE,
  SCALE_PRESETS,
  clampLogScale,
  computeScaleBar,
  getDominantScaleRegime,
} from './simulation/scales';
import {
  DEFAULT_ENVIRONMENTAL_CONTROLS,
  TRAJECTORY_PRESETS,
  type EnvironmentalControls,
  type ExplanationDepth,
  type Language,
  type PondId,
  type SimulationState,
  type TrajectoryPreset,
} from './simulation/types';

const BASE_CYCLES_PER_SECOND = 0.085; // ~11.8 seconds per full 5-phase hydrological cycle at 1x
const DEPTH_STORAGE_KEY = 'before-life-explanation-depth-v2';
const LANG_STORAGE_KEY = 'before-life-language-v2';
const DEPTH_ORDER: ExplanationDepth[] = ['simple', 'process', 'technical'];

function loadInitialDepth(): ExplanationDepth {
  if (typeof window === 'undefined') return 'simple';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramDepth = params.get('depth');
    if (paramDepth === 'simple' || paramDepth === 'process' || paramDepth === 'technical') {
      return paramDepth;
    }
    const saved = window.localStorage.getItem(DEPTH_STORAGE_KEY);
    if (saved === 'simple' || saved === 'process' || saved === 'technical') return saved;
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
  return 'simple';
}

function loadInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'es';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang === 'es' || paramLang === 'en') return paramLang;
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // Ignore storage restriction errors in sandboxed iframes
  }
  return 'es';
}

function shouldAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BeforeLifeScene | null>(null);

  const [baseConfig, setBaseConfig] = useState<Omit<EngineConfig, 'controls'>>(() => {
    const preset = TRAJECTORY_PRESETS[0];
    return {
      seed: preset.seed,
      harshness: preset.harshness,
      monomerInflux: preset.monomerInflux,
      uvIntensity: preset.uvIntensity,
    };
  });
  const [controls, setControls] = useState<EnvironmentalControls>({
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
  });

  // Deterministic prebiotic engine (rebuilds cleanly when seed or user condition sliders change)
  const engine = useMemo(
    () => new PrebioticSimulationEngine({ ...baseConfig, controls }),
    [baseConfig, controls],
  );

  // Start at cycle 0.06 (Cycle 1: opening rain & hydration across 3 specialized ponds)
  const [showSplash, setShowSplash] = useState<boolean>(() => !shouldAutoStart());
  const [timeCycles, setTimeCycles] = useState<number>(0.06);
  const [maxTimelineCycles, setMaxTimelineCycles] = useState<number>(36);
  const [isPlaying, setIsPlaying] = useState<boolean>(() => shouldAutoStart());
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [logScale, setLogScale] = useState<number>(DEFAULT_LOG_SCALE);
  const [focusedPond, setFocusedPond] = useState<PondId>('amphiphile-basin');

  const [showAnnotations, setShowAnnotations] = useState<boolean>(false);
  const [showConditions, setShowConditions] = useState<boolean>(false);
  const [showTrajectories, setShowTrajectories] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [depth, setDepth] = useState<ExplanationDepth>(loadInitialDepth);
  const [lang, setLang] = useState<Language>(loadInitialLanguage);

  const ui = useMemo(() => getUiStrings(lang), [lang]);

  const handleChangeDepth = useCallback((next: ExplanationDepth) => {
    setDepth(next);
    try {
      window.localStorage.setItem(DEPTH_STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction errors
    }
  }, []);

  const handleChangeLang = useCallback((next: Language) => {
    setLang(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction errors
    }
  }, []);

  // Keep <html lang="..."> synced with selected language for accessibility & screen readers
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440,
  );
  const [webglLost, setWebglLost] = useState<boolean>(false);

  const simulationState: SimulationState = useMemo(
    () => engine.getStateAt(timeCycles),
    [engine, timeCycles],
  );

  const scaleBar = useMemo(
    () => computeScaleBar(logScale, viewportWidth),
    [logScale, viewportWidth],
  );

  const scaleRegime = useMemo(() => getDominantScaleRegime(logScale), [logScale]);

  // Refs to keep WebGL mount isolated from React re-renders
  const latestSimRef = useRef(simulationState);
  latestSimRef.current = simulationState;
  const latestLogScaleRef = useRef(logScale);
  latestLogScaleRef.current = logScale;
  const latestFocusedPondRef = useRef(focusedPond);
  latestFocusedPondRef.current = focusedPond;
  const latestPlayingRef = useRef(isPlaying);
  latestPlayingRef.current = isPlaying;
  const latestSpeedRef = useRef(playbackSpeed);
  latestSpeedRef.current = playbackSpeed;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Mount Three.js WebGL scene ONCE
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const scene = new BeforeLifeScene(
      container,
      {
        simulation: latestSimRef.current,
        targetLogScale: latestLogScaleRef.current,
        focusedPond: latestFocusedPondRef.current,
        isPlaying: latestPlayingRef.current,
        playbackSpeed: latestSpeedRef.current,
      },
      {
        onZoomChange: (nextLogScale) => {
          setLogScale(nextLogScale);
        },
        onWebglContextLost: () => setWebglLost(true),
        onWebglContextRestored: () => setWebglLost(false),
      },
    );
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Synchronize React state changes into the running WebGL scene without clobbering live wheel/pinch zoom
  useEffect(() => {
    sceneRef.current?.syncExternalState({
      simulation: simulationState,
      targetLogScale: latestLogScaleRef.current,
      focusedPond,
      isPlaying,
      playbackSpeed,
    });
  }, [simulationState, focusedPond, isPlaying, playbackSpeed]);

  // Reversible simulation clock (~10Hz HUD tick), paused cleanly while splash screen is open
  useEffect(() => {
    if (!isPlaying || showSplash) return;
    let lastMs = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.25, (now - lastMs) / 1000);
      lastMs = now;

      setTimeCycles((prev) => {
        const next = prev + dt * BASE_CYCLES_PER_SECOND * playbackSpeed;
        if (next <= 0) {
          setIsPlaying(false);
          return 0;
        }
        if (next > maxTimelineCycles - 2 && maxTimelineCycles < 120) {
          setMaxTimelineCycles((m) => Math.min(120, m + 12));
        }
        return Math.min(120, next);
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [isPlaying, showSplash, playbackSpeed, maxTimelineCycles]);

  const handleEnterFromSplash = useCallback(() => {
    setShowSplash(false);
    setIsPlaying(true);
  }, []);

  const handleOpenGuide = useCallback(() => {
    setShowSplash(true);
    setShowAnnotations(false);
    setShowConditions(false);
    setShowTrajectories(false);
  }, []);

  const handleSetLogScale = useCallback((next: number) => {
    const clamped = clampLogScale(next);
    setLogScale(clamped);
    sceneRef.current?.setTargetLogScale(clamped);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((p) => {
      if (!p && playbackSpeed < 0 && timeCycles <= 0.01) {
        setPlaybackSpeed(Math.abs(playbackSpeed));
      }
      return !p;
    });
  }, [playbackSpeed, timeCycles]);

  const handleRewind = useCallback(() => {
    setPlaybackSpeed((s) => (s < 0 ? Math.max(-6, s * 1.5) : -Math.max(1, Math.abs(s))));
    setIsPlaying(true);
  }, []);

  const handleFastForward = useCallback(() => {
    setPlaybackSpeed((s) => (s > 0 ? Math.min(6, s < 2.5 ? 2.5 : 6) : Math.max(2.5, Math.abs(s))));
    setIsPlaying(true);
  }, []);

  const handleScrubTime = useCallback((nextCycles: number) => {
    setTimeCycles(Math.max(0, nextCycles));
  }, []);

  const handleSelectPreset = useCallback((preset: TrajectoryPreset) => {
    const cfg = configFromPreset(preset);
    setBaseConfig({
      seed: cfg.seed,
      harshness: cfg.harshness,
      monomerInflux: cfg.monomerInflux,
      uvIntensity: cfg.uvIntensity,
    });
    setControls({ ...DEFAULT_ENVIRONMENTAL_CONTROLS });
    setTimeCycles(0.12);
    setMaxTimelineCycles(36);
    setIsPlaying(true);
    setPlaybackSpeed(1);
  }, []);

  const handleApplyCustomSeed = useCallback((seed: string) => {
    const cfg = configFromSeed(seed);
    setBaseConfig({
      seed: cfg.seed,
      harshness: cfg.harshness,
      monomerInflux: cfg.monomerInflux,
      uvIntensity: cfg.uvIntensity,
    });
    setTimeCycles(0.12);
    setMaxTimelineCycles(36);
    setIsPlaying(true);
    setPlaybackSpeed(1);
  }, []);

  const handleResetTimeline = useCallback(() => {
    setTimeCycles(0.05);
    setPlaybackSpeed(1);
    setIsPlaying(true);
  }, []);

  const handleSelectPond = useCallback((pondId: PondId) => {
    setFocusedPond(pondId);
    // If the user is zoomed far out at km scale, pull gently to Pond scale (or coastal scale for Sea)
    if (latestLogScaleRef.current > 2.4) {
      const target = pondId === 'primordial-sea' ? 1.85 : 1.15;
      setLogScale(target);
      sceneRef.current?.setTargetLogScale(target);
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    setFocusedPond('amphiphile-basin');
    sceneRef.current?.resetCameraOrientation();
  }, []);

  // Global keyboard navigation (Space, Arrows, WASD, +/-, 1-5, A, C, L, H, R)
  useEffect(() => {
    if (showSplash) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setTimeCycles((t) => Math.min(120, t + 0.15));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setTimeCycles((t) => Math.max(0, t - 0.15));
      } else if (e.key === '+' || e.key === '=' || e.key === 'w' || e.key === 'W') {
        handleSetLogScale(latestLogScaleRef.current - 0.45);
      } else if (e.key === '-' || e.key === '_' || e.key === 's' || e.key === 'S') {
        handleSetLogScale(latestLogScaleRef.current + 0.45);
      } else if (e.key === 'Escape') {
        setShowAnnotations(false);
        setShowConditions(false);
        setShowTrajectories(false);
      } else if (e.key === 'a' || e.key === 'A') {
        setShowAnnotations((v) => !v);
        setShowConditions(false);
        setShowTrajectories(false);
      } else if (e.key === 'c' || e.key === 'C') {
        setShowConditions((v) => !v);
        setShowAnnotations(false);
        setShowTrajectories(false);
      } else if (e.key === 'l' || e.key === 'L') {
        setDepth((prev) => {
          const next = DEPTH_ORDER[(DEPTH_ORDER.indexOf(prev) + 1) % DEPTH_ORDER.length];
          try {
            window.localStorage.setItem(DEPTH_STORAGE_KEY, next);
          } catch {
            // Ignore
          }
          return next;
        });
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        setFocusedPond('amphiphile-basin');
        sceneRef.current?.resetCameraOrientation();
      } else if (e.key === 'q' || e.key === 'Q') {
        sceneRef.current?.adjustOrbit(-0.22, 0);
      } else if (e.key === 'e' || e.key === 'E') {
        sceneRef.current?.adjustOrbit(0.22, 0);
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        const preset = SCALE_PRESETS[idx];
        if (preset) handleSetLogScale(preset.targetLogScale);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSplash, handleSetLogScale, handleTogglePlay]);

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-[#0e1013]"
      data-testid="before-life-root"
      data-phase={simulationState.env.phase}
      data-episode={simulationState.env.episode}
      data-depth={depth}
      data-lang={lang}
      data-focused-pond={focusedPond}
      data-scale-regime={scaleRegime}
      data-trajectory-status={simulationState.metrics.status}
      data-seed={simulationState.seed}
    >
      {/* Dedicated isolated WebGL canvas container (zero React children inside) */}
      <div
        ref={canvasMountRef}
        data-testid="webgl-canvas-mount"
        aria-label={ui.canvasAria}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {webglLost && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1013]/92 p-6 text-center"
        >
          <div className="max-w-sm border border-[#ede8df]/20 bg-[#14171c] rounded-md p-5">
            <h2 className="font-display text-xl text-[#f4eee3]">{ui.webglLost.title}</h2>
            <p className="mt-2 text-xs text-[#b7b0a3]">{ui.webglLost.body}</p>
          </div>
        </div>
      )}

      {/* Minimalist Cinematic HUD */}
      <TopBarOverlay
        cycleTime={timeCycles}
        env={simulationState.env}
        scaleBar={scaleBar}
        seed={simulationState.seed}
        status={simulationState.metrics.status}
        depth={depth}
        lang={lang}
        showAnnotations={showAnnotations}
        showConditions={showConditions}
        showTrajectories={showTrajectories}
        onChangeLang={handleChangeLang}
        onOpenGuide={handleOpenGuide}
        onToggleAnnotations={() => {
          setShowAnnotations((v) => !v);
          setShowConditions(false);
          setShowTrajectories(false);
        }}
        onToggleConditions={() => {
          setShowConditions((v) => !v);
          setShowAnnotations(false);
          setShowTrajectories(false);
        }}
        onToggleTrajectories={() => {
          setShowTrajectories((v) => !v);
          setShowAnnotations(false);
          setShowConditions(false);
        }}
      />

      {showAnnotations && (
        <AnnotationPanel
          state={simulationState}
          scaleRegime={scaleRegime}
          depth={depth}
          lang={lang}
          dockCollapsed={dockCollapsed}
          onChangeDepth={handleChangeDepth}
          onJumpToCycle={handleScrubTime}
          onClose={() => setShowAnnotations(false)}
        />
      )}

      {showConditions && (
        <ConditionsPanel
          controls={controls}
          env={simulationState.env}
          ponds={simulationState.ponds}
          focusedPond={focusedPond}
          depth={depth}
          lang={lang}
          dockCollapsed={dockCollapsed}
          onChangeControls={setControls}
          onSelectPond={handleSelectPond}
          onClose={() => setShowConditions(false)}
        />
      )}

      {showTrajectories && (
        <TrajectoryDrawer
          currentSeed={simulationState.seed}
          depth={depth}
          lang={lang}
          dockCollapsed={dockCollapsed}
          onSelectPreset={handleSelectPreset}
          onApplyCustomSeed={handleApplyCustomSeed}
          onResetTimeline={handleResetTimeline}
          onClose={() => setShowTrajectories(false)}
        />
      )}

      <BottomControlDock
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        timeCycles={timeCycles}
        maxTimelineCycles={maxTimelineCycles}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        episode={simulationState.env.episode}
        milestones={simulationState.milestones}
        depth={depth}
        lang={lang}
        logScale={logScale}
        onChangeDepth={handleChangeDepth}
        onTogglePlay={handleTogglePlay}
        onRewind={handleRewind}
        onFastForward={handleFastForward}
        onSetSpeed={setPlaybackSpeed}
        onScrubTime={handleScrubTime}
        onSetLogScale={handleSetLogScale}
        onResetCamera={handleResetCamera}
      />

      {showSplash && (
        <SplashScreen
          lang={lang}
          depth={depth}
          onChangeLang={handleChangeLang}
          onChangeDepth={handleChangeDepth}
          onEnter={handleEnterFromSplash}
        />
      )}
    </main>
  );
}
