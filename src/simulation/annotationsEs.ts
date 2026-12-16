import type {
  EnvironmentalEpisode,
  EpistemicStatus,
  ExplanationDepth,
  PondId,
  ProgressionStageId,
  SimulationState,
  TrajectoryStatus,
} from './types';

export interface DepthCopyBlock {
  title: string;
  summary: string;
  mechanism: string;
  citationNote: string;
}

export const DEPTH_OPTIONS_ES: Array<{
  id: ExplanationDepth;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'simple',
    label: 'Simple',
    shortLabel: 'Simple',
    description: 'Lenguaje cotidiano y claro, sin tecnicismos',
  },
  {
    id: 'process',
    label: 'Procesos',
    shortLabel: 'Procesos',
    description: 'Ciclos de causa y efecto y mecanismos del sistema',
  },
  {
    id: 'technical',
    label: 'Molecular',
    shortLabel: 'Molecular',
    description: 'Terminología química, molecular y biofísica precisa',
  },
];

export const TIERED_ANNOTATIONS_ES: Record<string, Record<ExplanationDepth, DepthCopyBlock>> = {
  // PAISAJE (km)
  'landscape-wet': {
    simple: {
      title: 'Isla volcánica — La lluvia llena la poza termal',
      summary:
        'La lluvia cae sobre roca volcánica desnuda y llena pozas cálidas y poco profundas por encima del océano primitivo.',
      mechanism:
        'El agua de lluvia es dulce —a diferencia del agua salada del mar—, así que las moléculas aceitosas arrastradas por la roca se mantienen estables y luego pueden formar burbujas diminutas.',
      citationNote: 'Respaldado por experimentos de laboratorio que comparan aguas termales dulces con agua marina salada.',
    },
    process: {
      title: 'Isla volcánica — Lluvia y recarga de agua dulce',
      summary:
        'Hace unos 4.000 millones de años, la lluvia destilada del océano primordial corría por islas basálticas hasta cuencas hidrotermales someras.',
      mechanism:
        'La escorrentía de agua dulce mantiene baja la salinidad frente al mar, creando condiciones suaves donde las moléculas orgánicas simples y los anfífilos se dispersan y se mezclan.',
      citationNote: 'Respaldado por la geoquímica de circones hádicos y ensayos de tolerancia salina de membranas.',
    },
    technical: {
      title: 'Terreno basáltico subaéreo — Régimen de hidratación meteórica',
      summary:
        'La precipitación meteórica destilada (~4,0 Ga) recarga cuencas geotérmicas subaéreas situadas sobre el océano hádico anóxico y rico en Fe²⁺.',
      mechanism:
        'La baja actividad de cationes divalentes ([Mg²⁺], [Ca²⁺] < 1 mM) evita la precipitación y floculación de carboxilatos anfifílicos que desestabilizan las membranas primitivas de ácidos grasos en salinidad marina.',
      citationNote: 'Acotado por datos de δ¹⁸O en circones detríticos hádicos y ensayos de estabilidad de bicapas frente a iones divalentes.',
    },
  },
  'landscape-moist': {
    simple: {
      title: 'Isla volcánica — Suelo humeante y agua en retroceso',
      summary:
        'Cuando cesa la lluvia, el calor del volcán y del sol convierte parte del agua de la poza en vapor ascendente.',
      mechanism:
        'Al bajar el nivel del agua, los ingredientes disueltos se concentran y se aprietan junto a los bordes húmedos de la roca.',
      citationNote: 'Observado en campos geotérmicos volcánicos actuales como Rotorua y Kamchatka.',
    },
    process: {
      title: 'Isla volcánica — Evaporación geotérmica y concentración',
      summary:
        'Entre tormentas, el calor geotérmico y el cielo despejado impulsan la evaporación en las pozas escalonadas de sínter por encima de la costa.',
      mechanism:
        'El relieve volcánico terrestre acopla los ciclos del clima al flujo de calor subterráneo, generando transiciones de húmedo a semihúmedo imposibles en el océano profundo.',
      citationNote: 'Modelado a partir de campos hidrotermales terrestres activos (Rotorua, Kamchatka, Lassen).',
    },
    technical: {
      title: 'Terraza geotérmica — Gradiente evaporativo de entalpía',
      summary:
        'El flujo radiativo y conductivo tras la precipitación reduce la actividad de agua (a_w) en cuencas escalonadas de sínter silíceo.',
      mechanism:
        'Las interfases subaéreas acoplan el ciclo hidrológico atmosférico al flujo térmico cortical, generando gradientes locales de deshidratación termodinámica inaccesibles en fuentes submarinas.',
      citationNote: 'Análogo a provincias hidrotermales subaéreas activas (Zona Volcánica de Taupo, Kamchatka).',
    },
  },
  'landscape-dry': {
    simple: {
      title: 'Isla volcánica — El sol y el calor resecan la poza',
      summary:
        'La roca caliente y la luz solar intensa secan la poza somera hasta dejar una costra rica en minerales y moléculas orgánicas.',
      mechanism:
        'Al secarse, las moléculas quedan apretadas unas contra otras y pueden enlazarse, aunque la luz solar fuerte también rompe las más frágiles.',
      citationNote: 'Coherente con los modelos de radiación solar temprana y ensayos de laboratorio en películas secas.',
    },
    process: {
      title: 'Isla volcánica — Calor y desecación solar',
      summary:
        'Al despejarse la bruma volcánica, las terrazas secas quedan expuestas al calor de la roca y a la radiación ultravioleta sin filtrar del Sol joven.',
      mechanism:
        'La desecación repetida concentra los solutos volcánicos y meteoríticos en películas delgadas mientras selecciona qué moléculas resisten el daño térmico y ultravioleta.',
      citationNote: 'Coherente con modelos de UV solar hádico y fotoquímica prebiótica en película seca.',
    },
    technical: {
      title: 'Desecación subaérea — Estrés térmico y fotoquímico UV-C',
      summary:
        'La menor opacidad atmosférica expone costras deshidratadas de sínter a temperaturas elevadas del sustrato (75–95 °C) y flujo UV-C/UV-B sin atenuar (λ < 280 nm).',
      mechanism:
        'La pérdida de disolvente provoca sobresaturación y baja actividad de agua, imponiendo a la vez una selección fotolítica sobre nucleobases y esqueletos alifáticos.',
      citationNote: 'Basado en reconstrucciones espectrales EUV/UV del Sol joven y cinética de fotoestabilidad en estado seco.',
    },
  },
  'landscape-rehydration': {
    simple: {
      title: 'Isla volcánica — Vuelve la lluvia y mezcla las pozas',
      summary:
        'Nuevas tormentas inundan la poza seca, levantan burbujas recién formadas y las arrastran ladera abajo.',
      mechanism:
        'Cada vez que la lluvia vuelve a llenar las pozas, los ingredientes que sobrevivieron se mezclan y pasan a cavidades vecinas.',
      citationNote: 'Paso central de la Hipótesis de las Fuentes Termales (Damer y Deamer, 2020).',
    },
    process: {
      title: 'Isla volcánica — Rehidratación monzónica y transporte',
      summary:
        'El regreso de la lluvia y las salpicaduras de géiseres inundan los bordes minerales secos, arrastrando vesículas recién formadas hacia pozas conectadas.',
      mechanism:
        'El drenaje cuesta abajo hacia la costa distribuye los compartimentos supervivientes por distintos microambientes, vinculando la geología con la selección prebiótica.',
      citationNote: 'Mecanismo central de transporte hidrológico en Damer y Deamer (2020).',
    },
    technical: {
      title: 'Recarga hidrológica — Dispersión advectiva y prueba osmótica',
      summary:
        'La recarga meteórica episódica y las oleadas hidrotermales vuelven a sumergir películas evaporíticas de lípidos en cuencas escalonadas conectadas.',
      mechanism:
        'El transporte advectivo redistribuye poblaciones vesiculares a lo largo de gradientes geoquímicos (pH, T, fuerza iónica), imponiendo selección cíclica por estrés osmótico y cizalladura.',
      citationNote: 'Marco de acoplamiento a escala de paisaje en Damer y Deamer (2020), Astrobiology 20:429–452.',
    },
  },

  // POZA HIDROTERMAL (m)
  'pond-wet': {
    simple: {
      title: 'Poza termal — La lluvia rellena y remueve el agua',
      summary:
        'El agua tibia de lluvia llena la cavidad rocosa y remueve suavemente minerales disueltos y pequeñas moléculas orgánicas.',
      mechanism:
        'Como el agua de lluvia casi no tiene sal, las moléculas aceitosas pueden flotar libres y curvarse en burbujas microscópicas en lugar de apelmazarse.',
      citationNote: 'Comprobado directamente en fuentes termales naturales de Nueva Zelanda y California.',
    },
    process: {
      title: 'Cuenca hidrotermal — Hidratación y mezcla de solutos',
      summary:
        'El agua de lluvia y el aporte geotérmico mantienen una poza cálida, ligeramente ácida y de agua dulce con compuestos volcánicos y anfífilos disueltos.',
      mechanism:
        'La baja salinidad permite que los anfífilos se autoensamblen en vesículas libres mientras la convección térmica mezcla los solutos por toda la cuenca de sínter.',
      citationNote: 'Demostrado en experimentos de campo en pozas geotérmicas de Rotorua y Bumpass Hell.',
    },
    technical: {
      title: 'Cuenca hidrotermal dulceacuícola — Fase de dispersión acuosa',
      summary:
        'La recarga meteórica mantiene una poza geotérmica ácida (pH 4,2–6,0) y de baja fuerza iónica (I < 10 mM) enriquecida en compuestos orgánicos volcanogénicos y exógenos.',
      mechanism:
        'La convección térmica homogeneiza las concentraciones mientras una energía de hidratación favorable permite que los anfífilos de cadena corta por encima de la CCV formen bicapas vesiculares cerradas.',
      citationNote: 'Validado mediante experimentos in situ en fuentes geotérmicas (Deamer et al., Rotorua y Bumpass Hell).',
    },
  },
  'pond-moist': {
    simple: {
      title: 'Orilla en retroceso — Gel húmedo lleno de burbujas',
      summary:
        'Cuando el calor reduce la poza, las burbujas microscópicas se acumulan en el borde mojado formando una capa densa y húmeda.',
      mechanism:
        'Al estar apretadas en un gel húmedo, las burbujas vecinas podrían pasarse moléculas atrapadas y ayudarse mutuamente a no romperse.',
      citationNote: 'Hipótesis científica propuesta por Damer y Deamer (2020).',
    },
    process: {
      title: 'Margen evaporativo de sínter — Fase de hidrogel húmedo',
      summary:
        'Al retroceder el agua, las vesículas se concentran en los márgenes porosos de sílice formando un hidrogel colectivo y húmedo.',
      mechanism:
        'Se propone que los compartimentos empaquetados en un gel húmedo actúan como una red compartida que intercambia oligómeros y amortigua membranas frágiles.',
      citationNote: 'Estado intermedio ecológico hipotético propuesto en Damer y Deamer (2020).',
    },
    technical: {
      title: 'Margen capilar — Mesofase de hidrogel protocelular empaquetado',
      summary:
        'La bajada evaporativa concentra las vesículas en el menisco aire-agua-sílice formando un gel hidratado laminar-vesicular densamente empaquetado.',
      mechanism:
        'Colectivo «progenota» hipotético: defectos transitorios de contacto entre bicapas facilitarían la difusión lateral de monómeros y oligómeros cortos sin dilución catastrófica del lumen.',
      citationNote: 'Transición intermedia hipotética en el modelo de gel acoplado (Damer y Deamer, 2020).',
    },
  },
  'pond-dry': {
    simple: {
      title: 'Costra seca de la poza — El calor y el sol unen piezas',
      summary:
        'El calor volcánico y el sol evaporan el agua y dejan una costra tibia y seca repleta de ingredientes concentrados.',
      mechanism:
        'Sin agua de por medio, las moléculas simples apretadas entre sí pueden unirse en cadenas más largas en vez de separarse por efecto del agua.',
      citationNote: 'Observado repetidamente en experimentos de laboratorio con ciclos húmedo-seco.',
    },
    process: {
      title: 'Costra desecada de sínter — Concentración seca y condensación',
      summary:
        'El calor geotérmico y la luz solar evaporan el agua estancada, dejando finas películas secas de lípidos y minerales sobre la roca tibia.',
      mechanism:
        'Eliminar el agua libre invierte la descomposición hidrolítica e impulsa a los monómeros apretados a enlazarse en cadenas más largas.',
      citationNote: 'Establecido termodinámicamente y reproducido en reactores de ciclos húmedo-seco.',
    },
    technical: {
      title: 'Costra anhidra de sínter — Termodinámica de condensación',
      summary:
        'El calentamiento geotérmico y radiativo induce desecación masiva (a_w → 0,05), colapsando los lípidos vesiculares en películas evaporíticas multilamelares.',
      mechanism:
        'La baja actividad de agua desplaza los equilibrios de condensación éster y fosfodiéster desde endergónicos (ΔG > 0 en agua) hacia una polimerización covalente espontánea (ΔG < 0).',
      citationNote: 'Verificado mediante termodinámica de ciclos húmedo-seco con nucleótidos e hidroxiácidos.',
    },
  },
  'pond-rehydration': {
    simple: {
      title: 'Vuelve la lluvia — Nacen nuevas burbujas y estallan las frágiles',
      summary:
        'La lluvia fresca vuelve a mojar la costra seca y desprende nuevas burbujas microscópicas hacia el agua.',
      mechanism:
        'La entrada brusca de agua es una prueba exigente: las burbujas débiles estallan y sueltan su contenido, mientras que las más resistentes sobreviven con su carga.',
      citationNote: 'Observado directamente al microscopio al rehumedecer películas lipídicas secas.',
    },
    process: {
      title: 'Recarga por lluvia y géiser — Rehidratación y filtro de supervivencia',
      summary:
        'La lluvia o las salpicaduras hidrotermales inundan el borde seco de sínter y hacen brotar nuevos compartimentos en suspensión.',
      mechanism:
        'La rehidratación súbita genera presión osmótica y cizalladura: las vesículas inestables se rompen y reciclan su carga, mientras que las estabilizadas pasan al siguiente ciclo.',
      citationNote: 'Gemación vesicular y supervivencia diferencial observadas experimentalmente en rehidratación.',
    },
    technical: {
      title: 'Rehidratación meteórica — Hinchamiento lamelar y estrés osmótico',
      summary:
        'La entrada rápida de agua de lluvia de baja osmolaridad hidrata pilas multilamelares secas, provocando fisión vesicular inducida por curvatura.',
      mechanism:
        'Los gradientes osmóticos transmembrana (ΔΠ) generan tensión lateral σ; las vesículas que superan la tensión crítica σ_c sufren lisis y reciclan polímeros, filtrando compartimentos estabilizados.',
      citationNote: 'Caracterizado experimentalmente mediante microscopía de rehidratación y ensayos de lisis osmótica.',
    },
  },

  // SUPERFICIE MINERAL (mm)
  'mineral-wet': {
    simple: {
      title: 'Poros diminutos de la roca — Refugios en la costra mineral',
      summary:
        'Pequeñas oquedades milimétricas en la roca mineral actúan como cuencos diminutos que protegen a las moléculas delicadas del viento y de la luz UV.',
      mechanism:
        'Los bordes de los cristales minerales atraen moléculas orgánicas y las agrupan a lo largo del borde curvo del agua.',
      citationNote: 'Confirmado por estudios de adsorción sobre superficies minerales.',
    },
    process: {
      title: 'Sínter silíceo poroso — Adsorción mineral y película fina de agua',
      summary:
        'Cavidades milimétricas en basalto y sínter silíceo protegen los solutos orgánicos del arrastre y de la radiación solar UV intensa.',
      mechanism:
        'Las superficies minerales cargadas adsorben precursores orgánicos y concentran anfífilos en los bordes del menisco capilar mientras circula el agua.',
      citationNote: 'Confirmado por estudios de adsorción mineral y preservación en sínter silíceo.',
    },
    technical: {
      title: 'Sínter de sílice amorfa — Adsorción en doble capa eléctrica',
      summary:
        'Cavidades submilimétricas de sínter silíceo poroso actúan como microrreactores atenuadores de UV con elevada relación superficie/volumen.',
      mechanism:
        'Los grupos silanol superficiales (Si–OH / Si–O⁻) y sitios de pirita adsorben electrostáticamente monómeros polares y anclan monocapas anfifílicas en líneas de contacto capilar trifásicas.',
      citationNote: 'Respaldado por isotermas de adsorción sílice-nucleótido y petrografía de sínteres arcaicos.',
    },
  },
  'mineral-moist': {
    simple: {
      title: 'Grieta rocosa húmeda — Rincón protegido para burbujas juntas',
      summary:
        'Una fina película de agua retenida mantiene grupos de burbujas a salvo dentro de un poro de apenas un milímetro.',
      mechanism:
        'Permanecer juntas en el hueco húmedo impide que los ingredientes se pierdan y deja que piezas pequeñas pasen de una burbuja a otra.',
      citationNote: 'Nicho prebiótico propuesto que conecta la geología con los primeros compartimentos.',
    },
    process: {
      title: 'Bolsillo de hidrogel en menisco — Confinamiento capilar',
      summary:
        'Películas capilares delgadas retienen agregados densos de vesículas dentro de grietas milimétricas del sínter.',
      mechanism:
        'Se plantea que el confinamiento capilar protege a los cúmulos de protocélulas del lavado y permite un intercambio lento de monómeros y cadenas cortas.',
      citationNote: 'Nicho prebiótico hipotético entre poros minerales y protocélulas comunales.',
    },
    technical: {
      title: 'Menisco capilar — Micronicho de hidrogel confinado',
      summary:
        'La presión capilar de Laplace retiene un hidrogel en película fina dentro de poros milimétricos de sínter durante la recesión evaporativa.',
      mechanism:
        'El confinamiento geométrico frena las pérdidas advectivas masivas y mantiene distancias de difusión intervesiculares muy cortas para la transferencia horizontal de oligómeros.',
      citationNote: 'Modelo hipotético de microhábitat para comunidades acopladas de compartimentos prebióticos.',
    },
  },
  'mineral-dry': {
    simple: {
      title: 'Poro mineral seco — Costra orgánica atrapada',
      summary:
        'Al secarse el agua, los residuos aceitosos y orgánicos se aplanan ordenadamente en el fondo del pequeño hueco mineral.',
      mechanism:
        'El poro hundido atrapa juntos los ingredientes concentrados para que no se dispersen antes de la próxima lluvia.',
      citationNote: 'Observado con difracción de rayos X y microscopía de películas secas sobre minerales.',
    },
    process: {
      title: 'Película evaporítica e interfase mineral — Confinamiento seco',
      summary:
        'Durante el secado, las películas orgánicas colapsan sobre los bordes de los granos minerales, donde restos de agua ligada alinean los anfífilos.',
      mechanism:
        'Los microporos minerales evitan el arrastre y retienen altas concentraciones locales de monómeros dentro de las costras lipídicas secas.',
      citationNote: 'Observado mediante difracción de rayos X y AFM en películas secas de lípidos y nucleótidos.',
    },
    technical: {
      title: 'Evaporita moldeada por mineral — Interfase lamelar en estado sólido',
      summary:
        'La evaporación colapsa mesofases anfifílicas sobre sustratos de cuarzo, pirita y sílice amorfa conservando agua estructural residual.',
      mechanism:
        'La topografía del sustrato induce ordenamiento lamelar esméctico (espaciado d ~3,5–4,8 nm), preservando bolsas locales sobresaturadas de monómeros durante los intervalos anhidros.',
      citationNote: 'Caracterizado mediante XRD en incidencia rasante y AFM de películas secas lípido-monómero.',
    },
  },
  'mineral-rehydration': {
    simple: {
      title: 'El agua regresa despacio — Desprendiendo burbujas de la roca',
      summary:
        'El agua de lluvia avanza por el poro mineral e hincha la costra seca hasta que se desprenden burbujas esféricas.',
      mechanism:
        'Cada burbuja nueva recoge al cerrarse las moléculas que estaban justo a su lado dentro de ese hueco rocoso.',
      citationNote: 'Filmado con microscopía de fluorescencia durante ciclos de rehidratación en laboratorio.',
    },
    process: {
      title: 'Humectación capilar y desprendimiento de la película',
      summary:
        'Los frentes de agua dulce hinchan las costras anfifílicas secas en los poros minerales y desprenden nuevas poblaciones de vesículas.',
      mechanism:
        'Las fuerzas de hidratación separan las capas lipídicas apiladas hasta que las vesículas esféricas se cierran y muestrean al azar los polímeros formados en ese poro.',
      citationNote: 'Observado directamente mediante microscopía de fluorescencia en rehidratación controlada.',
    },
    technical: {
      title: 'Imbibición capilar — Desprendimiento por fuerzas de hidratación',
      summary:
        'Los frentes capilares de baja fuerza iónica hidratan los planos interlamelares de cabezas polares, induciendo hinchamiento osmótico y delaminación del sustrato.',
      mechanism:
        'La elasticidad de flexión y las inestabilidades de curvatura espontánea desprenden vesículas unilamelares y multilamelares que encapsulan estocásticamente los productos locales.',
      citationNote: 'Visualizado in situ por microscopía confocal de fluorescencia durante ciclos húmedo-seco.',
    },
  },

  // PROTOCÉLULAS (µm)
  'protocell-wet': {
    simple: {
      title: 'Burbujas aceitosas microscópicas que atrapan moléculas',
      summary:
        'Diminutas burbujas parecidas al jabón encierran mezclas aleatorias de moléculas, como millones de tubos de ensayo microscópicos flotando en la poza.',
      mechanism:
        'Cada burbuja guarda una combinación ligeramente distinta. Las débiles o con fugas pierden su contenido en el agua circundante.',
      citationNote: 'Demostrado en laboratorio con burbujas de ácidos grasos que encapsulan hebras de ARN.',
    },
    process: {
      title: 'Vesículas hidrofóbicas y encapsulación estocástica',
      summary:
        'Vesículas anfifílicas micrométricas encierran subconjuntos aleatorios de moléculas simples y cadenas crecientes, ejecutando miles de experimentos químicos en paralelo.',
      mechanism:
        'Cada compartimento pone a prueba una combinación distinta de carga atrapada. Las membranas inestables gotean o se rompen mientras que las estabilizadas retienen su contenido.',
      citationNote: 'Demostrado experimentalmente con vesículas de ácidos grasos y monoglicéridos encapsulando ARN.',
    },
    technical: {
      title: 'Vesículas anfifílicas — Compartimentalización estocástica',
      summary:
        'Bicapas lipídicas micrométricas (0,6–4,8 µm) particionan poblaciones polidispersas de monómeros y oligómeros en microcompartimentos acuosos discretos.',
      mechanism:
        'La encapsulación estocástica de tipo Poisson genera diversidad composicional combinatoria; las bicapas de baja estabilidad sufren fuga difusiva y recambio hidrolítico.',
      citationNote: 'Establecido experimentalmente en ensayos de encapsulación con ácidos grasos y monoglicéridos (Deamer; Szostak).',
    },
  },
  'protocell-moist': {
    simple: {
      title: 'Racimos de burbujas compartiendo su carga',
      summary:
        'Al quedar poca agua, las burbujas se aprietan en racimos y en ocasiones pasan cadenas atrapadas a sus vecinas.',
      mechanism:
        'Compartir moléculas útiles entre burbujas en contacto podría ayudar a extender rasgos favorables antes de que existieran células vivas verdaderas.',
      citationNote: 'Puente evolutivo hipotético anterior a la genética moderna.',
    },
    process: {
      title: 'Hidrogel de protocélulas e intercambio horizontal de carga',
      summary:
        'Las vesículas apiñadas forman racimos en un gel húmedo e intercambian brevemente hebras de polímeros a través de límites compartidos.',
      mechanism:
        'Se plantea que el intercambio horizontal en el hidrogel difunde cadenas raras —estabilizadoras de membrana o protocatalíticas— entre compartimentos vecinos.',
      citationNote: 'Transición hipotética: intercambio combinatorio en hidrogeles prebióticos.',
    },
    technical: {
      title: 'Hidrogel vesicular denso — Intercambio macromolecular lateral',
      summary:
        'El empaquetamiento evaporativo induce defectos de unión no bilaminares entre vesículas adyacentes dentro de un hidrogel anfifílico viscoelástico.',
      mechanism:
        'La transferencia horizontal hipotética redistribuiría oligómeros estabilizadores o protocatalíticos entre compartimentos antes de la herencia vertical dirigida por molde.',
      citationNote: 'Transición evolutiva hipotética: selección comunal de progenotas (Damer y Deamer, 2020).',
    },
  },
  'protocell-dry': {
    simple: {
      title: 'Láminas aceitosas aplastadas con ingredientes entre medias',
      summary:
        'Cuando la poza se seca, las burbujas redondas se aplanan y se funden en láminas apiladas con las moléculas apretadas entre capa y capa.',
      mechanism:
        'Las moléculas de burbujas vecinas se mezclan dentro de estas láminas planas y crean nuevas combinaciones para la siguiente lluvia.',
      citationNote: 'Verificado por dispersión de rayos X en películas secas de ácidos grasos y lípidos.',
    },
    process: {
      title: 'Matriz lipídica multilamelar colapsada',
      summary:
        'Durante el secado, las vesículas esféricas se aplanan y se fusionan en hojas horizontales apiladas que emparedan los solutos concentrados.',
      mechanism:
        'Las cadenas formadas en una vesícula se mezclan con moléculas vecinas en la matriz seca en capas, barajando nuevas combinaciones antes de la rehidratación.',
      citationNote: 'Verificado por dispersión de rayos X de ángulo pequeño (SAXS) en películas lipídicas secas.',
    },
    technical: {
      title: 'Mesofase multilamelar deshidratada (L_α / L_β)',
      summary:
        'La deshidratación colapsa topologías vesiculares discretas en pilas multilamelares planas que confinan monocapas intersticiales de solutos.',
      mechanism:
        'La fusión reinicia las fronteras de los compartimentos y habilita difusión lateral 2D y condensación interlamelar entre acervos de oligómeros antes aislados.',
      citationNote: 'Verificado mediante SAXS en películas secas de anfífilos y ácidos nucleicos.',
    },
  },
  'protocell-rehydration': {
    simple: {
      title: 'Nacen nuevas burbujas — La carga resistente les ayuda a aguantar',
      summary:
        'El agua que regresa vuelve a hinchar las láminas en burbujas; las que atrapan cadenas útiles resisten mejor sin estallar.',
      mechanism:
        'Ciclo tras ciclo, las burbujas frágiles se rompen y las resistentes siguen adelante, acumulando carga más compleja —aunque un golpe ambiental severo puede borrarlas todas.',
      citationNote: 'La formación de burbujas está probada en laboratorio; su evolución prolongada hacia la vida sigue siendo una hipótesis.',
    },
    process: {
      title: 'Gemación y supervivencia diferencial de compartimentos',
      summary:
        'Al rehidratarse, las bicapas se cierran en nuevas vesículas; aquellas que atrapan polímeros estabilizadores resisten la ruptura osmótica.',
      mechanism:
        'Se plantea que los ciclos repetidos de destrucción y supervivencia selectiva actúan como un trinquete de complejidad molecular, aunque los choques severos pueden causar extinción.',
      citationNote: 'La encapsulación está observada experimentalmente; el trinquete evolutivo sostenido es hipotético.',
    },
    technical: {
      title: 'Gemación por rehidratación — Lisis diferencial y trinquete combinatorio',
      summary:
        'Las pilas multilamelares hinchadas liberan vesículas hijas sometidas a tensión hipoosmótica; los oligómeros con afinidad por la membrana elevan la tensión crítica de lisis.',
      mechanism:
        'Se hipotetiza que los ciclos iterativos de síntesis-encapsulación-lisis operan como un trinquete cinético de selección, aunque el estrés térmico o UV supercrítico lleva a la extinción.',
      citationNote: 'La gemación vesicular es empírica; el trinquete evolutivo multiciclo permanece hipotético.',
    },
  },

  // MOLECULAR (nm)
  'molecular-dry': {
    simple: {
      title: 'Sándwich seco — Las piezas se enlazan en cadenas',
      summary:
        'Apretadas entre capas aceitosas planas y ya sin agua, las piezas químicas pequeñas se enganchan unas con otras formando cadenas más largas.',
      mechanism:
        'Normalmente el agua rompe los enlaces químicos; al desaparecer el agua, las cadenas crecen de forma natural sin necesidad de enzimas vivas.',
      citationNote: 'Demostrado en laboratorio con piezas genéticas simples sometidas a ciclos húmedo-seco.',
    },
    process: {
      title: 'Polimerización por condensación interlamelar',
      summary:
        'Los monómeros prensados entre capas lipídicas paralelas se alinean y forman enlaces dando lugar a cadenas tipo ARN o péptidos más largos.',
      mechanism:
        'Retirar el agua reduce la barrera energética para formar enlaces y genera cadenas de 10 a 50+ unidades sin enzimas biológicas.',
      citationNote: 'Demostrado experimentalmente con 5′-mononucleótidos en ciclos húmedo-seco asistidos por lípidos.',
    },
    technical: {
      title: 'Cinética de condensación interlamelar anhidra',
      summary:
        'Monómeros alineados estéricamente en galerías hidrofílicas interlamelares deshidratadas (d ≈ 0,8–1,2 nm) sufren condensación no enzimática en esqueletos oligoméricos.',
      mechanism:
        'La baja actividad de agua (a_w ≪ 1) y la preorganización entrópica 2D superan el ΔG° positivo de la formación de enlaces fosfodiéster/éster, rindiendo polímeros de 10–50+ monómeros.',
      citationNote: 'Verificado experimentalmente por HPLC y secuenciación por nanoporos de condensación nucleotídica asistida por lípidos.',
    },
  },
  'molecular-wet': {
    simple: {
      title: 'Paredes aceitosas frente al agua mientras las cadenas resisten',
      summary:
        'Las moléculas aceitosas orientan hacia fuera su extremo afín al agua y esconden dentro sus colas repelentes, encerrando cadenas en su interior.',
      mechanism:
        'En agua abierta las cadenas químicas se rompen continuamente, salvo que plegarse o acercarse a la pared aceitosa las ayude a protegerse.',
      citationNote: 'Química bien establecida de membranas tipo jabón y degradación en agua.',
    },
    process: {
      title: 'Autoensamblaje en bicapa y estrés hidrolítico',
      summary:
        'Los anfífilos orientan sus cabezas polares hacia el agua y ocultan sus colas hidrofóbicas hacia dentro, mientras los polímeros disueltos sufren ruptura constante por agua.',
      mechanism:
        'En agua libre los esqueletos químicos se escinden continuamente a menos que el plegamiento, las superficies minerales o la asociación a la bicapa los protejan.',
      citationNote: 'Termodinámica acuosa fundamental y cinética experimental de hidrólisis.',
    },
    technical: {
      title: 'Ensamblaje de bicapa por efecto hidrofóbico e hidrólisis acuosa',
      summary:
        'La exclusión entrópica del agua en cadenas acílicas alifáticas estabiliza bicapas anfifílicas mientras los oligómeros hidratados sufren hidrólisis nucleofílica continua.',
      mechanism:
        'La persistencia del esqueleto depende de la estabilización cinética por apilamiento/plegamiento intramolecular, quelación mineral o asociación electrostática a cabezas polares.',
      citationNote: 'Termodinámica establecida de materia blanda y tasas experimentales de hidrólisis fosfodiéster.',
    },
  },
  'molecular-moist': {
    simple: {
      title: 'Rendijas diminutas dejan entrar piezas pequeñas y retienen cadenas largas',
      summary:
        'Cuando las paredes aceitosas se presionan, pequeñas rendijas momentáneas dejan pasar piezas sueltas mientras las cadenas largas plegadas quedan atrapadas.',
      mechanism:
        'Algunas cadenas plegadas podrían adherirse a la pared aceitosa, reforzándola y favoreciendo nuevos enlaces muy cerca.',
      citationNote: 'Mecanismo molecular propuesto para explicar cómo las cadenas atrapadas comenzaron a ayudar a su burbuja.',
    },
    process: {
      title: 'Poros transitorios en la bicapa y acoplamiento polímero-membrana',
      summary:
        'Las bicapas muy apretadas abren defectos breves que permiten el paso de monómeros pequeños pero retienen polímeros largos plegados.',
      mechanism:
        'Se plantea que los oligómeros plegados se unen a las cabezas polares de la membrana, reduciendo fugas y anclando sitios protocatalíticos junto a la pared.',
      citationNote: 'Mecanismo molecular hipotético para la sinergia emergente entre polímeros y membrana.',
    },
    technical: {
      title: 'Defectos transitorios de bicapa y acoplamiento anfífilo-oligómero',
      summary:
        'Las fluctuaciones térmicas en bicapas de cadena corta crean poros hidrofílicos transitorios selectivamente permeables a monómeros de bajo peso molecular frente a oligómeros plegados.',
      mechanism:
        'La unión electrostática o anfipática hipotética de oligómeros plegados a cabezas polares reduce la permeabilidad y localiza microambientes protocatalíticos.',
      citationNote: 'Transición molecular hipotética hacia un acoplamiento funcional polímero-membrana.',
    },
  },
  'molecular-rehydration': {
    simple: {
      title: 'El agua entra deprisa, hincha las capas y atrapa cadenas largas',
      summary:
        'Las moléculas de agua se cuelan entre las capas aceitosas planas y las empujan hasta que se cierran alrededor de las cadenas recién formadas.',
      mechanism:
        'Las cadenas largas quedan encerradas dentro de la burbuja que se cierra, mientras los restos diminutos entran y salen con facilidad.',
      citationNote: 'Observado en laboratorio al rehidratar capas de lípidos y cadenas genéticas.',
    },
    process: {
      title: 'Hinchamiento por hidratación y encapsulación de cadenas',
      summary:
        'El agua penetra entre las capas de cabezas hidrofílicas y separa las láminas apiladas formando bicapas vesiculares curvas.',
      mechanism:
        'Los polímeros recién alargados quedan atrapados dentro del núcleo acuoso que se cierra, mientras los monómeros libres difunden a través de membranas primitivas permeables.',
      citationNote: 'Demostrado en rehidratación de laboratorio de pilas lamelares de lípidos y ácidos nucleicos.',
    },
    technical: {
      title: 'Hinchamiento interlamelar por hidratación y cierre topológico',
      summary:
        'La intercalación rápida de disolvente entre planos de cabezas polares genera presión repulsiva de hidratación e impulsa la transición lamelar-vesicular.',
      mechanism:
        'Los polímeros condensados de alto peso molecular superan el corte de poros transitorios y quedan atrapados cinéticamente en el lumen acuoso mientras los monómeros se equilibran.',
      citationNote: 'Establecido empíricamente mediante encapsulación por rehidratación de oligómeros en mesofases lipídicas.',
    },
  },

  // FASE DE MIGRACIÓN EN LAS 5 ESCALAS
  'landscape-migration': {
    simple: {
      title: 'Terrazas volcánicas — Arroyos de desborde unen las pozas con el mar',
      summary:
        'Corrientes rebosantes bajan desde la poza alta hasta la intermedia y la inferior, y acaban desembocando en el océano antiguo.',
      mechanism:
        'Las burbujas que viajan en estas corrientes recogen ingredientes nuevos en cada poza vecina, y las más fuertes alcanzan el mar salado donde pueden seguir desarrollándose.',
      citationNote: 'La conexión por arroyos se observa en terrazas volcánicas reales; la supervivencia celular marina es una hipótesis.',
    },
    process: {
      title: 'Cuencas escalonadas — Desborde cuesta abajo y dispersión al mar',
      summary:
        'Las terrazas hidrotermales llenas rebosan por canales de basalto, conectando pozas con distinta química y drenando hacia el océano primordial.',
      mechanism:
        'El desborde advectivo arrastra vesículas de una poza a otra para reunir bloques complementarios y acaba llevando compartimentos estabilizados hasta la costa marina.',
      citationNote: 'La conectividad hidrológica es empírica; la colonización oceánica por protocélulas termales es hipotética.',
    },
    technical: {
      title: 'Terrazas hidrotermales en cascada — Dispersión advectiva intercuenca',
      summary:
        'La descarga por rebose conecta terrazas geotérmicas escalonadas (rica en fosfato, rica en anfífilos, arcilla-péptidos) con el margen litoral del océano hádico.',
      mechanism:
        'El transporte secuencial entre cuencas acopla nichos geoquímicos distintos, permitiendo enriquecimiento combinatorio de carga antes de la prueba salina costera.',
      citationNote: 'El transporte geomorfológico es empírico; la adaptación litoral de protocélulas terrestres es hipotética (Damer y Deamer, 2020).',
    },
  },
  'pond-migration': {
    simple: {
      title: 'Rebosadero — Las burbujas viajan entre pozas vecinas',
      summary:
        'El agua rebosa por el borde rocoso de una poza y cae a la siguiente ladera abajo, llevando consigo diminutas burbujas.',
      mechanism:
        'Cada poza acumula ingredientes distintos. Viajar de una a otra permite a las burbujas reunir paredes aceitosas, piezas genéticas y fragmentos proteicos.',
      citationNote: 'Basado en cómo se mezclan agua y minerales en fuentes termales volcánicas en cascada.',
    },
    process: {
      title: 'Desborde entre pozas — Migración vesicular y recolección de materiales',
      summary:
        'Las corrientes de rebose transportan vesículas de una terraza a cuencas vecinas con diferente química acumulada.',
      mechanism:
        'Al pasar por las pozas de fosfato, anfífilos y arcilla-péptidos, las vesículas migrantes reúnen moléculas complementarias que refuerzan sus membranas antes de llegar al mar.',
      citationNote: 'La mezcla entre terrazas tiene base geológica; la acumulación prebiótica progresiva es modelada.',
    },
    technical: {
      title: 'Descarga por aliviadero — Flujo intercuenca químicamente acoplado',
      summary:
        'La recarga supercrítica impulsa la transferencia advectiva de poblaciones vesiculares entre reactores geoquímicos vecinos a lo largo de la cascada de sínter.',
      mechanism:
        'Los compartimentos migrantes muestrean reservorios precursores distintos (nucleótidos, anfífilos de cadena corta, oligopéptidos), elevando la diversidad y la resiliencia de la bicapa.',
      citationNote: 'Los reactores químicos multicuenca acoplados siguen el escenario de paisaje de Damer y Deamer (2020).',
    },
  },
  'mineral-migration': {
    simple: {
      title: 'Canales rocosos con corriente — Arrastrando burbujas a nuevos huecos',
      summary:
        'El agua que corre sobre crestas minerales de pocos milímetros saca burbujas de huecos protegidos y las lleva aguas abajo.',
      mechanism:
        'Las corrientes suaves trasladan burbujas a nuevos poros minerales con ingredientes distintos sin destrozar a las más firmes.',
      citationNote: 'Coincide con pruebas microfluídicas de cizalladura en vesículas de ácidos grasos.',
    },
    process: {
      title: 'Microcanales de sínter — Transporte por cizalladura y redeposición',
      summary:
        'El flujo de rebose arrastra vesículas desde poros milimétricos de sínter hacia grietas minerales río abajo con solutos adsorbidos distintos.',
      mechanism:
        'La cizalladura del fluido pone a prueba la cohesión de la membrana durante el viaje mientras deposita los compartimentos supervivientes en nuevos micronichos minerales.',
      citationNote: 'Respaldado por experimentos microfluídicos de esfuerzo cortante en vesículas.',
    },
    technical: {
      title: 'Lavado advectivo de poros — Selección por cizalladura hidrodinámica',
      summary:
        'El flujo del rebosadero impone gradientes de cizalladura laminar y turbulenta en grietas de sílice porosa, arrastrando vesículas desprendidas hacia la escorrentía.',
      mechanism:
        'Las bicapas resistentes a la cizalladura sobreviven al arrastre advectivo y se asientan en nichos de adsorción arcillosos aguas abajo ricos en monómeros ortogonales.',
      citationNote: 'Acotado por umbrales microfluídicos de lisis por cizalladura en membranas mixtas de anfífilos.',
    },
  },
  'protocell-migration': {
    simple: {
      title: 'Burbujas viajeras reúnen materiales nuevos y llegan al mar',
      summary:
        'Las burbujas viajan por corrientes hacia nuevas pozas recogiendo más ingredientes; las más resistentes alcanzan el mar y empiezan a comportarse como células primitivas.',
      mechanism:
        'El agua salada del mar revienta de inmediato las burbujas frágiles, así que solo los compartimentos reforzados con varios ingredientes sobreviven y siguen desarrollándose.',
      citationNote: 'Cómo las primeras burbujas se adaptaron al agua salada del mar para convertirse en células es una hipótesis científica activa.',
    },
    process: {
      title: 'Vesículas migrantes y adaptación costera hacia células tempranas',
      summary:
        'Los compartimentos a la deriva reúnen moléculas complementarias de pozas vecinas; los que llegan al mar primordial enfrentan un fuerte choque salino.',
      mechanism:
        'Se plantea que las vesículas multicarga estabilizadas que resisten la salinidad marina pasan a ser protocélulas marinas autosostenidas capaces de colonizar las costas.',
      citationNote: 'Transición evolutiva hipotética: adaptación celular del agua dulce al mar (Damer y Deamer, 2020).',
    },
    technical: {
      title: 'Migración intercuenca y adaptación litoral al choque salino',
      summary:
        'Las vesículas migrantes incorporan precursores heterogéneos entre terrazas antes de enfrentar la fuerza iónica marina (altos [Na⁺], [Mg²⁺], [Ca²⁺]) en el límite litoral.',
      mechanism:
        'Cuello de botella evolutivo hipotético: las vesículas estabilizadas por acoplamiento polímero-membrana y cubiertas mixtas anfífilo/péptido resisten la precipitación por divalentes hacia células marinas autónomas.',
      citationNote: 'Transición hipotética dulceacuícola-marina en Damer y Deamer (2020), Astrobiology 20:429–452.',
    },
  },
  'molecular-migration': {
    simple: {
      title: 'Ingredientes mezclados refuerzan las paredes frente al agua salada',
      summary:
        'Al reunir moléculas aceitosas, fragmentos de cadenas y piezas tipo proteína de varias pozas, las paredes de las burbujas se vuelven mucho más fuertes.',
      mechanism:
        'Esas piezas de refuerzo incrustadas en la pared aceitosa impiden que las sales del mar apelmazen y rasguen la burbuja.',
      citationNote: 'Las pruebas muestran que las paredes mixtas de lípidos y péptidos toleran mucha más sal que los ácidos grasos puros.',
    },
    process: {
      title: 'Refuerzo heterogéneo de membrana y tolerancia salina',
      summary:
        'Combinar anfífilos, péptidos cortos y oligómeros nucleicos reunidos en distintas pozas estabiliza las bicapas primitivas.',
      mechanism:
        'Se plantea que péptidos cortos hidrofóbicos y cadenas estabilizadoras insertadas en la bicapa protegen las cabezas polares frente a los iones de magnesio y calcio del mar.',
      citationNote: 'Respaldado por ensayos de tolerancia salina en membranas mixtas lípido-péptido; la transición celular es hipotética.',
    },
    technical: {
      title: 'Estabilización composicional de membrana frente a cationes divalentes',
      summary:
        'La incorporación de oligopéptidos y anfífilos de varias clases reunidos entre cuencas acopladas modifica el empaquetamiento y la densidad de carga superficial de la bicapa.',
      mechanism:
        'El apantallamiento estérico y electrostático de las cabezas carboxilato eleva la tolerancia a [Mg²⁺]/[Ca²⁺] marinos, permitiendo conservar la integridad compartimental en agua litoral.',
      citationNote: 'Respaldado por ensayos de tolerancia salina en mezclas anfífilo-aminoácido; la emergencia celular completa es hipotética.',
    },
  },
};

