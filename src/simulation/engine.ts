import { createRng, hashString } from './prng';
import type {
  CycleMetrics,
  EnvironmentalConditions,
  EnvironmentalControls,
  EnvironmentalEpisode,
  HydrologicalPhase,
  PolymerChain,
  PondId,
  PondState,
  ProgressionMilestone,
  ProgressionStageId,
  ProtocellEntity,
  SimulationState,
  TrajectoryPreset,
  TrajectoryStatus,
} from './types';
import { DEFAULT_ENVIRONMENTAL_CONTROLS, TRAJECTORY_PRESETS } from './types';

/**
 * Deterministic, reversible scientific simulation engine for Damer & Deamer's
 * Hot Spring Hypothesis (2020), tracking:
 *  - Alternating Rain (hydration), Volcanic Activity (ash, CO2, simple combustion molecules, heat),
 *    Solar + Geothermal Drying, Rehydration, and Downhill Overflow Migration across 3 specialized
 *    terraced ponds into the primordial sea.
 *  - Distinct pond chemistry:
 *      1. Upper Sulfur–Phosphate Terrace ('phosphate-terrace'): nucleotide & phosphate precursors.
 *      2. Central Amphiphile Basin ('amphiphile-basin'): hydrophobic fatty-acid amphiphiles.
 *      3. Lower Clay–Peptide Pool ('peptide-clay'): amino-acid & peptide-like monomers.
 *      4. Primordial Sea ('primordial-sea'): saline coast where stabilized migrants develop as early marine cells.
 *  - User-adjustable environmental conditions (temperature, UV, rain, volcanic ash/CO2).
 */

export interface EngineConfig {
  seed: string;
  harshness: number; // 0.25..0.95
  monomerInflux: number; // 0.5..1.4
  uvIntensity: number; // 0.3..1.0
  controls?: Partial<EnvironmentalControls>;
}

interface CycleRecord {
  cycleIndex: number;
  monomerPool: number;
  ashAccumulation: number;
  amphiphileLevel: number;
  pondNucleotidePool: number; // Upper Sulfur-Phosphate Terrace chemistry (0..1)
  pondAmphiphilePool: number; // Central Amphiphile Basin chemistry (0..1)
  pondPeptidePool: number; // Lower Clay-Peptide Pool chemistry (0..1)
  crossPondTransfers: number;
  polymers: PolymerChain[];
  protocells: ProtocellEntity[];
  metrics: CycleMetrics;
  volcanicPulse: number;
  isVolcanicCycle: boolean;
  rainFactor: number;
  uvFactor: number;
  rainEpisodesCount: number;
  volcanicEpisodesCount: number;
  nextPolymerId: number;
  nextProtocellId: number;
}

const MAX_TRACKED_POLYMERS = 90;
const MAX_TRACKED_PROTOCELLS = 44;
const AMPHIPHILE_ASSEMBLY_THRESHOLD = 0.32;

export function normalizeControls(partial?: Partial<EnvironmentalControls>): EnvironmentalControls {
  return {
    temperatureOffsetC: clamp(
      partial?.temperatureOffsetC ?? DEFAULT_ENVIRONMENTAL_CONTROLS.temperatureOffsetC,
      -18,
      22,
    ),
    uvMultiplier: clamp(partial?.uvMultiplier ?? DEFAULT_ENVIRONMENTAL_CONTROLS.uvMultiplier, 0.1, 1.8),
    rainMultiplier: clamp(
      partial?.rainMultiplier ?? DEFAULT_ENVIRONMENTAL_CONTROLS.rainMultiplier,
      0.2,
      1.8,
    ),
    volcanicAshMultiplier: clamp(
      partial?.volcanicAshMultiplier ?? DEFAULT_ENVIRONMENTAL_CONTROLS.volcanicAshMultiplier,
      0.1,
      1.8,
    ),
    seaLevelOffsetM: clamp(
      partial?.seaLevelOffsetM ?? DEFAULT_ENVIRONMENTAL_CONTROLS.seaLevelOffsetM,
      -12,
      38,
    ),
    oxygenPercent: clamp(
      partial?.oxygenPercent ?? DEFAULT_ENVIRONMENTAL_CONTROLS.oxygenPercent,
      0,
      20,
    ),
  };
}

export function getPhaseFromFraction(cycleFraction: number): {
  phase: HydrologicalPhase;
  phaseProgress: number;
} {
  const u = ((cycleFraction % 1) + 1) % 1;
  if (u < 0.23) {
    return { phase: 'wet', phaseProgress: u / 0.23 };
  }
  if (u < 0.44) {
    return { phase: 'moist', phaseProgress: (u - 0.23) / 0.21 };
  }
  if (u < 0.68) {
    return { phase: 'dry', phaseProgress: (u - 0.44) / 0.24 };
  }
  if (u < 0.85) {
    return { phase: 'rehydration', phaseProgress: (u - 0.68) / 0.17 };
  }
  return { phase: 'migration', phaseProgress: (u - 0.85) / 0.15 };
}

