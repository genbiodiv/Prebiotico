import * as THREE from 'three';
import { createRng, fbm2D } from '../simulation/prng';
import type { PondId, SimulationState } from '../simulation/types';
import type { ProceduralTextureSet } from './textures';

/**
 * Unified Volcanic Island (km) + Terraced Multi-Pond Hydrothermal System (m) layer.
 *
 * Sculpted around 3 interconnected terraced geothermal ponds stepping downhill from the
 * active Hadean volcano toward the primordial ocean:
 *  1. Upper Sulfur–Phosphate Terrace (+1.85 m): hotter amber-ochre basin (nucleotide precursors)
 *  2. Central Amphiphile Basin (+0.32 m): primary mineral-teal pool (hydrophobic amphiphiles)
 *  3. Lower Clay–Peptide Pool (-1.35 m): cooler blue-slate clay basin (amino-acid/peptide monomers)
 *  4. Primordial Sea (-18.0 m): saline coastal cove where stabilized migrants develop as marine cells
 *
 * During the `migration` phase (and heavy rain), glistening overflow streams connect all 3 ponds
 * downhill to the sea and carry visible migrating bubble clusters.
 */

export const OCEAN_Y = -18.0;
export const POND_RADIUS = 6.8;

export interface PondBasinDef {
  id: PondId;
  x: number;
  z: number;
  radius: number;
  benchY: number;
  depth: number;
  phaseOffset: number;
  waterColor: string;
  rimColor: string;
  apronColor: string;
  bedColor: string;
}

export const POND_BASINS: PondBasinDef[] = [
  {
    id: 'phosphate-terrace',
    x: 12.6,
    z: -9.8,
    radius: 4.8,
    benchY: 1.85,
    depth: 0.96,
    phaseOffset: 1.7,
    waterColor: '#6d7047',
    rimColor: '#c29d57',
    apronColor: '#916c3e',
    bedColor: '#665037',
  },
  {
    id: 'amphiphile-basin',
    x: 0.0,
    z: 0.0,
    radius: 6.8,
    benchY: 0.32,
    depth: 1.12,
    phaseOffset: 0.0,
    waterColor: '#466c67',
    rimColor: '#b8a88b',
    apronColor: '#8e6e46',
    bedColor: '#5a5143',
  },
  {
    id: 'peptide-clay',
    x: -11.4,
    z: 10.6,
    radius: 5.4,
    benchY: -1.35,
    depth: 1.02,
    phaseOffset: 3.1,
    waterColor: '#3f5f72',
    rimColor: '#949894',
    apronColor: '#63686a',
    bedColor: '#464d54',
  },
];

export interface SatellitePondDef {
  x: number;
  z: number;
  radius: number;
  depth: number;
  phaseOffset: number;
  benchY: number;
  waterColor: string;
  rimColor: string;
  apronColor: string;
  bedColor: string;
  hasSteam: boolean;
}

export const VOLCANO_X = -38;
export const VOLCANO_Z = -210;

export function getPondCameraTarget(
  pondId: PondId,
  seaLevelOffsetM = 0,
): { x: number; y: number; z: number } {
  const basin = POND_BASINS.find((b) => b.id === pondId);
  if (basin) {
    return { x: basin.x, y: basin.benchY - 0.35, z: basin.z };
  }
  // Primordial Sea coastal cove where the lower runoff stream meets the ocean
  return { x: -24.5, y: OCEAN_Y + seaLevelOffsetM + 1.8, z: 64.0 };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Organic scalloped radius perturbation for each terraced pond shoreline */
function basinEdgeRadius(
  dx: number,
  dz: number,
  basin: { radius: number; phaseOffset: number },
): number {
  const ang = Math.atan2(dz, dx) + basin.phaseOffset;
  const scale = basin.radius / 6.8;
  return (
    basin.radius +
    (Math.sin(ang * 3 + 0.6) * 0.92 +
      Math.cos(ang * 5 - 1.1) * 0.44 +
      Math.sin(ang * 2 - 0.4) * 0.68) *
      scale
  );
}

/** Shortest distance from point (px, pz) to segment AB */
function distToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  return Math.hypot(px - (ax + t * abx), pz - (az + t * abz));
}

/** Raw geological island, ridge, and stratovolcano elevation prior to geothermal pond terracing */
function baseGeologicalHeightAt(x: number, z: number): number {
  // Base island slope: rises uphill toward -Z, drops toward +Z primordial ocean
  let h = -z * 0.145;

  // Radial coastline drop-off into the primordial Hadean ocean
  const islandDist = Math.hypot(x * 0.82, (z + 55) * 0.72);
  const coastFalloff = Math.max(0, (islandDist - 125) * 0.24);
  h -= coastFalloff;

  // Main uphill active stratovolcano cone at (-38, -210).
  // Outside r = 56 the terrain forms the sweeping lower flank; inside r = 56 it tucks
  // cleanly beneath the high-resolution terrain-welded caldera summit mesh.
  const vx = x - VOLCANO_X;
  const vz = z - VOLCANO_Z;
  const vDist = Math.hypot(vx, vz);
  const coneRadius = 156;
  if (vDist < coneRadius) {
    const t = Math.max(0, 1 - vDist / coneRadius);
    const cone = Math.pow(t, 1.48) * 116;
    const underCalderaCut = smoothstep(64, 30, vDist) * 30.0;
    h += cone - underCalderaCut;
  }

  // Secondary volcanic ridge on right uphill (108, -148)
  const rx = x - 108;
  const rz = z + 148;
  const rDist = Math.hypot(rx, rz);
  if (rDist < 108) {
    const t = 1 - rDist / 108;
    h += Math.pow(t, 1.7) * 56;
  }

  // Western basalt headland framing the pond terrace (-96, -24)
  const hx = x + 96;
  const hz = z + 24;
  const hDist = Math.hypot(hx, hz);
  if (hDist < 84) {
    const t = 1 - hDist / 84;
    h += Math.pow(t, 1.8) * 30;
  }

  // Geological roughness via FBM (damped right under the volcano chimney collar)
  const volcanoDamp = 1 - smoothstep(46, 22, vDist) * 0.75;
  const macroNoise = fbm2D(x * 0.013, z * 0.013, 701, 4) * 9.5 * volcanoDamp;
  const detailNoise = fbm2D(x * 0.075, z * 0.075, 919, 3) * 1.15;
  return h + macroNoise + detailNoise;
}

const RAW_SATELLITE_PONDS: Array<Omit<SatellitePondDef, 'benchY'>> = [
  // Mid-ground geothermal field pools surrounding the 3 hero ponds (visible in both m and km views)
  {
    x: -25.5,
    z: -10.5,
    radius: 4.5,
    depth: 0.92,
    phaseOffset: 0.8,
    waterColor: '#456a64',
    rimColor: '#c2b494',
    apronColor: '#8d7550',
    bedColor: '#4f4a3f',
    hasSteam: true,
  },
  {
    x: 27.0,
    z: -18.5,
    radius: 5.0,
    depth: 0.96,
    phaseOffset: 2.4,
    waterColor: '#766c41',
    rimColor: '#c9a65d',
    apronColor: '#947141',
    bedColor: '#614d35',
    hasSteam: true,
  },
  {
    x: 24.0,
    z: 9.5,
    radius: 4.8,
    depth: 0.9,
    phaseOffset: 4.1,
    waterColor: '#567a78',
    rimColor: '#d0c6ae',
    apronColor: '#91866e',
    bedColor: '#555852',
    hasSteam: false,
  },
  {
    x: -31.0,
    z: 16.5,
    radius: 5.2,
    depth: 0.96,
    phaseOffset: 1.3,
    waterColor: '#415f70',
    rimColor: '#9ca29c',
    apronColor: '#696f70',
    bedColor: '#464d54',
    hasSteam: false,
  },
  {
    x: 11.0,
    z: 23.0,
    radius: 4.5,
    depth: 0.9,
    phaseOffset: 5.2,
    waterColor: '#4a6b60',
    rimColor: '#b9aa89',
    apronColor: '#847052',
    bedColor: '#4f4b40',
    hasSteam: false,
  },
  {
    x: -14.0,
    z: -29.0,
    radius: 5.4,
    depth: 1.0,
    phaseOffset: 3.6,
    waterColor: '#586f5b',
    rimColor: '#c5ad74',
    apronColor: '#8d7548',
    bedColor: '#564c3a',
    hasSteam: true,
  },
  {
    x: 9.5,
    z: -36.5,
    radius: 4.9,
    depth: 0.95,
    phaseOffset: 0.3,
    waterColor: '#726943',
    rimColor: '#c6a45b',
    apronColor: '#8e6d40',
    bedColor: '#5e4c36',
    hasSteam: true,
  },
  // Wider volcanic island geothermal province pools (establish unmistakable regional geography in km view)
  {
    x: -48.5,
    z: -28.0,
    radius: 6.4,
    depth: 1.08,
    phaseOffset: 2.1,
    waterColor: '#416967',
    rimColor: '#cbc0a1',
    apronColor: '#908164',
    bedColor: '#51534a',
    hasSteam: true,
  },
  {
    x: 49.0,
    z: -34.0,
    radius: 6.8,
    depth: 1.1,
    phaseOffset: 4.7,
    waterColor: '#786b42',
    rimColor: '#c4a462',
    apronColor: '#8c6f44',
    bedColor: '#5c4b37',
    hasSteam: true,
  },
  {
    x: 54.5,
    z: -3.5,
    radius: 6.2,
    depth: 1.04,
    phaseOffset: 1.9,
    waterColor: '#597c79',
    rimColor: '#d2c9b3',
    apronColor: '#958a72',
    bedColor: '#565953',
    hasSteam: true,
  },
  {
    x: 42.5,
    z: 26.5,
    radius: 5.8,
    depth: 1.0,
    phaseOffset: 3.3,
    waterColor: '#46676b',
    rimColor: '#b9ae95',
    apronColor: '#7e7663',
    bedColor: '#4b504e',
    hasSteam: false,
  },
  {
    x: -56.0,
    z: 6.5,
    radius: 5.6,
    depth: 0.98,
    phaseOffset: 0.5,
    waterColor: '#3e5c6a',
    rimColor: '#a2a7a0',
    apronColor: '#6d7372',
    bedColor: '#474e54',
    hasSteam: false,
  },
  {
    x: 8.5,
    z: 44.0,
    radius: 5.5,
    depth: 0.96,
    phaseOffset: 2.8,
    waterColor: '#4d706a',
    rimColor: '#c0b295',
    apronColor: '#86785d',
    bedColor: '#504e46',
    hasSteam: false,
  },
  {
    x: -29.0,
    z: -59.0,
    radius: 6.6,
    depth: 1.08,
    phaseOffset: 5.6,
    waterColor: '#5d6e4c',
    rimColor: '#c7b16a',
    apronColor: '#8f7948',
    bedColor: '#594e38',
    hasSteam: true,
  },
  // Outer regional geothermal flank pools extending across eastern & western island slopes
  {
    x: 74.0,
    z: -48.0,
    radius: 6.8,
    depth: 1.06,
    phaseOffset: 1.4,
    waterColor: '#6d6b44',
    rimColor: '#c8ac64',
    apronColor: '#8d7347',
    bedColor: '#594b36',
    hasSteam: true,
  },
  {
    x: 78.0,
    z: 10.0,
    radius: 6.2,
    depth: 1.0,
    phaseOffset: 3.9,
    waterColor: '#4c7270',
    rimColor: '#cfc5ac',
    apronColor: '#8f846d',
    bedColor: '#50554f',
    hasSteam: false,
  },
  {
    x: -74.0,
    z: -10.0,
    radius: 6.0,
    depth: 1.0,
    phaseOffset: 2.5,
    waterColor: '#43646d',
    rimColor: '#b3b4a4',
    apronColor: '#767a73',
    bedColor: '#4a5052',
    hasSteam: false,
  },
  {
    x: -64.0,
    z: -50.0,
    radius: 6.5,
    depth: 1.06,
    phaseOffset: 4.8,
    waterColor: '#4d6f62',
    rimColor: '#c8bc97',
    apronColor: '#8c7e5d',
    bedColor: '#514f44',
    hasSteam: true,
  },
  {
    x: -44.0,
    z: 38.0,
    radius: 5.6,
    depth: 0.96,
    phaseOffset: 0.9,
    waterColor: '#41616c',
    rimColor: '#a9afa6',
    apronColor: '#717875',
    bedColor: '#484f54',
    hasSteam: false,
  },
];

