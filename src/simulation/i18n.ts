import type { ExplanationDepth, Language, ScaleRegime } from './types';

export interface SplashCopy {
  kicker: string;
  title: string;
  subtitle: string;
  storyLead: string;
  storyBody: string;
  guideHeading: string;
  guides: Array<{
    number: string;
    title: string;
    body: string;
  }>;
  epistemicNote: string;
  depthPrompt: string;
  enterCta: string;
  shortcutsHint: string;
}

export interface UiStrings {
  appTitle: string;
  epochLabel: string;
  cycleWord: string;
  cycleAbbrev: string;
  extinctShort: Record<ExplanationDepth, string>;
  uvLevel: { low: string; mod: string; high: string };
  seaShort: string;
  topBar: {
    conditions: string;
    notes: string;
    seeds: string;
    guide: string;
    languageLabel: string;
    tempTitle: string;
    waterTitle: string;
    co2Title: string;
    o2Title: string;
    seaTitle: string;
    uvTitle: string;
    scaleBarAria: string;
    envAria: string;
    conditionsTitle: string;
    notesTitle: string;
    seedsTitle: (seed: string) => string;
    guideTitle: string;
  };
  dock: {
    showControls: string;
    hideControls: string;
    toggleControlsTitle: string;
    dockAria: string;
    progressionAria: string;
    languageDepthAria: string;
    languageDepthTitle: (label: string, desc: string) => string;
    rewindAria: string;
    rewindTitle: string;
    pauseAria: string;
    playAria: string;
    playPauseTitle: string;
    fastForwardAria: string;
    fastForwardTitle: string;
    setSpeedAria: (spd: number) => string;
    timelineLabel: string;
    zoomLabel: string;
    zoomToTitle: (label: string, shortcut: string) => string;
    resetCameraAria: string;
    resetCameraTitle: string;
  };
  annotationsPanel: {
    panelAria: string;
    tabsAria: string;
    scaleNotesTab: string;
    cycleRecapTab: string;
    closeAria: string;
    depthLabel: string;
    depthAria: string;
    sparklineAria: string;
    recapHint: Record<ExplanationDepth, string>;
    reachedPrefix: string;
    estimatedPrefix: string;
    cyclePrefix: string;
  };
  conditionsPanel: {
    panelAria: string;
    paramsAria: string;
    pondsAria: string;
    reset: string;
    resetTitle: string;
    closeAria: string;
  };
  trajectoryDrawer: {
    panelAria: string;
    title: string;
    closeAria: string;
    intro: Record<ExplanationDepth, string>;
    customSeedLabel: string;
    customSeedPlaceholder: string;
    apply: string;
    activePrefix: string;
    resetToCycle1: string;
    presetLabels: Record<string, string>;
  };
  webglLost: {
    title: string;
    body: string;
  };
  canvasAria: string;
  scaleLabels: Record<ScaleRegime, string>;
  splash: SplashCopy;
}