export const SPECIAL_ANNOTATIONS_ES: Record<
  'extinct' | 'simple-molecular' | 'simple-protocell' | 'volcanic-landscape' | 'volcanic-pond',
  Record<ExplanationDepth, DepthCopyBlock>
> = {
  extinct: {
    simple: {
      title: 'Burbujas extinguidas — De vuelta a ingredientes simples',
      summary:
        'El calor extremo, el sol intenso y la fuerza del agua rompieron las cadenas y reventaron cada burbuja más rápido de lo que podían formarse.',
      mechanism:
        'La vida nunca está garantizada. Es probable que la mayoría de las pozas volcánicas primitivas fracasaran una y otra vez cuando el entorno se volvía demasiado hostil.',
      citationNote: 'Refleja límites físicos reales del calor, la luz UV y las membranas frágiles.',
    },
    process: {
      title: 'Extinción prebiótica y reinicio estéril',
      summary:
        'El calor volcánico, la degradación UV y la ruptura osmótica superaron la síntesis en fase seca, sin dejar ninguna vesícula intacta.',
      mechanism:
        'La química prebiótica no está predeterminada al éxito. La mayoría de las pozas hidrotermales locales probablemente sufrieron callejones sin salida y extinciones repetidas.',
      citationNote: 'Refleja umbrales conocidos de degradación térmica/UV y límites estocásticos de supervivencia.',
    },
    technical: {
      title: 'Estrés supercrítico — Extinción prebiótica y equilibrio estéril',
      summary:
        'La desnaturalización térmica, la fotólisis UV-C y la lisis hipoosmótica superaron las tasas de condensación y autoensamblaje, reduciendo a cero la población vesicular.',
      mechanism:
        'La química estocástica no determinista implica que la mayoría de las microcuencas hádicas revirtieron al equilibrio termodinámico (acervo monomérico abiótico) sin cruzar un umbral evolutivo.',
      citationNote: 'Acotado por umbrales experimentales de ruptura hidrolítica, fotolítica y osmótica.',
    },
  },
  'simple-molecular': {
    simple: {
      title: 'Solo moléculas simples por ahora — Aún no hay cadenas ni burbujas',
      summary:
        'En los primeros ciclos la poza contiene solo ingredientes básicos: agua, gas CO₂, ceniza volcánica y moléculas diminutas.',
      mechanism:
        'Antes de que aparezcan cadenas complejas o burbujas aceitosas, varias erupciones y ciclos de secado deben acumular poco a poco moléculas aceitosas.',
      citationNote: 'Coincide con la química volcánica temprana antes de que las membranas puedan autoensamblarse.',
    },
    process: {
      title: 'Solo moléculas volcánicas y de combustión simples',
      summary:
        'Durante los primeros ciclos solo circulan moléculas abióticas simples (H₂O, CO₂ disuelto, minerales de ceniza y orgánicos pequeños); aún no existen polímeros ni membranas.',
      mechanism:
        'Se necesitan pulsos repetidos de materia prima volcánica y ciclos de secado por calor y sol para acumular anfífilos hidrofóbicos hasta el umbral de formación de membranas.',
      citationNote: 'Coherente con la química de precursores volcánicos y los umbrales de ensamblaje de membranas.',
    },
    technical: {
      title: 'Régimen abiótico sub-CCV de monómeros y gases volcanogénicos',
      summary:
        'Los ciclos iniciales permanecen estrictamente por debajo de la Concentración Crítica de Vesículas (CCV): solo difunden solutos de bajo peso molecular (H₂O, CO₂/H₂CO₃, CO, HCN, alifáticos cortos).',
      mechanism:
        'Se requiere síntesis volcánica iterativa de tipo Fischer-Tropsch y concentración evaporativa para superar la CCV antes de iniciar el ordenamiento mesofásico o la condensación lamelar.',
      citationNote: 'Basado en diagramas de fase de CCV de anfífilos y modelos de precursores prebióticos volcanogénicos.',
    },
  },
  'simple-protocell': {
    simple: {
      title: 'Poro de agua despejado — Todavía sin burbujas aceitosas',
      summary:
        'Por ahora solo se ven motas diminutas flotando en el pequeño hueco tibio de la roca; todavía no se ha formado ninguna burbuja aceitosa.',
      mechanism:
        'Espera unos cuantos ciclos de lluvia y volcán: cuando se acumulen suficientes moléculas aceitosas, las burbujas empezarán a formarse y a atrapar estas piezas.',
      citationNote: 'Las burbujas solo se forman cuando las moléculas aceitosas alcanzan una concentración mínima.',
    },
    process: {
      title: 'Poro pre-membrana — Antes del ensamblaje hidrofóbico',
      summary:
        'En estos ciclos iniciales, moléculas volcánicas simples y granos de ceniza flotan libremente dentro del poro mineral sin vesículas ni láminas lipídicas todavía.',
      mechanism:
        'A medida que la actividad volcánica y el secado enriquecen los anfífilos hidrofóbicos, las membranas se autoensamblarán y comenzarán a atrapar solutos simples.',
      citationNote: 'Refleja la concentración mínima de anfífilos necesaria para el autoensamblaje vesicular.',
    },
    technical: {
      title: 'Microporo prevesicular — Dispersión acuosa sub-CCV',
      summary:
        'Por debajo de la Concentración Crítica de Vesículas (CCV), los precursores anfifílicos siguen en estado monomérico; solo microgranos de ceniza volcánica y solutos abióticos ocupan el poro de sílice.',
      mechanism:
        'Es necesaria una acumulación suficiente de cadenas hidrocarbonadas hidrofóbicas mediante aportes volcánicos y deshidratación cíclica para desencadenar el cierre espontáneo de bicapas.',
      citationNote: 'Coherente con las fronteras termodinámicas de fase para el ensamblaje de anfífilos de cadena simple.',
    },
  },
  'volcanic-landscape': {
    simple: {
      title: 'Actividad volcánica — Ceniza, gas CO₂, ingredientes simples y calor',
      summary:
        'El volcán entra en erupción dejando caer ceniza oscura, humo denso de CO₂, brasas brillantes y un calor intenso sobre la isla.',
      mechanism:
        'El humo y la ceniza aportan piezas básicas de carbono a la poza, mientras el calor extra ayuda al sol a evaporar el agua.',
      citationNote: 'Basado en cómo los volcanes de la Tierra primitiva suministraban gases, calor y química básica.',
    },
    process: {
      title: 'Actividad volcánica — Lluvia de ceniza, CO₂ y calor geotérmico',
      summary:
        'Las erupciones cubren la isla de ceniza volcánica, elevan el CO₂, aportan moléculas simples de combustión (CO, HCN, CH₄) y añaden un fuerte pulso térmico.',
      mechanism:
        'La desgasificación volcánica aporta materia prima carbonada y energía térmica que, junto con la luz solar, evaporan la poza y concentran los precursores.',
      citationNote: 'Respaldado por modelos de desgasificación volcanogénica hádica y síntesis hidrotermal.',
    },
    technical: {
      title: 'Pulso eruptivo volcanogénico — Tefra, pico de pCO₂ y flujo térmico',
      summary:
        'La desgasificación magmática inyecta tefra, eleva la pCO₂ local (hasta ~6,5 %), aporta volátiles reducidos y de combustión (CO, H₂, HCN, CH₄) y aumenta el flujo térmico cortical.',
      mechanism:
        'Los minerales de la ceniza ofrecen superficies catalíticas (Fe/Ni/Si) mientras la entalpía volcánica se suma a la irradiancia solar para acelerar la evaporación y sobresaturación.',
      citationNote: 'Acotado por equilibrios de gases volcánicos hádicos y química catalítica en cenizas minerales.',
    },
  },
  'volcanic-pond': {
    simple: {
      title: 'El volcán cubre la poza — Entran ceniza, CO₂ y calor',
      summary:
        'Ceniza volcánica oscura y chispas cálidas caen sobre la poza humeante mientras suben con fuerza el gas CO₂ y el calor.',
      mechanism:
        'La ceniza y las moléculas simples de carbono enriquecen el agua con materia prima mientras el calor volcánico acelera el secado.',
      citationNote: 'Las fuentes termales de la Tierra primitiva se situaban justo al pie de respiraderos volcánicos activos.',
    },
    process: {
      title: 'Pulso volcánico — Ceniza, CO₂ y precursores de combustión',
      summary:
        'La caída de ceniza, el aumento de CO₂ y las moléculas simples de combustión enriquecen la poza cálida mientras el calor geotérmico acelera la evaporación.',
      mechanism:
        'El CO₂ disuelto acidifica ligeramente el agua y los compuestos volcánicos de carbono reponen el acervo de monómeros necesario para formar moléculas hidrofóbicas.',
      citationNote: 'Respaldado por la síntesis orgánica volcanogénica y la geoquímica de fuentes termales ácidas.',
    },
    technical: {
      title: 'Enriquecimiento volcanogénico — Tefra, acidificación por CO₂ y entalpía',
      summary:
        'La deposición de tefra, el aumento de CO₂/H₂CO₃ disuelto (descenso del pH) y los precursores de combustión (CO, HCN, orgánicos simples) recargan la cuenca durante los pulsos térmicos.',
      mechanism:
        'La entalpía magmática combinada con el forzamiento radiativo intensifica el flujo evaporativo (d[H₂O]/dt < 0), impulsando la concentración hacia la síntesis de anfífilos y la condensación.',
      citationNote: 'Coherente con la desgasificación volcanogénica acoplada y la cinética hidrotermal subaérea.',
    },
  },
};

