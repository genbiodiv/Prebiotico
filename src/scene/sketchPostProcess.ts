import * as THREE from 'three';

export interface SketchPostProcessHandle {
  renderTarget: THREE.WebGLRenderTarget;
  resize: (width: number, height: number, pixelRatio: number) => void;
  render: (
    renderer: THREE.WebGLRenderer,
    camera: THREE.PerspectiveCamera,
    microBlend: number,
    elapsed: number,
  ) => void;
  dispose: () => void;
}

/**
 * Single-pass WebGL2 Pen-and-Ink Sketch on Squared Graph Paper post-processor.
 *
 * Reads the rendered 3D scene color + hardware DepthTexture and transforms any
 * scale (km volcanic island -> nm lipid bilayer) into a dark-blue fountain-pen
 * technical/naturalist sketch drawn directly on warm cream squared graph paper:
 *  - Crisp anti-aliased cyan-blue squared notebook grid (minor + major 5x5 rules)
 *  - Dual-channel Sobel ink contours (linearized depth + color/luminance edges)
 *    with subtle static hand-drawn nib wobble
 *  - 3-level diagonal & cross-hatched dark-blue ink shading driven by luminance
 *  - Subtle pale cerulean watercolor wash for water, ponds, and hydrated vesicles
 */
export function createSketchPostProcess(
  width: number,
  height: number,
  pixelRatio: number,
): SketchPostProcessHandle {
  const rtWidth = Math.max(1, Math.floor(width * pixelRatio));
  const rtHeight = Math.max(1, Math.floor(height * pixelRatio));

  const depthTexture = new THREE.DepthTexture(rtWidth, rtHeight);
  depthTexture.type = THREE.UnsignedIntType;

  const renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
    depthTexture,
  });

  const uniforms = {
    tDiffuse: { value: renderTarget.texture },
    tDepth: { value: depthTexture },
    uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
    uPixelRatio: { value: pixelRatio },
    uCameraNear: { value: 0.16 },
    uCameraFar: { value: 3200.0 },
    uMicroBlend: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      #include <packing>

      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uPixelRatio;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uMicroBlend;
      uniform float uTime;

      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float getViewZ(vec2 uv) {
        float fragCoordZ = texture2D(tDepth, clamp(uv, 0.001, 0.999)).x;
        return -perspectiveDepthToViewZ(fragCoordZ, uCameraNear, uCameraFar);
      }

      float getLum(vec3 c) {
        vec3 s = pow(max(c, vec3(0.0)), vec3(0.4545));
        return dot(s, vec3(0.299, 0.587, 0.114));
      }

      void main() {
        vec2 cssPx = (vUv * uResolution) / max(uPixelRatio, 1.0);
        vec2 texel = (1.0 / uResolution) * max(uPixelRatio, 1.0);

        // 1. Warm ivory notebook paper + crisp squared graph grid (24px minor, 120px major)
        float grain = (noise2D(cssPx * 0.18) - 0.5) * 0.022 + (hash21(floor(cssPx)) - 0.5) * 0.012;
        vec2 centerDelta = vUv - 0.5;
        float pageVignette = dot(centerDelta, centerDelta) * 0.095;
        vec3 paperCol = vec3(0.968, 0.949, 0.906) + grain - vec3(pageVignette * 0.7, pageVignette * 0.8, pageVignette * 1.0);

        float minorStep = 24.0;
        float majorStep = 120.0;
        vec2 minorMod = abs(mod(cssPx + 0.5, minorStep) - 0.5);
        vec2 majorMod = abs(mod(cssPx + 0.5, majorStep) - 0.5);

        // Subtle organic ink weight variation along graph lines
        float gridWobble = 0.88 + 0.24 * noise2D(cssPx * 0.035);
        float minorLine = max(
          1.0 - smoothstep(0.0, 1.05, minorMod.x),
          1.0 - smoothstep(0.0, 1.05, minorMod.y)
        );
        float majorLine = max(
          1.0 - smoothstep(0.0, 1.35, majorMod.x),
          1.0 - smoothstep(0.0, 1.35, majorMod.y)
        );

        vec3 gridMinorCol = vec3(0.55, 0.72, 0.89);
        vec3 gridMajorCol = vec3(0.36, 0.56, 0.81);
        paperCol = mix(paperCol, gridMinorCol, minorLine * 0.25 * gridWobble);
        paperCol = mix(paperCol, gridMajorCol, majorLine * 0.34 * gridWobble);

        // 2. Subtle static hand-drawn pen wobble for organic sketched linework
        vec2 wobblePx = vec2(
          sin(cssPx.y * 0.052 + cssPx.x * 0.014),
          cos(cssPx.x * 0.048 - cssPx.y * 0.016)
        ) * 0.65;
        vec2 sampleUv = clamp(vUv + wobblePx * texel, 0.001, 0.999);

        vec3 centerCol = texture2D(tDiffuse, sampleUv).rgb;
        float rawDepth = texture2D(tDepth, sampleUv).x;
        float centerZ = getViewZ(sampleUv);
        float centerLum = getLum(centerCol);

        // Sky / empty background mask (distant far plane stays clean squared paper)
        float skyMask = smoothstep(0.9955, 0.9997, rawDepth);
        float geoMask = 1.0 - skyMask;

        // 3. Dual-Channel Sobel Edge Detection (Depth silhouettes + Color/Luminance features)
        vec2 o = texel * 1.15;
        float zTL = getViewZ(sampleUv + vec2(-o.x,  o.y));
        float zT  = getViewZ(sampleUv + vec2( 0.0,  o.y));
        float zTR = getViewZ(sampleUv + vec2( o.x,  o.y));
        float zL  = getViewZ(sampleUv + vec2(-o.x,  0.0));
        float zR  = getViewZ(sampleUv + vec2( o.x,  0.0));
        float zBL = getViewZ(sampleUv + vec2(-o.x, -o.y));
        float zB  = getViewZ(sampleUv + vec2( 0.0, -o.y));
        float zBR = getViewZ(sampleUv + vec2( o.x, -o.y));

        float dGx = -zTL - 2.0 * zL - zBL + zTR + 2.0 * zR + zBR;
        float dGy = -zTL - 2.0 * zT - zTR + zBL + 2.0 * zB + zBR;
        float depthNorm = max(centerZ, mix(1.4, 0.45, uMicroBlend));
        float depthGrad = length(vec2(dGx, dGy)) / depthNorm;
        float depthEdge = smoothstep(0.11, 0.34, depthGrad) * geoMask;

        // Color & luminance Sobel (catches water shorelines, rain streaks, foam, vesicles, polymers)
        vec3 cTL = pow(max(texture2D(tDiffuse, sampleUv + vec2(-o.x,  o.y)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cT  = pow(max(texture2D(tDiffuse, sampleUv + vec2( 0.0,  o.y)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cTR = pow(max(texture2D(tDiffuse, sampleUv + vec2( o.x,  o.y)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cL  = pow(max(texture2D(tDiffuse, sampleUv + vec2(-o.x,  0.0)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cR  = pow(max(texture2D(tDiffuse, sampleUv + vec2( o.x,  0.0)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cBL = pow(max(texture2D(tDiffuse, sampleUv + vec2(-o.x, -o.y)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cB  = pow(max(texture2D(tDiffuse, sampleUv + vec2( 0.0, -o.y)).rgb, vec3(0.0)), vec3(0.4545));
        vec3 cBR = pow(max(texture2D(tDiffuse, sampleUv + vec2( o.x, -o.y)).rgb, vec3(0.0)), vec3(0.4545));

        vec3 cGx = -cTL - 2.0 * cL - cBL + cTR + 2.0 * cR + cBR;
        vec3 cGy = -cTL - 2.0 * cT - cTR + cBL + 2.0 * cB + cBR;
        float colorGrad = length(cGx) + length(cGy);
        float colorEdge = smoothstep(0.22, 0.62, colorGrad);

        // Distance fade so ultra-far horizon terrain dissolves softly into graph paper
        float distFade = 1.0 - smoothstep(260.0, 900.0, centerZ) * (1.0 - uMicroBlend);
        float inkOutline = clamp((depthEdge * 0.92 + colorEdge * 0.78) * (0.25 + 0.75 * distFade), 0.0, 1.0);
        // Keep sky rain streaks crisp even on skyMask pixels
        float rainStreakEdge = smoothstep(0.18, 0.45, colorGrad) * skyMask * 0.72;
        inkOutline = max(inkOutline, rainStreakEdge);

        // 4. Pen-and-Ink Cross-Hatching Shading (3 directional tiers driven by luminance)
        float nWarp = (noise2D(cssPx * 0.045) - 0.5) * 2.2;
        float h1Coord = (cssPx.x + cssPx.y) * 0.7071 + nWarp;
        float h2Coord = (cssPx.x - cssPx.y) * 0.7071 - nWarp;
        float h3Coord = cssPx.y + nWarp * 0.85;

        // Crisp fountain-pen hatching strokes (thin dark lines separated by breathing paper)
        float stroke1 = 1.0 - smoothstep(0.65, 1.45, abs(mod(h1Coord, 6.8) - 3.4));
        float stroke2 = 1.0 - smoothstep(0.60, 1.35, abs(mod(h2Coord, 7.2) - 3.6));
        float stroke3 = 1.0 - smoothstep(0.55, 1.25, abs(mod(h3Coord, 5.4) - 2.7));

        // Organic pen pressure variation along strokes
        float pressure = 0.68 + 0.32 * noise2D(cssPx * 0.09);

        float shade = (1.0 - centerLum) * geoMask * distFade;
        float hatch1 = stroke1 * smoothstep(0.35, 0.58, shade) * 0.30;
        float hatch2 = stroke2 * smoothstep(0.55, 0.76, shade) * 0.36;
        float hatch3 = stroke3 * smoothstep(0.74, 0.92, shade) * 0.42;
        float hatchInk = clamp((hatch1 + hatch2 + hatch3) * pressure, 0.0, 0.72);

        // 5. Delicate Blue Watercolor Wash (makes ponds, streams, sea, and hydrated cells pop softly)
        vec3 sCol = pow(max(centerCol, vec3(0.0)), vec3(0.4545));
        float waterTint = clamp((sCol.b * 1.15 + sCol.g * 0.48 - sCol.r * 1.12) * 2.25, 0.0, 1.0) * geoMask * distFade;
        float warmAccent = clamp((sCol.r * 1.1 - sCol.b * 0.95) * 1.4, 0.0, 1.0) * geoMask * distFade;

        vec3 outCol = paperCol;
        // Cool cerulean watercolor wash on water ponds, streams, sea & vesicles
        outCol = mix(outCol, vec3(0.70, 0.83, 0.95), waterTint * 0.52);
        // Subtle blue-grey shadow wash so 3D geological forms stay readable behind cross-hatching
        outCol = mix(outCol, vec3(0.84, 0.89, 0.94), smoothstep(0.38, 0.88, shade) * 0.28);
        // Whisper of slate-indigo tint on warm mineral/volcanic features
        outCol = mix(outCol, vec3(0.88, 0.90, 0.94), warmAccent * 0.12);

        // 6. Composite Dark Blue Fountain-Pen Ink (Prussian / Midnight Indigo Ink)
        vec3 hatchInkCol = vec3(0.10, 0.23, 0.45);   // #1a3b73
        vec3 outlineInkCol = vec3(0.05, 0.14, 0.31); // #0d244f

        outCol = mix(outCol, hatchInkCol, hatchInk);
        outCol = mix(outCol, outlineInkCol, inkOutline * 0.92);

        gl_FragColor = vec4(outCol, 1.0);
      }
    `,
  });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadMesh = new THREE.Mesh(quadGeo, material);
  quadMesh.frustumCulled = false;

  const postScene = new THREE.Scene();
  postScene.add(quadMesh);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    renderTarget,
    resize: (nextW: number, nextH: number, nextPr: number) => {
      const rw = Math.max(1, Math.floor(nextW * nextPr));
      const rh = Math.max(1, Math.floor(nextH * nextPr));
      renderTarget.setSize(rw, rh);
      uniforms.uResolution.value.set(rw, rh);
      uniforms.uPixelRatio.value = nextPr;
    },
    render: (renderer, camera, microBlend, elapsed) => {
      uniforms.uCameraNear.value = camera.near;
      uniforms.uCameraFar.value = camera.far;
      uniforms.uMicroBlend.value = microBlend;
      uniforms.uTime.value = elapsed;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
    dispose: () => {
      renderTarget.dispose();
      depthTexture.dispose();
      quadGeo.dispose();
      material.dispose();
    },
  };
}
