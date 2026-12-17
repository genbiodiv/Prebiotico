import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { AmbientMusicEngine } from './audio/ambientEngine';
import { AnnotationPanel } from './components/AnnotationPanel';
import { BottomControlDock } from './components/BottomControlDock';
import { ConditionsPanel } from './components/ConditionsPanel';
import { ProtocellCounter } from './components/ProtocellCounter';
import { ReadmeModal } from './components/ReadmeModal';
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
  type VisualAesthetic,
} from './simulation/types';

const BASE_CYCLES_PER_SECOND = 0.085; // ~11.8 seconds per full 5-phase hydrological cycle at 1x
const DEPTH_STORAGE_KEY = 'before-life-explanation-depth-v2';
const LANG_STORAGE_KEY = 'before-life-language-v2';
const MUSIC_PREF_STORAGE_KEY = 'before-life-ambient-music-v1';
const AESTHETIC_STORAGE_KEY = 'before-life-aesthetic-v2';
const DEPTH_ORDER: ExplanationDepth[] = ['simple', 'process', 'technical'];

function loadInitialAesthetic(): VisualAesthetic {
  if (typeof window === 'undefined') return 'volcanic';
  try {
    const params = new URLSearchParams(window.location.search);
    const paramStyle = params.get('style');
    if (paramStyle === 'sketch' || paramStyle === 'volcanic') return paramStyle;
    const saved = window.localStorage.getItem(AESTHETIC_STORAGE_KEY);
    if (saved === 'sketch' || saved === 'volcanic') return saved;
  } catch {
    // Ignore storage restriction errors
  }
  return 'volcanic';
}

function loadMusicPrefEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(MUSIC_PREF_STORAGE_KEY);
    if (saved === 'off') return false;
  } catch {
    // Ignore storage restriction errors
  }
  return true;
}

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
  const audioRef = useRef<AmbientMusicEngine | null>(null);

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
  const [showReadme, setShowReadme] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isFullscreenExplore, setIsFullscreenExplore] = useState<boolean>(false);
  const nativeFullscreenActiveRef = useRef<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [aesthetic, setAesthetic] = useState<VisualAesthetic>(loadInitialAesthetic);
  const [depth, setDepth] = useState<ExplanationDepth>(loadInitialDepth);
  const [lang, setLang] = useState<Language>(loadInitialLanguage);

  const ui = useMemo(() => getUiStrings(lang), [lang]);

  const handleChangeAesthetic = useCallback((next: VisualAesthetic) => {
    setAesthetic(next);
    try {
      window.localStorage.setItem(AESTHETIC_STORAGE_KEY, next);
    } catch {
      // Ignore storage restriction errors
    }
  }, []);

  const handleToggleAesthetic = useCallback(() => {
    setAesthetic((prev) => {
      const next: VisualAesthetic = prev === 'sketch' ? 'volcanic' : 'sketch';
      try {
        window.localStorage.setItem(AESTHETIC_STORAGE_KEY, next);
      } catch {
        // Ignore storage restriction errors
      }
      return next;
    });
  }, []);

  const handleEnterFullscreen = useCallback(() => {
    setShowAnnotations(false);
    setShowConditions(false);
    setShowTrajectories(false);
    setIsFullscreenExplore(true);

    try {
      const rootEl = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (!document.fullscreenElement) {
        const req = rootEl.requestFullscreen?.() ?? rootEl.webkitRequestFullscreen?.();
        if (req && typeof (req as Promise<void>).then === 'function') {
          (req as Promise<void>)
            .then(() => {
              nativeFullscreenActiveRef.current = true;
            })
            .catch(() => {
              // Sandboxed iframe or mobile Safari — keep clean UI-free full-viewport exploration
            });
        }
      }
    } catch {
      // Fallback to UI-free full-viewport exploration
    }
  }, []);

  const handleExitFullscreen = useCallback(() => {
    setIsFullscreenExplore(false);
    nativeFullscreenActiveRef.current = false;
    try {
      const doc = document as Document & {
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement) {
        const exit = doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
        if (exit && typeof (exit as Promise<void>).catch === 'function') {
          (exit as Promise<void>).catch(() => {
            // Ignore exit fullscreen errors
          });
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && nativeFullscreenActiveRef.current) {
        nativeFullscreenActiveRef.current = false;
        setIsFullscreenExplore(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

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
  const latestAestheticRef = useRef(aesthetic);
  latestAestheticRef.current = aesthetic;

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
        aesthetic: latestAestheticRef.current,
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
      aesthetic,
    });
  }, [simulationState, focusedPond, isPlaying, playbackSpeed, aesthetic]);

  // Initialize and dispose generative ambient music engine once
  useEffect(() => {
    const audio = new AmbientMusicEngine();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Keep ambient soundtrack subtly attuned to rain, volcanic warmth, spatial scale & playback
  useEffect(() => {
    audioRef.current?.updateContext({
      episode: simulationState.env.episode,
      scaleRegime,
      rainIntensity: simulationState.env.rainfall,
      isPlaying: isPlaying && !showSplash,
    });
  }, [
    simulationState.env.episode,
    simulationState.env.rainfall,
    scaleRegime,
    isPlaying,
    showSplash,
  ]);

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

  const handleToggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.getEnabled()) {
      audio.stop();
      setMusicEnabled(false);
      try {
        window.localStorage.setItem(MUSIC_PREF_STORAGE_KEY, 'off');
      } catch {
        // Ignore
      }
    } else {
      setMusicEnabled(true);
      try {
        window.localStorage.setItem(MUSIC_PREF_STORAGE_KEY, 'on');
      } catch {
        // Ignore
      }
      audio.start().then((started) => {
        if (!started) setMusicEnabled(false);
      });
    }
  }, []);

  const handleEnterFromSplash = useCallback(() => {
    setShowSplash(false);
    setIsPlaying(true);
    if (loadMusicPrefEnabled() && audioRef.current && !audioRef.current.getEnabled()) {
      setMusicEnabled(true);
      audioRef.current.start().then((started) => {
        if (!started) setMusicEnabled(false);
      });
    }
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
        if (isFullscreenExplore) {
          handleExitFullscreen();
        } else {
          setShowAnnotations(false);
          setShowConditions(false);
          setShowTrajectories(false);
        }
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (isFullscreenExplore) {
          handleExitFullscreen();
        } else {
          handleEnterFullscreen();
        }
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
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMusic();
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
  }, [
    showSplash,
    isFullscreenExplore,
    handleSetLogScale,
    handleTogglePlay,
    handleToggleMusic,
    handleEnterFullscreen,
    handleExitFullscreen,
  ]);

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
      data-music={musicEnabled ? 'on' : 'off'}
      data-aesthetic={aesthetic}
      data-fullscreen={isFullscreenExplore ? 'on' : 'off'}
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

      {/* Minimal unobtrusive exit pill when exploring in pure fullscreen mode */}
      {isFullscreenExplore && !showSplash && (
        <button
          type="button"
          onClick={handleExitFullscreen}
          onWheel={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          data-testid="btn-fullscreen-exit"
          aria-label={ui.topBar.fullscreenExitTitle}
          title={ui.topBar.fullscreenExitTitle}
          className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0f1114]/72 hover:bg-[#0f1114]/92 border border-[#ede8df]/18 text-[11px] font-medium text-[#ede8df] opacity-55 hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6a25e]"
        >
          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{ui.topBar.fullscreenExit}</span>
        </button>
      )}

      {/* Unified 3-Band Non-Overlapping Perimeter HUD Shell (100% click-through to 3D canvas in center) */}
      {!isFullscreenExplore && (
      <div
        data-testid="hud-shell"
        className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between gap-2.5 p-3 sm:p-4 overflow-hidden"
      >
        {/* BAND 1: Top Row (Identity + Scale Compass + Conditions + Experiments) */}
        <TopBarOverlay
          cycleTime={timeCycles}
          env={simulationState.env}
          scaleBar={scaleBar}
          seed={simulationState.seed}
          depth={depth}
          lang={lang}
          aesthetic={aesthetic}
          showConditions={showConditions}
          showTrajectories={showTrajectories}
          musicEnabled={musicEnabled}
          onChangeLang={handleChangeLang}
          onToggleAesthetic={handleToggleAesthetic}
          onEnterFullscreen={handleEnterFullscreen}
          onOpenReadme={() => setShowReadme(true)}
          onOpenGuide={handleOpenGuide}
          onToggleMusic={handleToggleMusic}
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

        {/* BAND 2: Flexible Middle Perimeter (Left: Counter + Notes | Right: Conditions or Experiments) */}
        <div className="pointer-events-none flex-1 min-h-0 flex items-start justify-between gap-3 overflow-hidden">
          {/* Middle-Left Column: Protocell Counter + optional Notes Panel */}
          <div
            className={`pointer-events-none flex flex-col items-start gap-2.5 h-full min-h-0 max-w-full ${
              showConditions || showTrajectories ? 'hidden md:flex' : 'flex'
            }`}
          >
            <ProtocellCounter
              metrics={simulationState.metrics}
              polymerCount={simulationState.polymers.length}
              depth={depth}
              lang={lang}
              showAnnotations={showAnnotations}
              onToggleAnnotations={() => {
                setShowAnnotations((v) => !v);
                setShowConditions(false);
                setShowTrajectories(false);
              }}
            />

            {showAnnotations && (
              <AnnotationPanel
                state={simulationState}
                scaleRegime={scaleRegime}
                depth={depth}
                lang={lang}
                onChangeDepth={handleChangeDepth}
                onJumpToCycle={handleScrubTime}
                onClose={() => setShowAnnotations(false)}
              />
            )}
          </div>

          {/* Middle-Right Column: optional Conditions or Experiments Panel */}
          <div className="pointer-events-none flex flex-col items-end h-full min-h-0 max-w-full ml-auto">
            {showConditions && (
              <ConditionsPanel
                controls={controls}
                env={simulationState.env}
                ponds={simulationState.ponds}
                focusedPond={focusedPond}
                depth={depth}
                lang={lang}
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
                onSelectPreset={handleSelectPreset}
                onApplyCustomSeed={handleApplyCustomSeed}
                onResetTimeline={handleResetTimeline}
                onClose={() => setShowTrajectories(false)}
              />
            )}
          </div>
        </div>

        {/* BAND 3: Bottom Row (Time, Cycles & Spatial Scale Board) */}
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
      </div>
      )}

      {showSplash && (
        <SplashScreen
          lang={lang}
          depth={depth}
          aesthetic={aesthetic}
          onChangeLang={handleChangeLang}
          onChangeDepth={handleChangeDepth}
          onChangeAesthetic={handleChangeAesthetic}
          onOpenReadme={() => setShowReadme(true)}
          onEnter={handleEnterFromSplash}
        />
      )}

      {showReadme && <ReadmeModal lang={lang} onClose={() => setShowReadme(false)} />}
    </main>
  );
}
