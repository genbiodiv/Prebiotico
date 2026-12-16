export type HydrologicalPhase = 'wet' | 'moist' | 'dry' | 'rehydration' | 'migration';

export type EnvironmentalEpisode = 'rain' | 'volcanic' | 'solar-drying' | 'migration';

export type ScaleRegime = 'landscape' | 'pond' | 'mineral' | 'protocell' | 'molecular';

export type EpistemicStatus = 'experimental' | 'hypothetical';

export type ExplanationDepth = 'simple' | 'process' | 'technical';

export type Language = 'en' | 'es';

export type VisualAesthetic = 'sketch' | 'volcanic';

export type PondId = 'phosphate-terrace' | 'amphiphile-basin' | 'peptide-clay' | 'primordial-sea';

export type TrajectoryStatus =
  | 'abiotic-monomers'
  | 'oligomer-synthesis'
  | 'vesicle-encapsulation'
  | 'pond-migration'
  | 'marine-cells'
  | 'population-extinct';

export type ProgressionStageId =
  | 'simple-molecules'
  | 'hydrophobic-emergence'
  | 'complex-trapping'
  | 'pond-migration'
  | 'marine-cells'
  | 'extinction';

export interface EnvironmentalControls {
  temperatureOffsetC: number; // -18 .. +22 °C relative to Hadean baseline
  uvMultiplier: number; // 0.1 .. 1.8× Hadean solar UV
  rainMultiplier: number; // 0.2 .. 1.8× rainfall & downhill overflow
  volcanicAshMultiplier: number; // 0.1 .. 1.8× volcanic ash, CO2 & feedstock
  seaLevelOffsetM: number; // -12 .. +38 m relative to baseline Hadean sea level (-18 m); +38 m covers all ponds
  oxygenPercent: number; // 0 .. 20% atmospheric O2 (default 0% anoxic Hadean Earth)
}

export const DEFAULT_ENVIRONMENTAL_CONTROLS: EnvironmentalControls = {
  temperatureOffsetC: 0,
  uvMultiplier: 1.0,
  rainMultiplier: 1.0,
  volcanicAshMultiplier: 1.0,
  seaLevelOffsetM: 0,
  oxygenPercent: 0,
};

export interface PondState {
  id: PondId;
  primaryMolecule: 'nucleotides' | 'amphiphiles' | 'peptides' | 'marine-cells';
  temperatureC: number;
  waterLevel: number; // 0..1 (primordial-sea stays 1.0)
  nucleotideLevel: number; // 0..1 phosphate & nucleotide-like precursors
  amphiphileLevel: number; // 0..1 hydrophobic fatty-acid/lipid amphiphiles
  peptideLevel: number; // 0..1 amino-acid & short peptide precursors
  vesicleCount: number;
  marineCellCount: number;
  inflowFrom: PondId | null;
  submergedBySea: boolean; // true when rising sea level inundates a freshwater terrace
}

export interface ProgressionMilestone {
  id: ProgressionStageId;
  order: number;
  title: string;
  shortLabel: string;
  cycleReached: number | null;
  targetCycleHint: number;
  epistemic: EpistemicStatus;
  summary: string;
  completed: boolean;
  active: boolean;
}

export interface EnvironmentalConditions {
  phase: HydrologicalPhase;
  episode: EnvironmentalEpisode;
  phaseProgress: number; // 0..1 within current phase
  cycleFraction: number; // 0..1 within current full cycle
  waterLevel: number; // 0 (desiccated) .. 1 (full pond)
  temperatureC: number; // 32..112 C
  rainfall: number; // 0..1 intensity
  evaporation: number; // 0..1 intensity
  overflowFlow: number; // 0..1 downhill pond-to-pond & sea runoff intensity
  uvFlux: number; // 0..1 relative Hadean UV
  solarHeat: number; // 0..1 solar heating intensity
  pH: number; // 3.6..6.8 acidic hydrothermal freshwater
  monomerConcentrationM: number; // mM equivalent concentration (spikes in Dry)
  ionicStrengthMm: number; // Low freshwater ionic strength, rises during evaporation
  volcanicPulse: number; // 0..1 cycle-level volcanic intensity
  volcanicActivity: number; // 0..1 real-time eruption/degassing activity within cycle
  ashFallout: number; // 0..1 visible volcanic ash fallout
  co2Percent: number; // 1.0..9.2% atmospheric/dissolved Hadean CO2
  oxygenPercent: number; // 0..20% atmospheric O2 (0% = authentic anoxic Hadean Earth)
  oxidativeStress: number; // 0..1 prebiotic oxidative degradation pressure from free O2/ROS
  seaLevelOffsetM: number; // -12..+20 m ocean elevation shift relative to baseline (-18 m)
  salineInundation: number; // 0..1 degree of coastal seawater flooding into freshwater terraces
  combustionInflux: number; // 0..1 simple volcanic combustion molecules (CO, HCN, CH4, organics)
}