export const SATELLITE_PONDS: SatellitePondDef[] = RAW_SATELLITE_PONDS.map((sp) => ({
  ...sp,
  benchY: baseGeologicalHeightAt(sp.x, sp.z),
}));

export function terrainHeightAt(x: number, z: number): number {
  const rawHeight = baseGeologicalHeightAt(x, z);
  const detailNoise = fbm2D(x * 0.075, z * 0.075, 919, 3) * 1.15;

  // Blend smoothly into the 3 hero stepped geothermal benches AND the surrounding satellite pond terraces
  let benchWeightSum = 0;
  let weightedBenchY = 0;
  let maxBenchInfluence = 0;

  for (let b = 0; b < POND_BASINS.length; b++) {
    const basin = POND_BASINS[b];
    const r = Math.hypot(x - basin.x, z - basin.z);
    const outer = basin.radius + 11.5;
    const inner = basin.radius + 1.8;
    const w = smoothstep(outer, inner, r);
    if (w > 0) {
      benchWeightSum += w;
      weightedBenchY += (basin.benchY + detailNoise * 0.18) * w;
      if (w > maxBenchInfluence) maxBenchInfluence = w;
    }
  }

  for (let s = 0; s < SATELLITE_PONDS.length; s++) {
    const sat = SATELLITE_PONDS[s];
    const r = Math.hypot(x - sat.x, z - sat.z);
    const outer = sat.radius + 11.0;
    const inner = sat.radius + 2.2;
    const w = smoothstep(outer, inner, r);
    if (w > 0) {
      benchWeightSum += w;
      weightedBenchY += (sat.benchY + detailNoise * 0.14) * w;
      if (w > maxBenchInfluence) maxBenchInfluence = w;
    }
  }

  let terraceHeight = rawHeight;
  if (benchWeightSum > 0.0001) {
    const targetBench = weightedBenchY / benchWeightSum;
    terraceHeight = rawHeight * (1 - maxBenchInfluence) + targetBench * maxBenchInfluence;
  }

  // Carve each organic scalloped sinter rim & shallow hydrothermal basin
  let totalRim = 0;
  let totalCarve = 0;
  let totalSteps = 0;

  for (let b = 0; b < POND_BASINS.length; b++) {
    const basin = POND_BASINS[b];
    const dx = x - basin.x;
    const dz = z - basin.z;
    const r = Math.hypot(dx, dz);
    const edgeR = basinEdgeRadius(dx, dz, basin);

    const rimDist = r - (edgeR + 0.6);
    totalRim += Math.exp(-Math.pow(rimDist / 1.9, 2)) * 0.42;
    totalCarve = Math.max(totalCarve, smoothstep(edgeR + 0.5, edgeR * 0.26, r) * basin.depth);
    if (r < edgeR + 2.0) {
      totalSteps +=
        Math.sin((r - edgeR) * 2.8) * 0.045 * smoothstep(edgeR + 2.0, edgeR - 3.0, r);
    }
  }

  for (let s = 0; s < SATELLITE_PONDS.length; s++) {
    const sat = SATELLITE_PONDS[s];
    const dx = x - sat.x;
    const dz = z - sat.z;
    const r = Math.hypot(dx, dz);
    if (r < sat.radius + 5.0) {
      const edgeR = basinEdgeRadius(dx, dz, sat);
      const rimDist = r - (edgeR + 0.65);
      totalRim += Math.exp(-Math.pow(rimDist / 2.0, 2)) * 0.42;
      totalCarve = Math.max(totalCarve, smoothstep(edgeR + 0.55, edgeR * 0.25, r) * sat.depth);
    }
  }

  // Carve subtle natural runoff channels linking Pond A -> Pond B -> Pond C -> Ocean cove
  const d1 = distToSegment2D(x, z, 9.2, -7.2, 4.4, -3.5);
  const d2 = distToSegment2D(x, z, -4.5, 4.2, -8.2, 7.6);
  const d3 = distToSegment2D(x, z, -14.2, 14.5, -26.0, 72.0);
  const gully1 = Math.exp(-Math.pow(d1 / 1.35, 2)) * 0.34;
  const gully2 = Math.exp(-Math.pow(d2 / 1.45, 2)) * 0.36;
  const gully3 = Math.exp(-Math.pow(d3 / 2.2, 2)) * 0.65;
  const gullyCut = Math.max(gully1, gully2, gully3);

  return terraceHeight + totalRim - totalCarve + totalSteps - gullyCut;
}

export interface LandscapeLayerHandle {
  group: THREE.Group;
  update: (
    state: SimulationState,
    elapsed: number,
    weight: number,
    pondWeight: number,
    cameraQuaternion: THREE.Quaternion,
    cameraPosition?: THREE.Vector3,
    lookTarget?: THREE.Vector3,
    dt?: number,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _ptA = new THREE.Vector3();
const _ptB = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/** Build a terrain-hugging flat water ribbon geometry along a 3D Catmull-Rom path */
function buildStreamRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidthStart: number,
  halfWidthEnd: number,
): THREE.BufferGeometry {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, _ptA);
    curve.getTangent(t, _tangent).normalize();
    _right.crossVectors(_tangent, _up).normalize();
    if (_right.lengthSq() < 0.01) _right.set(1, 0, 0);

    const hw = THREE.MathUtils.lerp(halfWidthStart, halfWidthEnd, t) * (0.85 + 0.25 * Math.sin(t * Math.PI * 3));
    const lx = _ptA.x - _right.x * hw;
    const lz = _ptA.z - _right.z * hw;
    const rx = _ptA.x + _right.x * hw;
    const rz = _ptA.z + _right.z * hw;

    // Sample exact terrain + 0.08m offset so the stream never Z-fights or floats above slopes
    const cy = Math.max(_ptA.y, terrainHeightAt(_ptA.x, _ptA.z) + 0.09);
    const ly = Math.max(cy - 0.04, terrainHeightAt(lx, lz) + 0.06);
    const ry = Math.max(cy - 0.04, terrainHeightAt(rx, rz) + 0.06);

    const vi = i * 2;
    positions[vi * 3] = lx;
    positions[vi * 3 + 1] = ly;
    positions[vi * 3 + 2] = lz;
    positions[(vi + 1) * 3] = rx;
    positions[(vi + 1) * 3 + 1] = ry;
    positions[(vi + 1) * 3 + 2] = rz;

    uvs[vi * 2] = 0;
    uvs[vi * 2 + 1] = t * 6.0;
    uvs[(vi + 1) * 2] = 1;
    uvs[(vi + 1) * 2 + 1] = t * 6.0;