export function formatEpistemicLabelEs(
  epistemic: EpistemicStatus,
  depth: ExplanationDepth,
  compact = false,
): string {
  if (compact) {
    if (epistemic === 'experimental') {
      return depth === 'simple' ? 'Probado' : 'Empírico';
    }
    return depth === 'simple' ? 'Hipótesis' : 'Hipotético';
  }
  if (epistemic === 'experimental') {
    if (depth === 'simple') return '■ Probado en laboratorio y naturaleza';
    if (depth === 'process') return '■ Respaldado experimentalmente';
    return '■ Acotado empíricamente';
  }
  if (depth === 'simple') return '◇ Hipótesis científica';
  if (depth === 'process') return '◇ Transición hipotética';
  return '◇ Trinquete evolutivo hipotético';
}

export function formatEpisodeLabelEs(
  episode: EnvironmentalEpisode,
  depth: ExplanationDepth,
  compact = false,
): string {
  if (compact) {
    if (episode === 'rain') {
      return depth === 'simple' ? 'Lluvia' : depth === 'process' ? 'Lluvia' : 'Hidratación';
    }
    if (episode === 'volcanic') {
      return depth === 'simple' ? 'Volcán' : depth === 'process' ? 'Volcánico' : 'Desgasif.';
    }
    if (episode === 'migration') {
      return depth === 'simple' ? 'Migrar' : depth === 'process' ? 'Migración' : 'Dispersión';
    }
    return depth === 'simple' ? 'Secado' : depth === 'process' ? 'Secado' : 'Desecación';
  }

  if (episode === 'rain') {
    if (depth === 'simple') return 'Lluvia y agua';
    if (depth === 'process') return 'Lluvia e hidratación';
    return 'Hidratación meteórica';
  }
  if (episode === 'volcanic') {
    if (depth === 'simple') return 'Volcán y ceniza';
    if (depth === 'process') return 'Actividad volcánica';
    return 'Desgasificación volcánica';
  }
  if (episode === 'migration') {
    if (depth === 'simple') return 'Migración por arroyo';
    if (depth === 'process') return 'Migración entre pozas';
    return 'Dispersión advectiva';
  }
  if (depth === 'simple') return 'Sol y secado';
  if (depth === 'process') return 'Calor y desecación';
  return 'Desecación térmica';
}

