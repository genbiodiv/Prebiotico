import * as THREE from 'three';
import { createRng, fbm2D } from '../simulation/prng';
import type { EnvironmentalConditions, SimulationState } from '../simulation/types';
import type { ProceduralTextureSet } from './textures';

/**
 * Millimeter-scale Mineral Surfaces & Thin Water Films layer.
 * Represents a ~6 mm porous silica-sinter & basalt mineral cavity along the pond rim.
 * Shows capillary water menisci, retreating hydrogel patches, crystalline mineral grains,
 * and desiccated lamellar evaporite crusts.
 */

export interface MineralLayerHandle {
  group: THREE.Group;
  update: (state: SimulationState, elapsed: number, weight: number, isSketch?: boolean) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function mineralCavityHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Central porous micro-cavity surrounded by ridged silica sinter walls that taper gently into dark micro-fog beyond r=6.8
  const bowl = Math.min(1.55, Math.pow(r / 5.4, 2) * 1.42);
  const outerTaper = Math.max(0, (r - 6.8) * 0.28);
  const terracedNoise = fbm2D(x * 0.35, z * 0.35, 521, 4) * 0.72;
  const microPores = fbm2D(x * 1.35, z * 1.35, 811, 3) * 0.22;
  return bowl - outerTaper + terracedNoise + microPores - 0.85;
}