export function computeEnvironmentAt(
  cycleFraction: number,
  volcanicPulse: number,
  rainFactor: number,
  uvFactor: number,
  uvIntensity: number,
  isVolcanicCycle = volcanicPulse >= 0.48,
  controls: EnvironmentalControls = DEFAULT_ENVIRONMENTAL_CONTROLS,
): EnvironmentalConditions {
  const u = ((cycleFraction % 1) + 1) % 1;
  const { phase, phaseProgress } = getPhaseFromFraction(u);

  let waterLevel: number;
  let rainfall = 0;
  let evaporation = 0;
  let overflowFlow = 0;
  let solarHeat = 0;

  // Volcanic activity surges primarily across Moist -> early Dry (scaled by volcanicAshMultiplier)
  const eruptionEnvelope = Math.exp(-Math.pow((u - 0.38) / 0.13, 2));
  const baselineFumarole = volcanicPulse * 0.22;
  const rawVolcanic =
    baselineFumarole + eruptionEnvelope * (isVolcanicCycle ? 0.55 + volcanicPulse * 0.45 : volcanicPulse * 0.45);
  const volcanicActivity = clamp(rawVolcanic * controls.volcanicAshMultiplier, 0.04, 1.0);

  const effRainFactor = clamp(rainFactor * controls.rainMultiplier, 0.15, 1.45);
  const dryBias = clamp((controls.temperatureOffsetC / 40) + (1 - controls.rainMultiplier) * 0.22, -0.25, 0.35);

  if (phase === 'wet') {
    // Rain period: adds freshwater and hydrates the terraced ponds
    waterLevel = clamp(0.84 + 0.14 * Math.sin(phaseProgress * Math.PI) - dryBias * 0.25, 0.38, 1.0);
    rainfall = clamp(Math.max(0.18, (1 - phaseProgress * 0.62) * Math.max(0.74, effRainFactor)), 0.08, 1.0);
    evaporation = clamp(0.14 + phaseProgress * 0.22 + Math.max(0, dryBias) * 0.3, 0.05, 1.0);
    solarHeat = 0.18 + phaseProgress * 0.14;
    overflowFlow = clamp((effRainFactor - 0.82) * 0.55, 0, 0.45);
  } else if (phase === 'moist') {
    // Rain stops; volcanic heat + rising sun begin evaporating the ponds
    waterLevel = clamp(0.82 - 0.62 * smooth01(phaseProgress) - dryBias * 0.2, 0.08, 0.92);
    rainfall = 0;
    evaporation = clamp(0.54 + 0.28 * Math.sin(phaseProgress * Math.PI) + volcanicActivity * 0.18 + dryBias * 0.25, 0.2, 1.0);
    solarHeat = 0.44 + phaseProgress * 0.34;
    overflowFlow = 0;
  } else if (phase === 'dry') {
    // Heat & sun dry the ponds down to warm mineral crusts
    waterLevel = clamp(0.20 - 0.18 * smooth01(Math.min(1, phaseProgress * 1.45)) - dryBias * 0.08, 0.02, 0.38);
    rainfall = 0;
    evaporation = clamp(0.82 * (1 - 0.45 * phaseProgress) + volcanicActivity * 0.18, 0.25, 1.0);
    solarHeat = 0.82 + 0.16 * Math.sin(phaseProgress * Math.PI);
    overflowFlow = 0;
  } else if (phase === 'rehydration') {
    // Rehydration rainstorm refills and cools the basins
    waterLevel = clamp(0.03 + 0.82 * smooth01(phaseProgress) * clamp(controls.rainMultiplier, 0.55, 1.15), 0.03, 0.96);
    rainfall = clamp(
      Math.max(0.26, Math.sin(Math.min(1, phaseProgress * 1.05) * Math.PI) * Math.max(0.82, effRainFactor)),
      0.12,
      1.0,
    );
    evaporation = 0.24 * (1 - phaseProgress);
    solarHeat = 0.22 * (1 - phaseProgress * 0.55);
    overflowFlow = clamp(Math.max(0, phaseProgress - 0.55) * 1.2 * controls.rainMultiplier, 0, 0.6);
  } else {
    // Migration phase: full basins spill downhill through overflow channels pond-to-pond and toward the sea
    waterLevel = clamp(0.92 + 0.08 * Math.sin(phaseProgress * Math.PI) - Math.max(0, dryBias) * 0.15, 0.52, 1.0);
    rainfall = clamp(0.38 * (1 - phaseProgress * 0.45) * controls.rainMultiplier, 0.08, 0.95);
    evaporation = 0.18 + phaseProgress * 0.12;
    solarHeat = 0.26 + phaseProgress * 0.12;
    overflowFlow = clamp(
      (0.55 + 0.45 * Math.sin(phaseProgress * Math.PI)) * clamp(controls.rainMultiplier, 0.35, 1.5),
      0.18,
      1.0,
    );
  }

  // Classify dominant geological/weather episode for clear HUD + 3D signaling
  let episode: EnvironmentalEpisode;
  if (phase === 'migration') {
    episode = 'migration';
  } else if (rainfall >= 0.16) {
    episode = 'rain';
  } else if (volcanicActivity >= 0.48 && (phase === 'moist' || (phase === 'dry' && phaseProgress < 0.32))) {
    episode = 'volcanic';
  } else {
    episode = 'solar-drying';
  }

  // Ash fallout & combustion molecules peak during volcanic activity and scale with volcanicAshMultiplier
  const ashFallout = clamp(
    (volcanicActivity - 0.28) * 1.45 * (1 - rainfall * 0.62) * Math.min(1.25, 0.55 + controls.volcanicAshMultiplier * 0.45),
    0,
    1,
  );
  const combustionInflux = clamp(
    (volcanicActivity * 0.85 + ashFallout * 0.25) * clamp(controls.volcanicAshMultiplier, 0.2, 1.6),
    0.04,
    1.0,
  );

  // Hadean CO2 atmosphere (~2% baseline, surging locally during volcanic outgassing)
  const co2Percent = clamp(
    (1.8 + volcanicPulse * 1.3 + volcanicActivity * 3.1 - rainfall * 0.4) *
      (0.45 + controls.volcanicAshMultiplier * 0.55),
    0.9,
    9.2,
  );

  // Geothermal + volcanic heat + sun + user offset (32..112 C)
  const baseTemp =
    60 +
    (1 - waterLevel) * 16 +
    solarHeat * 9 +
    volcanicActivity * 14 -
    rainfall * 8 +
    controls.temperatureOffsetC;
  const temperatureC = clamp(baseTemp, 32, 112);

  // Atmospheric O2 (0..20%, default 0% anoxic Hadean Earth) & Sea Level (-12..+38 m)
  const oxygenPercent = clamp(controls.oxygenPercent, 0, 20);
  const oxidativeStress = clamp(oxygenPercent / 14, 0, 1);
  const seaLevelOffsetM = clamp(controls.seaLevelOffsetM, -12, 38);
  // Baseline sea is -18 m; lower terrace sits at -1.35 m (+16.65 m), central basin at +0.32 m (+18.32 m)
  const salineInundation = clamp((seaLevelOffsetM - 13.5) / 6.5, 0, 1);

  // If rising sea level inundates the central basin, seawater prevents dry desiccation!
  if (salineInundation > 0.35) {
    waterLevel = clamp(Math.max(waterLevel, 0.45 + salineInundation * 0.55), 0.02, 1.0);
  }

  // UV flux peaks under clear dry skies, attenuated by volcanic ash, rain clouds, and stratospheric ozone (O3) when O2 > 0
  const ashShield = ashFallout * 0.28;
  const ozoneTransmission = oxygenPercent > 0 ? 1 - 0.68 * (1 - Math.exp(-oxygenPercent / 3.2)) : 1.0;
  const uvFlux = clamp(
    uvIntensity *
      uvFactor *
      controls.uvMultiplier *
      ozoneTransmission *
      (0.42 + 0.58 * solarHeat - rainfall * 0.34 - ashShield),
    0.05,
    1.0,
  );

  // CO2 dissolution & volcanic gases acidify freshwater; seawater flooding buffers pH upward toward marine ~7.4
  const pH = clamp(
    5.8 - volcanicActivity * 0.85 - (1 - waterLevel) * 0.4 + rainfall * 0.32 + salineInundation * 1.4,
    3.6,
    7.6,
  );

  const concentrationFactor = 1 / Math.max(0.04, waterLevel);
  const monomerConcentrationM = clamp(
    0.8 * Math.pow(concentrationFactor, 0.78) * (1 - salineInundation * 0.65),
    0.3,
    45,
  );
  // Freshwater low ionic strength spikes dramatically when high sea level floods the terraces with divalent salts
  const ionicStrengthMm = clamp(
    4.5 * Math.pow(concentrationFactor, 0.65) + salineInundation * 420,
    3.0,
    520,
  );

  return {
    phase,
    episode,
    phaseProgress,
    cycleFraction: u,
    waterLevel,
    temperatureC,
    rainfall,
    evaporation,
    overflowFlow,
    uvFlux,
    solarHeat,
    pH,
    monomerConcentrationM,
    ionicStrengthMm,
    volcanicPulse,
    volcanicActivity,
    ashFallout,
    co2Percent,
    oxygenPercent,
    oxidativeStress,
    seaLevelOffsetM,
    salineInundation,
    combustionInflux,
  };
}

