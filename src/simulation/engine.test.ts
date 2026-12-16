import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PrebioticSimulationEngine,
  computeEnvironmentAt,
  configFromPreset,
  getPhaseFromFraction,
} from './engine';
import { DEFAULT_ENVIRONMENTAL_CONTROLS, TRAJECTORY_PRESETS } from './types';
import {
  MAX_LOG_SCALE,
  MIN_LOG_SCALE,
  SCALE_PRESETS,
  computeScaleBar,
  formatPhysicalLength,
  getDominantScaleRegime,
  getScaleLayerWeights,
} from './scales';
import {
  formatControlLabels,
  formatEpisodeLabel,
  formatEventNote,
  formatMilestoneCopy,
  formatPondCopy,
  selectAnnotation,
} from './annotations';

test('5 hydrological phases including rain, volcanic activity, solar drying, rehydration, and migration behave consistently', () => {
  assert.equal(getPhaseFromFraction(0.1).phase, 'wet');
  assert.equal(getPhaseFromFraction(0.32).phase, 'moist');
  assert.equal(getPhaseFromFraction(0.55).phase, 'dry');
  assert.equal(getPhaseFromFraction(0.76).phase, 'rehydration');
  assert.equal(getPhaseFromFraction(0.92).phase, 'migration');

  const rainEnv = computeEnvironmentAt(0.1, 0.78, 0.88, 0.7, 0.6, true);
  const volcanicEnv = computeEnvironmentAt(0.36, 0.84, 0.75, 0.7, 0.6, true);
  const dryEnv = computeEnvironmentAt(0.62, 0.35, 0.8, 0.8, 0.6, false);
  const migrationEnv = computeEnvironmentAt(0.92, 0.4, 0.85, 0.7, 0.6, false);

  assert.equal(rainEnv.episode, 'rain');
  assert.ok(rainEnv.waterLevel > 0.8 && rainEnv.rainfall > 0.3, 'rain period must hydrate ponds');

  assert.equal(volcanicEnv.episode, 'volcanic');
  assert.ok(volcanicEnv.ashFallout > 0.3, 'volcanic activity must produce ash fallout');
  assert.ok(volcanicEnv.co2Percent > rainEnv.co2Percent + 1.0, 'volcanic activity must elevate CO2');
  assert.ok(volcanicEnv.temperatureC > rainEnv.temperatureC + 8, 'volcanic activity must add heat');

  assert.equal(dryEnv.episode, 'solar-drying');
  assert.ok(dryEnv.waterLevel < 0.14, `expected dried pond in solar-drying, got ${dryEnv.waterLevel}`);
  assert.ok(dryEnv.monomerConcentrationM > rainEnv.monomerConcentrationM * 3);

  assert.equal(migrationEnv.episode, 'migration');
  assert.ok(migrationEnv.overflowFlow > 0.5, `expected strong overflowFlow in migration, got ${migrationEnv.overflowFlow}`);
});