export function formatTrajectoryStatusEs(
  status: TrajectoryStatus,
  depth: ExplanationDepth = 'process',
): { label: string; epistemic: EpistemicStatus } {
  switch (status) {
    case 'abiotic-monomers':
      return {
        label:
          depth === 'simple'
            ? 'Solo ingredientes simples'
            : depth === 'process'
              ? 'Solo moléculas simples'
              : 'Monómeros abióticos sub-CCV',
        epistemic: 'experimental',
      };
    case 'oligomer-synthesis':
      return {
        label:
          depth === 'simple'
            ? 'Burbujas atrapando piezas'
            : depth === 'process'
              ? 'Atrapamiento hidrofóbico'
              : 'Encapsulación en bicapa CCV',
        epistemic: 'experimental',
      };
    case 'vesicle-encapsulation':
      return {
        label:
          depth === 'simple'
            ? 'Cadenas largas atrapadas'
            : depth === 'process'
              ? 'Carga compleja atrapada'
              : 'Encapsulación oligomérica',
        epistemic: 'experimental',
      };
    case 'pond-migration':
      return {
        label:
          depth === 'simple'
            ? 'Burbujas viajando y reuniendo'
            : depth === 'process'
              ? 'Migración entre pozas'
              : 'Advección intercuenca',
        epistemic: 'experimental',
      };
    case 'marine-cells':
      return {
        label:
          depth === 'simple'
            ? 'Células tempranas en el mar'
            : depth === 'process'
              ? 'Células marinas tempranas'
              : 'Adaptación celular litoral',
        epistemic: 'hypothetical',
      };
    case 'population-extinct':
      return {
        label:
          depth === 'simple'
            ? 'Todas las burbujas extintas'
            : depth === 'process'
              ? 'Extinción de protocélulas'
              : 'Colapso a equilibrio estéril',
        epistemic: 'experimental',
      };
  }
}

