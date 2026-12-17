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
    experiments: string;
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
    experimentsTitle: (seed: string) => string;
    notesTitle: string;
    seedsTitle: (seed: string) => string;
    guideTitle: string;
    musicOn: string;
    musicOff: string;
    musicOnTitle: string;
    musicOffTitle: string;
    aestheticSketch: string;
    aestheticVolcanic: string;
    aestheticToVolcanicTitle: string;
    aestheticToSketchTitle: string;
    fullscreenEnter: string;
    fullscreenEnterTitle: string;
    fullscreenExit: string;
    fullscreenExitTitle: string;
    readme: string;
    readmeTitle: string;
  };
  counter: {
    ariaLabel: string;
    title: string;
    protocells: string;
    marineCells: string;
    polymers: string;
    notesAction: string;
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
  credits: {
    line: string;
    openReadme: string;
    modalTitle: string;
    modalSubtitle: string;
    downloadReadme: string;
    closeAria: string;
    authorLabel: string;
    authorValue: string;
    courseLabel: string;
    courseValue: string;
    institutionLabel: string;
    institutionValue: string;
    referenceLabel: string;
    referenceValue: string;
  };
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
    experiments: 'Experiments',
    notes: 'Notes',
    seeds: 'Experiments',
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
    experimentsTitle: (seed) => `Choose scenarios, compare outcomes, or set a seed (${seed})`,
    notesTitle: 'Toggle scientific notes and cycle progression recap (A)',
    seedsTitle: (seed) => `Simulation seed and experiment settings (${seed})`,
    guideTitle: 'Open introduction and exploration guide',
    musicOn: 'Mute ambient music',
    musicOff: 'Play ambient music',
    musicOnTitle: 'Ambient music playing — click to mute (M)',
    musicOffTitle: 'Play gentle generative ambient music (M)',
    aestheticSketch: 'Ink sketch',
    aestheticVolcanic: 'Volcanic 3D',
    aestheticToVolcanicTitle: 'Switch to volcanic 3D aesthetic',
    aestheticToSketchTitle: 'Switch to blue ink on squared paper aesthetic',
    fullscreenEnter: 'Fullscreen exploration',
    fullscreenEnterTitle: 'Fullscreen mode without controls (F)',
    fullscreenExit: 'Exit',
    fullscreenExitTitle: 'Show controls and exit fullscreen (Esc / F)',
    readme: 'README & Credits',
    readmeTitle: 'Read full documentation (README) and credits',
  },
  counter: {
    ariaLabel: 'Live protocell and marine cell counter',
    title: 'Protocell counter',
    protocells: 'Protocells',
    marineCells: 'Marine cells',
    polymers: 'Chains',
    notesAction: 'Notes',
  },
  dock: {
    showControls: 'Show time & cycles',
    hideControls: 'Hide time & cycles',
    toggleControlsTitle: 'Toggle time and cycles board (H)',
    dockAria: 'Time, cycles, and spatial scale board',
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
    panelAria: 'Simulation experiments and seed scenarios',
    title: 'Experiments & Scenarios',
    closeAria: 'Close experiments panel',
    intro: {
      simple:
        'Each scenario sets a different pattern of rain, volcano heat, and sunlight. Compare them and count how many new cells survive.',
      process:
        'Each experiment deterministically governs volcanic heat pulses, UV stress, and molecular survival. Emergence is never guaranteed.',
      technical:
        'Deterministic PRNG seeds parameterize volcanogenic pulse timing, UV-C flux, and stochastic lysis kinetics; emergence is non-predetermined.',
    },
    customSeedLabel: 'Custom experiment seed',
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
    subtitle: 'How does life arise on a world that has never seen it?',
    storyLead:
      'We have spent centuries trying to answer that question. Here you can explore one of the most detailed hypothetical models proposed by modern science—simulating step by step what its authors, Bruce Damer and David Deamer, envision happening in early Earth’s volcanic hot springs.',
    storyBody:
      'You can visit this primordial landscape across every scale, change its climate, sea level, or atmosphere, and count how many protocells and new cells appear—or vanish—in each scenario. Take a stroll through this model as a curious vacation into a hypothetical past. Along the way, you might just come up with a new question.',
    guideHeading: 'What you can do on this visit',
    guides: [
      {
        number: '01',
        title: 'Visit the landscape at every scale',
        body: 'Scroll, pinch, or press keys 1–5 to move smoothly from the volcanic island (km) to hydrothermal ponds (m), mineral pores (mm), lipid bubbles (µm), and individual molecules (nm).',
      },
      {
        number: '02',
        title: 'Change conditions and try experiments',
        body: 'Adjust temperature, UV light, rain, volcanic ash, sea level, and atmospheric oxygen—or switch experiments to see how each pond responds.',
      },
      {
        number: '03',
        title: 'Move through cycles and count new cells',
        body: 'Play, rewind, or scrub through wet-dry cycles while the live protocell counter tracks how many bubbles and marine cells emerge in each scenario.',
      },
    ],
    epistemicNote:
      'Scientific transparency: every note distinguishes experimentally demonstrated physics and chemistry from hypothetical evolutionary transitions. Life is never guaranteed—too much heat, UV, salinity, or oxygen can quiet every pond again.',
    depthPrompt: 'Explanation depth',
    enterCta: 'Begin the Journey',
    shortcutsHint: 'Drag to orbit · Scroll to zoom · Space to play/pause · Keys 1–5 · F fullscreen',
  },
  credits: {
    line: 'Developed by Rafik Neme using Google AI Studio · Biology / Evolutionary Biology, Universidad del Norte, Barranquilla, 2026.',
    openReadme: 'README & Credits',
    modalTitle: 'Documentation (README) & Credits',
    modalSubtitle: 'Model explanations, simulation controls, and academic attribution',
    downloadReadme: 'Download README.md',
    closeAria: 'Close documentation and credits',
    authorLabel: 'Developed by',
    authorValue: 'Rafik Neme (using Google AI Studio)',
    courseLabel: 'Course',
    courseValue: 'Biología / Biología Evolutiva',
    institutionLabel: 'Institution',
    institutionValue: 'Universidad del Norte · Barranquilla, Colombia · 2026',
    referenceLabel: 'Model reference',
    referenceValue: 'Damer, B. & Deamer, D. (2020), Astrobiology 20(4): 429–452',
  },
};