test('progressive complexity: simple -> hydrophobic trapping -> complex cargo -> pond migration -> marine cells', () => {
  const engine = new PrebioticSimulationEngine(configFromPreset(TRAJECTORY_PRESETS[0]));

  // Cycles 0 and 1 must have ONLY simple molecules across the 3 ponds
  const c0 = engine.getStateAt(0.1);
  const c1 = engine.getStateAt(1.36);
  assert.equal(c0.metrics.protocellCount, 0);
  assert.equal(c0.polymers.length, 0);
  assert.equal(c0.metrics.stageId, 'simple-molecules');
  assert.equal(c1.metrics.protocellCount, 0);
  assert.equal(c1.polymers.length, 0);

  // Mid cycles: hydrophobic amphiphiles emerge and trap simple molecules
  const mid = engine.getStateAt(5.2);
  assert.ok(mid.metrics.protocellCount > 0, 'Hydrophobic vesicles should emerge by cycle 5');
  assert.ok(mid.metrics.trappedSimpleTotal > 0, 'Emerging vesicles should trap simple molecules');

  // Later cycles: pond-to-pond migration gathers materials and seeds early marine cells
  const late = engine.getStateAt(28.92);
  assert.ok(late.metrics.maxPolymerLength >= 10, `Expected longer polymers, got ${late.metrics.maxPolymerLength}`);
  assert.ok(
    late.metrics.crossPondTransfers >= 2,
    `Expected pond-to-pond vesicle migration, got transfers=${late.metrics.crossPondTransfers}`,
  );
  assert.ok(
    late.metrics.marineCellCount >= 1,
    `Expected stabilized migrants to develop as marine cells by cycle 28, got ${late.metrics.marineCellCount}`,
  );

  // Distinct molecular accumulation across the 3 terraced ponds
  const upper = late.ponds.find((p) => p.id === 'phosphate-terrace')!;
  const center = late.ponds.find((p) => p.id === 'amphiphile-basin')!;
  const lower = late.ponds.find((p) => p.id === 'peptide-clay')!;
  const sea = late.ponds.find((p) => p.id === 'primordial-sea')!;

  assert.ok(upper.nucleotideLevel > center.nucleotideLevel, 'Upper terrace should be richest in nucleotide precursors');
  assert.ok(center.amphiphileLevel > upper.amphiphileLevel, 'Central basin should be richest in hydrophobic amphiphiles');
  assert.ok(lower.peptideLevel > center.peptideLevel, 'Lower clay pool should be richest in peptide monomers');
  assert.ok(sea.marineCellCount >= 1, 'Primordial sea should host developing early marine cells');

  // Milestones track all 5 stages cleanly
  const ids = late.milestones.map((m) => m.id);
  assert.ok(ids.includes('pond-migration'));
  assert.ok(ids.includes('marine-cells'));
});

test('environmental condition controls deterministically modulate temperature, UV, rain, and volcanic ash', () => {
  const baseEnv = computeEnvironmentAt(0.36, 0.72, 0.8, 0.75, 0.6, true, DEFAULT_ENVIRONMENTAL_CONTROLS);
  const tunedEnv = computeEnvironmentAt(0.36, 0.72, 0.8, 0.75, 0.6, true, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    temperatureOffsetC: 16,
    uvMultiplier: 1.7,
    rainMultiplier: 0.4,
    volcanicAshMultiplier: 1.6,
  });

  assert.ok(tunedEnv.temperatureC > baseEnv.temperatureC + 10, 'temperatureOffsetC must raise basin temperature');
  assert.ok(tunedEnv.co2Percent > baseEnv.co2Percent + 0.8, 'volcanicAshMultiplier must raise CO2');
  assert.ok(tunedEnv.ashFallout >= baseEnv.ashFallout, 'volcanicAshMultiplier must increase ash fallout');

  const dryUvBase = computeEnvironmentAt(0.6, 0.2, 0.8, 0.8, 0.6, false, DEFAULT_ENVIRONMENTAL_CONTROLS);
  const dryUvHigh = computeEnvironmentAt(0.6, 0.2, 0.8, 0.8, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    uvMultiplier: 1.7,
  });
  assert.ok(dryUvHigh.uvFlux > dryUvBase.uvFlux + 0.15, 'uvMultiplier must increase UV flux');

  const rainLow = computeEnvironmentAt(0.92, 0.3, 0.8, 0.7, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    rainMultiplier: 0.3,
  });
  const rainHigh = computeEnvironmentAt(0.92, 0.3, 0.8, 0.7, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    rainMultiplier: 1.7,
  });
  assert.ok(rainHigh.overflowFlow > rainLow.overflowFlow + 0.3, 'rainMultiplier must strengthen downhill overflow');
});

test('seeded simulation is strictly reproducible and time-reversible', () => {
  const preset = TRAJECTORY_PRESETS[0];
  const engineA = new PrebioticSimulationEngine(configFromPreset(preset));
  const engineB = new PrebioticSimulationEngine(configFromPreset(preset));

  const sA18 = engineA.getStateAt(18.92);
  const sB18 = engineB.getStateAt(18.92);

  assert.equal(sA18.metrics.protocellCount, sB18.metrics.protocellCount);
  assert.equal(sA18.metrics.marineCellCount, sB18.metrics.marineCellCount);
  assert.deepEqual(
    sA18.polymers.map((p) => p.length),
    sB18.polymers.map((p) => p.length),
  );

  // Rewind back to simple-only cycle 1.15, then scrub forward again to 18.92 -> exact same state
  const sA1 = engineA.getStateAt(1.15);
  assert.equal(sA1.cycleIndex, 1);
  assert.equal(sA1.metrics.protocellCount, 0);

  const sA18Again = engineA.getStateAt(18.92);
  assert.deepEqual(sA18Again.metrics, sA18.metrics);
  assert.deepEqual(sA18Again.polymers, sA18.polymers);
});