export const MILESTONE_COPY_ES: Record<
  ProgressionStageId,
  Record<ExplanationDepth, { shortLabel: string; title: string; summary: string }>
> = {
  'simple-molecules': {
    simple: {
      shortLabel: 'Simples',
      title: 'Lluvia, ceniza volcánica y 3 pozas distintas',
      summary:
        'La lluvia llena 3 pozas escalonadas mientras las erupciones añaden ceniza, CO₂ y calor. Cada poza reúne ingredientes simples distintos —todavía sin burbujas ni cadenas.',
    },
    process: {
      shortLabel: 'Simples',
      title: 'Moléculas simples y pozas especializadas',
      summary:
        'La lluvia hidrata 3 pozas en terraza mientras los pulsos volcánicos aportan ceniza, CO₂, calor y moléculas de combustión; cada cuenca acumula precursores distintos.',
    },
    technical: {
      shortLabel: 'Precursores',
      title: 'Acumulación multicuenca sub-CCV de precursores',
      summary:
        'La hidratación meteórica alterna con tefra volcanogénica y picos de pCO₂ en 3 cuencas geoquímicamente distintas mientras los anfífilos permanecen bajo la CCV.',
    },
  },
  'hydrophobic-emergence': {
    simple: {
      shortLabel: 'Burbujas',
      title: 'Moléculas aceitosas forman burbujas y atrapan piezas',
      summary:
        'Tras varios ciclos, se acumulan moléculas aceitosas que repelen el agua, se curvan en burbujas diminutas y empiezan a atrapar ingredientes simples.',
    },
    process: {
      shortLabel: 'Hidrofóbicas',
      title: 'Moléculas hidrofóbicas atrapan carga simple',
      summary:
        'Los anfífilos hidrofóbicos se acumulan y se autoensamblan en películas lipídicas y vesículas primitivas que encierran solutos simples y dímeros cortos.',
    },
    technical: {
      shortLabel: 'Bicapas',
      title: 'CCV superada — Ensamblaje de bicapas hidrofóbicas',
      summary:
        'Los anfífilos alifáticos superan la Concentración Crítica de Vesículas (CCV), autoensamblándose por efecto hidrofóbico en bicapas curvas que atrapan solutos de bajo peso molecular.',
    },
  },
  'complex-trapping': {
    simple: {
      shortLabel: 'Cadenas',
      title: 'Las burbujas atrapan cadenas cada vez más complejas',
      summary:
        'El calor y el secado enlazan las piezas atrapadas en cadenas más largas; al volver la lluvia, las burbujas encierran mezclas cada vez más ricas.',
    },
    process: {
      shortLabel: 'Polímeros',
      title: 'Polímeros cada vez más complejos atrapados',
      summary:
        'El secado repetido por calor y sol condensa monómeros entre capas lipídicas en polímeros más largos que las vesículas atrapan al rehidratarse.',
    },
    technical: {
      shortLabel: 'Oligómeros',
      title: 'Condensación interlamelar y encapsulación compleja',
      summary:
        'La condensación a baja a_w en galerías multilamelares deshidratadas elonga esqueletos oligoméricos (6–20+ monómeros) encapsulados durante la gemación por rehidratación.',
    },
  },
  'pond-migration': {
    simple: {
      shortLabel: 'Migración',
      title: 'Las burbujas viajan entre pozas reuniendo materiales',
      summary:
        'Los arroyos de desborde llevan burbujas de una poza cálida a las vecinas, recogiendo diferentes ingredientes químicos por el camino.',
    },
    process: {
      shortLabel: 'Migración',
      title: 'Migración entre pozas y recolección de materiales',
      summary:
        'Las corrientes de rebose transportan vesículas cuesta abajo por las 3 terrazas, reuniendo nucleótidos, lípidos y precursores peptídicos.',
    },
    technical: {
      shortLabel: 'Advección',
      title: 'Dispersión advectiva intercuenca y enriquecimiento de carga',
      summary:
        'La advección por aliviadero transfiere compartimentos entre nichos geoquímicos acoplados, acumulando inventarios heterogéneos de anfífilos, oligómeros y péptidos.',
    },
  },
  'marine-cells': {
    simple: {
      shortLabel: 'Células mar.',
      title: 'Las burbujas más fuertes llegan al mar y crecen como células',
      summary:
        'La escorrentía lleva burbujas reforzadas al océano primitivo, donde las supervivientes soportan la sal y siguen desarrollándose como células tempranas.',
    },
    process: {
      shortLabel: 'Cél. marinas',
      title: 'Dispersión marina y células marinas tempranas',
      summary:
        'Las vesículas multicarga estabilizadas que llegan al mar primordial sobreviven al choque salino y se desarrollan como células marinas resistentes.',
    },
    technical: {
      shortLabel: 'Litoral',
      title: 'Colonización litoral y adaptación celular temprana',
      summary:
        'Vesículas estabilizadas multiclase resisten la salinidad marina de cationes divalentes ([Mg²⁺]/[Ca²⁺]), planteando una transición celular dulceacuícola-marina.',
    },
  },
  extinction: {
    simple: {
      shortLabel: 'Extinción',
      title: 'Burbujas extinguidas',
      summary:
        'El calor volcánico extremo y el sol intenso rompieron las cadenas y estallaron todas las burbujas, devolviendo las pozas a ingredientes simples.',
    },
    process: {
      shortLabel: 'Extinción',
      title: 'Extinción poblacional',
      summary:
        'Los picos de calor volcánico y la radiación UV severa rompieron polímeros y membranas más rápido que la síntesis, devolviendo las cuencas a moléculas simples.',
    },
    technical: {
      shortLabel: 'Colapso',
      title: 'Colapso estéril supercrítico',
      summary:
        'La desnaturalización térmica, la fotólisis UV-C y la ruptura osmótica superaron las tasas de síntesis en fase seca, llevando la población al equilibrio estéril.',
    },
  },
};