const UI_ES: UiStrings = {
  appTitle: 'Antes de la Vida',
  epochLabel: 'Tierra Hádica · 4,0 Ga',
  cycleWord: 'Ciclo',
  cycleAbbrev: 'cic',
  extinctShort: {
    simple: 'Sin células',
    process: 'Extinto',
    technical: 'Colapsado',
  },
  uvLevel: { low: 'Bajo', mod: 'Mod', high: 'Alto' },
  seaShort: 'Mar',
  topBar: {
    conditions: 'Condiciones',
    experiments: 'Experimentos',
    notes: 'Notas',
    seeds: 'Experimentos',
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
    experimentsTitle: (seed) => `Elegir escenario, comparar resultados o fijar una semilla (${seed})`,
    notesTitle: 'Mostrar u ocultar notas científicas y resumen de ciclos (A)',
    seedsTitle: (seed) => `Experimentos y semillas deterministas (${seed})`,
    guideTitle: 'Abrir introducción y guía del recorrido',
    musicOn: 'Silenciar música ambiente',
    musicOff: 'Activar música ambiente',
    musicOnTitle: 'Música ambiente activa — pulsa para silenciar (M)',
    musicOffTitle: 'Activar música ambiente generativa (M)',
    aestheticSketch: 'Tinta y papel',
    aestheticVolcanic: 'Volcánico 3D',
    aestheticToVolcanicTitle: 'Cambiar a estética volcánica 3D',
    aestheticToSketchTitle: 'Cambiar a boceto en tinta azul sobre papel cuadriculado',
    fullscreenEnter: 'Pantalla completa sin controles',
    fullscreenEnterTitle: 'Modo pantalla completa sin controles para explorar (F)',
    fullscreenExit: 'Salir',
    fullscreenExitTitle: 'Mostrar controles y salir de pantalla completa (Esc / F)',
    readme: 'README y créditos',
    readmeTitle: 'Leer documentación completa (README) y créditos',
  },
  counter: {
    ariaLabel: 'Contador de protocélulas y células marinas en vivo',
    title: 'Contador de protocélulas',
    protocells: 'Protocélulas',
    marineCells: 'Células marinas',
    polymers: 'Cadenas',
    notesAction: 'Notas',
  },
  dock: {
    showControls: 'Mostrar tiempo y ciclos',
    hideControls: 'Ocultar tiempo y ciclos',
    toggleControlsTitle: 'Mostrar u ocultar el tablero de tiempo y ciclos (H)',
    dockAria: 'Tablero de tiempo, ciclos y escala espacial',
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
    panelAria: 'Experimentos y escenarios de simulación',
    title: 'Experimentos',
    closeAria: 'Cerrar panel de experimentos',
    intro: {
      simple:
        'Cada escenario cambia el ritmo de lluvia, calor volcánico y sol. Prueba distintos escenarios y cuenta cuántas nuevas células logran aparecer.',
      process:
        'Cada experimento determina de forma reproducible los pulsos térmicos volcánicos, la radiación UV y la supervivencia molecular. La emergencia nunca está garantizada.',
      technical:
        'Las semillas deterministas parametrizan los pulsos volcanogénicos, el flujo UV-C y la cinética estocástica de lisis; la emergencia no está predeterminada.',
    },
    customSeedLabel: 'Semilla de experimento personalizada',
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
    kicker: 'Tierra Hádica · hace ~4.000 millones de años · Modelo de Damer y Deamer (2020)',
    title: 'Antes de la Vida',
    subtitle: '¿Cómo surge la vida en un mundo que nunca la ha visto?',
    storyLead:
      'Llevamos siglos intentando responder esa pregunta. Aquí podemos explorar uno de los modelos hipotéticos más detallados que ofrece la ciencia actual, simulando paso a paso lo que sus autores —Bruce Damer y David Deamer— nos cuentan sobre las fuentes termales de la Tierra primitiva.',
    storyBody:
      'Además puedes visitar este paisaje desde el cielo hasta sus moléculas, cambiar las condiciones del clima, el mar o el aire, y contar cuántas nuevas células aparecen —o desaparecen— en cada escenario. Te invitamos a pasear por este modelo como si fueran unas curiosas vacaciones a un pasado hipotético. Tal vez, en el camino, se te ocurra una nueva pregunta.',
    guideHeading: 'Qué puedes hacer en este recorrido',
    guides: [
      {
        number: '01',
        title: 'Visitar el paisaje en todas sus escalas',
        body: 'Usa la rueda del ratón, pellizca o pulsa las teclas 1–5 para viajar desde la isla volcánica (km) hasta las pozas termales (m), los poros minerales (mm), las burbujas lipídicas (µm) y las moléculas (nm).',
      },
      {
        number: '02',
        title: 'Cambiar condiciones y probar experimentos',
        body: 'Ajusta temperatura, radiación UV, lluvia, ceniza volcánica, nivel del mar y oxígeno, o cambia de escenario para ver cómo responde cada poza.',
      },
      {
        number: '03',
        title: 'Recorrer los ciclos y contar nuevas células',
        body: 'Avanza, retrocede o pausa los ciclos de lluvia y secado mientras el contador registra cuántas protocélulas y células marinas logran surgir en cada experimento.',
      },
    ],
    epistemicNote:
      'Honestidad científica: cada nota distingue entre procesos físicos y químicos comprobados en laboratorio y transiciones evolutivas aún hipotéticas. La vida nunca está garantizada: demasiado calor, UV, salinidad u oxígeno puede dejar las pozas en silencio otra vez.',
    depthPrompt: 'Nivel de explicación',
    enterCta: 'Empezar el recorrido',
    shortcutsHint: 'Arrastra para rotar · Rueda para zoom · Espacio para reproducir/pausar · Teclas 1–5 · F pantalla completa',
  },
  credits: {
    line: 'Desarrollado usando Google AI Studio por Rafik Neme · Curso de Biología / Biología Evolutiva, Universidad del Norte, Barranquilla, 2026.',
    openReadme: 'README y créditos',
    modalTitle: 'Documentación (README) y créditos',
    modalSubtitle: 'Explicación completa del modelo, controles de simulación y créditos académicos',
    downloadReadme: 'Descargar README.md',
    closeAria: 'Cerrar documentación y créditos',
    authorLabel: 'Desarrollado por',
    authorValue: 'Rafik Neme (usando Google AI Studio)',
    courseLabel: 'Curso',
    courseValue: 'Biología / Biología Evolutiva',
    institutionLabel: 'Institución',
    institutionValue: 'Universidad del Norte · Barranquilla, Colombia · 2026',
    referenceLabel: 'Referencia del modelo',
    referenceValue: 'Damer, B. y Deamer, D. (2020), Astrobiology 20(4): 429–452',
  },
};

export function getUiStrings(lang: Language): UiStrings {
  return lang === 'es' ? UI_ES : UI_EN;
}

export function getScalePresetLabel(regime: ScaleRegime, lang: Language): string {
  return getUiStrings(lang).scaleLabels[regime];
}