    if (i < segments) {
      indices.push(vi, vi + 1, vi + 2);
      indices.push(vi + 1, vi + 3, vi + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createLandscapeLayer(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): LandscapeLayerHandle {
  const group = new THREE.Group();
  group.name = 'LandscapeAndPondLayer';

  const disposables: Array<{ dispose: () => void }> = [];

  // 1. NON-UNIFORM RADIALLY WARPED VOLCANIC ISLAND & MULTI-POND TERRAIN
  const segments = isSoftwareGl ? 140 : 190;
  const terrainGeo = new THREE.PlaneGeometry(2, 2, segments, segments);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = terrainGeo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const colBasaltDark = new THREE.Color('#191b1e');
  const colBasaltMid = new THREE.Color('#2f2c29');
  const colSulfur = new THREE.Color('#9a8948');
  const colVolcanicAsh = new THREE.Color('#232225');
  const colWetShore = new THREE.Color('#171a1b');
  const colGullyMineral = new THREE.Color('#6a6458');

  const basinRimColors = POND_BASINS.map((b) => new THREE.Color(b.rimColor));
  const basinApronColors = POND_BASINS.map((b) => new THREE.Color(b.apronColor));
  const basinBedColors = POND_BASINS.map((b) => new THREE.Color(b.bedColor));

  const satRimColors = SATELLITE_PONDS.map((b) => new THREE.Color(b.rimColor));
  const satApronColors = SATELLITE_PONDS.map((b) => new THREE.Color(b.apronColor));
  const satBedColors = SATELLITE_PONDS.map((b) => new THREE.Color(b.bedColor));

  const maxExtent = 380;

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const nz = posAttr.getZ(i);

    const wx = Math.sign(nx) * (Math.abs(nx) * 0.16 + Math.pow(Math.abs(nx), 2.3) * 0.84) * maxExtent;
    const wz = Math.sign(nz) * (Math.abs(nz) * 0.16 + Math.pow(Math.abs(nz), 2.3) * 0.84) * maxExtent;

    const y = terrainHeightAt(wx, wz);
    posAttr.setXYZ(i, wx, y, wz);
    uvAttr.setXY(i, wx * 0.045, wz * 0.045);

    const vDist = Math.hypot(wx - VOLCANO_X, wz - VOLCANO_Z);
    const n = fbm2D(wx * 0.055, wz * 0.055, 313, 3) * 0.5 + 0.5;
    const fine = fbm2D(wx * 0.38, wz * 0.38, 641, 3) * 0.5 + 0.5;

    // Base dark basaltic rock
    _color.copy(colBasaltDark).lerp(colBasaltMid, n * 0.85);

    // Volcanic ash & caldera sulfur deposits uphill
    if (vDist < 130) {
      _color.lerp(colVolcanicAsh, smoothstep(130, 38, vDist) * 0.7);
      if (vDist < 54) {
        _color.lerp(colSulfur, smoothstep(54, 24, vDist) * 0.24 * fine);
      }
    }

    // Distinct mineral sinter rims & aprons around all 3 specialized hero ponds
    for (let b = 0; b < POND_BASINS.length; b++) {
      const basin = POND_BASINS[b];
      const dx = wx - basin.x;
      const dz = wz - basin.z;
      const r = Math.hypot(dx, dz);
      const edgeR = basinEdgeRadius(dx, dz, basin);
      const sinterOuter = edgeR + 4.4 + fine * 2.0;

      if (r < sinterOuter) {
        const apronMix = smoothstep(sinterOuter, edgeR + 0.4, r);
        const rimBand = Math.exp(-Math.pow((r - edgeR) / 1.9, 2));
        const innerBed = smoothstep(edgeR + 0.2, edgeR * 0.42, r);

        _color.lerp(basinApronColors[b], apronMix * (0.6 + fine * 0.25));
        _color.lerp(basinRimColors[b], rimBand * (0.58 + fine * 0.22));
        _color.lerp(basinBedColors[b], innerBed * 0.55);
      }
    }

    // Distinct pale-silica & ochre travertine aprons around the 14 satellite geothermal ponds
    for (let s = 0; s < SATELLITE_PONDS.length; s++) {
      const sat = SATELLITE_PONDS[s];
      const dx = wx - sat.x;
      const dz = wz - sat.z;
      const r = Math.hypot(dx, dz);
      if (r < sat.radius + 7.5) {
        const edgeR = basinEdgeRadius(dx, dz, sat);
        const sinterOuter = edgeR + 4.8 + fine * 2.2;
        if (r < sinterOuter) {
          const apronMix = smoothstep(sinterOuter, edgeR + 0.35, r);
          const rimBand = Math.exp(-Math.pow((r - edgeR) / 2.2, 2));
          const innerBed = smoothstep(edgeR + 0.2, edgeR * 0.4, r);

          _color.lerp(satApronColors[s], apronMix * (0.62 + fine * 0.24));
          _color.lerp(satRimColors[s], rimBand * (0.68 + fine * 0.22));
          _color.lerp(satBedColors[s], innerBed * 0.52);
        }
      }
    }

    // Subtle mineral staining along overflow runoff channels
    const d1 = distToSegment2D(wx, wz, 9.2, -7.2, 4.4, -3.5);
    const d2 = distToSegment2D(wx, wz, -4.5, 4.2, -8.2, 7.6);
    const d3 = distToSegment2D(wx, wz, -14.2, 14.5, -26.0, 72.0);
    const minChannel = Math.min(d1, d2, d3 * 0.72);
    if (minChannel < 2.2) {
      _color.lerp(colGullyMineral, smoothstep(2.2, 0.4, minChannel) * 0.42);
    }

    // Dark wet basalt near primordial ocean shoreline
    if (y < OCEAN_Y + 5.0) {
      _color.lerp(colWetShore, smoothstep(OCEAN_Y + 5.0, OCEAN_Y - 1.0, y) * 0.85);
    }

    colors[i * 3] = _color.r;
    colors[i * 3 + 1] = _color.g;
    colors[i * 3 + 2] = _color.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  disposables.push(terrainGeo);

  const terrainContactUniforms = {
    uPondWaterY: { value: new THREE.Vector3(1.5, 0.0, -1.6) },
    uWaterLevel: { value: 0.85 },
    uRainfall: { value: 0.5 },
    uAshFallout: { value: 0.0 },
    uOverflowFlow: { value: 0.0 },
    uOceanY: { value: OCEAN_Y },
    uTime: { value: 0.0 },
  };

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: textures.basaltColor,
    bumpMap: textures.basaltBump,
    bumpScale: 0.42,
    roughness: 0.86,
    metalness: 0.04,
  });
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPondWaterY = terrainContactUniforms.uPondWaterY;
    shader.uniforms.uWaterLevel = terrainContactUniforms.uWaterLevel;
    shader.uniforms.uRainfall = terrainContactUniforms.uRainfall;
    shader.uniforms.uAshFallout = terrainContactUniforms.uAshFallout;
    shader.uniforms.uOverflowFlow = terrainContactUniforms.uOverflowFlow;
    shader.uniforms.uOceanY = terrainContactUniforms.uOceanY;
    shader.uniforms.uTime = terrainContactUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         uniform vec3 uPondWaterY;
         uniform float uWaterLevel;
         uniform float uRainfall;
         uniform float uAshFallout;
         uniform float uOverflowFlow;
         uniform float uOceanY;
         uniform float uTime;

         vec2 computeBasinContact(vec2 wp, vec2 center, float radius, float phaseOff, float waterY) {
           vec2 d = wp - center;
           float r = length(d);
           float ang = atan(d.y, d.x) + phaseOff;
           float sc = radius / 6.8;
           float edgeR = radius + (sin(ang * 3.0 + 0.6) * 0.92 + cos(ang * 5.0 - 1.1) * 0.44 + sin(ang * 2.0 - 0.4) * 0.68) * sc;
           float inZone = 1.0 - smoothstep(edgeR + 0.25, edgeR + 1.3, r);
           float hAbove = vWorldPos.y - waterY;
           float wet = (1.0 - smoothstep(-0.08, 0.40 + uWaterLevel * 0.16, hAbove)) * inZone * smoothstep(0.02, 0.12, uWaterLevel);
           float lap = sin(wp.x * 2.4 + uTime * 2.1) * 0.016 + cos(wp.y * 2.1 - uTime * 1.7) * 0.016;
           float meniscus = (1.0 - smoothstep(0.0, 0.072, abs(hAbove - lap))) * inZone * smoothstep(0.06, 0.2, uWaterLevel);
           return vec2(wet, meniscus);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 c0 = computeBasinContact(vWorldPos.xz, vec2(12.6, -9.8), 4.8, 1.7, uPondWaterY.x);
         vec2 c1 = computeBasinContact(vWorldPos.xz, vec2(0.0, 0.0), 6.8, 0.0, uPondWaterY.y);
         vec2 c2 = computeBasinContact(vWorldPos.xz, vec2(-11.4, 10.6), 5.4, 3.1, uPondWaterY.z);
         float wetBand = max(c0.x, max(c1.x, c2.x));
         float contactLine = max(c0.y, max(c1.y, c2.y));

         // Dynamic rising ocean shoreline wet-rock zone & crisp animated surf foam tide line
         float aboveSea = vWorldPos.y - uOceanY;
         float seaWet = 1.0 - smoothstep(-0.35, 2.8, aboveSea);
         float surfLap = sin(vWorldPos.x * 0.17 + vWorldPos.z * 0.09 + uTime * 2.1) * 0.19
                       + cos(vWorldPos.z * 0.21 - vWorldPos.x * 0.11 - uTime * 1.65) * 0.15;
         float surfShimmer = 0.65 + 0.35 * sin(vWorldPos.x * 0.52 - vWorldPos.z * 0.44 + uTime * 3.0);
         float seaFoamEdge = (1.0 - smoothstep(0.0, 0.55, abs(aboveSea - surfLap))) * surfShimmer;
         float seaFoamWash = (1.0 - smoothstep(0.0, 1.35, abs(aboveSea - surfLap - 0.38))) * (0.35 + 0.25 * surfShimmer);
         float seaFoam = clamp(seaFoamEdge + seaFoamWash * 0.48, 0.0, 1.0);

         float rainDamp = uRainfall * 0.34 + uOverflowFlow * 0.10;
         diffuseColor.rgb *= mix(1.0, 0.44, clamp(max(wetBand, seaWet * 0.94) + rainDamp, 0.0, 0.86));
         float ashDust = uAshFallout * (1.0 - max(wetBand, seaWet) * 0.88) * 0.36;
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.22, 0.21), ashDust);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.81, 0.79), contactLine * 0.62);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.91, 0.90), seaFoam * 0.88);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         vec2 rc0 = computeBasinContact(vWorldPos.xz, vec2(12.6, -9.8), 4.8, 1.7, uPondWaterY.x);
         vec2 rc1 = computeBasinContact(vWorldPos.xz, vec2(0.0, 0.0), 6.8, 0.0, uPondWaterY.y);
         vec2 rc2 = computeBasinContact(vWorldPos.xz, vec2(-11.4, 10.6), 5.4, 3.1, uPondWaterY.z);
         float rWetZone = max(rc0.x, max(rc1.x, rc2.x));
         float rSeaWet = 1.0 - smoothstep(-0.35, 2.35, vWorldPos.y - uOceanY);
         roughnessFactor = mix(roughnessFactor, 0.15, clamp(max(rWetZone, rSeaWet) + uRainfall * 0.45, 0.0, 0.88));`,
      );
  };
  disposables.push(terrainMat);

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = !isSoftwareGl;
  terrainMesh.castShadow = !isSoftwareGl;
  group.add(terrainMesh);

  // 2. WEATHERED BASALT COLUMN OUTCROPS & SCULPTED GEOTHERMAL FUMAROLE CHIMNEYS
  const basaltOutcropMat = new THREE.MeshStandardMaterial({
    color: '#252425',
    bumpMap: textures.basaltBump,
    bumpScale: 0.3,
    roughness: 0.9,
    metalness: 0.05,
    envMapIntensity: 0.38,
  });
  const wetBasaltMat = new THREE.MeshStandardMaterial({
    color: '#1e2022',
    bumpMap: textures.basaltBump,
    bumpScale: 0.28,
    roughness: 0.78,
    metalness: 0.05,
    envMapIntensity: 0.28,
  });
  const fumaroleChimneyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    bumpMap: textures.sinterBump,
    bumpScale: 0.34,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.24,
  });
  disposables.push(basaltOutcropMat, wetBasaltMat, fumaroleChimneyMat);

  // Slightly weathered hexagonal basalt column geometry
  const columnHexGeo = new THREE.CylinderGeometry(0.4, 0.58, 1, 6, 3);
  columnHexGeo.translate(0, 0.5, 0);
  {
    const cPos = columnHexGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cPos.count; i++) {
      const cx = cPos.getX(i);
      const cy = cPos.getY(i);
      const cz = cPos.getZ(i);
      const ang = Math.atan2(cz, cx);
      const jitter = 1 + 0.09 * Math.sin(ang * 3 + cy * 5.2) + 0.05 * Math.cos(ang * 5 - cy * 3.1);
      const topSlope = cy > 0.9 ? (Math.sin(ang * 2 + 0.5) * 0.06) : 0;
      cPos.setXYZ(i, cx * jitter, cy + topSlope, cz * jitter);
    }
    columnHexGeo.computeVertexNormals();
  }

  /**
   * Sculpt a continuous hollow craggy volcanic/geothermal chimney with stepped sinter/basalt
   * outer flanks, an asymmetric jagged rim, and a recessed dark throat (no torus donut!).
   */
  function buildCraggyChimneyGeometry(opts: {
    radialSegs: number;
    baseRadius: number;
    rimRadius: number;
    throatRadius: number;
    baseY: number;
    rimHeight: number;
    throatY: number;
    cragAmp: number;
    ribAmp: number;
    seed: number;
    baseColor: string;
    midColor: string;
    rimSulfurColor: string;
    throatColor: string;
    throatGlowColor: string;
  }): THREE.BufferGeometry {
    const {
      radialSegs,
      baseRadius,
      rimRadius,
      throatRadius,
      baseY,
      rimHeight,
      throatY,
      cragAmp,
      ribAmp,
      seed,
    } = opts;
    // Profile rings: outer base -> terraced/ribbed flank -> jagged rim -> recessed inner throat
    const profile: Array<{ r: number; y: number; zone: 'outer' | 'rim' | 'inner'; t: number }> = [
      { r: baseRadius, y: baseY, zone: 'outer', t: 0.0 },
      { r: THREE.MathUtils.lerp(baseRadius, rimRadius, 0.24), y: THREE.MathUtils.lerp(baseY, rimHeight, 0.22), zone: 'outer', t: 0.22 },
      { r: THREE.MathUtils.lerp(baseRadius, rimRadius, 0.48), y: THREE.MathUtils.lerp(baseY, rimHeight, 0.45), zone: 'outer', t: 0.45 },
      { r: THREE.MathUtils.lerp(baseRadius, rimRadius, 0.72), y: THREE.MathUtils.lerp(baseY, rimHeight, 0.68), zone: 'outer', t: 0.68 },
      { r: THREE.MathUtils.lerp(baseRadius, rimRadius, 0.9), y: THREE.MathUtils.lerp(baseY, rimHeight, 0.87), zone: 'outer', t: 0.87 },
      { r: rimRadius * 1.04, y: rimHeight * 0.99, zone: 'rim', t: 1.0 },
      { r: rimRadius * 0.9, y: rimHeight * 1.01, zone: 'rim', t: 1.0 },
      { r: THREE.MathUtils.lerp(rimRadius * 0.86, throatRadius, 0.35), y: THREE.MathUtils.lerp(rimHeight, throatY, 0.36), zone: 'inner', t: 0.36 },
      { r: THREE.MathUtils.lerp(rimRadius * 0.86, throatRadius, 0.72), y: THREE.MathUtils.lerp(rimHeight, throatY, 0.74), zone: 'inner', t: 0.74 },
      { r: throatRadius, y: throatY, zone: 'inner', t: 1.0 },
    ];

    const ringCount = profile.length;
    const stride = radialSegs + 1;
    const vertCount = ringCount * stride;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const vColors = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    const cBase = new THREE.Color(opts.baseColor);
    const cMid = new THREE.Color(opts.midColor);
    const cSulfur = new THREE.Color(opts.rimSulfurColor);
    const cThroat = new THREE.Color(opts.throatColor);
    const cGlow = new THREE.Color(opts.throatGlowColor);
    const tmpCol = new THREE.Color();

    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      const ring = profile[rIdx];
      for (let sIdx = 0; sIdx <= radialSegs; sIdx++) {
        const u = sIdx / radialSegs;
        const ang = u * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        // Asymmetric volcanic crags & radial lava-channel buttresses
        const macroAsym = Math.sin(ang + seed * 1.3) * 0.55 + Math.cos(ang * 2 - seed * 0.7) * 0.45;
        const cragNoise =
          Math.sin(ang * 5 + seed * 2.1) * 0.42 +
          Math.cos(ang * 9 - seed * 1.4) * 0.28 +
          Math.sin(ang * 13 + seed * 3.3) * 0.16;
        const rib =
          (Math.sin(ang * 7 + seed) * 0.55 + Math.cos(ang * 11 - seed * 0.6) * 0.45) *
          ribAmp;

        // Taper vertical crag modulation to 0 at buried skirt so base blends cleanly
        const rimWeight =
          ring.zone === 'rim'
            ? 1.0
            : ring.zone === 'outer'
              ? smoothstep(0.15, 0.95, ring.t)
              : 1.0 - ring.t * 0.72;
        const flankWeight = ring.zone === 'outer' ? Math.sin(ring.t * Math.PI) : 0.35;
        const steppedShelf = ring.zone === 'outer' ? Math.sin(ring.t * Math.PI * 5.0) * ribAmp * 0.28 : 0;

        const rad = Math.max(
          0.12,
          ring.r + rib * (0.45 + flankWeight * 0.8) + cragNoise * ribAmp * 0.5 + steppedShelf,
        );
        const py = ring.y + (macroAsym * 0.6 + cragNoise * 0.55) * cragAmp * rimWeight;

        const vi = rIdx * stride + sIdx;
        positions[vi * 3] = cosA * rad;
        positions[vi * 3 + 1] = py;
        positions[vi * 3 + 2] = sinA * rad;

        uvs[vi * 2] = u * 4.0;
        uvs[vi * 2 + 1] = rIdx / (ringCount - 1);

        const sulfurPatch = Math.max(0, 0.5 + 0.5 * Math.sin(ang * 4 + seed * 1.7) * Math.cos(ang * 7 - seed));
        if (ring.zone === 'outer') {
          tmpCol.copy(cBase).lerp(cMid, smoothstep(0.05, 0.88, ring.t));
          if (ring.t > 0.65) {
            tmpCol.lerp(cSulfur, smoothstep(0.65, 1.0, ring.t) * (0.28 + sulfurPatch * 0.42));
          }
        } else if (ring.zone === 'rim') {
          tmpCol.copy(cMid).lerp(cSulfur, 0.35 + sulfurPatch * 0.45);
          if (rIdx === 6) tmpCol.lerp(cThroat, 0.38);
        } else {
          tmpCol.copy(cThroat).lerp(cGlow, smoothstep(0.42, 1.0, ring.t));
        }

        vColors[vi * 3] = tmpCol.r;
        vColors[vi * 3 + 1] = tmpCol.g;
        vColors[vi * 3 + 2] = tmpCol.b;
      }
    }

    for (let rIdx = 0; rIdx < ringCount - 1; rIdx++) {
      for (let sIdx = 0; sIdx < radialSegs; sIdx++) {
        const a = rIdx * stride + sIdx;
        const b = (rIdx + 1) * stride + sIdx;
        const c = (rIdx + 1) * stride + sIdx + 1;
        const d = rIdx * stride + sIdx + 1;
        indices.push(a, b, d);
        indices.push(d, b, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted organic foreground fumarole sinter chimney geometry (weathered volcanic basalt + subtle ochre crust)
  const fumaroleChimneyGeo = buildCraggyChimneyGeometry({
    radialSegs: 16,
    baseRadius: 1.08,
    rimRadius: 0.34,
    throatRadius: 0.19,
    baseY: -0.24,
    rimHeight: 1.44,
    throatY: 0.86,
    cragAmp: 0.21,
    ribAmp: 0.13,
    seed: 1.7,
    baseColor: '#222121',
    midColor: '#3a342c',
    rimSulfurColor: '#7b6c39',
    throatColor: '#121010',
    throatGlowColor: '#241811',
  });
  disposables.push(columnHexGeo, fumaroleChimneyGeo);

  const rng = createRng('hadean-landscape-props');

  const formationCoords: Array<[number, number, number, boolean]> = [
    [-10.2, -7.8, 1.55, true],
    [19.8, -12.6, 1.75, true],
    [11.4, 5.2, 1.35, false],
    [-19.5, 8.6, 1.4, false],
    [-2.8, -14.8, 2.15, true],
    [-2.2, 17.5, 1.3, false],
    // Additional geothermal sinter vents framing satellite terraces
    [-20.5, -18.0, 1.5, true],
    [35.5, -24.5, 1.85, true],
  ];

  const fumaroleVents: THREE.Vector3[] = [];
  for (const [fx, fz, scale, isFumarole] of formationCoords) {
    const cluster = new THREE.Group();
    const baseY = terrainHeightAt(fx, fz);
    cluster.position.set(fx, baseY - 0.18, fz);

    const colCount = 5;
    for (let c = 0; c < colCount; c++) {
      const ang = (c / colCount) * Math.PI * 2 + rng.range(-0.25, 0.25);
      const dist = c === 0 ? 0 : rng.range(0.38, 0.88) * scale;
      const height = (c === 0 ? 2.1 : rng.range(0.75, 1.65)) * scale;
      const col = new THREE.Mesh(columnHexGeo, c % 2 === 0 ? basaltOutcropMat : wetBasaltMat);
      col.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      col.scale.set(rng.range(0.75, 1.25) * scale, height, rng.range(0.75, 1.25) * scale);
      col.rotation.set(rng.range(-0.08, 0.08), rng.range(0, Math.PI), rng.range(-0.08, 0.08));
      col.castShadow = !isSoftwareGl;
      col.receiveShadow = !isSoftwareGl;
      cluster.add(col);
    }

    if (isFumarole) {
      const chimney = new THREE.Mesh(fumaroleChimneyGeo, fumaroleChimneyMat);
      chimney.position.set(0.68 * scale, 0, 0.32 * scale);
      chimney.rotation.y = rng.range(0, Math.PI * 2);
      chimney.scale.setScalar(scale * 0.78);
      chimney.castShadow = !isSoftwareGl;
      chimney.receiveShadow = !isSoftwareGl;
      cluster.add(chimney);

      fumaroleVents.push(new THREE.Vector3(fx + 0.68 * scale, baseY + 1.05 * scale, fz + 0.32 * scale));
    }

    group.add(cluster);
  }

  // 3. AUTHENTIC DARK VOLCANIC BASALT BOULDERS (safely cleared from all hero + satellite ponds & channels)
  const rockGeo = new THREE.DodecahedronGeometry(0.62, 1);
  const rPos = rockGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const k = 0.82 + 0.3 * Math.sin(vx * 4.3 + vz * 3.1) * Math.cos(vy * 3.7);
    rPos.setXYZ(i, vx * k, vy * k * 0.68, vz * k);
  }
  rockGeo.computeVertexNormals();
  disposables.push(rockGeo);

  const rockCount = 110;
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#3c3834',
    bumpMap: textures.basaltBump,
    bumpScale: 0.22,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.28,
  });
  disposables.push(rockMat);

  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.receiveShadow = !isSoftwareGl;

  const isInsideAnyPondOrStream = (px: number, pz: number): boolean => {
    for (const b of POND_BASINS) {
      if (Math.hypot(px - b.x, pz - b.z) < b.radius + 1.8) return true;
    }
    for (const s of SATELLITE_PONDS) {
      if (Math.hypot(px - s.x, pz - s.z) < s.radius + 2.0) return true;
    }
    if (Math.hypot(px - VOLCANO_X, pz - VOLCANO_Z) < 52) return true;
    if (distToSegment2D(px, pz, 9.2, -7.2, 4.4, -3.5) < 2.2) return true;
    if (distToSegment2D(px, pz, -4.5, 4.2, -8.2, 7.6) < 2.2) return true;
    if (distToSegment2D(px, pz, -14.2, 14.5, -26.0, 72.0) < 3.0) return true;
    return false;
  };

  for (let i = 0; i < rockCount; i++) {
    const nearPond = i < 62;
    let rx = 0;
    let rz = 0;
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = rng.range(0, Math.PI * 2);
      const radius = nearPond ? rng.range(8.4, 28) : rng.range(30, 170);
      rx = Math.cos(angle) * radius;
      rz = Math.sin(angle) * radius - (nearPond ? 0 : 28);
      if (!isInsideAnyPondOrStream(rx, rz)) break;
    }
    const ry = terrainHeightAt(rx, rz);

    const s = nearPond ? rng.range(0.28, 1.05) : rng.range(1.2, 3.6);
    _dummy.position.set(rx, ry + s * 0.14, rz);
    _dummy.rotation.set(rng.range(0, 0.45), rng.range(0, Math.PI * 2), rng.range(0, 0.45));
    _dummy.scale.set(s * rng.range(0.85, 1.2), s * rng.range(0.55, 0.95), s * rng.range(0.85, 1.2));
    _dummy.updateMatrix();
    rockInst.setMatrixAt(i, _dummy.matrix);

    const tint = rng.range(0.68, 1.05);
    _color.setRGB(tint, tint * 0.96, tint * 0.92);
    rockInst.setColorAt(i, _color);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // 4. SEAMLESS TERRAIN-WELDED STRATOVOLCANO SUMMIT CALDERA & RECESSED VENT THROAT
  // Outer skirt (r = 68m) matches exact world terrain height, UVs, and vertex colors so there is
  // ZERO seam or "hat" edge; the flank curves smoothly upward into a broad breached craggy caldera!
  const volcanoSummitGroup = new THREE.Group();
  volcanoSummitGroup.position.set(VOLCANO_X, 0, VOLCANO_Z);
  group.add(volcanoSummitGroup);

  const volcanoRadialSegs = isSoftwareGl ? 36 : 48;
  const calderaProfile: Array<{ r: number; zone: 'outer' | 'rim' | 'inner'; t: number }> = [
    { r: 70, zone: 'outer', t: 0.0 },
    { r: 58, zone: 'outer', t: 0.22 },
    { r: 47, zone: 'outer', t: 0.44 },
    { r: 37, zone: 'outer', t: 0.66 },
    { r: 29, zone: 'outer', t: 0.85 },
    { r: 23.8, zone: 'outer', t: 1.0 },
    { r: 21.8, zone: 'rim', t: 1.0 },
    { r: 19.6, zone: 'rim', t: 1.0 },
    { r: 15.2, zone: 'inner', t: 0.38 },
    { r: 11.0, zone: 'inner', t: 0.72 },
    { r: 7.5, zone: 'inner', t: 1.0 },
  ];

  // Natural mountain summit base elevation (smoothly continuing the stratovolcano flank slope)
  const summitBaseSlope = -VOLCANO_Z * 0.145;
  const calderaRimBaseY = summitBaseSlope + 98.5;
  const calderaThroatFloorY = calderaRimBaseY - 17.5;

  const buildSeamlessCalderaGeometry = (): THREE.BufferGeometry => {
    const ringCount = calderaProfile.length;
    const stride = volcanoRadialSegs + 1;
    const vertCount = ringCount * stride;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const vColors = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    const colScoria = new THREE.Color('#272424');
    const colRimAsh = new THREE.Color('#47423e');
    const colCalderaThroat = new THREE.Color('#141111');
    const colInnerHeat = new THREE.Color('#8c2e12');
    const tmpCol = new THREE.Color();

    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      const ring = calderaProfile[rIdx];
      for (let sIdx = 0; sIdx <= volcanoRadialSegs; sIdx++) {
        const u = sIdx / volcanoRadialSegs;
        const ang = u * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        // Radial volcanic lava-channel ridges & craggy rim profile
        const ribNoise =
          Math.sin(ang * 6 + 0.9) * 1.45 +
          Math.cos(ang * 11 - 0.5) * 0.9 +
          Math.sin(ang * 17 + 1.8) * 0.45;
        const cragNoise =
          Math.sin(ang * 4 + 1.2) * 2.1 +
          Math.cos(ang * 7 - 0.8) * 1.4 +
          Math.sin(ang * 13 + 2.5) * 0.75;
        // Authentic asymmetric breached caldera: taller craggy back rim (NW), lower notch facing camera (SE)
        const breachNotch = -Math.exp(-Math.pow((ang - 0.85) / 0.58, 2)) * 5.6;
        const backSpire = Math.exp(-Math.pow((ang - 3.95) / 0.95, 2)) * 4.8;
        const rimProfileDelta = cragNoise + breachNotch + backSpire;

        // Taper radial displacement smoothly to 0 at r = 70 so skirt matches terrain seamlessly
        const radFade = ring.zone === 'outer' ? smoothstep(0.05, 0.85, ring.t) : 0.75;
        const localR = Math.max(4.5, ring.r + ribNoise * radFade * (ring.zone === 'inner' ? 0.55 : 1.0));
        const lx = cosA * localR;
        const lz = sinA * localR;
        const wx = VOLCANO_X + lx;
        const wz = VOLCANO_Z + lz;

        // Compute untouched stratovolcano flank height at (wx, wz)
        const rawSlopeY = -wz * 0.145;
        const rawConeT = Math.max(0, 1 - localR / 156);
        const rawConeY = rawSlopeY + Math.pow(rawConeT, 1.48) * 116;
        const rawMacro = fbm2D(wx * 0.013, wz * 0.013, 701, 4) * 9.5 * (1 - smoothstep(46, 22, localR) * 0.75);
        const rawDetail = fbm2D(wx * 0.075, wz * 0.075, 919, 3) * 1.15;
        const flankY = rawConeY + rawMacro + rawDetail;

        let py: number;
        if (ring.zone === 'outer') {
          if (rIdx === 0) {
            // Plunge outer skirt rim cleanly beneath terrain outside r=64 so there is zero coplanar Z-fighting
            py = flankY - 2.6;
          } else if (rIdx === 1) {
            py = flankY + 0.45;
          } else {
            const blendToRim = smoothstep(0.24, 1.0, ring.t);
            const targetY = THREE.MathUtils.lerp(flankY + 0.45, calderaRimBaseY + rimProfileDelta, blendToRim * 0.84);
            const gullyRelief = Math.sin(ang * 9 + localR * 0.06) * 0.85 * Math.sin(ring.t * Math.PI);
            py = targetY + gullyRelief;
          }
        } else if (ring.zone === 'rim') {
          const lipDrop = rIdx === 7 ? -1.1 : 0.5;
          py = calderaRimBaseY + rimProfileDelta + lipDrop;
        } else {
          const rimAtAngle = calderaRimBaseY + rimProfileDelta - 1.1;
          py = THREE.MathUtils.lerp(rimAtAngle, calderaThroatFloorY, ring.t);
        }

        const vi = rIdx * stride + sIdx;
        positions[vi * 3] = lx;
        positions[vi * 3 + 1] = py;
        positions[vi * 3 + 2] = lz;

        // World-space UVs identical to terrainGeo for seamless basalt texture continuity
        uvs[vi * 2] = wx * 0.045;
        uvs[vi * 2 + 1] = wz * 0.045;

        // Exact terrain-matched vertex coloring at skirt, transitioning to craggy scoria & ember-lit inner throat
        const n = fbm2D(wx * 0.055, wz * 0.055, 313, 3) * 0.5 + 0.5;
        const fine = fbm2D(wx * 0.38, wz * 0.38, 641, 3) * 0.5 + 0.5;
        tmpCol.copy(colBasaltDark).lerp(colBasaltMid, n * 0.85);
        tmpCol.lerp(colVolcanicAsh, smoothstep(130, 38, localR) * 0.7);
        if (localR < 54) {
          tmpCol.lerp(colSulfur, smoothstep(54, 24, localR) * 0.24 * fine);
        }

        if (ring.zone === 'outer') {
          const upperMix = smoothstep(0.55, 1.0, ring.t);
          tmpCol.lerp(colScoria, upperMix * 0.35);
          tmpCol.lerp(colRimAsh, upperMix * fine * 0.25);
        } else if (ring.zone === 'rim') {
          tmpCol.lerp(colRimAsh, 0.22 + fine * 0.25);
          tmpCol.lerp(colSulfur, 0.2 + fine * 0.18);
          if (rIdx === 7) tmpCol.lerp(colCalderaThroat, 0.45);
        } else {
          tmpCol.copy(colCalderaThroat).lerp(colInnerHeat, smoothstep(0.32, 1.0, ring.t) * 0.85);
        }

        vColors[vi * 3] = tmpCol.r;
        vColors[vi * 3 + 1] = tmpCol.g;
        vColors[vi * 3 + 2] = tmpCol.b;
      }
    }

    for (let rIdx = 0; rIdx < ringCount - 1; rIdx++) {
      for (let sIdx = 0; sIdx < volcanoRadialSegs; sIdx++) {
        const a = rIdx * stride + sIdx;
        const b = (rIdx + 1) * stride + sIdx;
        const c = (rIdx + 1) * stride + sIdx + 1;
        const d = rIdx * stride + sIdx + 1;
        indices.push(a, b, d);
        indices.push(d, b, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const calderaRimGeo = buildSeamlessCalderaGeometry();
  disposables.push(calderaRimGeo);

  // Reuse terrainMat directly so volcanic ash dusting, rain damping, and lighting match the mountain flank 100% seamlessly
  const calderaRimMesh = new THREE.Mesh(calderaRimGeo, terrainMat);
  volcanoSummitGroup.add(calderaRimMesh);

  // Subtle flank fumarole fissure origin (emits slender gas wisp directly from upper volcanic flank, no blocky stump)
  const sideVentWorldX = VOLCANO_X + 36;
  const sideVentWorldZ = VOLCANO_Z + 34;
  const sideVentWorldMouthY = terrainHeightAt(sideVentWorldX, sideVentWorldZ) + 1.5;

  // Recessed fractured incandescent lava vent floor seated DEEP INSIDE the caldera throat
  const lavaCrustGeo = new THREE.CircleGeometry(10.8, 26);
  lavaCrustGeo.rotateX(-Math.PI / 2);
  {
    const lPos = lavaCrustGeo.attributes.position as THREE.BufferAttribute;
    const lColors = new Float32Array(lPos.count * 3);
    const colCrust = new THREE.Color('#1c1412');
    const colMagmaHot = new THREE.Color('#e25117');
    const colMagmaCore = new THREE.Color('#ff9638');
    for (let i = 0; i < lPos.count; i++) {
      const lx = lPos.getX(i);
      const lz = lPos.getZ(i);
      const lr = Math.hypot(lx, lz);
      const ang = Math.atan2(lz, lx);
      const crack = Math.pow(0.5 + 0.5 * Math.sin(ang * 5 + lr * 0.45) * Math.cos(lr * 0.7 - ang * 3), 2);
      const centerHeat = 1 - smoothstep(1.5, 10.4, lr);
      const heat = Math.min(1, centerHeat * 0.78 + crack * 0.55);
      lPos.setY(i, (1 - heat) * 0.85 + Math.sin(lx * 0.6 + lz * 0.5) * 0.25);
      _color.copy(colCrust).lerp(colMagmaHot, smoothstep(0.2, 0.7, heat));
      if (heat > 0.7) _color.lerp(colMagmaCore, smoothstep(0.7, 1.0, heat));
      lColors[i * 3] = _color.r;
      lColors[i * 3 + 1] = _color.g;
      lColors[i * 3 + 2] = _color.b;
    }
    lavaCrustGeo.setAttribute('color', new THREE.BufferAttribute(lColors, 3));
    lavaCrustGeo.computeVertexNormals();
  }
  const lavaCrustMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(lavaCrustGeo, lavaCrustMat);

  const calderaLavaLocalY = calderaThroatFloorY + 1.2;
  const lavaCrustMesh = new THREE.Mesh(lavaCrustGeo, lavaCrustMat);
  lavaCrustMesh.position.set(0, calderaLavaLocalY, 0);
  volcanoSummitGroup.add(lavaCrustMesh);

  // Subtle recessed inner-throat warm haze strictly inside the caldera walls (illuminates rising ash plume from below)
  const throatHazeGeo = new THREE.CylinderGeometry(15.2, 8.2, 13.0, 22, 1, true);
  throatHazeGeo.translate(0, 6.5, 0);
  const throatHazeMat = new THREE.MeshBasicMaterial({
    color: '#d94e18',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  disposables.push(throatHazeGeo, throatHazeMat);
  const throatHazeMesh = new THREE.Mesh(throatHazeGeo, throatHazeMat);
  throatHazeMesh.position.set(0, calderaLavaLocalY - 0.4, 0);
  volcanoSummitGroup.add(throatHazeMesh);

  const calderaWorldMouthY = calderaRimBaseY - 4.5;

  // 5. PRIMORDIAL HADEAN OCEAN (centered around the full island so rising sea level wraps cleanly around every slope & pond)
  const oceanGeo = new THREE.PlaneGeometry(4600, 4600, isSoftwareGl ? 40 : 72, isSoftwareGl ? 40 : 72);
  oceanGeo.rotateX(-Math.PI / 2);
  disposables.push(oceanGeo);

  const oceanUniforms = { uTime: { value: 0 } };
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: '#223b38',
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.78,
    clearcoatRoughness: 0.15,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vOceanPos;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float w1 = sin(transformed.x * 0.032 + transformed.z * 0.019 + uTime * 0.88) * 0.24;
         float w2 = cos(transformed.z * 0.041 - transformed.x * 0.023 - uTime * 0.74) * 0.19;
         float w3 = sin((transformed.x * 0.072 - transformed.z * 0.058) + uTime * 1.45) * 0.08;
         float w4 = cos((transformed.x * 0.11 + transformed.z * 0.095) - uTime * 1.9) * 0.04;
         transformed.y += w1 + w2 + w3 + w4;
         vOceanPos = transformed;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vOceanPos;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float swA = sin(vOceanPos.x * 0.028 + vOceanPos.z * 0.017 + uTime * 0.85) * 0.25;
         float swB = cos(vOceanPos.z * 0.039 - vOceanPos.x * 0.021 - uTime * 0.72) * 0.20;
         float swC = sin(vOceanPos.x * 0.078 - vOceanPos.z * 0.064 + uTime * 1.35) * 0.12;
         float swD = cos(vOceanPos.x * 0.14 + vOceanPos.z * 0.19 - uTime * 1.95) * 0.07;
         float swellCrest = smoothstep(0.18, 0.48, swA + swB + swC + swD);
         float fineWave = 0.5 + 0.5 * sin(vOceanPos.x * 0.23 + vOceanPos.z * 0.37 + swA * 6.0 + uTime * 2.1);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.31, 0.49, 0.48), swellCrest * 0.30 + fineWave * 0.06);`,
      );
  };
  disposables.push(oceanMat);

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, OCEAN_Y, 0);
  group.add(oceanMesh);

  // 6. THREE SPECIALIZED HYDROTHERMAL POND WATER SURFACES
  const pondWaterUniforms = { uTime: { value: 0 } };
  const pondWaterMeshes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; basin: PondBasinDef }> = [];

  for (const basin of POND_BASINS) {
    const geo = new THREE.CircleGeometry(basin.radius + 1.85, 56);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshPhysicalMaterial({
      color: basin.waterColor,
      roughness: 0.1,
      metalness: 0.05,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = pondWaterUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float rad = length(transformed.xz);
           transformed.y += sin(rad * 2.6 - uTime * 1.9) * 0.014 + cos(transformed.x * 1.9 + uTime * 1.3) * 0.01;`,
        );
    };
    disposables.push(geo, mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(basin.x, basin.benchY - 0.2, basin.z);
    mesh.renderOrder = 2;
    group.add(mesh);
    pondWaterMeshes.push({ mesh, mat, basin });
  }

  // 6B. SURROUNDING SATELLITE GEOTHERMAL POND WATER SURFACES (regional hydrothermal province)
  const satWaterMeshes: Array<{ mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; sat: SatellitePondDef }> = [];
  for (const sat of SATELLITE_PONDS) {
    // Organic scalloped water disc conforming closely inside each satellite pond's carved sinter rim
    const geo = new THREE.CircleGeometry(1, 32);
    geo.rotateX(-Math.PI / 2);
    const wPos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wPos.count; i++) {
      const lx = wPos.getX(i);
      const lz = wPos.getZ(i);
      const r = Math.hypot(lx, lz);
      if (r > 0.001) {
        const edgeR = basinEdgeRadius(lx, lz, sat) + 0.55;
        wPos.setXYZ(i, (lx / r) * edgeR * r, 0, (lz / r) * edgeR * r);
      }
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshPhysicalMaterial({
      color: sat.waterColor,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    disposables.push(geo, mat);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(sat.x, sat.benchY - 0.2, sat.z);
    mesh.renderOrder = 2;
    group.add(mesh);
    satWaterMeshes.push({ mesh, mat, sat });
  }

  // 7. DOWNHILL OVERFLOW STREAMS LINKING POND A -> POND B -> POND C -> PRIMORDIAL SEA
  const makeTerrainCurve = (pts2d: Array<[number, number]>): THREE.CatmullRomCurve3 =>
    new THREE.CatmullRomCurve3(
      pts2d.map(([x, z]) => new THREE.Vector3(x, terrainHeightAt(x, z) + 0.09, z)),
    );

  const streamCurves: THREE.CatmullRomCurve3[] = [
    // Upper Sulfur-Phosphate Terrace -> Central Amphiphile Basin
    makeTerrainCurve([
      [10.2, -7.8],
      [7.8, -5.9],
      [5.4, -4.1],
      [3.2, -2.4],
    ]),
    // Central Amphiphile Basin -> Lower Clay-Peptide Pool
    makeTerrainCurve([
      [-3.8, 3.6],
      [-6.0, 5.5],
      [-7.8, 7.2],
      [-9.4, 8.8],
    ]),
    // Lower Clay-Peptide Pool -> Primordial Sea Coastal Cove
    makeTerrainCurve([
      [-13.6, 13.8],
      [-16.4, 23.0],
      [-19.2, 36.5],
      [-22.2, 52.0],
      [-25.4, 67.5],
      [-27.8, 80.0],
    ]),
  ];

  const streamUniforms = { uTime: { value: 0 }, uFlow: { value: 0 } };
  const streamMat = new THREE.MeshPhysicalMaterial({
    color: '#6ca09d',
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  streamMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = streamUniforms.uTime;
    shader.uniforms.uFlow = streamUniforms.uFlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vStreamUv;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vStreamUv = uv;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vStreamUv;\nuniform float uTime;\nuniform float uFlow;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float edgeFade = sin(vStreamUv.x * 3.14159);
         float flowStreak = 0.5 + 0.5 * sin(vStreamUv.y * 12.0 - uTime * 6.5 + sin(vStreamUv.x * 9.0) * 1.4);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.92, 0.90), flowStreak * 0.38 * uFlow);
         diffuseColor.a *= pow(max(0.0, edgeFade), 0.7);`,
      );
  };
  disposables.push(streamMat);

  const streamMeshes = streamCurves.map((curve, idx) => {
    const segs = idx === 2 ? 42 : 20;
    const hwStart = idx === 2 ? 0.85 : 0.72;
    const hwEnd = idx === 2 ? 1.85 : 0.92;
    const geo = buildStreamRibbonGeometry(curve, segs, hwStart, hwEnd);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, streamMat);
    m.renderOrder = 3;
    m.visible = false;
    group.add(m);
    return m;
  });

  // 8. MIGRATING BUBBLE CLUSTERS & COASTAL MARINE CELL COLONIES
  const migrantCount = 54;
  const migrantGeo = new THREE.IcosahedronGeometry(0.16, 1);
  const migrantMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(migrantGeo, migrantMat);

  const migrantInst = new THREE.InstancedMesh(migrantGeo, migrantMat, migrantCount);
  migrantInst.frustumCulled = false;
  migrantInst.renderOrder = 6;
  const migrantSeeds = Array.from({ length: migrantCount }, (_, i) => ({
    streamIdx: i < 16 ? 0 : i < 34 ? 1 : 2,
    offset: rng.range(0, 1),
    speed: rng.range(0.16, 0.32),
    lateral: rng.range(-0.42, 0.42),
    scale: i >= 34 ? rng.range(1.15, 2.2) : rng.range(0.75, 1.4),
  }));
  group.add(migrantInst);

  // Coastal marine cell bloom colonies shimmering in the primordial sea cove once marine cells develop
  const marineBloomCount = 26;
  const marineBloomGeo = new THREE.IcosahedronGeometry(0.42, 1);
  const marineBloomMat = new THREE.MeshPhysicalMaterial({
    color: '#6ec4a6',
    emissive: '#224a3f',
    emissiveIntensity: 0.55,
    roughness: 0.2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(marineBloomGeo, marineBloomMat);

  const marineBloomInst = new THREE.InstancedMesh(marineBloomGeo, marineBloomMat, marineBloomCount);
  marineBloomInst.frustumCulled = false;
  marineBloomInst.renderOrder = 5;
  const marineBloomSeeds = Array.from({ length: marineBloomCount }, () => ({
    x: -25.5 + rng.range(-12, 12),
    z: 74.0 + rng.range(-9, 14),
    phase: rng.range(0, Math.PI * 2),
    scale: rng.range(0.75, 1.65),
  }));
  group.add(marineBloomInst);

  // 9. BILLBOARDING HYDROTHERMAL STEAM & VOLCANIC ERUPTION PLUME
  const steamGeo = new THREE.PlaneGeometry(1, 1);
  const steamMat = new THREE.MeshBasicMaterial({
    map: textures.steamSprite,
    color: '#dcd3c5',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(steamGeo, steamMat);

  const pondSteamCount = 50;
  const satelliteSteamCount = 24;
  const volcanoPlumeCount = 34;
  const totalSteam = pondSteamCount + satelliteSteamCount + volcanoPlumeCount;
  const steamInst = new THREE.InstancedMesh(steamGeo, steamMat, totalSteam);
  steamInst.frustumCulled = false;
  steamInst.renderOrder = 4;

  const steamingSatellites = SATELLITE_PONDS.filter((s) => s.hasSteam);

  const steamSeeds = Array.from({ length: totalSteam }, (_, i) => {
    const isVolcano = i >= pondSteamCount + satelliteSteamCount;
    if (isVolcano) {
      const isSideVent = i >= pondSteamCount + satelliteSteamCount + 26;
      if (isSideVent) {
        return {
          isVolcano: true,
          originX: sideVentWorldX + rng.range(-2.5, 2.5),
          originY: sideVentWorldMouthY,
          originZ: sideVentWorldZ + rng.range(-2.5, 2.5),
          phase: rng.range(0, 1),
          speed: rng.range(0.08, 0.14),
          baseSize: rng.range(10, 20),
          driftX: rng.range(12, 24),
          rise: rng.range(30, 58),
        };
      }
      return {
        isVolcano: true,
        originX: VOLCANO_X + rng.range(-7.5, 7.5),
        originY: calderaWorldMouthY,
        originZ: VOLCANO_Z + rng.range(-7.5, 7.5),
        phase: rng.range(0, 1),
        speed: rng.range(0.05, 0.095),
        baseSize: rng.range(24, 48),
        driftX: rng.range(24, 50),
        rise: rng.range(68, 122),
      };
    }
    if (i >= pondSteamCount) {
      const sat = steamingSatellites[(i - pondSteamCount) % steamingSatellites.length];
      const ang = rng.range(0, Math.PI * 2);
      const rad = rng.range(0.3, sat.radius * 0.65);
      return {
        isVolcano: false,
        originX: sat.x + Math.cos(ang) * rad,
        originY: sat.benchY + 0.1,
        originZ: sat.z + Math.sin(ang) * rad,
        phase: rng.range(0, 1),
        speed: rng.range(0.11, 0.2),
        baseSize: rng.range(2.6, 5.2),
        driftX: rng.range(2.0, 4.8),
        rise: rng.range(4.2, 8.8),
      };
    }
    const useVent = i < 16 && fumaroleVents.length > 0;
    const vent = useVent ? fumaroleVents[i % fumaroleVents.length] : null;
    const basin = POND_BASINS[i % POND_BASINS.length];
    const ang = rng.range(0, Math.PI * 2);
    const rad = rng.range(0.4, basin.radius * 0.78);
    return {
      isVolcano: false,
      originX: vent ? vent.x : basin.x + Math.cos(ang) * rad,
      originY: vent ? vent.y : basin.benchY - 0.1,
      originZ: vent ? vent.z : basin.z + Math.sin(ang) * rad,
      phase: rng.range(0, 1),
      speed: rng.range(0.14, 0.26),
      baseSize: vent ? rng.range(1.4, 2.8) : rng.range(2.0, 3.8),
      driftX: rng.range(1.4, 3.6),
      rise: vent ? rng.range(3.6, 6.4) : rng.range(2.4, 5.0),
    };
  });
  group.add(steamInst);

  // 10A. CAMERA-ANCHORED LOCAL RAINFALL STREAKS (envelops viewer anywhere across ponds, coast & flanks)
  const rainCount = 820;
  const rainGeo = new THREE.CylinderGeometry(0.015, 0.024, 2.55, 4);
  const rainMat = new THREE.MeshBasicMaterial({
    color: '#d8e8ee',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(rainGeo, rainMat);

  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  rainInst.frustumCulled = false;
  rainInst.renderOrder = 6;
  const rainSeeds = Array.from({ length: rainCount }, () => ({
    nx: rng.range(-1, 1), // normalized -1..1 offset around dynamic camera/focus anchor
    nz: rng.range(-1, 1),
    offset: rng.range(0, 1),
    speed: rng.range(1.15, 1.85),
    lenScale: rng.range(0.85, 1.4),
  }));
  group.add(rainInst);

  // 10B. ISLAND-WIDE ATMOSPHERIC RAIN CURTAINS (sweeps over volcano, all 19 satellite ponds & primordial ocean in km view)
  const farRainCount = 480;
  const farRainGeo = new THREE.CylinderGeometry(0.042, 0.075, 19.5, 4);
  const farRainMat = new THREE.MeshBasicMaterial({
    color: '#c7dbe2',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(farRainGeo, farRainMat);

  const farRainInst = new THREE.InstancedMesh(farRainGeo, farRainMat, farRainCount);
  farRainInst.frustumCulled = false;
  farRainInst.renderOrder = 5;
  const farRainSeeds = Array.from({ length: farRainCount }, () => ({
    x: rng.range(-290, 290),
    z: rng.range(-280, 240),
    offset: rng.range(0, 1),
    speed: rng.range(0.32, 0.58),
    scaleY: rng.range(0.85, 1.5),
    scaleXZ: rng.range(0.75, 1.25),
  }));
  group.add(farRainInst);

  // 11. WATER-CONTACT IMPACT RIPPLE RINGS & CROWN SPLASH DROPLETS ACROSS ALL 3 PONDS + FLOODED COAST
  const rippleCount = 96;
  const rippleGeo = new THREE.RingGeometry(0.14, 0.23, 24);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#d9e6e4',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(rippleGeo, rippleMat);

  const rippleInst = new THREE.InstancedMesh(rippleGeo, rippleMat, rippleCount);
  rippleInst.frustumCulled = false;
  rippleInst.renderOrder = 5;

  const splashGeo = new THREE.SphereGeometry(0.046, 6, 5);
  const splashMat = new THREE.MeshBasicMaterial({
    color: '#e5f0ee',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(splashGeo, splashMat);

  const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, rippleCount);
  splashInst.frustumCulled = false;
  splashInst.renderOrder = 6;

  const rippleSeeds = Array.from({ length: rippleCount }, (_, i) => {
    const basinIdx = i < 72 ? i % POND_BASINS.length : -1;
    if (basinIdx >= 0) {
      const basin = POND_BASINS[basinIdx];
      const ang = rng.range(0, Math.PI * 2);
      const rad = Math.sqrt(rng.range(0.02, 1)) * (basin.radius - 0.6);
      const x = basin.x + Math.cos(ang) * rad;
      const z = basin.z + Math.sin(ang) * rad;
      return {
        basinIdx,
        x,
        z,
        groundY: terrainHeightAt(x, z),
        phase: rng.range(0, 1),
        speed: rng.range(0.72, 1.28),
        maxScale: rng.range(1.25, 2.35),
      };
    }
    // Additional raindrop ripples over flooded coastal water & surrounding satellite basins
    const x = rng.range(-36, 36);
    const z = rng.range(-24, 52);
    return {
      basinIdx: -1,
      x,
      z,
      groundY: terrainHeightAt(x, z),
      phase: rng.range(0, 1),
      speed: rng.range(0.68, 1.18),
      maxScale: rng.range(1.5, 2.8),
    };
  });
  group.add(rippleInst);
  group.add(splashInst);

  // 12. VOLCANIC ASH FALLOUT & INCANDESCENT EMBERS
  const ashCount = 220;
  const ashGeo = new THREE.DodecahedronGeometry(0.065, 0);
  const ashMat = new THREE.MeshBasicMaterial({
    color: '#2e2926',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(ashGeo, ashMat);

  const ashInst = new THREE.InstancedMesh(ashGeo, ashMat, ashCount);
  ashInst.frustumCulled = false;
  ashInst.renderOrder = 6;
  const ashSeeds = Array.from({ length: ashCount }, (_, i) => {
    const nearPond = i < Math.floor(ashCount * 0.55);
    const span = nearPond ? 22.0 : 120;
    return {
      x: rng.range(-span, span),
      z: nearPond ? rng.range(-span, span) : rng.range(-210, 35),
      offset: rng.range(0, 1),
      speed: rng.range(0.16, 0.34),
      drift: rng.range(0.8, 2.2),
      scale: nearPond ? rng.range(0.85, 1.75) : rng.range(5.5, 11.5),
      nearPond,
    };
  });
  group.add(ashInst);

  const emberCount = 54;
  const emberGeo = new THREE.OctahedronGeometry(0.18, 0);
  const emberMat = new THREE.MeshBasicMaterial({
    color: '#ff8a36',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  disposables.push(emberGeo, emberMat);

  const emberInst = new THREE.InstancedMesh(emberGeo, emberMat, emberCount);
  emberInst.frustumCulled = false;
  emberInst.renderOrder = 7;
  const emberSeeds = Array.from({ length: emberCount }, (_, i) => {
    const atCaldera = i < 36;
    return {
      atCaldera,
      x: atCaldera ? VOLCANO_X + rng.range(-9.5, 9.5) : rng.range(-16, 16),
      z: atCaldera ? VOLCANO_Z + rng.range(-9.5, 9.5) : rng.range(-16, 16),
      offset: rng.range(0, 1),
      speed: atCaldera ? rng.range(0.28, 0.62) : rng.range(0.22, 0.45),
      rise: atCaldera ? rng.range(22, 56) : rng.range(3.5, 9.5),
      scale: atCaldera ? rng.range(4.5, 8.8) : rng.range(0.32, 0.68),
    };
  });
  group.add(emberInst);

  const steamColorCalm = new THREE.Color('#d2ccc0');
  const steamColorAsh = new THREE.Color('#473b35');
  const colMigrantLipid = new THREE.Color('#9cd1c8');
  const colMigrantAmber = new THREE.Color('#e3b266');
  const colMigrantMarine = new THREE.Color('#69c9a6');

  const pondWaterYs = [1.5, 0.0, -1.6];
  let visualOceanY = OCEAN_Y;
  let oceanInitialized = false;

  const update = (
    state: SimulationState,
    elapsed: number,
    landscapeWeight: number,
    pondWeight: number,
    cameraQuaternion: THREE.Quaternion,
    cameraPosition?: THREE.Vector3,
    lookTarget?: THREE.Vector3,
    dt = 0.016,
  ) => {
    const macroVis = Math.max(landscapeWeight, pondWeight);
    group.visible = macroVis > 0.01;
    if (!group.visible) return;

    const { env, metrics } = state;

    // Smoothly animate rising/falling primordial sea level so the user clearly sees water level rising across slopes & ponds
    const targetOceanY = OCEAN_Y + env.seaLevelOffsetM;
    if (!oceanInitialized) {
      visualOceanY = targetOceanY;
      oceanInitialized = true;
    } else {
      const seaDamp = isSoftwareGl ? 10.5 : 4.2;
      visualOceanY = THREE.MathUtils.damp(visualOceanY, targetOceanY, seaDamp, dt);
    }
    const currentOceanY = visualOceanY;
    oceanMesh.position.y = currentOceanY;

    oceanUniforms.uTime.value = elapsed;
    pondWaterUniforms.uTime.value = elapsed;
    streamUniforms.uTime.value = elapsed;
    streamUniforms.uFlow.value = env.overflowFlow;

    // Update all 3 specialized hero pond water surfaces cleanly inside their carved basins;
    // fade out cleanly as rising primordial ocean overtakes them so there is zero z-fighting.
    for (let i = 0; i < pondWaterMeshes.length; i++) {
      const { mesh, mat, basin } = pondWaterMeshes[i];
      const waterY = basin.benchY - basin.depth * 0.86 + env.waterLevel * (basin.depth * 0.76);
      pondWaterYs[i] = waterY;
      mesh.position.y = waterY;
      const aboveSeaFade = THREE.MathUtils.clamp((waterY - (currentOceanY - 0.08)) / 0.52, 0, 1);
      mesh.visible = env.waterLevel > 0.04 && aboveSeaFade > 0.02;
      mat.opacity = (0.38 + 0.48 * env.waterLevel) * macroVis * aboveSeaFade;
    }

    // Update all 19 surrounding satellite geothermal pond water surfaces synchronously with water level & rising sea
    for (let i = 0; i < satWaterMeshes.length; i++) {
      const { mesh, mat, sat } = satWaterMeshes[i];
      const waterY = sat.benchY - sat.depth * 0.84 + env.waterLevel * (sat.depth * 0.74);
      mesh.position.y = waterY;
      const aboveSeaFade = THREE.MathUtils.clamp((waterY - (currentOceanY - 0.08)) / 0.55, 0, 1);
      mesh.visible = env.waterLevel > 0.06 && aboveSeaFade > 0.02;
      mat.opacity = (0.38 + 0.46 * env.waterLevel) * macroVis * aboveSeaFade;
    }

    // Sync wet shoreline contact, rising sea level foam line, & ash dusting shader uniforms
    terrainContactUniforms.uPondWaterY.value.set(pondWaterYs[0], pondWaterYs[1], pondWaterYs[2]);
    terrainContactUniforms.uWaterLevel.value = env.waterLevel;
    terrainContactUniforms.uRainfall.value = env.rainfall;
    terrainContactUniforms.uAshFallout.value = env.ashFallout;
    terrainContactUniforms.uOverflowFlow.value = env.overflowFlow;
    terrainContactUniforms.uOceanY.value = currentOceanY;
    terrainContactUniforms.uTime.value = elapsed;

    // Update downhill overflow streams (visible during Migration phase & heavy rain overflow when not flooded by sea)
    const streamsNotFlooded = currentOceanY < 1.2;
    const showStreams = env.overflowFlow > 0.08 && macroVis > 0.05 && streamsNotFlooded;
    streamMat.opacity = showStreams ? Math.min(0.84, (0.25 + env.overflowFlow * 0.62) * macroVis) : 0;
    for (let i = 0; i < streamMeshes.length; i++) {
      streamMeshes[i].visible = showStreams;
    }

    // Update visible migrating bubble clusters sweeping down the overflow channels
    const showMigrants = showStreams && metrics.protocellCount > 0;
    migrantInst.visible = showMigrants;
    if (showMigrants) {
      migrantMat.opacity = Math.min(0.88, (0.35 + env.overflowFlow * 0.55) * macroVis);
      for (let i = 0; i < migrantCount; i++) {
        const ms = migrantSeeds[i];
        const curve = streamCurves[ms.streamIdx];
        const t = (ms.offset + elapsed * ms.speed * (0.65 + env.overflowFlow * 0.7)) % 1;
        curve.getPoint(t, _ptA);
        curve.getTangent(t, _tangent).normalize();
        _right.crossVectors(_tangent, _up).normalize();
        const bob = Math.sin(elapsed * 3.2 + i) * 0.05;
        _ptB.copy(_ptA).addScaledVector(_right, ms.lateral);
        _dummy.position.set(_ptB.x, Math.max(_ptB.y + 0.12, terrainHeightAt(_ptB.x, _ptB.z) + 0.16) + bob, _ptB.z);
        _dummy.rotation.set(elapsed * 0.7 + i, elapsed * 0.5, i);
        const fade = Math.sin(t * Math.PI);
        _dummy.scale.setScalar(Math.max(0.01, ms.scale * fade));
        _dummy.updateMatrix();
        migrantInst.setMatrixAt(i, _dummy.matrix);

        if (ms.streamIdx === 2 && metrics.marineCellCount > 0) {
          _color.copy(colMigrantMarine);
        } else if (ms.streamIdx === 0) {
          _color.copy(colMigrantAmber);
        } else {
          _color.copy(colMigrantLipid).lerp(colMigrantAmber, t * 0.6);
        }
        migrantInst.setColorAt(i, _color);
      }
      migrantInst.instanceMatrix.needsUpdate = true;
      if (migrantInst.instanceColor) migrantInst.instanceColor.needsUpdate = true;
    }

    // Coastal marine cell colonies in the primordial sea cove once early marine cells survive salt shock
    const showMarineBloom = metrics.marineCellCount > 0 && macroVis > 0.05;
    marineBloomInst.visible = showMarineBloom;
    if (showMarineBloom) {
      marineBloomMat.opacity = Math.min(0.82, (0.28 + Math.min(1, metrics.marineCellCount / 8) * 0.52) * macroVis);
      const activeColonies = Math.min(marineBloomCount, 6 + metrics.marineCellCount * 3);
      for (let i = 0; i < marineBloomCount; i++) {
        if (i >= activeColonies) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          marineBloomInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const mb = marineBloomSeeds[i];
        const waveY = Math.sin(mb.x * 0.045 + elapsed * 0.9) * 0.25 + Math.cos(mb.z * 0.038 - elapsed * 0.7) * 0.2;
        const pulse = 0.88 + 0.18 * Math.sin(elapsed * 1.4 + mb.phase);
        _dummy.position.set(mb.x + Math.sin(elapsed * 0.25 + mb.phase) * 0.8, currentOceanY + 0.18 + waveY, mb.z);
        _dummy.rotation.set(0, elapsed * 0.2 + mb.phase, 0);
        _dummy.scale.set(mb.scale * pulse, mb.scale * 0.48, mb.scale * pulse);
        _dummy.updateMatrix();
        marineBloomInst.setMatrixAt(i, _dummy.matrix);
      }
      marineBloomInst.instanceMatrix.needsUpdate = true;
    }

    terrainMat.roughness = 0.56 + (1 - env.waterLevel) * 0.3;
    const magmaPulse = Math.sin(elapsed * 2.4) * 0.08 + Math.cos(elapsed * 4.1) * 0.04;
    const volcanicGlow = THREE.MathUtils.clamp(0.32 + env.volcanicActivity * 0.68 + magmaPulse, 0.15, 1.0);
    lavaCrustMat.opacity = volcanicGlow * macroVis;
    throatHazeMat.opacity = THREE.MathUtils.clamp(
      (0.06 + env.volcanicActivity * 0.32 + magmaPulse * 0.5) * macroVis,
      0,
      0.42,
    );
    throatHazeMesh.scale.set(1, 0.72 + env.volcanicActivity * 0.52, 1);

    // Camera-facing billboarding steam wisps & volcanic CO2/ash plume
    const pondSteamIntensity = 0.48 + env.evaporation * 0.68 + env.volcanicActivity * 0.52;
    steamMat.color.copy(steamColorCalm).lerp(steamColorAsh, env.ashFallout * 0.82);
    steamMat.opacity = (0.42 + env.ashFallout * 0.36) * macroVis;

    for (let i = 0; i < totalSteam; i++) {
      const s = steamSeeds[i];
      const life = (s.phase + elapsed * s.speed) % 1;
      const fade = Math.sin(life * Math.PI);
      const scaleFactor = s.isVolcano
        ? s.baseSize * (0.65 + life * 1.85) * (0.85 + env.volcanicActivity * 1.25) * fade
        : s.baseSize * (0.4 + life * 1.15) * pondSteamIntensity * fade;

      _dummy.position.set(
        s.originX + life * s.driftX + Math.sin(elapsed * 0.5 + i) * (s.isVolcano ? 3.5 : 0.3),
        s.originY + life * s.rise,
        s.originZ + Math.cos(elapsed * 0.4 + i) * (s.isVolcano ? 2.5 : 0.25),
      );
      _dummy.quaternion.copy(cameraQuaternion);
      _dummy.scale.setScalar(Math.max(0.001, scaleFactor));
      _dummy.updateMatrix();
      steamInst.setMatrixAt(i, _dummy.matrix);
    }
    steamInst.instanceMatrix.needsUpdate = true;

    // 10A. Camera-anchored enveloping rainfall streaks (always visible across the entire viewport at Pond & Island scales)
    const rainVis = env.rainfall > 0.04 && macroVis > 0.08;
    rainInst.visible = rainVis;
    farRainInst.visible = rainVis && landscapeWeight > 0.08;
    if (rainVis) {
      const camX = cameraPosition ? cameraPosition.x : 0;
      const camY = cameraPosition ? cameraPosition.y : 12;
      const camZ = cameraPosition ? cameraPosition.z : 18;
      const tgtX = lookTarget ? lookTarget.x : 0;
      const tgtY = lookTarget ? lookTarget.y : 0;
      const tgtZ = lookTarget ? lookTarget.z : 0;
      const camDist = Math.hypot(camX - tgtX, camY - tgtY, camZ - tgtZ);

      // Anchor between look target and camera so rain fills foreground, mid-ground, and background evenly across the viewport
      const anchorX = THREE.MathUtils.lerp(tgtX, camX, 0.34);
      const anchorZ = THREE.MathUtils.lerp(tgtZ, camZ, 0.34);
      const localSpan = THREE.MathUtils.clamp(camDist * 1.45, 28, 235);
      const fallHeight = THREE.MathUtils.clamp(camDist * 0.92, 20, 165);
      // Keep pond-scale rain falling directly above the pond elevation (never underground at OCEAN_Y = -18m!)
      const pondFloorY = Math.max(tgtY, currentOceanY) - 2.5;
      const islandFloorY = currentOceanY - 5.0;
      const baseFloorY = THREE.MathUtils.lerp(pondFloorY, islandFloorY, landscapeWeight);
      // Sleek, crisp thickness at pond scale without inflating into thick white bars at km scale
      const streakThickness = THREE.MathUtils.clamp(1.25 + (camDist - 18) * 0.0055, 1.2, 2.55);
      const streakLenBase = THREE.MathUtils.clamp(1.05 + (camDist - 18) * 0.011, 1.0, 4.1);
      const nearLensCutoff = THREE.MathUtils.clamp(camDist * 0.11, 2.6, 26.0);

      rainMat.opacity = Math.min(0.60, (0.28 + env.rainfall * 0.38) * macroVis);
      const activeDrops = Math.max(220, Math.round(rainCount * Math.min(1, 0.48 + env.rainfall * 0.58)));
      for (let i = 0; i < rainCount; i++) {
        if (i >= activeDrops) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          rainInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const r = rainSeeds[i];
        const fall = 1 - ((r.offset + elapsed * r.speed) % 1);
        const yPos = baseFloorY + fall * fallHeight;
        const windSlant = (1 - fall) * fallHeight * 0.16;
        const rx = anchorX + r.nx * localSpan - windSlant;
        const rz = anchorZ + r.nz * localSpan;

        // Avoid huge out-of-scale streaks passing directly in front of the camera lens
        const distToCam = Math.hypot(rx - camX, yPos - camY, rz - camZ);
        if (distToCam < nearLensCutoff) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          rainInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        _dummy.position.set(rx, yPos, rz);
        _dummy.rotation.set(0, 0, -0.17);
        _dummy.scale.set(
          streakThickness,
          streakLenBase * r.lenScale * (0.85 + env.rainfall * 0.45),
          streakThickness,
        );
        _dummy.updateMatrix();
        rainInst.setMatrixAt(i, _dummy.matrix);
      }
      rainInst.instanceMatrix.needsUpdate = true;

      // 10B. Island-wide rain curtains sweeping over the volcano, satellite ponds, and primordial ocean
      if (farRainInst.visible) {
        farRainMat.opacity = Math.min(0.42, (0.18 + env.rainfall * 0.28) * landscapeWeight);
        const activeFar = Math.max(140, Math.round(farRainCount * Math.min(1, 0.45 + env.rainfall * 0.62)));
        const farNearCutoff = Math.max(32, camDist * 0.16);
        for (let i = 0; i < farRainCount; i++) {
          if (i >= activeFar) {
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            farRainInst.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          const fr = farRainSeeds[i];
          const fall = 1 - ((fr.offset + elapsed * fr.speed) % 1);
          const yPos = currentOceanY - 8.0 + fall * 178.0;
          const fx = fr.x - (1 - fall) * 28.0;
          const fz = fr.z;

          if (Math.hypot(fx - camX, yPos - camY, fz - camZ) < farNearCutoff) {
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            farRainInst.setMatrixAt(i, _dummy.matrix);
            continue;
          }

          _dummy.position.set(fx, yPos, fz);
          _dummy.rotation.set(0, 0, -0.17);
          _dummy.scale.set(fr.scaleXZ, fr.scaleY * (0.85 + env.rainfall * 0.45), fr.scaleXZ);
          _dummy.updateMatrix();
          farRainInst.setMatrixAt(i, _dummy.matrix);
        }
        farRainInst.instanceMatrix.needsUpdate = true;
      }
    }

    // Raindrop-water contact ripples & crown splash droplets across all 3 ponds and flooded ocean surface
    const showRipples = env.rainfall > 0.04 && (env.waterLevel > 0.08 || currentOceanY > -10) && pondWeight > 0.08;
    rippleInst.visible = showRipples;
    splashInst.visible = showRipples;
    if (showRipples) {
      rippleMat.opacity = Math.min(0.72, (0.3 + env.rainfall * 0.45) * pondWeight);
      splashMat.opacity = Math.min(0.82, (0.38 + env.rainfall * 0.48) * pondWeight);
      const activeRipples = Math.max(24, Math.round(rippleCount * Math.min(1, 0.40 + env.rainfall * 0.65)));

      for (let i = 0; i < rippleCount; i++) {
        const rp = rippleSeeds[i];
        const wY =
          rp.basinIdx >= 0
            ? Math.max(pondWaterYs[rp.basinIdx], currentOceanY)
            : currentOceanY;
        const submerged = rp.groundY < wY - 0.05;
        if (i >= activeRipples || !submerged) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          rippleInst.setMatrixAt(i, _dummy.matrix);
          splashInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }

        const life = (rp.phase + elapsed * rp.speed) % 1;
        const radiusScale = 0.22 + life * rp.maxScale;
        const fadeOut = life > 0.75 ? (1 - life) / 0.25 : 1;
        _dummy.position.set(rp.x, wY + 0.03, rp.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(radiusScale * fadeOut, 1, radiusScale * fadeOut);
        _dummy.updateMatrix();
        rippleInst.setMatrixAt(i, _dummy.matrix);

        if (life < 0.35) {
          const st = life / 0.35;
          const arcY = Math.sin(st * Math.PI) * 0.36;
          const popScale = Math.sin(st * Math.PI) * 1.15;
          _dummy.position.set(rp.x, wY + 0.04 + arcY, rp.z);
          _dummy.scale.setScalar(popScale);
        } else {
          _dummy.scale.set(0, 0, 0);
        }
        _dummy.updateMatrix();
        splashInst.setMatrixAt(i, _dummy.matrix);
      }
      rippleInst.instanceMatrix.needsUpdate = true;
      splashInst.instanceMatrix.needsUpdate = true;
    }

    // Volcanic ash fallout
    const showAsh = env.ashFallout > 0.06 && macroVis > 0.08;
    ashInst.visible = showAsh;
    if (showAsh) {
      ashMat.opacity = Math.min(0.84, (0.25 + env.ashFallout * 0.62) * macroVis);
      const activeAsh = Math.max(40, Math.round(ashCount * Math.min(1, 0.25 + env.ashFallout * 0.85)));
      for (let i = 0; i < ashCount; i++) {
        if (i >= activeAsh) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          ashInst.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        const a = ashSeeds[i];
        const fall = 1 - ((a.offset + elapsed * a.speed) % 1);
        const maxH = a.nearPond ? 16.0 : 95.0;
        const yPos = fall * maxH - 1.0;
        const flutter = Math.sin(elapsed * 1.8 + i) * (a.nearPond ? 0.55 : 2.5);
        _dummy.position.set(
          a.x + (1 - fall) * a.drift * (a.nearPond ? 3.5 : 22) + flutter,
          yPos,
          a.z + (1 - fall) * (a.nearPond ? 2.8 : 18),
        );
        _dummy.rotation.set(elapsed * 0.9 + i, elapsed * 0.7, i);
        _dummy.scale.setScalar(a.scale);
        _dummy.updateMatrix();
        ashInst.setMatrixAt(i, _dummy.matrix);
      }
      ashInst.instanceMatrix.needsUpdate = true;
    }

    // Incandescent volcanic embers
    const showEmbers = env.volcanicActivity > 0.42 && macroVis > 0.08;
    emberInst.visible = showEmbers;
    if (showEmbers) {
      const emberStrength = THREE.MathUtils.clamp((env.volcanicActivity - 0.42) / 0.58, 0, 1);
      emberMat.opacity = Math.min(0.95, (0.35 + emberStrength * 0.65) * macroVis);
      for (let i = 0; i < emberCount; i++) {
        const e = emberSeeds[i];
        const life = (e.offset + elapsed * e.speed) % 1;
        const fade = Math.sin(life * Math.PI);
        const baseH = e.atCaldera ? calderaWorldMouthY - 1.5 : 0.4;
        const driftX = life * (e.atCaldera ? 18 : 3.2) + Math.sin(elapsed * 2.1 + i) * (e.atCaldera ? 3.2 : 0.45);
        const driftZ = life * (e.atCaldera ? 12 : 2.1);
        _dummy.position.set(e.x + driftX, baseH + life * e.rise, e.z + driftZ);
        _dummy.rotation.set(elapsed * 2 + i, elapsed * 1.7, i);
        _dummy.scale.setScalar(Math.max(0.001, e.scale * fade * (0.65 + emberStrength * 0.55)));
        _dummy.updateMatrix();
        emberInst.setMatrixAt(i, _dummy.matrix);
      }
      emberInst.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
