import * as THREE from 'three';
import { createRng } from '../simulation/prng';
import type { PondId, SimulationState } from '../simulation/types';
import type { ProceduralTextureSet } from './textures';

/**
 * Micrometer-scale Lipid Vesicles, Hydrogel Aggregates, Migrating Protocells & Early Marine Cells layer.
 * Directly reflects live `state.protocells` and `state.polymers` across:
 *  - Wet (free vesicles), Moist (crowded hydrogel + exchange), Dry (collapsed multilamellar sheets),
 *  - Rehydration (swelling buds + lysis), and Migration (directional downhill stream gathering materials
 *    from neighboring ponds + salt-adapted early marine cells in the primordial sea).
 */

export interface ProtocellLayerHandle {
  group: THREE.Group;
  update: (
    state: SimulationState,
    elapsed: number,
    weight: number,
    focusedPond: PondId,
    isSketch?: boolean,
  ) => void;
  dispose: () => void;
}

const MAX_CELLS = 44;
const MAX_CARGO_COILS = 110;
const MAX_TRAPPED_SIMPLE = 160;
const MAX_DEBRIS = 72;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const CLUSTER_ANCHORS: Array<[number, number]> = [
  [-2.1, -1.6],
  [2.2, -1.2],
  [-1.6, 2.0],
  [1.8, 1.9],
];

const FLOOR_TINT_BY_POND: Record<PondId, THREE.Color> = {
  'phosphate-terrace': new THREE.Color('#6c583e'),
  'amphiphile-basin': new THREE.Color('#5a5246'),
  'peptide-clay': new THREE.Color('#49525a'),
  'primordial-sea': new THREE.Color('#273e3b'),
};