export function formatEventNoteEs(state: SimulationState, depth: ExplanationDepth): string {
  const { metrics, env } = state;

  if (metrics.stageId === 'extinction') {
    if (env.oxygenPercent >= 10) {
      return depth === 'simple'
        ? `Demasiado oxígeno (${env.oxygenPercent.toFixed(0)} %) oxidó y rompió las moléculas delicadas hasta dejar solo ingredientes simples.`
        : depth === 'process'
          ? `El exceso de oxígeno atmosférico (${env.oxygenPercent.toFixed(1)} % O₂) oxidó membranas y polímeros hasta provocar la extinción prebiótica.`
          : `El estrés oxidativo por O₂ (${env.oxygenPercent.toFixed(1)} %) y especies reactivas llevó la densidad vesicular al equilibrio estéril.`;
    }
    return depth === 'simple'
      ? 'Demasiado calor volcánico y radiación UV rompieron las cadenas y estallaron todas las burbujas; solo quedan ingredientes simples.'
      : depth === 'process'
        ? 'El calor volcánico, la radiación UV y la ruptura osmótica superaron la síntesis en fase seca y extinguieron la población de vesículas.'
        : 'El estrés térmico/UV-C supercrítico y la lisis osmótica redujeron la densidad vesicular a cero (equilibrio estéril).';
  }

  if (env.salineInundation > 0.55) {
    return depth === 'simple'
      ? `El mar subió (+${env.seaLevelOffsetM} m) e inundó las pozas bajas con agua salada, dificultando el secado y rompiendo burbujas frágiles.`
      : depth === 'process'
        ? `La subida del nivel del mar (+${env.seaLevelOffsetM} m) inunda las terrazas bajas con agua salina, frenando la polimerización seca.`
        : `La transgresión marina (+${env.seaLevelOffsetM} m) eleva la fuerza iónica (${Math.round(env.ionicStrengthMm)} mM) e inhibe la condensación anhidra.`;
  }

  if (metrics.stageId === 'simple-molecules') {
    if (env.episode === 'volcanic') {
      return depth === 'simple'
        ? 'El volcán aporta ceniza, gas CO₂, calor e ingredientes simples a las 3 pozas; todavía no hay burbujas aceitosas ni cadenas complejas.'
        : depth === 'process'
          ? 'La actividad volcánica aporta ceniza, CO₂, calor y moléculas simples de combustión a las 3 pozas; aún no hay polímeros ni vesículas.'
          : 'La tefra volcanogénica, el aumento de pCO₂ y los volátiles de combustión enriquecen las 3 cuencas sub-CCV sin bicapas ni oligómeros.';
    }
    return depth === 'simple'
      ? 'Los ciclos de lluvia y secado reúnen ingredientes simples distintos en cada una de las 3 pozas; las moléculas aceitosas aún no forman burbujas.'
      : depth === 'process'
        ? 'La lluvia y el secado solar acumulan precursores distintos en las 3 pozas mientras los anfífilos crecen hacia el umbral de ensamblaje.'
        : 'La hidratación meteórica y la concentración evaporativa forman reservorios precursores diferenciados en las 3 cuencas bajo la CCV.';
  }

  if (metrics.stageId === 'hydrophobic-emergence') {
    return depth === 'simple'
      ? 'Las moléculas aceitosas que repelen el agua han formado burbujas diminutas que ya atrapan ingredientes simples en su interior.'
      : depth === 'process'
        ? 'Los anfífilos hidrofóbicos alcanzaron el umbral de ensamblaje y forman vesículas primitivas que atrapan solutos simples y cadenas cortas.'
        : 'La concentración de anfífilos superó la CCV, impulsando el ensamblaje de bicapas por efecto hidrofóbico y la captura estocástica de solutos.';
  }

  if (metrics.stageId === 'complex-trapping') {
    return depth === 'simple'
      ? `El calor y el secado están uniendo piezas en cadenas más largas (hasta ${metrics.maxPolymerLength} eslabones) que las burbujas atrapan en cada ciclo.`
      : depth === 'process'
        ? `Los ciclos de secado alargan polímeros hasta ${metrics.maxPolymerLength} unidades y las vesículas atrapan carga cada vez más compleja.`
        : `La condensación interlamelar a baja a_w elongó oligómeros hasta DP = ${metrics.maxPolymerLength}; la rehidratación encapsuló cadenas complejas.`;
  }

  if (metrics.stageId === 'pond-migration') {
    return depth === 'simple'
      ? `Los arroyos de desborde llevan burbujas de poza en poza (${metrics.crossPondTransfers} viajes acumulados), recogiendo nuevos materiales.`
      : depth === 'process'
        ? `El desborde entre terrazas impulsó ${metrics.crossPondTransfers} transferencias de vesículas, reuniendo nucleótidos, lípidos y péptidos.`
        : `La advección intercuenca generó ${metrics.crossPondTransfers} transferencias compartimentales entre pozas especializadas, enriqueciendo la carga.`;
  }

  return depth === 'simple'
    ? `Las burbujas reforzadas con varios ingredientes llegaron al mar antiguo: ${metrics.marineCellCount} células tempranas ya resisten la sal y siguen desarrollándose.`
    : depth === 'process'
      ? `Vesículas estabilizadas llegaron al mar primordial: ${metrics.marineCellCount} células marinas tempranas sobreviven al choque salino (máx. ${metrics.maxPolymerLength} unidades).`
      : `La selección litoral por choque salino produjo ${metrics.marineCellCount} células marinas adaptadas (DP máx. = ${metrics.maxPolymerLength}) a partir de migrantes dulceacuícolas.`;
}

