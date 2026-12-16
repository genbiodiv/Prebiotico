import * as THREE from 'three';
import { createRng } from '../simulation/prng';
import type { SimulationState } from '../simulation/types';

/**
 * Nanometer-scale Individual Molecules & Polymers layer.
 *
 * Scientifically informed molecular visualization:
 *  - Two facing amphiphilic lipid bilayers (polar hydrophilic head spheres + dual
 *    hydrophobic hydrocarbon acyl tails).
 *  - Dynamic inter-lamellar corridor: compresses tightly in Dry phase (condensation
 *    polymerization between lamellar sheets), swells open with hydrated water
 *    molecules in Wet & Rehydration phases.
 *  - Real simulation-driven PolymerChain strands (exact length & 4-class monomer
 *    sequence pattern) coiled as 3D bead-and-bond backbones + free diffusing monomers.
 */

export interface MolecularLayerHandle {
  group: THREE.Group;
  update: (state: SimulationState, elapsed: number, weight: number) => void;
  dispose: () => void;
}

const LIPID_GRID_X = 11;
const LIPID_GRID_Z = 9;
const LIPIDS_PER_LEAFLET = LIPID_GRID_X * LIPID_GRID_Z; // 99
const TOTAL_LIPIDS = LIPIDS_PER_LEAFLET * 2; // Upper + Lower facing leaflets (198)

const MAX_MONOMERS = 90;
const MAX_CO2_MOLECULES = 42;
const MAX_WATER_MOLECULES = 64;
const MAX_POLYMER_BEADS = 420;
const MAX_POLYMER_BONDS = 400;

const _dummy = new THREE.Object3D();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

// Restrained scientific monomer class colors (nucleotide/amino-acid moieties)
const MONOMER_PALETTE = [
  new THREE.Color('#c26b4c'), // Muted terracotta-rust
  new THREE.Color('#5d89a6'), // Mineral slate-blue
  new THREE.Color('#caa45a'), // Warm ochre-gold
  new THREE.Color('#7c9a76'), // Muted mineral sage
];