test('non-predetermination: harsh high-UV regime drives extinction while refuge supports marine colonization', () => {
  const harshEngine = new PrebioticSimulationEngine(configFromPreset(TRAJECTORY_PRESETS[1]));
  const refugeEngine = new PrebioticSimulationEngine(configFromPreset(TRAJECTORY_PRESETS[2]));

  let harshHitExtinction = false;
  for (let c = 4; c <= 35; c++) {
    const s = harshEngine.getStateAt(c + 0.5);
    if (s.metrics.status === 'population-extinct') {
      harshHitExtinction = true;
      break;
    }
  }

  const refugeLate = refugeEngine.getStateAt(28.9);
  assert.ok(harshHitExtinction, 'High-UV desiccation preset should allow protocell extinction');
  assert.ok(
    refugeLate.metrics.protocellCount > 0 && refugeLate.metrics.marineCellCount >= 1,
    `Refuge preset should sustain protocells & marine cells, got cells=${refugeLate.metrics.protocellCount}, marine=${refugeLate.metrics.marineCellCount}`,
  );
});

test('logarithmic scale bar and overlapping blend weights remain continuous from km to nm', () => {
  SCALE_PRESETS.forEach((preset) => {
    assert.equal(getDominantScaleRegime(preset.targetLogScale), preset.id);
    const bar = computeScaleBar(preset.targetLogScale, 1440);
    assert.ok(bar.barWidthPx >= 54 && bar.barWidthPx <= 180);
    assert.ok(bar.formatted.length > 0);
  });

  for (let ls = MIN_LOG_SCALE; ls <= MAX_LOG_SCALE; ls += 0.25) {
    const w = getScaleLayerWeights(ls);
    const total = w.landscape + w.pond + w.mineral + w.protocell + w.molecular;
    assert.ok(total >= 0.85);
  }

  assert.equal(formatPhysicalLength(1000), '1 km');
  assert.equal(formatPhysicalLength(0.005), '5 mm');
  assert.equal(formatPhysicalLength(2e-6), '2 µm');
  assert.equal(formatPhysicalLength(5e-9), '5 nm');
});

test('three explanation depths cover migration phase, ponds, marine cells, and environmental controls', () => {
  const simpleMig = selectAnnotation('protocell', 'migration', 'marine-cells', 'migration', 'simple');
  const processMig = selectAnnotation('protocell', 'migration', 'marine-cells', 'migration', 'process');
  const techMig = selectAnnotation('protocell', 'migration', 'marine-cells', 'migration', 'technical');

  assert.equal(simpleMig.epistemic, 'hypothetical');
  assert.notEqual(simpleMig.title, processMig.title);
  assert.notEqual(processMig.title, techMig.title);
  assert.ok(techMig.summary.includes('Mg²⁺'), 'technical migration copy should mention marine divalent cations');

  assert.notEqual(formatEpisodeLabel('migration', 'simple'), formatEpisodeLabel('migration', 'technical'));
  assert.notEqual(
    formatPondCopy('phosphate-terrace', 'simple').moleculeLabel,
    formatPondCopy('phosphate-terrace', 'technical').moleculeLabel,
  );
  assert.notEqual(
    formatControlLabels('simple').ash,
    formatControlLabels('technical').ash,
  );
  assert.notEqual(
    formatControlLabels('simple').oxygen,
    formatControlLabels('technical').oxygen,
  );
  assert.notEqual(
    formatControlLabels('simple').seaLevel,
    formatControlLabels('technical').seaLevel,
  );

  const engine = new PrebioticSimulationEngine(configFromPreset(TRAJECTORY_PRESETS[0]));
  const state = engine.getStateAt(24.92);
  const mSimple = formatMilestoneCopy(state.milestones[4], 'simple');
  const mTech = formatMilestoneCopy(state.milestones[4], 'technical');
  assert.notEqual(mSimple.summary, mTech.summary);
  assert.notEqual(formatEventNote(state, 'simple'), formatEventNote(state, 'technical'));
});