export function formatMetricLabelsEs(depth: ExplanationDepth) {
  if (depth === 'simple') {
    return {
      amphiphiles: 'Aceites',
      vesicles: 'Burbujas',
      polymers: 'Cadenas',
      maxLength: 'Más larga',
      rainLabel: 'Lluvias',
      volcanicLabel: 'Erupciones',
      ashLabel: 'Ceniza',
      marineLabel: 'Cél. mar.',
    };
  }
  if (depth === 'technical') {
    return {
      amphiphiles: 'Anfífilos',
      vesicles: 'Vesículas',
      polymers: 'Oligómeros',
      maxLength: 'DP máx.',
      rainLabel: 'Hidratación',
      volcanicLabel: 'Desgasif.',
      ashLabel: 'Tefra',
      marineLabel: 'Litorales',
    };
  }
  return {
    amphiphiles: 'Anfífilos',
    vesicles: 'Vesículas',
    polymers: 'Polímeros',
    maxLength: 'Long. máx.',
    rainLabel: 'Lluvia',
    volcanicLabel: 'Volcán',
    ashLabel: 'Ceniza',
    marineLabel: 'Cél. marinas',
  };
}

export const POND_COPY_ES: Record<
  PondId,
  Record<ExplanationDepth, { name: string; moleculeLabel: string; unitLabel: string; singularUnit: string }>
