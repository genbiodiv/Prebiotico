import * as THREE from 'three';
import { fbm2D } from '../simulation/prng';

export interface ProceduralTextureSet {
  basaltColor: THREE.CanvasTexture;
  basaltBump: THREE.CanvasTexture;
  sinterColor: THREE.CanvasTexture;
  sinterBump: THREE.CanvasTexture;
  steamSprite: THREE.CanvasTexture;
  skyTexture: THREE.CanvasTexture;
  updateSkyOxygen: (o2Fraction: number) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createTiledRockMaps(
  size: number,
  seed: number,
  baseRgb: [number, number, number],
  accentRgb: [number, number, number],
  maxAniso: number,
  repeat: number,
): { color: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [colorCanvas, cCtx] = makeCanvas(size, size);
  const [bumpCanvas, bCtx] = makeCanvas(size, size);
  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Seamless toroidal coordinates approximation via blended periodic frequencies
      const u = x / size;
      const v = y / size;
      const nx = Math.cos(u * Math.PI * 2) * 1.8 + 4.0;
      const ny = Math.sin(u * Math.PI * 2) * 1.8 + 4.0;
      const nz = Math.cos(v * Math.PI * 2) * 1.8 + 8.0;
      const nw = Math.sin(v * Math.PI * 2) * 1.8 + 8.0;

      const n1 = fbm2D(nx + nz * 0.5, ny + nw * 0.5, seed, 4);
      const n2 = fbm2D(u * 14, v * 14, seed + 51, 3);
      const grain = (n1 * 0.65 + n2 * 0.35) * 0.5 + 0.5;
      const ridge = Math.abs(n1);
      const t = Math.max(0, Math.min(1, grain * 0.8 + ridge * 0.25));

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(baseRgb[0] + (accentRgb[0] - baseRgb[0]) * t);
      cImg.data[idx + 1] = Math.round(baseRgb[1] + (accentRgb[1] - baseRgb[1]) * t);
      cImg.data[idx + 2] = Math.round(baseRgb[2] + (accentRgb[2] - baseRgb[2]) * t);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(Math.max(0, Math.min(255, (0.5 + n1 * 0.45 + n2 * 0.2) * 255)));
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const color = new THREE.CanvasTexture(colorCanvas);
  color.colorSpace = THREE.SRGBColorSpace;
  color.wrapS = color.wrapT = THREE.RepeatWrapping;
  color.repeat.set(repeat, repeat);
  color.anisotropy = maxAniso;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(repeat, repeat);
  bump.anisotropy = maxAniso;

  return { color, bump };
}

function createSteamSprite(): THREE.CanvasTexture {
  const size = 128;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(232, 224, 212, 0.72)');
  grad.addColorStop(0.45, 'rgba(210, 200, 188, 0.32)');
  grad.addColorStop(1, 'rgba(180, 172, 160, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  alpha?: number,
): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return alpha === undefined ? `rgb(${r}, ${g}, ${bl})` : `rgba(${r}, ${g}, ${bl}, ${alpha})`;
}

/**
 * Dynamic atmospheric sky dome:
 * - At 0% O2 (default Hadean Earth, 4.0 Ga): dense CO2-N2 ochre-amber haze, dusky volcanic slate zenith.
 * - As O2 rises toward 20%: Rayleigh-scattered oxygenated pale-blue sky, cleaner horizon, brighter white sun.
 * Redraws ONLY when o2Fraction changes by > 0.015 so steady-state frames incur zero CPU/GPU upload cost.
 */
function createHadeanSkyController(): {
  skyTexture: THREE.CanvasTexture;
  updateSkyOxygen: (o2Fraction: number) => void;
} {
  const w = 512;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;

  let lastO2 = -1;

  const drawSky = (o2Fraction: number) => {
    const t = Math.max(0, Math.min(1, o2Fraction));
    if (Math.abs(t - lastO2) < 0.015) return;
    lastO2 = t;

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, mixRgb([22, 27, 34], [22, 48, 84], t)); // Zenith
    grad.addColorStop(0.28, mixRgb([40, 45, 52], [48, 92, 138], t)); // Upper sky
    grad.addColorStop(0.46, mixRgb([77, 68, 60], [112, 152, 186], t)); // Horizon mist
    grad.addColorStop(0.52, mixRgb([125, 96, 68], [182, 204, 218], t)); // Horizon band
    grad.addColorStop(0.60, mixRgb([58, 50, 44], [58, 82, 102], t)); // Lower sea-mist band
    grad.addColorStop(1.0, mixRgb([25, 29, 30], [20, 38, 54], t)); // Deep ocean floor reflection
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal atmospheric dust / cloud strata
    for (let i = 0; i < 42; i++) {
      const y = h * (0.18 + (i / 42) * 0.36);
      const alpha = (0.03 + (Math.sin(i * 1.7) * 0.5 + 0.5) * 0.05) * (1 - t * 0.25);
      ctx.fillStyle =
        i % 2 === 0
          ? mixRgb([186, 148, 102], [228, 236, 244], t, alpha)
          : mixRgb([38, 42, 48], [86, 118, 148], t, alpha);
      ctx.fillRect(0, y, w, 2 + (i % 4));
    }

    // Young Sun diffused through Hadean haze -> cleaner warm-white sun under O2/N2 sky
    const sunX = w * 0.26;
    const sunY = h * 0.42;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 72);
    sunGrad.addColorStop(0, mixRgb([255, 224, 174], [255, 250, 238], t, 0.88));
    sunGrad.addColorStop(0.22, mixRgb([226, 168, 104], [242, 236, 214], t, 0.44));
    sunGrad.addColorStop(0.6, mixRgb([150, 106, 68], [178, 202, 222], t, 0.14));
    sunGrad.addColorStop(1, mixRgb([120, 88, 60], [140, 174, 202], t, 0));
    ctx.fillStyle = sunGrad;
    ctx.fillRect(sunX - 75, sunY - 75, 150, 150);

    tex.needsUpdate = true;
  };

  drawSky(0);
  return { skyTexture: tex, updateSkyOxygen: drawSky };
}

export function createProceduralTextures(maxAniso: number): ProceduralTextureSet {
  const basalt = createTiledRockMaps(256, 401, [26, 28, 31], [70, 65, 60], maxAniso, 14);
  const sinter = createTiledRockMaps(256, 809, [138, 121, 96], [204, 189, 162], maxAniso, 6);
  const steamSprite = createSteamSprite();
  const { skyTexture, updateSkyOxygen } = createHadeanSkyController();

  return {
    basaltColor: basalt.color,
    basaltBump: basalt.bump,
    sinterColor: sinter.color,
    sinterBump: sinter.bump,
    steamSprite,
    skyTexture,
    updateSkyOxygen,
    dispose: () => {
      basalt.color.dispose();
      basalt.bump.dispose();
      sinter.color.dispose();
      sinter.bump.dispose();
      steamSprite.dispose();
      skyTexture.dispose();
    },
  };
}