const UI_EN: UiStrings = {
  appTitle: 'Before Life',
  epochLabel: 'Hadean Earth · 4.0 Ga',
  cycleWord: 'Cycle',
  cycleAbbrev: 'cyc',
  extinctShort: {
    simple: 'Wiped out',
    process: 'Extinct',
    technical: 'Collapsed',
  },
  uvLevel: { low: 'Low', mod: 'Mod', high: 'High' },
  seaShort: 'Sea',
  topBar: {
    conditions: 'Conditions',
    notes: 'Notes',
    seeds: 'Seeds',
    guide: 'Guide',
    languageLabel: 'Interface language',
    tempTitle: 'Basin temperature (geothermal + volcanic + solar)',
    waterTitle: 'Hydrological water depth',
    co2Title: 'Atmospheric and dissolved volcanic CO₂',
    o2Title: 'Atmospheric molecular oxygen (0% = anoxic Hadean baseline)',
    seaTitle: 'Primordial sea level offset relative to Hadean baseline',
    uvTitle: 'Hadean solar UV flux',
    scaleBarAria: 'Physical scale bar',
    envAria: 'Environmental conditions',
    conditionsTitle: 'Adjust temperature, UV, rain, ash, sea level, O₂ and inspect ponds (C)',
    notesTitle: 'Toggle scientific notes and cycle progression recap (A)',
    seedsTitle: (seed) => `Simulation seed and trajectory settings (${seed})`,
    guideTitle: 'Open introduction and exploration guide',
  },
  dock: {
    showControls: 'Show controls',
    hideControls: 'Hide controls',
    toggleControlsTitle: 'Toggle controls visibility (H)',
    dockAria: 'Simulation timeline and spatial scale controls',
    progressionAria: 'Cycle progression stages',
    languageDepthAria: 'Explanation depth',
    languageDepthTitle: (label, desc) => `${label} level (L): ${desc}`,
    rewindAria: 'Rewind simulation',
    rewindTitle: 'Reverse time',
    pauseAria: 'Pause simulation',
    playAria: 'Play simulation',
    playPauseTitle: 'Play / Pause (Space)',
    fastForwardAria: 'Fast-forward simulation',
    fastForwardTitle: 'Fast-forward',
    setSpeedAria: (spd) => `Set speed to ${spd}x`,
    timelineLabel: 'Cycle timeline',
    zoomLabel: 'Logarithmic spatial zoom from kilometers to nanometers',
    zoomToTitle: (label, shortcut) => `Zoom to ${label} (${shortcut})`,
    resetCameraAria: 'Reset camera angle',
    resetCameraTitle: 'Reset camera angle (R)',
  },
  annotationsPanel: {
    panelAria: 'Scientific annotations and cycle recap',
    tabsAria: 'Notes view',
    scaleNotesTab: 'Scale Notes',
    cycleRecapTab: 'Cycle Recap',
    closeAria: 'Close scientific annotations',
    depthLabel: 'Depth',
    depthAria: 'Explanation level',
    sparklineAria: 'History of compartment population and maximum chain length across cycles',
    recapHint: {
      simple: 'Click any step below to jump straight to that moment in the story.',
      process: 'Click any stage below to jump directly to that point in the cycle progression.',
      technical: 'Select any milestone to inspect the corresponding cycle state and mesophase regime.',
    },
    reachedPrefix: 'Reached',
    estimatedPrefix: 'Est.',
    cyclePrefix: 'Cycle',
  },
  conditionsPanel: {
    panelAria: 'Environmental conditions and terraced ponds',
    paramsAria: 'Environmental parameters',
    pondsAria: 'Terraced ponds and primordial sea chemistry',
    reset: 'Reset',
    resetTitle: 'Reset environmental conditions to Hadean baseline',
    closeAria: 'Close environmental conditions panel',
  },
  trajectoryDrawer: {
    panelAria: 'Simulation trajectories and seed',
    title: 'Seeded Trajectories',
    closeAria: 'Close trajectory panel',
    intro: {
      simple:
        'Each seed sets the exact pattern of rain, volcano heat, and sunlight. Complex bubbles are never guaranteed to survive.',
      process:
        'Each seed deterministically governs volcanic heat pulses, UV stress, and molecular survival. Emergence is never guaranteed.',
      technical:
        'Deterministic PRNG seeds parameterize volcanogenic pulse timing, UV-C flux, and stochastic lysis kinetics; emergence is non-predetermined.',
    },
    customSeedLabel: 'Custom deterministic seed',
    customSeedPlaceholder: 'e.g. ZIRCON-4050',
    apply: 'Apply',
    activePrefix: 'Active',
    resetToCycle1: 'Reset to Cycle 1',
    presetLabels: {
      'hadean-equilibrium': 'Hadean Equilibrium',
      'uv-extinction': 'High-UV Desiccation',
      'sinter-refuge': 'Silica Sinter Refuge',
    },
  },
  webglLost: {
    title: 'Graphics Context Paused',
    body: 'WebGL rendering was interrupted by the browser. Reload the page to restore the 3D simulation.',
  },
  canvasAria: 'Before Life 3D Prebiotic Simulator Viewport',
  scaleLabels: {
    landscape: 'Volcanic Island',
    pond: 'Hydrothermal Pond',
    mineral: 'Mineral Film',
    protocell: 'Protocells',
    molecular: 'Molecules',
  },
  splash: {
    kicker: 'Hadean Earth · ~4.0 Billion Years Ago · Damer & Deamer (2020)',
    title: 'Before Life',
    subtitle: 'An interactive mental model of the Hot Spring Hypothesis',
    storyLead:
      'Imagine you have just stepped out of a conversation with Bruce Damer about how life began on early Earth.',
    storyBody:
      'He sketched out his working mental model: lifeless volcanic islands bathed in rain, ash, heat, and sunlight, where freshwater hot springs cycle between wet, moist, and dry states—assembling oily compartments that gather chemistry across terraced ponds and eventually test themselves against the primordial sea. This simulator lets you step inside that model to see it unfold. Explore. Experiment. Play.',
    guideHeading: 'How to explore the model',
    guides: [
      {
        number: '01',
        title: 'Zoom across 12 orders of magnitude',
        body: 'Scroll, pinch, or press keys 1–5 to move seamlessly from the volcanic island (km) into hydrothermal ponds (m), silica sinter pores (mm), lipid vesicles (µm), and individual polymers (nm).',
      },
      {
        number: '02',
        title: 'Navigate cycles forward and backward',
        body: 'Play, pause, rewind, or scrub the timeline across rain, volcanic ash & CO₂ surges, solar drying, rehydration, and downhill migration—or jump straight to any milestone.',
      },
      {
        number: '03',
        title: 'Perturb early Earth and test limits',
        body: 'Open Conditions to vary temperature, UV, rain, ash, sea level, and atmospheric O₂, focus individual ponds to inspect their distinct chemistry, and switch between Simple, Process, and Molecular explanations.',
      },
    ],
    epistemicNote:
      'Scientific transparency: every note distinguishes experimentally demonstrated physics and chemistry from hypothetical evolutionary transitions. Emergence is never predetermined—harsh heat, UV, salinity, or oxygen can wipe out compartments completely.',
    depthPrompt: 'Explanation depth',
    enterCta: 'Enter the Model',
    shortcutsHint: 'Drag to orbit · Scroll to zoom · Space to play/pause · Keys 1–5 for scales',
  },
};