> = {
  'phosphate-terrace': {
    simple: {
      name: 'Poza cálida superior',
      moleculeLabel: 'Piezas de cadenas y minerales',
      unitLabel: 'burbujas',
      singularUnit: 'burbuja',
    },
    process: {
      name: 'Terraza superior de fosfato',
      moleculeLabel: 'Precursores de fosfato y nucleótidos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
    technical: {
      name: 'Terraza silíceo-fosfatada superior',
      moleculeLabel: 'PO₄³⁻ y precursores nucleobásicos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
  },
  'amphiphile-basin': {
    simple: {
      name: 'Poza aceitosa central',
      moleculeLabel: 'Moléculas aceitosas formadoras de burbujas',
      unitLabel: 'burbujas',
      singularUnit: 'burbuja',
    },
    process: {
      name: 'Cuenca central de anfífilos',
      moleculeLabel: 'Anfífilos hidrofóbicos de ácidos grasos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
    technical: {
      name: 'Cuenca central de anfífilos',
      moleculeLabel: 'Anfífilos alifáticos de ácidos grasos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
  },
  'peptide-clay': {
    simple: {
      name: 'Poza inferior de arcilla',
      moleculeLabel: 'Piezas auxiliares tipo proteína',
      unitLabel: 'burbujas',
      singularUnit: 'burbuja',
    },
    process: {
      name: 'Poza inferior de arcilla y péptidos',
      moleculeLabel: 'Monómeros de aminoácidos y péptidos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
    technical: {
      name: 'Poza inferior filosilicato-péptidos',
      moleculeLabel: 'Acervo de aminoácidos y oligopéptidos',
      unitLabel: 'vesículas',
      singularUnit: 'vesícula',
    },
  },
  'primordial-sea': {
    simple: {
      name: 'Orilla del mar antiguo',
      moleculeLabel: 'Agua salada · células marinas tempranas',
      unitLabel: 'células mar.',
      singularUnit: 'célula mar.',
    },
    process: {
      name: 'Ensenada del mar primordial',
      moleculeLabel: 'Costa salina · células marinas tempranas',
      unitLabel: 'células mar.',
      singularUnit: 'célula mar.',
    },
    technical: {
      name: 'Margen litoral hádico',
      moleculeLabel: 'Alta fuerza iónica · células litorales',
      unitLabel: 'células',
      singularUnit: 'célula',
    },
  },
};

export function formatControlLabelsEs(depth: ExplanationDepth) {
  if (depth === 'simple') {
    return {
      panelTitle: 'Entorno y pozas',
      panelSubtitle: 'Ajusta el clima, el mar y el aire primitivos',
      temperature: 'Calor / Temperatura',
      uv: 'Sol intenso (UV)',
      rain: 'Lluvia y arroyos de desborde',
      ash: 'Ceniza volcánica y CO₂',
      seaLevel: 'Nivel del océano',
      oxygen: 'Oxígeno en el aire (O₂)',
      oxygenAnoxicTag: 'Sin oxígeno',
      seaFloodedTag: 'Inundada por el mar',
      pondsTitle: '3 pozas escalonadas → Océano',
      clickToFocus: 'Clic para enfocar',
    };
  }
  if (depth === 'technical') {
    return {
      panelTitle: 'Condiciones de contorno y cuencas',
      panelSubtitle: 'Modula forzamiento térmico, eustático y redox',
      temperature: 'Desplazamiento térmico (ΔT)',
      uv: 'Flujo UV-C / UV-B',
      rain: 'Flujo meteórico y advectivo',
      ash: 'Tefra volcanogénica y pCO₂',
      seaLevel: 'Nivel eustático del mar (Δz)',
      oxygen: 'pO₂ atmosférica (redox)',
      oxygenAnoxicTag: 'Anóxica',
      seaFloodedTag: 'Inundación marina',
      pondsTitle: 'Cascada geoquímica acoplada',
      clickToFocus: 'Enfocar cuenca',
    };
  }
  return {
    panelTitle: 'Condiciones y pozas',
    panelSubtitle: 'Ajusta clima, nivel del mar, O₂ e inspecciona pozas',
    temperature: 'Temperatura de la poza',
    uv: 'Radiación solar UV',
    rain: 'Lluvia y flujo de desborde',
    ash: 'Ceniza volcánica y CO₂',
    seaLevel: 'Nivel del mar',
    oxygen: 'Oxígeno atmosférico (O₂)',
    oxygenAnoxicTag: 'Anóxica',
    seaFloodedTag: 'Inundada por el mar',
    pondsTitle: 'Pozas escalonadas → Mar primordial',
    clickToFocus: 'Clic para enfocar',
  };
}

export const PRESET_DESCRIPTIONS_ES: Record<string, Record<ExplanationDepth, string>> = {
  'hadean-equilibrium': {
    simple:
      'Ciclos equilibrados de lluvia, ceniza volcánica y secado permiten que se formen burbujas aceitosas, viajen entre pozas y lleguen al mar antiguo.',
    process:
      'Lluvia alternada, pulsos de ceniza/CO₂ y secado solar forman vesículas en terrazas que migran cuesta abajo y originan células marinas tempranas.',
    technical:
      'Hidratación meteórica, desgasificación volcanogénica y advección intercuenca equilibradas que sostienen ensamblaje CCV y adaptación celular litoral.',
  },
  'uv-extinction': {
    simple:
      'El calor volcánico extremo y el sol abrasador rompen las cadenas y estallan las burbujas hasta vaciar de nuevo las pozas.',
    process:
      'El calor volcánico intenso y la radiación UV sin filtrar provocan escisión de polímeros, ruptura de membranas y extinción.',
    technical:
      'La fotólisis UV-C supercrítica y los choques térmicos magmáticos superan la condensación, forzando lisis osmótica y colapso estéril.',
  },
  'sinter-refuge': {
    simple:
      'Los poros minerales resguardados frenan la luz UV fuerte y retienen ingredientes volcánicos para que burbujas firmes migren y prosperen en el mar.',
    process:
      'Los poros protegidos por mineral capturan materia prima volcánica y agua de lluvia, favoreciendo la recolección entre pozas y la colonización marina.',
    technical:
      'Cavidades de sínter atenuadoras de UV retienen precursores volcanogénicos y agua meteórica, maximizando el acoplamiento polímero-membrana y la adaptación litoral.',
  },
};