export function createProtocellLayer(textures: ProceduralTextureSet): ProtocellLayerHandle {
  const group = new THREE.Group();
  group.name = 'ProtocellLayer';

  const disposables: Array<{ dispose: () => void }> = [];
  const rng = createRng('protocell-micro-chamber');

  // 1. MICROSCOPIC MINERAL PORE CAVITY (curved sintered silica pocket / coastal floor)
  const floorGeo = new THREE.PlaneGeometry(34, 34, 32, 32);
  floorGeo.rotateX(-Math.PI / 2);
  const fPos = floorGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    const r = Math.hypot(x, z);
    const bowlWall = Math.pow(r / 11.5, 2.1) * 3.8;
    const y = -2.65 + bowlWall + Math.sin(x * 0.45) * 0.25 + Math.cos(z * 0.42) * 0.25;
    fPos.setY(i, y);
  }
  floorGeo.computeVertexNormals();
  disposables.push(floorGeo);

  const floorUniforms = {
    uEdgeBgColor: { value: new THREE.Color('#161b1e') },
  };
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#5a5246',
    map: textures.sinterColor,
    bumpMap: textures.sinterBump,
    bumpScale: 0.16,
    roughness: 0.8,
    metalness: 0.04,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  floorMat.onBeforeCompile = (shader) => {
    shader.uniforms.uEdgeBgColor = floorUniforms.uEdgeBgColor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vFloorRad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloorRad = length(transformed.xz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFloorRad;\nuniform vec3 uEdgeBgColor;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float edgeBlend = smoothstep(9.5, 16.5, vFloorRad);
         diffuseColor.rgb = mix(diffuseColor.rgb, uEdgeBgColor, edgeBlend);`,
      );
  };
  disposables.push(floorMat);

  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  group.add(floorMesh);

  // 2. MULTILAMELLAR LIPID SHEETS (visible primarily in Dry & Rehydration phases)
  const sheetCount = 5;
  const sheetGeo = new THREE.PlaneGeometry(11.5, 11.5, 28, 28);
  sheetGeo.rotateX(-Math.PI / 2);
  const sPos = sheetGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    sPos.setY(i, Math.sin(x * 0.75) * 0.14 + Math.cos(z * 0.65) * 0.14);
  }
  sheetGeo.computeVertexNormals();
  disposables.push(sheetGeo);

  const sheetMat = new THREE.MeshPhysicalMaterial({
    color: '#c49b60',
    roughness: 0.26,
    metalness: 0.04,
    clearcoat: 0.6,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(sheetMat);

  const lamellarSheets: THREE.Mesh[] = [];
  for (let i = 0; i < sheetCount; i++) {
    const m = new THREE.Mesh(sheetGeo, sheetMat);
    m.position.y = -2.05 + i * 0.18;
    m.rotation.y = i * 0.35;
    m.renderOrder = 3;
    group.add(m);
    lamellarSheets.push(m);
  }

  // 3. HYDROGEL EXTRACELLULAR MATRIX (Moist phase)
  const gelGeo = new THREE.IcosahedronGeometry(1.35, 2);
  const gelMat = new THREE.MeshPhysicalMaterial({
    color: '#8aa395',
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(gelGeo, gelMat);

  const gelClusters: THREE.Mesh[] = CLUSTER_ANCHORS.map(([cx, cz]) => {
    const m = new THREE.Mesh(gelGeo, gelMat);
    m.position.set(cx, -1.62, cz);
    m.scale.set(1.15, 0.48, 1.1);
    m.renderOrder = 2;
    group.add(m);
    return m;
  });

  // 4. OUTER AMPHIPHILIC BILAYER MEMBRANES (InstancedMesh translucent vesicles & early marine cells)
  const vesicleGeo = new THREE.IcosahedronGeometry(0.62, 3);
  const vesicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  disposables.push(vesicleGeo, vesicleMat);

  const vesicleInst = new THREE.InstancedMesh(vesicleGeo, vesicleMat, MAX_CELLS);
  vesicleInst.frustumCulled = false;
  vesicleInst.renderOrder = 6;
  group.add(vesicleInst);

  // Inner lipid leaflet rim (double-layer bilayer depth)
  const innerRimGeo = new THREE.IcosahedronGeometry(0.55, 2);
  const innerRimMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.04,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.BackSide,
  });
  disposables.push(innerRimGeo, innerRimMat);

  const innerRimInst = new THREE.InstancedMesh(innerRimGeo, innerRimMat, MAX_CELLS);
  innerRimInst.frustumCulled = false;
  innerRimInst.renderOrder = 5;
  group.add(innerRimInst);

  // 4b. MARINE CELL REINFORCED OUTER CELL-WALL ENVELOPE (naturalistic double-walled membrane for salt-adapted cells)
  const marineHaloGeo = new THREE.IcosahedronGeometry(0.71, 3);
  const marineHaloMat = new THREE.MeshPhysicalMaterial({
    color: '#6ec4a6',
    emissive: '#1e4a3d',
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  disposables.push(marineHaloGeo, marineHaloMat);

  const marineHaloInst = new THREE.InstancedMesh(marineHaloGeo, marineHaloMat, MAX_CELLS);
  marineHaloInst.frustumCulled = false;
  marineHaloInst.renderOrder = 7;
  group.add(marineHaloInst);

  // 5. ENCAPSULATED COILED POLYMER FILAMENTS INSIDE VESICLES
  const coilGeo = new THREE.TorusKnotGeometry(0.18, 0.036, 36, 6, 2, 3);
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.1,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(coilGeo, coilMat);

  const coilInst = new THREE.InstancedMesh(coilGeo, coilMat, MAX_CARGO_COILS);
  coilInst.frustumCulled = false;
  coilInst.renderOrder = 4;
  group.add(coilInst);

  // 5b. TRAPPED SIMPLE & GATHERED MULTI-POND MOLECULES INSIDE COMPARTMENTS
  const trappedSimpleGeo = new THREE.OctahedronGeometry(0.068, 0);
  const trappedSimpleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.08,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(trappedSimpleGeo, trappedSimpleMat);

  const trappedSimpleInst = new THREE.InstancedMesh(
    trappedSimpleGeo,
    trappedSimpleMat,
    MAX_TRAPPED_SIMPLE,
  );
  trappedSimpleInst.frustumCulled = false;
  trappedSimpleInst.renderOrder = 4;
  group.add(trappedSimpleInst);

  // 6. FREE SIMPLE ABIOTIC MOLECULES / STREAMING MATERIALS / LYSED DEBRIS
  const debrisGeo = new THREE.DodecahedronGeometry(0.08, 0);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: '#9c8b70',
    roughness: 0.65,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  disposables.push(debrisGeo, debrisMat);

  const debrisInst = new THREE.InstancedMesh(debrisGeo, debrisMat, MAX_DEBRIS);
  debrisInst.frustumCulled = false;
  const debrisSeeds = Array.from({ length: MAX_DEBRIS }, () => ({
    x: rng.range(-5.5, 5.5),
    y: rng.range(-1.9, 2.2),
    z: rng.range(-5.5, 5.5),
    speed: rng.range(0.3, 1.1),
    phase: rng.range(0, Math.PI * 2),
    scale: rng.range(0.6, 1.5),
  }));
  group.add(debrisInst);

  // Colors for membrane states
  const colBasicLipid = new THREE.Color('#8cb0a8');
  const colStabilized = new THREE.Color('#d4a35d');
  const colMarineCell = new THREE.Color('#64ba9b');
  const colLysing = new THREE.Color('#b86852');
  const colCoilShort = new THREE.Color('#7097ad');
  const colCoilFunctional = new THREE.Color('#d9a452');

  const applySolidFade = (mat: THREE.Material, w: number) => {
    const isFading = w < 0.97;
    if (mat.transparent !== isFading) {
      mat.transparent = isFading;
      mat.depthWrite = !isFading;
      mat.needsUpdate = true;
    }
    mat.opacity = isFading ? w * w * (3 - 2 * w) : 1;
  };

  const update = (
    state: SimulationState,
    elapsed: number,
    weight: number,
    focusedPond: PondId,
    isSketch = false,
  ) => {
    group.visible = weight > 0.02;
    if (!group.visible) return;

    floorUniforms.uEdgeBgColor.value.set(isSketch ? '#f5f1e6' : '#161b1e');
    const { env, protocells, polymers } = state;
    const smoothW = weight * weight * (3 - 2 * weight);
    const polymerMap = new Map(polymers.map((p) => [p.id, p]));

    floorMat.color.copy(FLOOR_TINT_BY_POND[focusedPond]);
    applySolidFade(floorMat, weight);
    floorMat.roughness =
      focusedPond === 'primordial-sea' ? 0.34 : 0.36 + (1 - env.waterLevel) * 0.5;

    const isDry = env.phase === 'dry' && focusedPond !== 'primordial-sea';
    const isMoist = env.phase === 'moist' && focusedPond !== 'primordial-sea';
    const isRehyd = env.phase === 'rehydration' && focusedPond !== 'primordial-sea';
    const isMigrating = env.phase === 'migration';

    const dryAmt = isDry
      ? Math.min(1, 0.35 + env.phaseProgress * 0.75)
      : isRehyd
        ? Math.max(0, 1 - env.phaseProgress * 1.4)
        : 0;
    const moistAmt = isMoist ? Math.sin(env.phaseProgress * Math.PI) * 0.65 + 0.35 : 0;

    // Update multilamellar sheets (only appear once hydrophobic amphiphiles have emerged)
    const hasHydrophobicFilm =
      state.metrics.amphiphileLevel >= 0.32 && (protocells.length > 0 || polymers.length > 0);
    sheetMat.opacity = hasHydrophobicFilm ? dryAmt * 0.42 * smoothW : 0;
    for (let i = 0; i < sheetCount; i++) {
      const m = lamellarSheets[i];
      m.visible = sheetMat.opacity > 0.01;
      const swell = isRehyd ? env.phaseProgress * 0.65 : 0;
      m.position.y = -2.02 + i * (0.14 + swell * 0.12);
    }

    // Update hydrogel matrices (Moist phase)
    gelMat.opacity = protocells.length > 2 ? moistAmt * 0.28 * smoothW : 0;
    for (let i = 0; i < gelClusters.length; i++) {
      gelClusters[i].visible = gelMat.opacity > 0.01;
    }

    // Update individual protocells & early marine cells
    vesicleMat.opacity = (0.48 - dryAmt * 0.2) * smoothW;
    innerRimMat.opacity = (0.24 - dryAmt * 0.1) * smoothW;
    marineHaloMat.opacity = 0.28 * smoothW;
    applySolidFade(coilMat, weight);
    applySolidFade(trappedSimpleMat, weight);

    let coilIdx = 0;
    let trappedIdx = 0;
    const activeCells = Math.min(MAX_CELLS, protocells.length);

    for (let i = 0; i < MAX_CELLS; i++) {
      if (i >= activeCells) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        vesicleInst.setMatrixAt(i, _dummy.matrix);
        innerRimInst.setMatrixAt(i, _dummy.matrix);
        marineHaloInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const cell = protocells[i];
      const anchor = CLUSTER_ANCHORS[cell.hydrogelCluster % CLUSTER_ANCHORS.length];
      const baseRadius = 0.55 + cell.radiusUm * 0.28;

      // Directional downhill migration drift during Migration phase!
      const flowShiftX = isMigrating ? ((((cell.x * 4.6 + elapsed * 1.45) + 5.6) % 11.2) - 5.6) : cell.x * 4.6;
      const wetX = flowShiftX + Math.sin(elapsed * 0.55 + cell.id) * 0.25;
      const wetY = cell.y * 2.2 + 0.25 + Math.cos(elapsed * 0.48 + cell.id * 1.3) * 0.18;
      const wetZ = cell.z * 4.6 + Math.cos(elapsed * 0.52 + cell.id * 0.7) * 0.25;

      const gelX = anchor[0] + cell.x * 1.35;
      const gelY = -1.38 + Math.abs(cell.y) * 0.85;
      const gelZ = anchor[1] + cell.z * 1.35;

      const dryX = cell.x * 3.8;
      const dryY = -1.78 + (i % 4) * 0.11;
      const dryZ = cell.z * 3.8;

      let px = wetX;
      let py = wetY;
      let pz = wetZ;

      if (!cell.isMarineCell && isMoist) {
        px = THREE.MathUtils.lerp(wetX, gelX, moistAmt);
        py = THREE.MathUtils.lerp(wetY, gelY, moistAmt);
        pz = THREE.MathUtils.lerp(wetZ, gelZ, moistAmt);
      } else if (!cell.isMarineCell && isDry) {
        px = THREE.MathUtils.lerp(gelX, dryX, dryAmt);
        py = THREE.MathUtils.lerp(gelY, dryY, dryAmt);
        pz = THREE.MathUtils.lerp(gelZ, dryZ, dryAmt);
      } else if (!cell.isMarineCell && isRehyd) {
        const lift = env.phaseProgress;
        px = THREE.MathUtils.lerp(dryX, wetX, lift);
        py = THREE.MathUtils.lerp(dryY, wetY, lift);
        pz = THREE.MathUtils.lerp(dryZ, wetZ, lift);
      }

      let sx = baseRadius;
      let sy = baseRadius;
      let sz = baseRadius;

      if (!cell.isMarineCell && isMoist) {
        sx *= 1 + moistAmt * 0.12;
        sy *= 1 - moistAmt * 0.18;
        sz *= 1 + moistAmt * 0.12;
      } else if (!cell.isMarineCell && dryAmt > 0.01) {
        sx *= 1 + dryAmt * 0.85;
        sy *= Math.max(0.16, 1 - dryAmt * 0.84);
        sz *= 1 + dryAmt * 0.85;
      } else if (isMigrating && !cell.isMarineCell) {
        // Subtle hydrodynamic elongation along the overflow current
        sx *= 1.14;
        sy *= 0.92;
        sz *= 0.94;
      }

      const isLysing = cell.state === 'lysing';
      if (isLysing) {
        const burst = 1 + Math.sin(elapsed * 9 + cell.id) * 0.16;
        sx *= burst;
        sy *= 2 - burst;
      }

      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(elapsed * 0.12 + cell.id, elapsed * 0.16 + cell.id * 0.5, 0);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      vesicleInst.setMatrixAt(i, _dummy.matrix);
      innerRimInst.setMatrixAt(i, _dummy.matrix);

      // Salt-adapted marine cell reinforced outer wall envelope
      if (cell.isMarineCell) {
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(elapsed * 0.12 + cell.id, elapsed * 0.16 + cell.id * 0.5, 0);
        _dummy.scale.set(sx * 1.03, sy * 1.03, sz * 1.03);
        _dummy.updateMatrix();
        marineHaloInst.setMatrixAt(i, _dummy.matrix);
      } else {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        marineHaloInst.setMatrixAt(i, _dummy.matrix);
      }

      if (isLysing) {
        _color.copy(colLysing);
      } else if (cell.isMarineCell) {
        _color.copy(colMarineCell).lerp(colStabilized, 0.28);
      } else {
        _color.copy(colBasicLipid).lerp(colStabilized, cell.functionalScore);
      }
      vesicleInst.setColorAt(i, _color);
      innerRimInst.setColorAt(i, _color);

      // Render encapsulated polymer coils
      const shownCargo = Math.min(3, cell.polymerIds.length);
      for (let k = 0; k < shownCargo && coilIdx < MAX_CARGO_COILS; k++) {
        const poly = polymerMap.get(cell.polymerIds[k]);
        const lenScale = poly ? 0.55 + Math.min(1.4, poly.length / 22) : 0.7;
        const offsetAngle = (k / Math.max(1, shownCargo)) * Math.PI * 2 + elapsed * 0.4 + cell.id;
        const offR = baseRadius * 0.22;

        _dummy.position.set(
          px + Math.cos(offsetAngle) * offR,
          py + (!cell.isMarineCell && isDry ? 0.02 : Math.sin(offsetAngle) * offR * 0.6),
          pz + Math.sin(offsetAngle) * offR,
        );
        _dummy.rotation.set(elapsed * 0.3 + k, elapsed * 0.22 + cell.id, k * 1.1);
        _dummy.scale.set(
          lenScale * (!cell.isMarineCell && isDry ? 1.1 : 0.85),
          lenScale * (!cell.isMarineCell && isDry ? 0.28 : 0.85),
          lenScale * (!cell.isMarineCell && isDry ? 1.1 : 0.85),
        );
        _dummy.updateMatrix();
        coilInst.setMatrixAt(coilIdx, _dummy.matrix);

        const funcMix = poly ? Math.min(1, (poly.catalyticPotential + poly.membraneAffinity) * 0.9) : 0.2;
        _color.copy(colCoilShort).lerp(colCoilFunctional, funcMix);
        coilInst.setColorAt(coilIdx, _color);
        coilIdx++;
      }

      // Render trapped simple & multi-pond gathered material particles (color-coded by chemical classes gathered!)
      const shownSimple = Math.min(4, Math.max(cell.trappedSimpleCount, cell.gatheredClasses));
      for (let s = 0; s < shownSimple && trappedIdx < MAX_TRAPPED_SIMPLE; s++) {
        const ang = (s / Math.max(1, shownSimple)) * Math.PI * 2 + elapsed * 0.75 + cell.id * 1.9;
        const rad = baseRadius * 0.24;
        _dummy.position.set(
          px + Math.cos(ang) * rad,
          py + (!cell.isMarineCell && isDry ? 0.03 : Math.sin(ang * 1.3) * rad * 0.55),
          pz + Math.sin(ang) * rad,
        );
        _dummy.rotation.set(elapsed * 0.6 + s, elapsed * 0.4, cell.id);
        _dummy.scale.setScalar(!cell.isMarineCell && isDry ? 0.85 : 1.0);
        _dummy.updateMatrix();
        trappedSimpleInst.setMatrixAt(trappedIdx, _dummy.matrix);
        // Color reflects distinct pond material classes gathered: amphiphile teal, phosphate-nucleotide amber, peptide blue
        const classSlot = s % Math.max(1, cell.gatheredClasses);
        _color.setHex(classSlot === 0 ? 0x9ec4c9 : classSlot === 1 ? 0xd9a760 : 0x7ea2cc);
        trappedSimpleInst.setColorAt(trappedIdx, _color);
        trappedIdx++;
      }
    }

    for (let c = coilIdx; c < MAX_CARGO_COILS; c++) {
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      coilInst.setMatrixAt(c, _dummy.matrix);
    }
    for (let t = trappedIdx; t < MAX_TRAPPED_SIMPLE; t++) {
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      trappedSimpleInst.setMatrixAt(t, _dummy.matrix);
    }

    vesicleInst.instanceMatrix.needsUpdate = true;
    innerRimInst.instanceMatrix.needsUpdate = true;
    marineHaloInst.instanceMatrix.needsUpdate = true;
    coilInst.instanceMatrix.needsUpdate = true;
    trappedSimpleInst.instanceMatrix.needsUpdate = true;
    if (vesicleInst.instanceColor) vesicleInst.instanceColor.needsUpdate = true;
    if (innerRimInst.instanceColor) innerRimInst.instanceColor.needsUpdate = true;
    if (coilInst.instanceColor) coilInst.instanceColor.needsUpdate = true;
    if (trappedSimpleInst.instanceColor) trappedSimpleInst.instanceColor.needsUpdate = true;

    // Free abiotic molecules / streaming materials during migration
    const earlySimpleBoost = protocells.length === 0 ? 0.32 : 0;
    debrisMat.opacity = Math.min(
      0.85,
      (0.42 + earlySimpleBoost + (state.metrics.lysedThisCycle > 0 ? 0.22 : 0)) * weight,
    );
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = debrisSeeds[i];
      const y = isDry
        ? -2.1 + (i % 3) * 0.08
        : d.y + Math.sin(elapsed * d.speed + d.phase) * 0.3;
      const streamX = isMigrating
        ? ((((d.x + elapsed * (1.2 + d.speed * 0.7)) + 5.8) % 11.6) - 5.8)
        : d.x + Math.cos(elapsed * d.speed * 0.7 + d.phase) * 0.22;
      _dummy.position.set(
        streamX,
        y,
        d.z + Math.sin(elapsed * d.speed * 0.6 + d.phase) * 0.22,
      );
      _dummy.rotation.set(elapsed * 0.4 + i, elapsed * 0.3, i);
      _dummy.scale.setScalar(d.scale * (protocells.length === 0 ? 1.18 : 0.95));
      _dummy.updateMatrix();
      debrisInst.setMatrixAt(i, _dummy.matrix);
    }
    debrisInst.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