export interface PolymerChain {
  id: number;
  length: number; // monomer count (2..64)
  stability: number; // 0..1 resistance to hydrolysis & UV
  membraneAffinity: number; // 0..1 ability to stabilize lipid bilayers (hypothetical functional property)
  catalyticPotential: number; // 0..1 hypothetical template/ligation assistance
  monomerPattern: number[]; // 0..3 representing 4 prebiotic monomer classes
  ageCycles: number;
  encapsulatedBy: number | null; // protocell id or null if free
}

export interface ProtocellEntity {
  id: number;
  pondId: PondId;
  radiusUm: number; // 0.6..4.8 µm
  membraneStability: number; // 0..1
  polymerIds: number[];
  trappedSimpleCount: number; // simple molecules & monomers trapped inside lumen
  gatheredClasses: number; // 1..3 distinct pond chemical classes collected (amphiphiles, nucleotides, peptides)
  isMarineCell: boolean; // survived salt shock in primordial sea and developed cellular stability
  meanPolymerLength: number;
  functionalScore: number; // emergent stability + catalytic synergy
  generation: number;
  x: number; // normalized local position -1..1
  y: number;
  z: number;
  hydrogelCluster: number; // 0..3 cluster affinity
  state: 'free' | 'hydrogel' | 'lamellar' | 'budding' | 'lysing' | 'migrating' | 'marine-cell';
}

export interface CycleMetrics {
  cycleIndex: number;
  monomerPool: number; // simple molecules pool 0..1000
  ashAccumulation: number; // cumulative mineral/ash enrichment 0..1
  amphiphileLevel: number; // 0..1 buildup of complex hydrophobic amphiphiles
  freePolymerCount: number;
  encapsulatedPolymerCount: number;
  trappedSimpleTotal: number; // simple molecules trapped inside hydrophobic vesicles
  protocellCount: number;
  migratingCount: number; // vesicles transferring between neighboring ponds or toward the sea
  crossPondTransfers: number; // cumulative pond-to-pond material-gathering transfers
  marineCellCount: number; // stabilized protocells developing further as early marine cells
  meanPolymerLength: number;
  maxPolymerLength: number;
  meanMembraneStability: number;
  functionalProtocells: number;
  degradedThisCycle: number;
  synthesizedThisCycle: number;
  lysedThisCycle: number;
  rainEpisodesCount: number;
  volcanicEpisodesCount: number;
  status: TrajectoryStatus;
  stageId: ProgressionStageId;
  eventNote: string;
}

export interface SimulationState {
  seed: string;
  timeCycles: number; // continuous cycle time >= 0
  cycleIndex: number; // integer cycle index
  env: EnvironmentalConditions;
  controls: EnvironmentalControls;
  ponds: PondState[];
  metrics: CycleMetrics;
  polymers: PolymerChain[];
  protocells: ProtocellEntity[];
  milestones: ProgressionMilestone[];
  historySummary: Array<{
    cycle: number;
    protocells: number;
    marineCells: number;
    maxPolymerLength: number;
    meanPolymerLength: number;
    amphiphileLevel: number;
    volcanicPulse: number;
    status: TrajectoryStatus;
  }>;
}

export interface TrajectoryPreset {
  id: string;
  label: string;
  seed: string;
  description: string;
  harshness: number; // 0.25 (favorable) .. 0.95 (harsh)
  monomerInflux: number; // 0.5 .. 1.4
  uvIntensity: number; // 0.3 .. 1.0
}

export const TRAJECTORY_PRESETS: TrajectoryPreset[] = [
  {
    id: 'hadean-equilibrium',
    label: 'Hadean Equilibrium',
    seed: 'HADEAN-4012',
    description:
      'Alternating rain, volcanic ash/CO₂ pulses, and solar drying build vesicles across terraced ponds that migrate downhill and seed early marine cells.',
    harshness: 0.44,
    monomerInflux: 1.0,
    uvIntensity: 0.56,
  },
  {
    id: 'uv-extinction',
    label: 'High-UV Desiccation',
    seed: 'SOLAR-UV-904',
    description:
      'Severe volcanic heat and unfiltered UV drive polymer cleavage, membrane rupture, and extinction.',
    harshness: 0.88,
    monomerInflux: 0.72,
    uvIntensity: 0.94,
  },
  {
    id: 'sinter-refuge',
    label: 'Silica Sinter Refuge',
    seed: 'SINTER-718',
    description:
      'Mineral-shielded pores capture volcanic feedstock and rainwater, favoring rich cross-pond gathering and marine colonization.',
    harshness: 0.3,
    monomerInflux: 1.25,
    uvIntensity: 0.4,
  },
];

export interface ScientificAnnotation {
  id: string;
  title: string;
  scale: ScaleRegime;
  phase: HydrologicalPhase | 'any';
  epistemic: EpistemicStatus;
  summary: string;
  mechanism: string;
  citationNote: string;
}