test('atmospheric oxygen defaults to 0% anoxic Hadean Earth and suppresses prebiotic persistence at 20% O2', () => {
  assert.equal(DEFAULT_ENVIRONMENTAL_CONTROLS.oxygenPercent, 0);
  assert.equal(DEFAULT_ENVIRONMENTAL_CONTROLS.seaLevelOffsetM, 0);

  const anoxicDry = computeEnvironmentAt(0.6, 0.25, 0.8, 0.8, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    oxygenPercent: 0,
  });
  const oxicDry = computeEnvironmentAt(0.6, 0.25, 0.8, 0.8, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    oxygenPercent: 20,
  });

  assert.equal(anoxicDry.oxygenPercent, 0);
  assert.equal(anoxicDry.oxidativeStress, 0);
  assert.equal(oxicDry.oxygenPercent, 20);
  assert.ok(oxicDry.oxidativeStress > 0.7, `expected high oxidative stress at 20% O2, got ${oxicDry.oxidativeStress}`);
  assert.ok(oxicDry.uvFlux < anoxicDry.uvFlux * 0.75, 'ozone layer from 20% O2 should attenuate UV flux');

  const baseConfig = configFromPreset(TRAJECTORY_PRESETS[0]);
  const anoxicEngine = new PrebioticSimulationEngine(baseConfig);
  const oxicEngine = new PrebioticSimulationEngine({
    ...baseConfig,
    controls: { ...DEFAULT_ENVIRONMENTAL_CONTROLS, oxygenPercent: 20 },
  });

  const anoxicLate = anoxicEngine.getStateAt(24.9);
  const oxicLate = oxicEngine.getStateAt(24.9);
  assert.ok(
    oxicLate.metrics.maxPolymerLength < anoxicLate.metrics.maxPolymerLength ||
      oxicLate.metrics.protocellCount < anoxicLate.metrics.protocellCount,
    '20% O2 oxidative atmosphere must suppress prebiotic polymer/vesicle complexity compared to 0% anoxic Hadean Earth',
  );
});

test('sea level offset controls saline inundation, ionic strength, and terraced pond submergence', () => {
  const lowSeaDry = computeEnvironmentAt(0.6, 0.25, 0.8, 0.8, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    seaLevelOffsetM: -10,
  });
  const highSeaDry = computeEnvironmentAt(0.6, 0.25, 0.8, 0.8, 0.6, false, {
    ...DEFAULT_ENVIRONMENTAL_CONTROLS,
    seaLevelOffsetM: 18,
  });

  assert.equal(lowSeaDry.salineInundation, 0);
  assert.ok(highSeaDry.salineInundation > 0.5, `expected saline inundation at +18m, got ${highSeaDry.salineInundation}`);
  assert.ok(highSeaDry.ionicStrengthMm > lowSeaDry.ionicStrengthMm + 120, 'seawater flooding must spike ionic strength');
  assert.ok(highSeaDry.waterLevel > 0.7, 'seawater flooding must prevent solar drying');

  const baseConfig = configFromPreset(TRAJECTORY_PRESETS[0]);
  const floodedEngine = new PrebioticSimulationEngine({
    ...baseConfig,
    controls: { ...DEFAULT_ENVIRONMENTAL_CONTROLS, seaLevelOffsetM: 18 },
  });
  const floodedState = floodedEngine.getStateAt(12.6);
  const lowerPool = floodedState.ponds.find((p) => p.id === 'peptide-clay')!;
  const centerPool = floodedState.ponds.find((p) => p.id === 'amphiphile-basin')!;
  const upperPool = floodedState.ponds.find((p) => p.id === 'phosphate-terrace')!;

  assert.equal(lowerPool.submergedBySea, true, 'Lower clay-peptide pool must be submerged at +18m sea level');
  assert.equal(centerPool.submergedBySea, true, 'Central amphiphile basin must be submerged at +18m sea level');
  assert.equal(lowerPool.waterLevel, 1);
  assert.equal(upperPool.submergedBySea, false, 'Upper phosphate terrace should remain above water at +18m sea level');

  // At maximum sea level (+38m -> oceanY = +20m), ALL hero ponds and ALL satellite geothermal ponds must be covered
  const maxSeaEngine = new PrebioticSimulationEngine({
    ...baseConfig,
    controls: { ...DEFAULT_ENVIRONMENTAL_CONTROLS, seaLevelOffsetM: 38 },
  });
  const maxSeaState = maxSeaEngine.getStateAt(12.6);
  const maxLower = maxSeaState.ponds.find((p) => p.id === 'peptide-clay')!;
  const maxCenter = maxSeaState.ponds.find((p) => p.id === 'amphiphile-basin')!;
  const maxUpper = maxSeaState.ponds.find((p) => p.id === 'phosphate-terrace')!;
  assert.equal(maxSeaState.env.seaLevelOffsetM, 38);
  assert.equal(maxSeaState.env.salineInundation, 1);
  assert.equal(maxLower.submergedBySea, true, 'Lower pool must be submerged at max sea level (+38m)');
  assert.equal(maxCenter.submergedBySea, true, 'Central basin must be submerged at max sea level (+38m)');
  assert.equal(maxUpper.submergedBySea, true, 'Upper phosphate terrace must be submerged at max sea level (+38m)');
});