export function createMolecularLayer(): MolecularLayerHandle {
  const group = new THREE.Group();
  group.name = 'MolecularLayer';

  const disposables: Array<{ dispose: () => void }> = [];
  const rng = createRng('molecular-bilayer-nanospace');

  // 1. AMPHIPHILIC LIPID HYDROPHILIC HEADGROUPS (polar phosphate/carboxylate spheres)
  const headGeo = new THREE.SphereGeometry(0.145, 12, 10);
  const headMat = new THREE.MeshPhysicalMaterial({
    color: '#5f8b91',
    roughness: 0.3,
    metalness: 0.05,
    clearcoat: 0.5,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(headGeo, headMat);

  const headInst = new THREE.InstancedMesh(headGeo, headMat, TOTAL_LIPIDS);
  headInst.frustumCulled = false;
  group.add(headInst);

  // 2. HYDROPHOBIC HYDROCARBON ACYL TAILS (2 sleek waxy acyl tails per lipid)
  const tailGeo = new THREE.CylinderGeometry(0.028, 0.024, 0.66, 6);
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#9e8966',
    roughness: 0.58,
    metalness: 0.02,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(tailGeo, tailMat);

  const tailInst = new THREE.InstancedMesh(tailGeo, tailMat, TOTAL_LIPIDS * 2);
  tailInst.frustumCulled = false;
  group.add(tailInst);

  // Precompute lipid lattice with an intentional front cutaway window so the observer looks cleanly
  // into the illuminated inter-lamellar reaction channel without foreground lipids blocking polymers.
  const lipidCoords: Array<{
    x: number;
    z: number;
    upper: boolean;
    phase: number;
    isPore: boolean;
    cutaway: boolean;
  }> = [];
  for (let side = 0; side < 2; side++) {
    const upper = side === 0;
    for (let ix = 0; ix < LIPID_GRID_X; ix++) {
      for (let iz = 0; iz < LIPID_GRID_Z; iz++) {
        const x = (ix - (LIPID_GRID_X - 1) / 2) * 0.72 + (iz % 2) * 0.22;
        const z = (iz - (LIPID_GRID_Z - 1) / 2) * 0.72;
        const distCenter = Math.hypot(x, z);
        const cutaway = z > 1.35 && Math.abs(x) < 2.6;
        lipidCoords.push({
          x,
          z,
          upper,
          phase: rng.range(0, Math.PI * 2),
          isPore: distCenter < 1.15,
          cutaway,
        });
      }
    }
  }

  // 3. FREE PREBIOTIC MONOMERS (unlinked nucleotides / amino-acid building blocks)
  const monomerGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const monomerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.1,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(monomerGeo, monomerMat);

  const monomerInst = new THREE.InstancedMesh(monomerGeo, monomerMat, MAX_MONOMERS);
  monomerInst.frustumCulled = false;
  const monomerSeeds = Array.from({ length: MAX_MONOMERS }, () => ({
    x: rng.range(-3.4, 3.4),
    y: rng.range(-1.1, 1.1),
    z: rng.range(-2.6, 2.2),
    classIdx: rng.int(0, 3),
    speed: rng.range(0.6, 1.5),
    phase: rng.range(0, Math.PI * 2),
  }));
  for (let i = 0; i < MAX_MONOMERS; i++) {
    monomerInst.setColorAt(i, MONOMER_PALETTE[monomerSeeds[i].classIdx]);
  }
  if (monomerInst.instanceColor) monomerInst.instanceColor.needsUpdate = true;
  group.add(monomerInst);

  // 4. HYDRATION WATER MOLECULES (subtle translucent blue-gray beads during Wet & Rehydration)
  const waterGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#88b3ba',
    roughness: 0.15,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  disposables.push(waterGeo, waterMat);

  const waterInst = new THREE.InstancedMesh(waterGeo, waterMat, MAX_WATER_MOLECULES);
  waterInst.frustumCulled = false;
  const waterSeeds = Array.from({ length: MAX_WATER_MOLECULES }, () => ({
    x: rng.range(-3.6, 3.6),
    y: rng.range(-1.6, 1.6),
    z: rng.range(-2.8, 2.4),
    speed: rng.range(0.8, 1.9),
    phase: rng.range(0, Math.PI * 2),
  }));
  group.add(waterInst);

  // 4b. SIMPLE VOLCANIC CO2 & COMBUSTION MOLECULES (linear triatomic-like capsule rods)
  const co2Geo = new THREE.CapsuleGeometry(0.055, 0.16, 4, 8);
  const co2Mat = new THREE.MeshStandardMaterial({
    color: '#a89f96',
    roughness: 0.42,
    metalness: 0.12,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  disposables.push(co2Geo, co2Mat);

  const co2Inst = new THREE.InstancedMesh(co2Geo, co2Mat, MAX_CO2_MOLECULES);
  co2Inst.frustumCulled = false;
  const co2Seeds = Array.from({ length: MAX_CO2_MOLECULES }, () => ({
    x: rng.range(-3.6, 3.6),
    y: rng.range(-1.9, 1.9),
    z: rng.range(-2.6, 2.2),
    speed: rng.range(0.7, 1.8),
    phase: rng.range(0, Math.PI * 2),
  }));
  group.add(co2Inst);

  // 5. GROWING / FOLDED POLYMER CHAINS (exact simulation polymer lengths & monomer patterns!)
  const beadGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const beadMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.45,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  const bondGeo = new THREE.CylinderGeometry(0.052, 0.052, 1, 6);
  const bondMat = new THREE.MeshStandardMaterial({
    color: '#e0d5c2',
    roughness: 0.38,
    metalness: 0.15,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(beadGeo, beadMat, bondGeo, bondMat);

  const beadInst = new THREE.InstancedMesh(beadGeo, beadMat, MAX_POLYMER_BEADS);
  beadInst.frustumCulled = false;
  const bondInst = new THREE.InstancedMesh(bondGeo, bondMat, MAX_POLYMER_BONDS);
  bondInst.frustumCulled = false;
  group.add(beadInst);
  group.add(bondInst);

  const applySolidFade = (mat: THREE.Material, w: number) => {
    const isFading = w < 0.97;
    if (mat.transparent !== isFading) {
      mat.transparent = isFading;
      mat.depthWrite = !isFading;
      mat.needsUpdate = true;
    }
    mat.opacity = isFading ? w * w * (3 - 2 * w) : 1;
  };

  const update = (state: SimulationState, elapsed: number, weight: number) => {
    group.visible = weight > 0.02;
    if (!group.visible) return;

    const { env, polymers, metrics } = state;
    const isDry = env.phase === 'dry';
    const isMoist = env.phase === 'moist';
    const isRehyd = env.phase === 'rehydration';

    applySolidFade(headMat, weight);
    applySolidFade(tailMat, weight);
    applySolidFade(monomerMat, weight);
    applySolidFade(beadMat, weight);
    applySolidFade(bondMat, weight);

    // Inter-lamellar corridor half-height:
    // Tightly compressed (0.85) in Dry condensation, wide hydrated lumen (2.05) in Wet
    const targetGap = isDry
      ? 0.88
      : isMoist
        ? 1.38
        : isRehyd
          ? 0.92 + env.phaseProgress * 1.15
          : 2.08;

    const curvature = isDry ? 0.008 : isMoist ? 0.03 : 0.065;

    // 1. Update amphiphilic lipid molecules (heads + dual tails)
    // Early cycles (< 0.32 amphiphileLevel): NO organized bilayer exists yet!
    // Once hydrophobic amphiphiles emerge (Cycle 3+), bilayers progressively assemble and trap cargo.
    const amphiphileReady = metrics.amphiphileLevel >= 0.32;
    const assembledFraction = amphiphileReady
      ? Math.min(1, 0.38 + ((metrics.amphiphileLevel - 0.32) / 0.68) * 0.62)
      : 0;
    const activeLipidCount = Math.round(TOTAL_LIPIDS * assembledFraction);

    for (let i = 0; i < TOTAL_LIPIDS; i++) {
      const lp = lipidCoords[i];
      // Deterministic stride selection so assembling lipids appear evenly across the sheet
      const rank = ((i * 73) % TOTAL_LIPIDS);
      if (lp.cutaway || !amphiphileReady || rank >= activeLipidCount) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        headInst.setMatrixAt(i, _dummy.matrix);
        tailInst.setMatrixAt(i * 2, _dummy.matrix);
        tailInst.setMatrixAt(i * 2 + 1, _dummy.matrix);
        continue;
      }

      const sign = lp.upper ? 1 : -1;
      const poreShift = isMoist && lp.isPore ? 0.55 : 0;
      const dist = Math.max(0.01, Math.hypot(lp.x, lp.z));
      const lx = lp.x + (lp.x / dist) * poreShift;
      const lz = lp.z + (lp.z / dist) * poreShift;

      const thermalWave =
        Math.sin(lx * 0.7 + elapsed * 1.6 + lp.phase) * (isDry ? 0.035 : 0.13) +
        Math.cos(lz * 0.65 - elapsed * 1.2) * (isDry ? 0.025 : 0.09);
      const arch = sign * (lx * lx + lz * lz) * curvature;
      const headY = sign * targetGap + arch + thermalWave;

      _dummy.position.set(lx, headY, lz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      headInst.setMatrixAt(i, _dummy.matrix);

      // Dual hydrophobic acyl tails extend outward away from the inter-lamellar corridor
      const tailOffsetY = sign * 0.42;
      const sway = Math.sin(elapsed * 2.1 + lp.phase) * (isDry ? 0.04 : 0.14);

      for (let t = 0; t < 2; t++) {
        const dx = t === 0 ? -0.055 : 0.055;
        const dz = t === 0 ? -0.025 : 0.025;
        _dummy.position.set(lx + dx, headY + tailOffsetY, lz + dz);
        _dummy.rotation.set(sway * (t === 0 ? 1 : -0.8), 0, (t === 0 ? -0.08 : 0.08) + sway * 0.5);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        tailInst.setMatrixAt(i * 2 + t, _dummy.matrix);
      }
    }
    headInst.instanceMatrix.needsUpdate = true;
    tailInst.instanceMatrix.needsUpdate = true;

    // 1b. Update simple volcanic CO2 & combustion molecules (prominent early & during volcanic activity!)
    const co2Factor = Math.min(1, (env.co2Percent - 1.2) / 5.5 + (!amphiphileReady ? 0.35 : 0));
    const activeCo2 = Math.round(co2Factor * MAX_CO2_MOLECULES);
    co2Mat.opacity = Math.min(0.88, (0.45 + env.volcanicActivity * 0.42) * weight);
    for (let i = 0; i < MAX_CO2_MOLECULES; i++) {
      if (i >= activeCo2) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        co2Inst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const c = co2Seeds[i];
      _dummy.position.set(
        c.x + Math.sin(elapsed * c.speed + c.phase) * 0.38,
        c.y * (amphiphileReady && isDry ? 0.45 : 1.0) + Math.cos(elapsed * c.speed * 0.9 + c.phase) * 0.32,
        c.z + Math.cos(elapsed * c.speed * 0.8 + c.phase) * 0.38,
      );
      _dummy.rotation.set(elapsed * 0.9 + i, elapsed * 0.6 + c.phase, Math.PI * 0.5);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      co2Inst.setMatrixAt(i, _dummy.matrix);
    }
    co2Inst.instanceMatrix.needsUpdate = true;

    // 2. Update free monomers (concentrate densely into central plane during Dry condensation!)
    const activeMonomers = Math.round((metrics.monomerPool / 1000) * MAX_MONOMERS);
    for (let i = 0; i < MAX_MONOMERS; i++) {
      if (i >= activeMonomers) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        monomerInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const m = monomerSeeds[i];
      const ySpread = isDry ? 0.24 : isMoist ? 0.65 : 1.15;
      const jitter = isDry ? 0.07 : 0.28;
      const mx = m.x * (isDry ? 0.85 : 1.0) + Math.sin(elapsed * m.speed + m.phase) * jitter;
      const my = m.y * ySpread + Math.cos(elapsed * m.speed * 1.1 + m.phase) * (jitter * 0.6);
      const mz = m.z * (isDry ? 0.85 : 1.0) + Math.sin(elapsed * m.speed * 0.8 + m.phase * 1.4) * jitter;

      _dummy.position.set(mx, my, mz);
      _dummy.rotation.set(elapsed * 0.7 + i, elapsed * 0.5, i);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      monomerInst.setMatrixAt(i, _dummy.matrix);
    }
    monomerInst.instanceMatrix.needsUpdate = true;

    // 3. Update hydration water molecules (disappear in Dry, rush in during Rehydration & Wet)
    const waterVisCount = Math.round(env.waterLevel * MAX_WATER_MOLECULES);
    waterMat.opacity = Math.max(0, env.waterLevel * 0.34 * weight);
    for (let i = 0; i < MAX_WATER_MOLECULES; i++) {
      if (i >= waterVisCount) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        waterInst.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const w = waterSeeds[i];
      _dummy.position.set(
        w.x + Math.sin(elapsed * w.speed + w.phase) * 0.32,
        w.y * (0.4 + env.waterLevel * 0.75) + Math.cos(elapsed * w.speed + w.phase) * 0.22,
        w.z + Math.cos(elapsed * w.speed * 0.9 + w.phase) * 0.32,
      );
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      waterInst.setMatrixAt(i, _dummy.matrix);
    }
    waterInst.instanceMatrix.needsUpdate = true;

    // 4. Render real simulation PolymerChain molecules (sorted longest first so complexity is immediately legible!)
    const sortedPolymers = [...polymers]
      .sort((a, b) => b.length - a.length)
      .slice(0, 18);

    let beadIdx = 0;
    let bondIdx = 0;

    for (let pIdx = 0; pIdx < sortedPolymers.length; pIdx++) {
      const poly = sortedPolymers[pIdx];
      const maxShownLen = Math.min(poly.length, 28);
      if (beadIdx + maxShownLen > MAX_POLYMER_BEADS) break;

      // Deterministic placement inside the inter-lamellar corridor
      const row = Math.floor(pIdx / 4);
      const col = pIdx % 4;
      const baseX = (col - 1.5) * 1.65 + Math.sin(poly.id * 1.7) * 0.3;
      const baseZ = (row - 1.5) * 1.35 + Math.cos(poly.id * 2.1) * 0.25;
      const baseY = isDry
        ? ((pIdx % 3) - 1) * 0.16
        : Math.sin(poly.id * 0.9 + elapsed * 0.6) * 0.65;

      const coilRadius = isDry ? 0.16 : 0.28 + poly.stability * 0.14;
      const stepAlong = 0.24;
      const orientAngle = (poly.id * 0.95) % (Math.PI * 2);
      const cosA = Math.cos(orientAngle);
      const sinA = Math.sin(orientAngle);

      for (let k = 0; k < maxShownLen; k++) {
        const t = k - (maxShownLen - 1) / 2;
        const helixAngle = k * 0.85 + elapsed * (isDry ? 0.25 : 0.65) + poly.id;
        const localAlong = t * stepAlong * (isDry ? 1.08 : 0.82);
        const localPerp = Math.cos(helixAngle) * coilRadius;
        const localY = Math.sin(helixAngle) * coilRadius * (isDry ? 0.35 : 0.92);

        const bx = baseX + localAlong * cosA - localPerp * sinA;
        const by = baseY + localY;
        const bz = baseZ + localAlong * sinA + localPerp * cosA;

        _vB.set(bx, by, bz);

        _dummy.position.copy(_vB);
        _dummy.rotation.set(0, 0, 0);
        const beadScale = poly.catalyticPotential > 0.4 ? 1.12 : 0.95;
        _dummy.scale.setScalar(beadScale);
        _dummy.updateMatrix();
        beadInst.setMatrixAt(beadIdx, _dummy.matrix);

        const classCode = poly.monomerPattern[k] ?? (k % 4);
        _color.copy(MONOMER_PALETTE[classCode % 4]);
        beadInst.setColorAt(beadIdx, _color);
        beadIdx++;

        // Connect covalent backbone bond to previous monomer in the polymer
        if (k > 0 && bondIdx < MAX_POLYMER_BONDS) {
          _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
          _dir.subVectors(_vB, _vA);
          const dist = _dir.length();
          if (dist > 0.001) {
            _dir.divideScalar(dist);
            _quat.setFromUnitVectors(_up, _dir);
            _dummy.position.copy(_mid);
            _dummy.quaternion.copy(_quat);
            _dummy.scale.set(1, dist, 1);
            _dummy.updateMatrix();
            bondInst.setMatrixAt(bondIdx, _dummy.matrix);
            bondIdx++;
          }
        }
        _vA.copy(_vB);
      }
    }

    // Hide unused bead & bond slots
    for (let i = beadIdx; i < MAX_POLYMER_BEADS; i++) {
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      beadInst.setMatrixAt(i, _dummy.matrix);
    }
    for (let i = bondIdx; i < MAX_POLYMER_BONDS; i++) {
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      bondInst.setMatrixAt(i, _dummy.matrix);
    }

    beadInst.instanceMatrix.needsUpdate = true;
    bondInst.instanceMatrix.needsUpdate = true;
    if (beadInst.instanceColor) beadInst.instanceColor.needsUpdate = true;
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