function smooth01(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function configFromPreset(
  preset: TrajectoryPreset,
  controls?: Partial<EnvironmentalControls>,
): EngineConfig {
  return {
    seed: preset.seed,
    harshness: preset.harshness,
    monomerInflux: preset.monomerInflux,
    uvIntensity: preset.uvIntensity,
    controls: normalizeControls(controls),
  };
}

export function configFromSeed(
  seed: string,
  controls?: Partial<EnvironmentalControls>,
): EngineConfig {
  const matched = TRAJECTORY_PRESETS.find((p) => p.seed.toLowerCase() === seed.trim().toLowerCase());
  if (matched) return configFromPreset(matched, controls);

  const rng = createRng(`cfg:${seed}`);
  return {
    seed: seed.trim() || 'HADEAN-4012',
    harshness: rng.range(0.32, 0.78),
    monomerInflux: rng.range(0.75, 1.25),
    uvIntensity: rng.range(0.42, 0.86),
    controls: normalizeControls(controls),
  };
}

export class PrebioticSimulationEngine {
  public readonly config: EngineConfig;
  public readonly controls: EnvironmentalControls;
  private readonly records: CycleRecord[] = [];

  constructor(config: EngineConfig) {
    this.controls = normalizeControls(config.controls);
    this.config = { ...config, controls: this.controls };
    this.records.push(this.createInitialRecord());
  }

  private createInitialRecord(): CycleRecord {
    // Cycle 0 (displayed as Cycle 1): ONLY simple molecules exist across the 3 terraced ponds.
    const ashBoost = 0.6 + this.controls.volcanicAshMultiplier * 0.4;
    const monomerPool = Math.round(240 * this.config.monomerInflux * ashBoost);
    const ashAccumulation = clamp(0.14 * this.controls.volcanicAshMultiplier, 0.02, 0.35);
    const amphiphileLevel = 0.06;

    const metrics = this.computeMetrics(
      0,
      monomerPool,
      ashAccumulation,
      amphiphileLevel,
      [],
      [],
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      'Early terraced basins hydrated by rain and seeded by volcanic ash, CO₂, and simple molecules — no complex structures yet.',
    );

    return {
      cycleIndex: 0,
      monomerPool,
      ashAccumulation,
      amphiphileLevel,
      pondNucleotidePool: 0.24,
      pondAmphiphilePool: 0.16,
      pondPeptidePool: 0.2,
      crossPondTransfers: 0,
      polymers: [],
      protocells: [],
      metrics,
      volcanicPulse: 0.76,
      isVolcanicCycle: true,
      rainFactor: 0.9,
      uvFactor: 0.68,
      rainEpisodesCount: 1,
      volcanicEpisodesCount: 1,
      nextPolymerId: 1,
      nextProtocellId: 1,
    };
  }

  private ensureCycle(targetCycle: number): CycleRecord {
    const clampedTarget = Math.max(0, Math.min(200, Math.floor(targetCycle)));
    while (this.records.length - 1 < clampedTarget) {
      const prev = this.records[this.records.length - 1];
      this.records.push(this.advanceOneCycle(prev));
    }
    return this.records[clampedTarget];
  }

  private advanceOneCycle(prev: CycleRecord): CycleRecord {
    const cycleIndex = prev.cycleIndex + 1;
    const rng = createRng(`${this.config.seed}:cycle:${cycleIndex}:${hashString(this.config.seed)}`);

    const periodicEruption =
      cycleIndex === 1 || cycleIndex === 3 || rng.chance(0.46 + this.config.harshness * 0.15);
    const harshShock = cycleIndex >= 4 && rng.chance(0.14 + this.config.harshness * 0.25);

    const volcanicPulse = clamp(
      ((periodicEruption ? rng.range(0.62, 0.92) : rng.range(0.14, 0.42)) +
        (harshShock ? rng.range(0.12, 0.22) : 0)) *
        (0.35 + this.controls.volcanicAshMultiplier * 0.65),
      0.08,
      1.0,
    );
    const isVolcanicCycle = volcanicPulse >= 0.48;
    const rainFactor = clamp(
      ((isVolcanicCycle ? rng.range(0.55, 0.88) : rng.range(0.75, 1.0)) - (harshShock ? 0.18 : 0)) *
        (0.45 + this.controls.rainMultiplier * 0.55),
      0.2,
      1.0,
    );
    const uvFactor = clamp(rng.range(0.58, 1.0) + (harshShock ? 0.22 : 0), 0.38, 1.15);

    const rainEpisodesCount = prev.rainEpisodesCount + 1;
    const volcanicEpisodesCount = prev.volcanicEpisodesCount + (isVolcanicCycle ? 1 : 0);

    let nextPolymerId = prev.nextPolymerId;
    let nextProtocellId = prev.nextProtocellId;

    // 1. VOLCANIC FEEDSTOCK & SPECIALIZED POND ACCUMULATION
    // Each terraced pond accumulates a distinct dominant prebiotic chemical class:
    //  - Upper Sulfur–Phosphate Terrace: hottest pool -> phosphate & nucleotide-like precursors
    //  - Central Amphiphile Basin: warm freshwater -> hydrophobic fatty-acid amphiphiles
    //  - Lower Clay–Peptide Pool: cooler clay-lined -> amino-acid & peptide-like monomers
    const ashFactor = clamp(this.controls.volcanicAshMultiplier, 0.15, 1.8);
    const ashDelta = (isVolcanicCycle ? rng.range(0.1, 0.18) : rng.range(0.01, 0.04)) * ashFactor;
    const ashAccumulation = clamp(prev.ashAccumulation + ashDelta, 0, 1);

    // Atmospheric O2 oxidative pressure (0 at authentic anoxic 0% O2; destructive at elevated O2)
    const oxygenFraction = clamp(this.controls.oxygenPercent / 20, 0, 1);
    const oxidativePenalty = oxygenFraction > 0 ? clamp(Math.pow(oxygenFraction, 0.82) * 0.95, 0, 0.95) : 0;
    const ozoneUvFactor =
      this.controls.oxygenPercent > 0
        ? 1 - 0.68 * (1 - Math.exp(-this.controls.oxygenPercent / 3.2))
        : 1.0;

    // Sea-level inundation pressure: baseline ocean is -18 m; flooding terraces adds marine divalent-ion lysis
    const seaLevelM = this.controls.seaLevelOffsetM;
    const salineFloodStress = clamp((seaLevelM - 13.5) / 6.5, 0, 1);
    const coastalProximityBonus = clamp(seaLevelM / 18, -0.35, 0.35);

    const combustionBoost = Math.round(
      (isVolcanicCycle ? rng.range(85, 150) : rng.range(32, 68)) *
        this.config.monomerInflux *
        (0.5 + ashFactor * 0.5) *
        (1 - oxidativePenalty * 0.62),
    );
    let monomerPool = clamp(prev.monomerPool + combustionBoost, 40, 1000);

    const tempStress =
      Math.max(0, this.controls.temperatureOffsetC - 6) * 0.018 +
      Math.max(0, -10 - this.controls.temperatureOffsetC) * 0.008;

    const amphiphileSynthesis =
      (isVolcanicCycle ? 0.11 : 0.065) *
      this.config.monomerInflux *
      (0.55 + ashFactor * 0.45) *
      (1.12 - this.config.harshness * 0.35) *
      (1 - oxidativePenalty * 0.72) *
      (1 - salineFloodStress * 0.58);
    const amphiphileLoss =
      (harshShock ? 0.08 : 0.015) + tempStress * 0.25 + oxidativePenalty * 0.085 + salineFloodStress * 0.05;
    const amphiphileLevel = clamp(prev.amphiphileLevel + amphiphileSynthesis - amphiphileLoss, 0.02, 1.0);

    const pondNucleotidePool = clamp(
      prev.pondNucleotidePool +
        (isVolcanicCycle ? 0.095 : 0.055) * ashFactor * (1 - oxidativePenalty * 0.5) -
        0.018,
      0.12,
      0.98,
    );
    const pondAmphiphilePool = clamp(
      Math.max(amphiphileLevel, prev.pondAmphiphilePool + amphiphileSynthesis * 0.9 - 0.012),
      0.08,
      0.98,
    );
    const pondPeptidePool = clamp(
      prev.pondPeptidePool +
        (0.055 + rainFactor * 0.045) * this.config.monomerInflux * (1 - oxidativePenalty * 0.55) -
        0.015,
      0.12,
      0.96,
    );

    const hydrophobicReady = cycleIndex >= 3 && amphiphileLevel >= AMPHIPHILE_ASSEMBLY_THRESHOLD;

    // Deep-clone working state so previous cycle snapshots remain 100% immutable
    let polymers: PolymerChain[] = prev.polymers.map((p) => ({
      ...p,
      monomerPattern: [...p.monomerPattern],
      ageCycles: p.ageCycles + 1,
    }));

    let protocells: ProtocellEntity[] = prev.protocells.map((c) => ({
      ...c,
      polymerIds: [...c.polymerIds],
    }));

    let degradedThisCycle = 0;
    let synthesizedThisCycle = 0;
    let lysedThisCycle = 0;
    let migratingThisCycle = 0;
    let crossPondTransfers = prev.crossPondTransfers;

    // 2. HEAT & SOLAR DRYING PHASE: Condensation & UV/thermal/oxidative stress (modulated by user controls)
    const effectiveUvDamage = clamp(
      this.config.uvIntensity *
        uvFactor *
        this.controls.uvMultiplier *
        ozoneUvFactor *
        (0.28 + this.config.harshness * 0.56),
      0.02,
      1.25,
    );
    const effectiveThermalStress = clamp(
      volcanicPulse * (0.20 + this.config.harshness * 0.46) + tempStress,
      0.04,
      1.15,
    );

    if (hydrophobicReady) {
      const survivingPolymers: PolymerChain[] = [];
      for (const p of polymers) {
        const shieldBonus = p.encapsulatedBy !== null ? 0.27 : 0.0;
        const cleavageRisk = clamp(
          effectiveUvDamage * 0.52 +
            effectiveThermalStress * 0.36 +
            oxidativePenalty * 0.62 +
            salineFloodStress * 0.28 -
            p.stability * 0.46 -
            shieldBonus,
          0.04,
          0.95,
        );

        if (rng.chance(cleavageRisk)) {
          const loss = rng.int(1, Math.max(2, Math.floor(p.length * 0.55)));
          p.length -= loss;
          p.monomerPattern.length = Math.max(0, p.length);
          monomerPool = Math.min(1000, monomerPool + loss * 3);
          degradedThisCycle++;
          if (p.length < 2) {
            continue;
          }
        }

        const ageComplexityCap = Math.min(64, 4 + Math.max(0, cycleIndex - 3) * 3);
        const elongationChance = clamp(
          (monomerPool / 850) * (0.52 + p.catalyticPotential * 0.36) * (0.55 + amphiphileLevel * 0.55) -
            effectiveUvDamage * 0.24,
          0.06,
          0.9,
        );
        if (monomerPool >= 12 && p.length < ageComplexityCap && rng.chance(elongationChance)) {
          const added = rng.int(1, 2 + Math.floor(p.catalyticPotential * 4) + (cycleIndex > 8 ? 1 : 0));
          const newLength = Math.min(ageComplexityCap, p.length + added);
          const actualAdded = newLength - p.length;
          if (actualAdded > 0) {
            for (let k = 0; k < actualAdded; k++) {
              p.monomerPattern.push(rng.int(0, 3));
            }
            p.length = newLength;
            monomerPool = Math.max(0, monomerPool - actualAdded * 4);
            synthesizedThisCycle++;

            if (p.length >= 6 && rng.chance(0.3)) {
              p.stability = clamp(p.stability + rng.range(0.02, 0.09), 0.1, 0.96);
            }
            if (p.length >= 10 && rng.chance(0.26)) {
              p.membraneAffinity = clamp(p.membraneAffinity + rng.range(0.03, 0.11), 0.05, 0.95);
            }
            if (p.length >= 14 && rng.chance(0.2)) {
              p.catalyticPotential = clamp(p.catalyticPotential + rng.range(0.02, 0.11), 0.0, 0.92);
            }
          }
        }

        survivingPolymers.push(p);
      }
      polymers = survivingPolymers;

      // De novo oligomer condensation starts from Cycle 4+
      if (cycleIndex >= 4) {
        const deNovoAttempts = Math.floor(
          (monomerPool / 125) * (1.25 - this.config.harshness * 0.62) * (0.6 + amphiphileLevel * 0.5),
        );
        for (let i = 0; i < deNovoAttempts; i++) {
          if (polymers.length >= MAX_TRACKED_POLYMERS || monomerPool < 16) break;
          const formChance = clamp(0.66 - effectiveUvDamage * 0.44, 0.08, 0.8);
          if (rng.chance(formChance)) {
            const len = cycleIndex <= 6 ? rng.int(2, 4) : rng.int(3, 6);
            polymers.push({
              id: nextPolymerId++,
              length: len,
              stability: rng.range(0.2, 0.54),
              membraneAffinity: rng.range(0.05, 0.34),
              catalyticPotential: rng.range(0.0, 0.16),
              monomerPattern: Array.from({ length: len }, () => rng.int(0, 3)),
              ageCycles: 0,
              encapsulatedBy: null,
            });
            monomerPool = Math.max(0, monomerPool - len * 4);
            synthesizedThisCycle++;
          }
        }
      }
    }

    // 3. RAIN REHYDRATION & OVERFLOW MIGRATION BETWEEN TERRACED PONDS -> PRIMORDIAL SEA
    const polymerById = new Map<number, PolymerChain>();
    for (const p of polymers) {
      p.encapsulatedBy = null;
      polymerById.set(p.id, p);
    }

    const overflowChance = clamp(0.16 + rainFactor * 0.24 * this.controls.rainMultiplier, 0.04, 0.65);

    const survivingCells: ProtocellEntity[] = [];
    for (const cell of protocells) {
      const validIds = cell.polymerIds.filter((id) => polymerById.has(id));
      const cargo = validIds.map((id) => polymerById.get(id)!);
      const meanAffinity =
        cargo.length > 0 ? cargo.reduce((s, p) => s + p.membraneAffinity, 0) / cargo.length : 0;
      const meanCat =
        cargo.length > 0 ? cargo.reduce((s, p) => s + p.catalyticPotential, 0) / cargo.length : 0;
      const meanLen = cargo.length > 0 ? cargo.reduce((s, p) => s + p.length, 0) / cargo.length : 0;

      // Multi-pond material gathering bonus: cells that collected lipids + nucleotides + peptides are more stable!
      const classBonus = (cell.gatheredClasses - 1) * 0.085 + (cell.isMarineCell ? 0.09 : 0);

      let updatedStability = clamp(
        cell.membraneStability * 0.64 +
          meanAffinity * 0.40 +
          classBonus +
          (cargo.length > 0 ? 0.07 : cell.trappedSimpleCount > 0 ? 0.01 : -0.05),
        0.08,
        0.97,
      );

      const lysisProbability = clamp(
        0.13 +
          this.config.harshness * 0.44 +
          effectiveThermalStress * 0.34 +
          effectiveUvDamage * 0.14 +
          oxidativePenalty * 0.55 +
          (cell.isMarineCell ? 0 : salineFloodStress * 0.52) +
          (rainFactor > 0.9 ? 0.08 : 0) -
          updatedStability * 0.64,
        0.025,
        0.96,
      );

      if (rng.chance(lysisProbability)) {
        lysedThisCycle++;
        continue;
      }

      // Pond-to-pond downhill overflow migration & material gathering (starts once stable vesicles build up, Cycle 7+)
      let nextPondId: PondId = cell.pondId;
      let nextGathered = cell.gatheredClasses;
      let nextMarine = cell.isMarineCell;
      let didMigrate = false;

      if (cycleIndex >= 7 && !cell.isMarineCell && rng.chance(overflowChance)) {
        if (cell.pondId === 'phosphate-terrace') {
          nextPondId = 'amphiphile-basin';
          nextGathered = Math.min(3, Math.max(nextGathered, 2));
          updatedStability = clamp(updatedStability + 0.06, 0.1, 0.97);
          didMigrate = true;
        } else if (cell.pondId === 'amphiphile-basin') {
          nextPondId = 'peptide-clay';
          nextGathered = Math.min(3, nextGathered + 1);
          updatedStability = clamp(updatedStability + 0.07, 0.1, 0.97);
          didMigrate = true;
        } else if (cell.pondId === 'peptide-clay' && cycleIndex >= 13) {
          // Spillover into Primordial Sea: divalent salt shock destroys fragile bubbles;
          // sea level adjusts coastal reach while stabilized, multi-cargo vesicles develop as marine cells!
          const marineReady =
            (updatedStability >= 0.48 && nextGathered >= 2) ||
            (cargo.length >= 2 && meanLen >= 8);
          const seaArrivalChance = clamp(
            0.68 - this.config.harshness * 0.35 + coastalProximityBonus * 0.25 - oxidativePenalty * 0.45,
            0.08,
            0.88,
          );
          if (marineReady && rng.chance(seaArrivalChance)) {
            nextPondId = 'primordial-sea';
            nextMarine = true;
            nextGathered = 3;
            updatedStability = clamp(updatedStability + 0.1, 0.52, 0.98);
            didMigrate = true;
          } else {
            // Marine salt-shock lysis
            lysedThisCycle++;
            continue;
          }
        }
      }

      if (didMigrate) {
        migratingThisCycle++;
        crossPondTransfers++;
      }

      for (const id of validIds) {
        polymerById.get(id)!.encapsulatedBy = cell.id;
      }

      const functionalScore = clamp(
        updatedStability * 0.42 +
          meanCat * 0.30 +
          Math.min(1, meanLen / 24) * 0.16 +
          ((nextGathered - 1) / 2) * 0.12 +
          (nextMarine ? 0.08 : 0),
        0,
        1,
      );

      const nextSimple = clamp(
        cell.trappedSimpleCount + rng.int(0, 2) + (didMigrate ? 1 : 0) - (cargo.length >= 2 ? 1 : 0),
        1,
        8,
      );

      survivingCells.push({
        ...cell,
        pondId: nextPondId,
        gatheredClasses: nextGathered,
        isMarineCell: nextMarine,
        membraneStability: updatedStability,
        polymerIds: validIds,
        trappedSimpleCount: nextSimple,
        meanPolymerLength: meanLen,
        functionalScore,
        generation: cell.generation + 1,
        x: clamp(cell.x + rng.range(-0.14, 0.14), -0.92, 0.92),
        y: clamp(cell.y + rng.range(-0.08, 0.08), -0.45, 0.45),
        z: clamp(cell.z + rng.range(-0.14, 0.14), -0.92, 0.92),
        state: nextMarine ? 'marine-cell' : didMigrate ? 'migrating' : 'free',
      });
    }

    // Budding & assembly of hydrophobic vesicles across the 3 freshwater ponds (and marine cell division!)
    const previouslyHadProtocells =
      prev.metrics.status !== 'abiotic-monomers' && prev.protocells.length === 0 && cycleIndex > 6;
    const extinctCollapsed =
      previouslyHadProtocells &&
      (this.config.harshness >= 0.78 ||
        this.controls.uvMultiplier >= 1.55 ||
        this.controls.temperatureOffsetC >= 16 ||
        oxidativePenalty >= 0.65 ||
        salineFloodStress >= 0.75);

    const freePolymers = polymers.filter((p) => p.encapsulatedBy === null);
    const canSelfAssemble =
      hydrophobicReady && !extinctCollapsed && (!harshShock || this.config.harshness < 0.72);

    const targetBuds = canSelfAssemble
      ? Math.max(
          0,
          Math.round(
            rng.range(3, 6) *
              (1.16 - this.config.harshness * 0.8) *
              Math.min(1.15, amphiphileLevel + 0.3) *
              clamp(1.08 - tempStress * 0.7 - oxidativePenalty * 0.75 - salineFloodStress * 0.75, 0.05, 1.15),
          ) + (survivingCells.filter((c) => c.functionalScore > 0.5).length > 0 ? 2 : 0),
        )
      : 0;

    let freeCursor = 0;
    const freshwaterPonds: PondId[] = ['phosphate-terrace', 'amphiphile-basin', 'peptide-clay'];

    for (let b = 0; b < targetBuds && survivingCells.length < MAX_TRACKED_PROTOCELLS; b++) {
      const highFitParents = survivingCells.filter(
        (c) => (c.functionalScore > 0.48 && c.polymerIds.length >= 1) || c.isMarineCell,
      );
      const fromParent = highFitParents.length > 0 && rng.chance(0.48);
      const newId = nextProtocellId++;
      const assignedIds: number[] = [];

      let spawnPond: PondId =
        b % 3 === 0 ? 'amphiphile-basin' : freshwaterPonds[rng.int(0, freshwaterPonds.length - 1)];
      let spawnMarine = false;
      let spawnGathered = 1;

      if (fromParent) {
        const parent = highFitParents[rng.int(0, highFitParents.length - 1)];
        spawnPond = parent.pondId;
        spawnMarine = parent.isMarineCell;
        spawnGathered = parent.gatheredClasses;
        if (parent.polymerIds.length >= 2) {
          const inherited = parent.polymerIds.pop();
          if (inherited !== undefined && polymerById.has(inherited)) {
            assignedIds.push(inherited);
            polymerById.get(inherited)!.encapsulatedBy = newId;
          }
        }
      }

      const captureCount = rng.int(0, Math.min(3, freePolymers.length - freeCursor));
      for (let k = 0; k < captureCount; k++) {
        const fp = freePolymers[freeCursor++];
        if (fp) {
          fp.encapsulatedBy = newId;
          assignedIds.push(fp.id);
        }
      }

      const trappedSimpleCount = rng.int(2, 6);
      const cargo = assignedIds.map((id) => polymerById.get(id)!).filter(Boolean);
      const meanAff =
        cargo.length > 0 ? cargo.reduce((s, p) => s + p.membraneAffinity, 0) / cargo.length : 0;
      const meanCat =
        cargo.length > 0 ? cargo.reduce((s, p) => s + p.catalyticPotential, 0) / cargo.length : 0;
      const meanLen =
        cargo.length > 0 ? cargo.reduce((s, p) => s + p.length, 0) / cargo.length : 0;
      const stab = clamp(
        rng.range(0.24, 0.48) + meanAff * 0.38 + (spawnMarine ? 0.22 : 0),
        0.14,
        0.96,
      );

      const angle = rng.range(0, Math.PI * 2);
      const rad = rng.range(0.12, 0.88);
      survivingCells.push({
        id: newId,
        pondId: spawnPond,
        radiusUm: rng.range(0.75, 2.4) + Math.min(1.4, cargo.length * 0.28) + (spawnMarine ? 0.55 : 0),
        membraneStability: stab,
        polymerIds: assignedIds,
        trappedSimpleCount,
        gatheredClasses: spawnGathered,
        isMarineCell: spawnMarine,
        meanPolymerLength: meanLen,
        functionalScore: clamp(
          stab * 0.42 + meanCat * 0.30 + Math.min(1, meanLen / 24) * 0.18 + (spawnMarine ? 0.1 : 0),
          0,
          1,
        ),
        generation: fromParent ? 2 : 1,
        x: Math.cos(angle) * rad,
        y: rng.range(-0.35, 0.35),
        z: Math.sin(angle) * rad,
        hydrogelCluster: rng.int(0, 3),
        state: spawnMarine ? 'marine-cell' : 'budding',
      });
    }

    // 4. MOIST HYDROGEL: Horizontal exchange of trapped polymers among neighboring compartments in the same pond
    if (survivingCells.length >= 2) {
      const exchanges = Math.min(5, Math.floor(survivingCells.length / 3));
      for (let e = 0; e < exchanges; e++) {
        const a = survivingCells[rng.int(0, survivingCells.length - 1)];
        const b = survivingCells[rng.int(0, survivingCells.length - 1)];
        if (
          a.id !== b.id &&
          a.polymerIds.length > 0 &&
          b.polymerIds.length < 5 &&
          rng.chance(0.48)
        ) {
          const movedId = a.polymerIds.pop()!;
          b.polymerIds.push(movedId);
          b.gatheredClasses = Math.max(b.gatheredClasses, a.gatheredClasses);
          const poly = polymerById.get(movedId);
          if (poly) poly.encapsulatedBy = b.id;
        }
      }
      for (const c of survivingCells) {
        const cargo = c.polymerIds.map((id) => polymerById.get(id)!).filter(Boolean);
        c.meanPolymerLength =
          cargo.length > 0 ? cargo.reduce((s, p) => s + p.length, 0) / cargo.length : 0;
        const meanCat =
          cargo.length > 0 ? cargo.reduce((s, p) => s + p.catalyticPotential, 0) / cargo.length : 0;
        c.functionalScore = clamp(
          c.membraneStability * 0.42 +
            meanCat * 0.30 +
            Math.min(1, c.meanPolymerLength / 24) * 0.16 +
            ((c.gatheredClasses - 1) / 2) * 0.12 +
            (c.isMarineCell ? 0.08 : 0),
          0,
          1,
        );
      }
    }

    const marineCount = survivingCells.filter((c) => c.isMarineCell).length;

    let eventNote: string;
    if (!hydrophobicReady) {
      if (this.controls.oxygenPercent >= 8) {
        eventNote = `Elevated atmospheric O₂ (${this.controls.oxygenPercent.toFixed(1)}%) oxidizes reduced volcanic feedstocks, preventing hydrophobic membranes from accumulating.`;
      } else if (salineFloodStress >= 0.55) {
        eventNote =
          'High sea level inundated lower terraces with salty seawater, halting dry-phase concentration and destabilizing amphiphile assembly.';
      } else {
        eventNote = isVolcanicCycle
          ? 'Volcanic eruption added ash, CO₂, heat, and simple combustion molecules across the 3 terraced ponds — no complex polymers yet.'
          : 'Rain rehydrated all 3 ponds, accumulating distinct simple precursors in each terrace before hydrophobic membranes assemble.';
      }
    } else if (survivingCells.length === 0) {
      if (this.controls.oxygenPercent >= 8) {
        eventNote = `Oxidative degradation from ${this.controls.oxygenPercent.toFixed(1)}% atmospheric O₂ cleaved polymers and ruptured membranes — prebiotic chemistry collapsed.`;
      } else if (salineFloodStress >= 0.55) {
        eventNote =
          'Rising sea level flooded the freshwater basins with divalent marine salts, lysing fragile vesicles and halting wet–dry cycling.';
      } else {
        eventNote =
          'Intense volcanic heat, UV photolysis, and osmotic lysis wiped out intact vesicles — basins collapsed back to sterile simple molecules.';
      }
    } else if (marineCount > 0) {
      eventNote =
        'Stabilized vesicles washed into the primordial sea survived salt shock and are developing further as early marine cells.';
    } else if (migratingThisCycle > 0) {
      eventNote =
        'Overflow runoff carried vesicles between neighboring terraced ponds, gathering lipids, nucleotide precursors, and peptide cargo.';
    } else if (prev.protocells.length === 0 && survivingCells.length > 0) {
      eventNote =
        'Complex hydrophobic amphiphiles reached assembly threshold, forming primitive vesicles that began trapping simple molecules.';
    } else if (harshShock) {
      eventNote =
        'Volcanic heat pulse and intense solar UV broke fragile chains and lysed unstable vesicles.';
    } else if (polymers.some((p) => p.encapsulatedBy !== null && p.length >= 6)) {
      eventNote =
        'Dry-phase condensation elongated trapped oligomers; rehydration encapsulated increasingly complex chains across the basins.';
    } else {
      eventNote =
        'Hydrophobic membranes trapped simple volcanic molecules and nascent oligomers across wet–dry cycles.';
    }

    const metrics = this.computeMetrics(
      cycleIndex,
      monomerPool,
      ashAccumulation,
      amphiphileLevel,
      polymers,
      survivingCells,
      migratingThisCycle,
      crossPondTransfers,
      degradedThisCycle,
      synthesizedThisCycle,
      lysedThisCycle,
      rainEpisodesCount,
      volcanicEpisodesCount,
      eventNote,
    );

    return {
      cycleIndex,
      monomerPool,
      ashAccumulation,
      amphiphileLevel,
      pondNucleotidePool,
      pondAmphiphilePool,
      pondPeptidePool,
      crossPondTransfers,
      polymers,
      protocells: survivingCells,
      metrics,
      volcanicPulse,
      isVolcanicCycle,
      rainFactor,
      uvFactor,
      rainEpisodesCount,
      volcanicEpisodesCount,
      nextPolymerId,
      nextProtocellId,
    };
  }

  private computeMetrics(
    cycleIndex: number,
    monomerPool: number,
    ashAccumulation: number,
    amphiphileLevel: number,
    polymers: PolymerChain[],
    protocells: ProtocellEntity[],
    migratingCount: number,
    crossPondTransfers: number,
    degradedThisCycle: number,
    synthesizedThisCycle: number,
    lysedThisCycle: number,
    rainEpisodesCount: number,
    volcanicEpisodesCount: number,
    eventNote: string,
  ): CycleMetrics {
    const encapsulatedPolymerCount = polymers.filter((p) => p.encapsulatedBy !== null).length;
    const freePolymerCount = polymers.length - encapsulatedPolymerCount;
    const trappedSimpleTotal = protocells.reduce((s, c) => s + c.trappedSimpleCount, 0);
    const marineCellCount = protocells.filter((c) => c.isMarineCell).length;
    const meanPolymerLength =
      polymers.length > 0 ? polymers.reduce((s, p) => s + p.length, 0) / polymers.length : 0;
    const maxPolymerLength = polymers.reduce((m, p) => Math.max(m, p.length), 0);
    const meanMembraneStability =
      protocells.length > 0
        ? protocells.reduce((s, c) => s + c.membraneStability, 0) / protocells.length
        : 0;
    const functionalProtocells = protocells.filter((c) => c.functionalScore >= 0.56).length;

    let status: TrajectoryStatus;
    let stageId: ProgressionStageId;

    if (protocells.length === 0 && cycleIndex >= 4 && amphiphileLevel >= AMPHIPHILE_ASSEMBLY_THRESHOLD) {
      status = 'population-extinct';
      stageId = 'extinction';
    } else if (marineCellCount >= 1) {
      status = 'marine-cells';
      stageId = 'marine-cells';
    } else if (crossPondTransfers >= 2 && protocells.length >= 3) {
      status = 'pond-migration';
      stageId = 'pond-migration';
    } else if (encapsulatedPolymerCount >= 4 && maxPolymerLength >= 6 && protocells.length >= 3) {
      status = 'vesicle-encapsulation';
      stageId = 'complex-trapping';
    } else if (protocells.length > 0) {
      status = 'oligomer-synthesis';
      stageId = 'hydrophobic-emergence';
    } else {
      status = 'abiotic-monomers';
      stageId = 'simple-molecules';
    }

    return {
      cycleIndex,
      monomerPool,
      ashAccumulation,
      amphiphileLevel,
      freePolymerCount,
      encapsulatedPolymerCount,
      trappedSimpleTotal,
      protocellCount: protocells.length,
      migratingCount,
      crossPondTransfers,
      marineCellCount,
      meanPolymerLength,
      maxPolymerLength,
      meanMembraneStability,
      functionalProtocells,
      degradedThisCycle,
      synthesizedThisCycle,
      lysedThisCycle,
      rainEpisodesCount,
      volcanicEpisodesCount,
      status,
      stageId,
      eventNote,
    };
  }

  private buildPondStates(record: CycleRecord, env: EnvironmentalConditions): PondState[] {
    const countByPond = (id: PondId) => record.protocells.filter((c) => c.pondId === id);
    const upperCells = countByPond('phosphate-terrace');
    const centerCells = countByPond('amphiphile-basin');
    const lowerCells = countByPond('peptide-clay');
    const seaCells = countByPond('primordial-sea');

    const oceanY = -18.0 + this.controls.seaLevelOffsetM;
    const upperFlooded = oceanY >= 1.5;
    const centerFlooded = oceanY >= -0.05;
    const lowerFlooded = oceanY >= -1.7;

    return [
      {
        id: 'phosphate-terrace',
        primaryMolecule: 'nucleotides',
        temperatureC: clamp(env.temperatureC + 6, 36, 115),
        waterLevel: upperFlooded ? 1.0 : clamp(env.waterLevel * 0.94, 0.02, 1),
        nucleotideLevel: record.pondNucleotidePool,
        amphiphileLevel: clamp(record.pondAmphiphilePool * 0.38, 0.04, 0.65),
        peptideLevel: clamp(record.pondPeptidePool * 0.25, 0.04, 0.5),
        vesicleCount: upperCells.length,
        marineCellCount: 0,
        inflowFrom: null,
        submergedBySea: upperFlooded,
      },
      {
        id: 'amphiphile-basin',
        primaryMolecule: 'amphiphiles',
        temperatureC: env.temperatureC,
        waterLevel: centerFlooded ? 1.0 : env.waterLevel,
        nucleotideLevel: clamp(record.pondNucleotidePool * 0.45 + (record.crossPondTransfers > 0 ? 0.12 : 0), 0.05, 0.8),
        amphiphileLevel: record.pondAmphiphilePool,
        peptideLevel: clamp(record.pondPeptidePool * 0.35, 0.05, 0.6),
        vesicleCount: centerCells.length,
        marineCellCount: 0,
        inflowFrom: 'phosphate-terrace',
        submergedBySea: centerFlooded,
      },
      {
        id: 'peptide-clay',
        primaryMolecule: 'peptides',
        temperatureC: clamp(env.temperatureC - 7, 28, 104),
        waterLevel: lowerFlooded ? 1.0 : clamp(env.waterLevel * 1.04, 0.03, 1),
        nucleotideLevel: clamp(record.pondNucleotidePool * 0.36 + (record.crossPondTransfers > 2 ? 0.16 : 0), 0.05, 0.8),
        amphiphileLevel: clamp(record.pondAmphiphilePool * 0.56 + (record.crossPondTransfers > 0 ? 0.12 : 0), 0.06, 0.85),
        peptideLevel: record.pondPeptidePool,
        vesicleCount: lowerCells.length,
        marineCellCount: 0,
        inflowFrom: 'amphiphile-basin',
        submergedBySea: lowerFlooded,
      },
      {
        id: 'primordial-sea',
        primaryMolecule: 'marine-cells',
        temperatureC: clamp(34 + this.controls.temperatureOffsetC * 0.45, 22, 54),
        waterLevel: 1.0,
        nucleotideLevel: clamp(record.pondNucleotidePool * 0.22, 0.04, 0.4),
        amphiphileLevel: clamp(record.pondAmphiphilePool * 0.2, 0.04, 0.45),
        peptideLevel: clamp(record.pondPeptidePool * 0.24, 0.04, 0.45),
        vesicleCount: seaCells.length,
        marineCellCount: seaCells.filter((c) => c.isMarineCell).length,
        inflowFrom: 'peptide-clay',
        submergedBySea: false,
      },
    ];
  }

  private buildMilestones(upToCycle: number): ProgressionMilestone[] {
    const slice = this.records.slice(0, upToCycle + 1);
    const current = slice[slice.length - 1];

    const firstHydrophobic = slice.find((r) => r.metrics.protocellCount > 0)?.cycleIndex ?? null;
    const firstComplexTrapping =
      slice.find(
        (r) => r.metrics.encapsulatedPolymerCount >= 4 && r.metrics.maxPolymerLength >= 6,
      )?.cycleIndex ?? null;
    const firstMigration =
      slice.find((r) => r.metrics.crossPondTransfers >= 2)?.cycleIndex ?? null;
    const firstMarine =
      slice.find((r) => r.metrics.marineCellCount >= 1)?.cycleIndex ?? null;
    const extinctionCycle =
      slice.find((r) => r.metrics.stageId === 'extinction')?.cycleIndex ?? null;

    const currentStage = current.metrics.stageId;

    const milestones: ProgressionMilestone[] = [
      {
        id: 'simple-molecules',
        order: 1,
        title: 'Simple Molecules & Specialized Ponds',
        shortLabel: 'Simple molecules',
        cycleReached: 0,
        targetCycleHint: 0.36,
        epistemic: 'experimental',
        summary:
          'Rain hydrates 3 terraced ponds while volcanic pulses add ash, CO₂, heat, and simple precursors—each basin accumulates distinct ingredients.',
        completed: firstHydrophobic !== null,
        active: currentStage === 'simple-molecules',
      },
      {
        id: 'hydrophobic-emergence',
        order: 2,
        title: 'Hydrophobic Molecules Trap Simple Cargo',
        shortLabel: 'Hydrophobic trapping',
        cycleReached: firstHydrophobic,
        targetCycleHint: firstHydrophobic !== null ? firstHydrophobic + 0.14 : 3.14,
        epistemic: 'experimental',
        summary:
          'Hydrophobic amphiphiles accumulate and self-assemble into lipid films and primitive vesicles that enclose and trap simple solutes.',
        completed: firstComplexTrapping !== null,
        active: currentStage === 'hydrophobic-emergence',
      },
      {
        id: 'complex-trapping',
        order: 3,
        title: 'Increasingly Complex Polymers Trapped',
        shortLabel: 'Complex cargo',
        cycleReached: firstComplexTrapping,
        targetCycleHint: firstComplexTrapping !== null ? firstComplexTrapping + 0.56 : 7.56,
        epistemic: 'experimental',
        summary:
          'Heat and solar drying condense monomers between lipid layers into longer polymers trapped inside rehydrating vesicles.',
        completed: firstMigration !== null,
        active: currentStage === 'complex-trapping',
      },
      {
        id: 'pond-migration',
        order: 4,
        title: 'Pond-to-Pond Migration & Material Gathering',
        shortLabel: 'Pond migration',
        cycleReached: firstMigration,
        targetCycleHint: firstMigration !== null ? firstMigration + 0.91 : 9.91,
        epistemic: 'experimental',
        summary:
          'Overflow streams carry vesicles downhill from terrace to terrace, gathering phosphate-nucleotides, lipids, and peptide precursors.',
        completed: firstMarine !== null,
        active: currentStage === 'pond-migration',
      },
      {
        id: 'marine-cells',
        order: 5,
        title: 'Sea Dispersal & Early Marine Cells',
        shortLabel: 'Marine cells',
        cycleReached: firstMarine,
        targetCycleHint: firstMarine !== null ? firstMarine + 0.92 : 16.92,
        epistemic: 'hypothetical',
        summary:
          'Stabilized multi-cargo vesicles washing into the primordial sea survive salt shock and develop further as resilient early cells.',
        completed: false,
        active: currentStage === 'marine-cells',
      },
    ];

    if (extinctionCycle !== null) {
      milestones.push({
        id: 'extinction',
        order: 6,
        title: 'Population Extinction',
        shortLabel: 'Extinction',
        cycleReached: extinctionCycle,
        targetCycleHint: extinctionCycle + 0.5,
        epistemic: 'experimental',
        summary:
          'Volcanic heat spikes and harsh UV broke polymers and ruptured membranes faster than synthesis could replace them, returning the basins to simple molecules.',
        completed: false,
        active: currentStage === 'extinction',
      });
    }

    return milestones;
  }

  /**
   * Returns complete deterministic state at any continuous cycle time `timeCycles >= 0`.
   * Reversing time or scrubbing to any past timestamp reproduces identical state.
   */
  public getStateAt(timeCycles: number): SimulationState {
    const t = Math.max(0, timeCycles);
    const cycleIndex = Math.floor(t);
    const cycleFraction = t - cycleIndex;

    const record = this.ensureCycle(cycleIndex);
    const env = computeEnvironmentAt(
      cycleFraction,
      record.volcanicPulse,
      record.rainFactor,
      record.uvFactor,
      this.config.uvIntensity,
      record.isVolcanicCycle,
      this.controls,
    );

    const protocells: ProtocellEntity[] = record.protocells.map((cell) => {
      let state: ProtocellEntity['state'] = cell.isMarineCell ? 'marine-cell' : 'free';
      if (cell.isMarineCell) {
        state = 'marine-cell';
      } else if (env.phase === 'migration') {
        state = 'migrating';
      } else if (env.phase === 'moist') {
        state = 'hydrogel';
      } else if (env.phase === 'dry') {
        state = 'lamellar';
      } else if (env.phase === 'rehydration') {
        state = cell.membraneStability < 0.28 && env.phaseProgress > 0.45 ? 'lysing' : 'budding';
      }
      return { ...cell, state };
    });

    const ponds = this.buildPondStates(record, env);

    const historySummary = this.records.slice(0, cycleIndex + 1).map((r) => ({
      cycle: r.cycleIndex,
      protocells: r.metrics.protocellCount,
      marineCells: r.metrics.marineCellCount,
      maxPolymerLength: r.metrics.maxPolymerLength,
      meanPolymerLength: r.metrics.meanPolymerLength,
      amphiphileLevel: r.metrics.amphiphileLevel,
      volcanicPulse: r.volcanicPulse,
      status: r.metrics.status,
    }));

    return {
      seed: this.config.seed,
      timeCycles: t,
      cycleIndex,
      env,
      controls: { ...this.controls },
      ponds,
      metrics: record.metrics,
      polymers: record.polymers,
      protocells,
      milestones: this.buildMilestones(cycleIndex),
      historySummary,
    };
  }
}