test('full Spanish localization covers all scales, phases, depths, ponds, controls, milestones, event notes, and splash UI', async () => {
  const {
    formatEpistemicLabel,
    formatMetricLabels,
    formatPresetDescription,
    formatTrajectoryStatus,
    getDepthOptions,
  } = await import('./annotations');
  const { getScalePresetLabel, getUiStrings } = await import('./i18n');

  const scales = ['landscape', 'pond', 'mineral', 'protocell', 'molecular'] as const;
  const phases = ['wet', 'moist', 'dry', 'rehydration', 'migration'] as const;
  const depths = ['simple', 'process', 'technical'] as const;
  const ponds = ['phosphate-terrace', 'amphiphile-basin', 'peptide-clay', 'primordial-sea'] as const;
  const episodes = ['rain', 'volcanic', 'solar-drying', 'migration'] as const;
  const statuses = [
    'abiotic-monomers',
    'oligomer-synthesis',
    'vesicle-encapsulation',
    'pond-migration',
    'marine-cells',
    'population-extinct',
  ] as const;

  // Verify all 5 scales x 5 phases x 3 depths produce non-empty Spanish copy distinct from English
  for (const scale of scales) {
    for (const phase of phases) {
      for (const depth of depths) {
        const en = selectAnnotation(scale, phase, 'marine-cells', 'rain', depth, 'en');
        const es = selectAnnotation(scale, phase, 'marine-cells', 'rain', depth, 'es');
        assert.ok(es.title.length > 0 && es.summary.length > 0 && es.mechanism.length > 0 && es.citationNote.length > 0);
        assert.notEqual(es.title, en.title, `Expected Spanish title for ${scale}/${phase}/${depth}`);
        assert.notEqual(es.summary, en.summary, `Expected Spanish summary for ${scale}/${phase}/${depth}`);
      }
    }
  }

  // Verify special-case overrides (extinction, early simple-only, volcanic episode)
  for (const depth of depths) {
    const extinctEn = selectAnnotation('protocell', 'dry', 'population-extinct', 'solar-drying', depth, 'en');
    const extinctEs = selectAnnotation('protocell', 'dry', 'population-extinct', 'solar-drying', depth, 'es');
    assert.notEqual(extinctEs.title, extinctEn.title);

    const simpleMolEn = selectAnnotation('molecular', 'wet', 'abiotic-monomers', 'rain', depth, 'en');
    const simpleMolEs = selectAnnotation('molecular', 'wet', 'abiotic-monomers', 'rain', depth, 'es');
    assert.notEqual(simpleMolEs.title, simpleMolEn.title);

    const simpleProtoEn = selectAnnotation('protocell', 'wet', 'abiotic-monomers', 'rain', depth, 'en');
    const simpleProtoEs = selectAnnotation('protocell', 'wet', 'abiotic-monomers', 'rain', depth, 'es');
    assert.notEqual(simpleProtoEs.title, simpleProtoEn.title);

    const volcLandEn = selectAnnotation('landscape', 'moist', 'vesicle-encapsulation', 'volcanic', depth, 'en');
    const volcLandEs = selectAnnotation('landscape', 'moist', 'vesicle-encapsulation', 'volcanic', depth, 'es');
    assert.notEqual(volcLandEs.title, volcLandEn.title);

    const volcPondEn = selectAnnotation('pond', 'moist', 'vesicle-encapsulation', 'volcanic', depth, 'en');
    const volcPondEs = selectAnnotation('pond', 'moist', 'vesicle-encapsulation', 'volcanic', depth, 'es');
    assert.notEqual(volcPondEs.title, volcPondEn.title);

    // Controls, metrics, episodes, statuses, ponds, presets
    const ctrlEn = formatControlLabels(depth, 'en');
    const ctrlEs = formatControlLabels(depth, 'es');
    assert.notEqual(ctrlEs.panelTitle, ctrlEn.panelTitle);
    assert.notEqual(ctrlEs.oxygen, ctrlEn.oxygen);
    assert.notEqual(ctrlEs.seaLevel, ctrlEn.seaLevel);

    const metEn = formatMetricLabels(depth, 'en');
    const metEs = formatMetricLabels(depth, 'es');
    assert.notEqual(metEs.amphiphiles, metEn.amphiphiles);
    assert.notEqual(metEs.marineLabel, metEn.marineLabel);

    for (const ep of episodes) {
      assert.notEqual(formatEpisodeLabel(ep, depth, false, 'es'), formatEpisodeLabel(ep, depth, false, 'en'));
    }
    for (const st of statuses) {
      assert.notEqual(formatTrajectoryStatus(st, depth, 'es'), formatTrajectoryStatus(st, depth, 'en'));
    }
    for (const pondId of ponds) {
      const pEn = formatPondCopy(pondId, depth, 'en');
      const pEs = formatPondCopy(pondId, depth, 'es');
      assert.notEqual(pEs.name, pEn.name);
      assert.notEqual(pEs.moleculeLabel, pEn.moleculeLabel);
      assert.ok(pEs.singularUnit && pEs.singularUnit.length > 0, `Expected Spanish singularUnit for ${pondId}`);
    }
    for (const preset of TRAJECTORY_PRESETS) {
      assert.notEqual(
        formatPresetDescription(preset.id, depth, 'es'),
        formatPresetDescription(preset.id, depth, 'en'),
      );
    }
    assert.notEqual(
      formatEpistemicLabel('experimental', depth, false, 'es'),
      formatEpistemicLabel('experimental', depth, false, 'en'),
    );
    assert.notEqual(
      formatEpistemicLabel('hypothetical', depth, false, 'es'),
      formatEpistemicLabel('hypothetical', depth, false, 'en'),
    );
  }

  // Milestones & live event notes in Spanish across all 3 depths
  const engine = new PrebioticSimulationEngine(configFromPreset(TRAJECTORY_PRESETS[0]));
  const lateState = engine.getStateAt(28.92);
  for (const depth of depths) {
    for (const m of lateState.milestones) {
      const mEn = formatMilestoneCopy(m, depth, 'en');
      const mEs = formatMilestoneCopy(m, depth, 'es');
      assert.notEqual(mEs.title, mEn.title);
      assert.notEqual(mEs.summary, mEn.summary);
    }
    assert.notEqual(formatEventNote(lateState, depth, 'es'), formatEventNote(lateState, depth, 'en'));
  }

  // UI strings, Bruce Damer splash copy, depth options, scale preset labels
  const uiEn = getUiStrings('en');
  const uiEs = getUiStrings('es');
  assert.equal(uiEs.appTitle, 'Antes de la Vida');
  assert.ok(uiEs.splash.storyLead.includes('Bruce Damer'));
  assert.ok(uiEn.splash.storyLead.includes('Bruce Damer'));
  assert.equal(uiEs.splash.guides.length, 3);
  assert.equal(getDepthOptions('es').length, 3);
  for (const scale of scales) {
    assert.notEqual(getScalePresetLabel(scale, 'es'), getScalePresetLabel(scale, 'en'));
  }
});