const UI_ES: UiStrings = {
  appTitle: 'Antes de la Vida',
  epochLabel: 'Tierra Hádica · 4,0 Ga',
  cycleWord: 'Ciclo',
  cycleAbbrev: 'cic',
  extinctShort: {
    simple: 'Extinguido',
    process: 'Extinto',
    technical: 'Colapsado',
  },
  uvLevel: { low: 'Bajo', mod: 'Mod', high: 'Alto' },
  seaShort: 'Mar',
  topBar: {
    conditions: 'Condiciones',
    notes: 'Notas',
    seeds: 'Semillas',
    guide: 'Guía',
    languageLabel: 'Idioma de la interfaz',
    tempTitle: 'Temperatura de la poza (geotérmica + volcánica + solar)',
    waterTitle: 'Nivel hidrológico del agua',
    co2Title: 'CO₂ volcánico atmosférico y disuelto',
    o2Title: 'Oxígeno molecular atmosférico (0 % = Tierra Hádica anóxica)',
    seaTitle: 'Desplazamiento del nivel del mar respecto a la línea base hádica',
    uvTitle: 'Flujo solar ultravioleta hádico',
    scaleBarAria: 'Barra de escala física',
    envAria: 'Condiciones ambientales',
    conditionsTitle: 'Ajustar temperatura, UV, lluvia, ceniza, nivel del mar, O₂ e inspeccionar pozas (C)',
    notesTitle: 'Mostrar u ocultar notas científicas y resumen de ciclos (A)',
    seedsTitle: (seed) => `Semilla de simulación y trayectorias deterministas (${seed})`,
    guideTitle: 'Abrir presentación y guía de exploración',
  },
  dock: {
    showControls: 'Mostrar controles',
    hideControls: 'Ocultar controles',
    toggleControlsTitle: 'Mostrar u ocultar controles (H)',
    dockAria: 'Controles de línea de tiempo y escala espacial',
    progressionAria: 'Etapas de progresión por ciclos',
    languageDepthAria: 'Nivel de explicación',
    languageDepthTitle: (label, desc) => `Nivel ${label} (L): ${desc}`,
    rewindAria: 'Retroceder simulación',
    rewindTitle: 'Invertir tiempo',
    pauseAria: 'Pausar simulación',
    playAria: 'Reproducir simulación',
    playPauseTitle: 'Reproducir / Pausar (Espacio)',
    fastForwardAria: 'Avanzar rápido',
    fastForwardTitle: 'Avance rápido',
    setSpeedAria: (spd) => `Velocidad ${spd}x`,
    timelineLabel: 'Línea de tiempo de ciclos',
    zoomLabel: 'Zoom espacial logarítmico de kilómetros a nanómetros',
    zoomToTitle: (label, shortcut) => `Acercar a ${label} (${shortcut})`,
    resetCameraAria: 'Restablecer ángulo de cámara',
    resetCameraTitle: 'Restablecer ángulo de cámara (R)',
  },
  annotationsPanel: {
    panelAria: 'Notas científicas y resumen de ciclos',
    tabsAria: 'Vista de notas',
    scaleNotesTab: 'Notas de escala',
    cycleRecapTab: 'Resumen de ciclos',
    closeAria: 'Cerrar notas científicas',
    depthLabel: 'Nivel',
    depthAria: 'Nivel de explicación científica',
    sparklineAria: 'Evolución de la población de compartimentos y longitud máxima de polímeros por ciclo',
    recapHint: {
      simple: 'Haz clic en cualquier paso para saltar directamente a ese momento de la historia.',
      process: 'Haz clic en cualquier etapa para saltar directamente a ese punto de la progresión.',
      technical: 'Selecciona un hito para inspeccionar el estado del ciclo y el régimen mesofásico.',
    },
    reachedPrefix: 'Alcanzado',
    estimatedPrefix: 'Est.',
    cyclePrefix: 'Ciclo',
  },
  conditionsPanel: {
    panelAria: 'Condiciones ambientales y pozas en terraza',
    paramsAria: 'Parámetros ambientales',
    pondsAria: 'Química de las pozas escalonadas y el mar primordial',
    reset: 'Restablecer',
    resetTitle: 'Restablecer condiciones a la línea base hádica',
    closeAria: 'Cerrar panel de condiciones ambientales',
  },
  trajectoryDrawer: {
    panelAria: 'Trayectorias y semilla de simulación',
    title: 'Trayectorias con semilla',
    closeAria: 'Cerrar panel de trayectorias',
    intro: {
      simple:
        'Cada semilla fija el patrón exacto de lluvia, calor volcánico y sol. Nunca está garantizado que las burbujas complejas sobrevivan.',
      process:
        'Cada semilla determina de forma reproducible los pulsos térmicos volcánicos, la radiación UV y la supervivencia molecular. La emergencia nunca está garantizada.',
      technical:
        'Las semillas deterministas parametrizan los pulsos volcanogénicos, el flujo UV-C y la cinética estocástica de lisis; la emergencia no está predeterminada.',
    },
    customSeedLabel: 'Semilla determinista personalizada',
    customSeedPlaceholder: 'ej. CIRCON-4050',
    apply: 'Aplicar',
    activePrefix: 'Activa',
    resetToCycle1: 'Volver al ciclo 1',
    presetLabels: {
      'hadean-equilibrium': 'Equilibrio hádico',
      'uv-extinction': 'Desecación UV extrema',
      'sinter-refuge': 'Refugio en sínter silíceo',
    },
  },
  webglLost: {
    title: 'Contexto gráfico en pausa',
    body: 'El navegador interrumpió el renderizado WebGL. Recarga la página para restaurar la simulación 3D.',
  },
  canvasAria: 'Lienzo 3D del simulador prebiótico Antes de la Vida',
  scaleLabels: {
    landscape: 'Isla volcánica',
    pond: 'Poza hidrotermal',
    mineral: 'Película mineral',
    protocell: 'Protocélulas',
    molecular: 'Moléculas',
  },
  splash: {
    kicker: 'Tierra Hádica · hace ~4.000 millones de años · Damer y Deamer (2020)',
    title: 'Antes de la Vida',
    subtitle: 'Un modelo mental interactivo de la Hipótesis de las Fuentes Termales',
    storyLead:
      'Acabas de terminar una conversación con Bruce Damer sobre cómo surgió la vida en la Tierra primitiva y te compartió su modelo mental.',
    storyBody:
      'En él, islas volcánicas sin vida reciben lluvia, ceniza, calor y sol; sus pozas termales de agua dulce alternan entre estados húmedos, semihúmedos y secos, ensamblando compartimentos lipídicos que recogen moléculas en pozas escalonadas hasta enfrentarse al mar primordial. Este simulador convierte ese modelo en un laboratorio vivo para que lo comprendas desde dentro. Explora. Experimenta. Juega.',
    guideHeading: 'Cómo explorar el modelo',
    guides: [
      {
        number: '01',
        title: 'Recorre 12 órdenes de magnitud',
        body: 'Usa la rueda del ratón, pellizca o pulsa las teclas 1–5 para viajar sin cortes desde la isla volcánica (km) hasta las pozas termales (m), poros minerales (mm), vesículas lipídicas (µm) y polímeros individuales (nm).',
      },
      {
        number: '02',
        title: 'Viaja adelante y atrás en los ciclos',
        body: 'Reproduce, pausa, retrocede o desliza el tiempo por episodios de lluvia, ceniza y CO₂ volcánicos, desecación solar, rehidratación y migración cuesta abajo, o salta directamente a cualquier hito.',
      },
      {
        number: '03',
        title: 'Modifica la Tierra primitiva y pon a prueba sus límites',
        body: 'Abre Condiciones para cambiar temperatura, UV, lluvia, ceniza, nivel del mar y O₂ atmosférico, selecciona cada poza para ver su química y alterna entre explicaciones en nivel Simple, Procesos y Molecular.',
      },
    ],
    epistemicNote:
      'Rigor científico: cada nota distingue entre procesos físicos y químicos comprobados experimentalmente y transiciones evolutivas hipotéticas. La vida nunca está garantizada: el exceso de calor, UV, salinidad u oxígeno puede extinguir por completo los compartimentos.',
    depthPrompt: 'Nivel de explicación',
    enterCta: 'Entrar al modelo',
    shortcutsHint: 'Arrastra para rotar · Rueda para zoom · Espacio para reproducir/pausar · Teclas 1–5 para escalas',
  },
};

export function getUiStrings(lang: Language): UiStrings {
  return lang === 'es' ? UI_ES : UI_EN;
}

export function getScalePresetLabel(regime: ScaleRegime, lang: Language): string {
  return getUiStrings(lang).scaleLabels[regime];
}