export function createMineralLayer(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): MineralLayerHandle {
  const group = new THREE.Group();
  group.name = 'MineralSurfaceLayer';

  const disposables: Array<{ dispose: () => void }> = [];
  const rng = createRng('sinter-mineral-cavity');

  // 1. POROUS SILICA SINTER & BASALT CAVITY SUBSTRATE
  const subGeo = new THREE.PlaneGeometry(26, 26, isSoftwareGl ? 64 : 96, isSoftwareGl ? 64 : 96);
  subGeo.rotateX(-Math.PI / 2);

  const pos = subGeo.attributes.position as THREE.BufferAttribute;
  const colArr = new Float32Array(pos.count * 3);
  const cSilica = new THREE.Color('#b6a58a');
  const cClay = new THREE.Color('#6f604e');
  const cBasalt = new THREE.Color('#302f32');
  const cIron = new THREE.Color('#845a3d');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = mineralCavityHeight(x, z);
    pos.setY(i, y);

    const n = fbm2D(x * 0.65, z * 0.65, 223, 3) * 0.5 + 0.5;
    _color.copy(cBasalt).lerp(cClay, n);
    if (y > -0.2) {
      _color.lerp(cSilica, Math.min(1, (y + 0.2) * 0.75));
    }
    if (n > 0.68) {
      _color.lerp(cIron, (n - 0.68) * 1.5);
    }

    colArr[i * 3] = _color.r;
    colArr[i * 3 + 1] = _color.g;
    colArr[i * 3 + 2] = _color.b;
  }
  subGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  subGeo.computeVertexNormals();
  disposables.push(subGeo);

  const mineralContactUniforms = {
    uMeniscusY: { value: 0.0 },
    uWaterLevel: { value: 0.8 },
    uRimBgColor: { value: new THREE.Color('#161b1e') },
  };

  const substrateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: textures.sinterColor,
    bumpMap: textures.sinterBump,
    bumpScale: 0.22,
    roughness: 0.72,
    metalness: 0.08,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  substrateMat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeniscusY = mineralContactUniforms.uMeniscusY;
    shader.uniforms.uWaterLevel = mineralContactUniforms.uWaterLevel;
    shader.uniforms.uRimBgColor = mineralContactUniforms.uRimBgColor;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLocalY;\nvarying float vRadialDist;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLocalY = transformed.y;\nvRadialDist = length(transformed.xz);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vLocalY;\nvarying float vRadialDist;\nuniform float uMeniscusY;\nuniform float uWaterLevel;\nuniform vec3 uRimBgColor;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float aboveM = vLocalY - uMeniscusY;
         float wetMineral = (1.0 - smoothstep(-0.04, 0.28, aboveM)) * smoothstep(0.02, 0.12, uWaterLevel);
         diffuseColor.rgb *= mix(1.0, 0.56, wetMineral);
         float meniscusRim = (1.0 - smoothstep(0.0, 0.06, abs(aboveM))) * smoothstep(0.05, 0.18, uWaterLevel);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.85, 0.83), meniscusRim * 0.55);
         // Softly blend perimeter into active backdrop so no plane outline or sharp horizon ever appears while zooming
         float rimFade = smoothstep(7.0, 12.2, vRadialDist);
         diffuseColor.rgb = mix(diffuseColor.rgb, uRimBgColor, rimFade);`,
      );
  };
  disposables.push(substrateMat);

  const substrateMesh = new THREE.Mesh(subGeo, substrateMat);
  group.add(substrateMesh);

  // 2. COMPOSITE QUARTZ/SILICA & IRON-SULFIDE MINERAL CRYSTALS (3-6 pointed prisms per cluster)
  const crystalGeo = new THREE.CylinderGeometry(0.018, 0.21, 1, 6);
  crystalGeo.translate(0, 0.5, 0);
  disposables.push(crystalGeo);

  const quartzMat = new THREE.MeshPhysicalMaterial({
    color: '#d4ccb9',
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.75,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  const pyriteMat = new THREE.MeshStandardMaterial({
    color: '#8f7d54',
    roughness: 0.32,
    metalness: 0.68,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(quartzMat, pyriteMat);

  const crystalClusters: Array<[number, number, number]> = [
    [-3.1, -2.4, 1.2],
    [3.4, -1.8, 1.05],
    [-2.5, 3.2, 0.95],
    [2.8, 2.9, 1.15],
    [0.2, -3.9, 1.3],
    [-4.3, 0.4, 1.1],
  ];

  for (let c = 0; c < crystalClusters.length; c++) {
    const [cx, cz, scale] = crystalClusters[c];
    const cluster = new THREE.Group();
    cluster.position.set(cx, mineralCavityHeight(cx, cz) - 0.08, cz);
    const parts = 5;
    for (let p = 0; p < parts; p++) {
      const mesh = new THREE.Mesh(crystalGeo, p % 3 === 0 ? pyriteMat : quartzMat);
      const ang = (p / parts) * Math.PI * 2 + rng.range(-0.3, 0.3);
      const tilt = p === 0 ? 0.08 : rng.range(0.22, 0.58);
      mesh.position.set(Math.cos(ang) * 0.25 * scale, 0, Math.sin(ang) * 0.25 * scale);
      mesh.rotation.set(Math.cos(ang) * tilt, rng.range(0, Math.PI), Math.sin(ang) * tilt);
      mesh.scale.set(
        rng.range(0.6, 1.15) * scale,
        rng.range(0.55, 1.35) * scale,
        rng.range(0.6, 1.15) * scale,
      );
      cluster.add(mesh);
    }
    group.add(cluster);
  }

  // 3. INSTANCED MINERAL MICRO-GRAINS & CLAY PLATELETS
  const grainGeo = new THREE.OctahedronGeometry(0.14, 0);
  const grainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.14,
    transparent: false,
    opacity: 1,
    depthWrite: true,
  });
  disposables.push(grainGeo, grainMat);

  const grainCount = 110;
  const grainInst = new THREE.InstancedMesh(grainGeo, grainMat, grainCount);
  for (let i = 0; i < grainCount; i++) {
    const gx = rng.range(-6.8, 6.8);
    const gz = rng.range(-6.8, 6.8);
    const gy = mineralCavityHeight(gx, gz);
    const s = rng.range(0.5, 1.6);
    _dummy.position.set(gx, gy + 0.04, gz);
    _dummy.rotation.set(rng.range(0, Math.PI), rng.range(0, Math.PI), rng.range(0, Math.PI));
    _dummy.scale.set(s, s * rng.range(0.35, 0.8), s);
    _dummy.updateMatrix();
    grainInst.setMatrixAt(i, _dummy.matrix);
    const v = rng.range(0.45, 0.78);
    _color.setRGB(v, v * 0.92, v * 0.8);
    grainInst.setColorAt(i, _color);
  }
  grainInst.instanceMatrix.needsUpdate = true;
  if (grainInst.instanceColor) grainInst.instanceColor.needsUpdate = true;
  grainInst.computeBoundingSphere();
  group.add(grainInst);

  // 4. THIN CAPILLARY WATER FILM (meniscus level rises/falls with hydrological phase)
  const filmGeo = new THREE.PlaneGeometry(16, 16, 40, 40);
  filmGeo.rotateX(-Math.PI / 2);
  disposables.push(filmGeo);

  const filmUniforms = { uTime: { value: 0 } };
  const filmMat = new THREE.MeshPhysicalMaterial({
    color: '#6b9490',
    roughness: 0.09,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });
  filmMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = filmUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vFilmRad;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         transformed.y += sin(transformed.x * 1.4 + uTime * 1.8) * 0.035 + cos(transformed.z * 1.6 - uTime * 1.4) * 0.03;
         vFilmRad = length(transformed.xz);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vFilmRad;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.a *= 1.0 - smoothstep(5.2, 7.6, vFilmRad);`,
      );
  };
  disposables.push(filmMat);

  const filmMesh = new THREE.Mesh(filmGeo, filmMat);
  filmMesh.renderOrder = 3;
  group.add(filmMesh);

  // 5. MILLIMETER-SCALE RAIN DROPLETS & CAPILLARY IMPACT RIPPLES ON THE WATER FILM
  const microDropCount = 26;
  const microDropGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const microDropMat = new THREE.MeshPhysicalMaterial({
    color: '#cce3e6',
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const microRippleGeo = new THREE.RingGeometry(0.16, 0.23, 20);
  microRippleGeo.rotateX(-Math.PI / 2);
  const microRippleMat = new THREE.MeshBasicMaterial({
    color: '#dceae8',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(microDropGeo, microDropMat, microRippleGeo, microRippleMat);

  const microDropInst = new THREE.InstancedMesh(microDropGeo, microDropMat, microDropCount);
  microDropInst.frustumCulled = false;
  microDropInst.renderOrder = 6;
  const microRippleInst = new THREE.InstancedMesh(microRippleGeo, microRippleMat, microDropCount);
  microRippleInst.frustumCulled = false;
  microRippleInst.renderOrder = 5;

  const microDropSeeds = Array.from({ length: microDropCount }, () => {
    const x = rng.range(-4.2, 4.2);
    const z = rng.range(-4.2, 4.2);
    return {
      x,
      z,
      floorY: mineralCavityHeight(x, z),
      phase: rng.range(0, 1),
      speed: rng.range(0.65, 1.15),
    };
  });
  group.add(microDropInst);
  group.add(microRippleInst);

  // 6. ORGANIC LIPID-HYDROGEL & DRIED EVAPORITE FILM PATCHES INSIDE THE CAVITY
  const patchGeo = new THREE.SphereGeometry(0.42, 16, 12);
  const patchMat = new THREE.MeshPhysicalMaterial({
    color: '#c79a5b',
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.45,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  disposables.push(patchGeo, patchMat);

  const patchCount = 34;
  const patchInst = new THREE.InstancedMesh(patchGeo, patchMat, patchCount);
  patchInst.renderOrder = 4;
  patchInst.frustumCulled = false;

  const patchSeeds = Array.from({ length: patchCount }, () => {
    const ang = rng.range(0, Math.PI * 2);
    const rad = rng.range(0.25, 3.6);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    return {
      x,
      z,
      baseY: mineralCavityHeight(x, z),
      scale: rng.range(0.55, 1.55),
      phase: rng.range(0, Math.PI * 2),
    };
  });
  group.add(patchInst);

  const applySolidFade = (mat: THREE.Material, w: number) => {
    const isFading = w < 0.97;
    if (mat.transparent !== isFading) {
      mat.transparent = isFading;
      mat.depthWrite = !isFading;
      mat.needsUpdate = true;
    }
    mat.opacity = isFading ? w * w * (3 - 2 * w) : 1;
  };

  const update = (state: SimulationState, elapsed: number, weight: number, isSketch = false) => {
    group.visible = weight > 0.02;
    if (!group.visible) return;

    const env: EnvironmentalConditions = state.env;
    const smoothW = weight * weight * (3 - 2 * weight);
    filmUniforms.uTime.value = elapsed;
    mineralContactUniforms.uRimBgColor.value.set(isSketch ? '#f5f1e6' : '#161b1e');

    // Solid opaque rendering when in focus (zero triangle-seam or silhouette outlines); depthWrite=false only while fading
    applySolidFade(substrateMat, weight);
    applySolidFade(quartzMat, weight);
    applySolidFade(pyriteMat, weight);
    applySolidFade(grainMat, weight);

    // Surface glistening wetness
    substrateMat.roughness = 0.26 + (1 - env.waterLevel) * 0.56;

    // Capillary meniscus water height & wet mineral contact shader
    const meniscusY = -0.92 + env.waterLevel * 1.45;
    mineralContactUniforms.uMeniscusY.value = meniscusY;
    mineralContactUniforms.uWaterLevel.value = env.waterLevel;

    filmMesh.position.y = meniscusY;
    filmMesh.visible = env.waterLevel > 0.04;
    filmMat.opacity = (0.2 + 0.46 * env.waterLevel) * smoothW;

    // Millimeter-scale rain droplets & capillary ripples on water contact
    const showMicroRain = env.rainfall > 0.04 && env.waterLevel > 0.06;
    microDropInst.visible = showMicroRain;
    microRippleInst.visible = showMicroRain;
    if (showMicroRain) {
      microDropMat.opacity = Math.min(0.85, (0.35 + env.rainfall * 0.55) * weight);
      microRippleMat.opacity = Math.min(0.68, (0.28 + env.rainfall * 0.45) * weight);

      for (let i = 0; i < microDropCount; i++) {
        const d = microDropSeeds[i];
        const submerged = d.floorY < meniscusY - 0.03;
        const cycle = (d.phase + elapsed * d.speed) % 1;

        if (cycle < 0.35) {
          // Falling elongated droplet approaching meniscus contact
          const ft = cycle / 0.35;
          const y = meniscusY + (1 - ft) * 4.2;
          _dummy.position.set(d.x, y, d.z);
          _dummy.rotation.set(0, 0, -0.06);
          _dummy.scale.set(0.8, 2.2, 0.8);
          _dummy.updateMatrix();
          microDropInst.setMatrixAt(i, _dummy.matrix);

          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          microRippleInst.setMatrixAt(i, _dummy.matrix);
        } else {
          // Expanding capillary impact ripple right on water contact
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          microDropInst.setMatrixAt(i, _dummy.matrix);

          if (submerged) {
            const rt = (cycle - 0.35) / 0.65;
            const fade = rt > 0.7 ? (1 - rt) / 0.3 : 1;
            const sc = (0.25 + rt * 2.2) * fade;
            _dummy.position.set(d.x, meniscusY + 0.03, d.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(sc, 1, sc);
          } else {
            _dummy.scale.set(0, 0, 0);
          }
          _dummy.updateMatrix();
          microRippleInst.setMatrixAt(i, _dummy.matrix);
        }
      }
      microDropInst.instanceMatrix.needsUpdate = true;
      microRippleInst.instanceMatrix.needsUpdate = true;
    }

    // Organic lipid/hydrogel film patches mirror actual protocell/polymer abundance & phase
    const aliveRatio = Math.min(1, state.metrics.protocellCount / 18 + (state.polymers.length > 0 ? 0.12 : 0));
    patchInst.visible = aliveRatio > 0.02;
    if (patchInst.visible) {
      const isDry = env.phase === 'dry';
      const isMoist = env.phase === 'moist';
      patchMat.opacity = (isDry ? 0.68 : isMoist ? 0.60 : 0.40) * smoothW;
      patchMat.color.set(isDry ? '#ba8849' : isMoist ? '#bfa065' : '#8da99e');

      for (let i = 0; i < patchCount; i++) {
        const p = patchSeeds[i];
        const visibleFraction = i / patchCount < aliveRatio ? 1 : 0;
        const flattenY = isDry ? 0.14 : isMoist ? 0.42 : 0.78;
        const spreadXZ = isDry ? 1.42 : isMoist ? 1.15 : 0.85;
        const floatY =
          env.phase === 'wet' || env.phase === 'rehydration'
            ? Math.max(p.baseY + 0.15, meniscusY - 0.18 + Math.sin(elapsed * 1.4 + p.phase) * 0.12)
            : p.baseY + 0.06;

        _dummy.position.set(p.x, floatY, p.z);
        _dummy.rotation.set(0, p.phase + elapsed * 0.08, 0);
        _dummy.scale.set(
          p.scale * spreadXZ * visibleFraction,
          p.scale * flattenY * visibleFraction,
          p.scale * spreadXZ * visibleFraction,
        );
        _dummy.updateMatrix();
        patchInst.setMatrixAt(i, _dummy.matrix);
      }
      patchInst.instanceMatrix.needsUpdate = true;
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
