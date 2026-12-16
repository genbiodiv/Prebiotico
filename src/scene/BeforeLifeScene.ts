import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  clampLogScale,
  getScaleLayerWeights,
} from '../simulation/scales';
import type { PondId, SimulationState, VisualAesthetic } from '../simulation/types';
import { createLandscapeLayer, getPondCameraTarget } from './landscapeLayer';
import { createMineralLayer } from './mineralLayer';
import { createMolecularLayer } from './molecularLayer';
import { createProtocellLayer } from './protocellLayer';
import { createSketchPostProcess, type SketchPostProcessHandle } from './sketchPostProcess';
import { createProceduralTextures } from './textures';

export interface SceneCallbacks {
  onZoomChange: (nextLogScale: number) => void;
  onWebglContextLost?: () => void;
  onWebglContextRestored?: () => void;
}

export interface SceneExternalState {
  simulation: SimulationState;
  targetLogScale: number;
  focusedPond: PondId;
  isPlaying: boolean;
  playbackSpeed: number;
  aesthetic: VisualAesthetic;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Self-contained multi-scale Three.js WebGL renderer for "Before Life".
 *
 * Mounts once inside a dedicated container ref and stays isolated from React HUD re-renders.
 * Uses logarithmic nested scale groups so zooming across 12.4 orders of magnitude (km -> nm)
 * remains optically continuous, floating-point safe, and causally driven by simulation state.
 */
export class BeforeLifeScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly callbacks: SceneCallbacks;

  private readonly textures: ReturnType<typeof createProceduralTextures>;
  private readonly landscapeLayer: ReturnType<typeof createLandscapeLayer>;
  private readonly mineralLayer: ReturnType<typeof createMineralLayer>;
  private readonly protocellLayer: ReturnType<typeof createProtocellLayer>;
  private readonly molecularLayer: ReturnType<typeof createMolecularLayer>;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly sketchPost: SketchPostProcessHandle;
  private readonly skyDome: THREE.Mesh;
  private readonly skyUniforms: {
    uOxygen: { value: number };
    uAsh: { value: number };
    uMicroBlend: { value: number };
    uMicroColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
  private lastMicroBlend = 0;

  private externalState: SceneExternalState;
  private currentLogScale: number;
  private targetLogScale: number;

  // Spherical orbit camera state around the focal point (smoothly damped)
  private azimuth = 0.24;
  private targetAzimuth = 0.24;
  private polar = 1.24; // ~71 deg from zenith -> observer looking across pond toward volcano & ocean
  private targetPolar = 1.24;

  // Pointer & touch gesture tracking
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;

  private disposed = false;
  private frameId = 0;
  private zoomEmitRafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;

  private readonly _camPos = new THREE.Vector3();
  private readonly _lookAt = new THREE.Vector3();
  private readonly _focusAnchor = new THREE.Vector3(0, 0, 0);
  private readonly _fogWet = new THREE.Color('#3b3c3c');
  private readonly _fogDry = new THREE.Color('#5a4838');
  private readonly _fogVolcanic = new THREE.Color('#2c211c');
  private readonly _fogOxic = new THREE.Color('#7192ae');
  private readonly _fogMicro = new THREE.Color('#161b1e');
  private readonly _fogSketchPaper = new THREE.Color('#f5f1e6');
  private readonly _fogCurrent = new THREE.Color('#4a423a');
  private readonly _keyAnoxic = new THREE.Color(0xebb87e);
  private readonly _keyOxic = new THREE.Color(0xfff1dc);
  private readonly _hemiSkyAnoxic = new THREE.Color(0x8899a8);
  private readonly _hemiSkyOxic = new THREE.Color(0xa2c6e6);

  constructor(
    container: HTMLElement,
    initialState: SceneExternalState,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.externalState = initialState;
    this.currentLogScale = initialState.targetLogScale;
    this.targetLogScale = initialState.targetLogScale;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const initW = container.clientWidth || window.innerWidth;
    const initH = Math.max(1, container.clientHeight || window.innerHeight);
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(initW, initH);
    this.sketchPost = createSketchPostProcess(initW, initH, pr);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.setAttribute('aria-label', 'Before Life 3D Prebiotic Simulator Viewport');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio PMREM reflection environment (ensures wet sinter, water, quartz, and lipid sheen render accurately)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.scene.background = this._fogCurrent;

    // Dynamic procedural GLSL atmospheric sky dome (avoids Three.js static cubemap cache on scene.background)
    this.skyUniforms = {
      uOxygen: { value: 0 },
      uAsh: { value: 0 },
      uMicroBlend: { value: 0 },
      uMicroColor: { value: new THREE.Color('#161b1e') },
      uSunDir: { value: new THREE.Vector3(-140, 110, -160).normalize() },
    };
    const skyGeo = new THREE.SphereGeometry(2200, 28, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uOxygen;
        uniform float uAsh;
        uniform float uMicroBlend;
        uniform vec3 uMicroColor;
        uniform vec3 uSunDir;

        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;

          // Anoxic Hadean Earth (0% O2): dense CO2-N2 ochre-amber horizon & dusky volcanic slate zenith
          vec3 anoxZenith = vec3(0.086, 0.106, 0.133);
          vec3 anoxMid    = vec3(0.245, 0.220, 0.195);
          vec3 anoxHoriz  = vec3(0.495, 0.376, 0.268);
          vec3 anoxNadir  = vec3(0.098, 0.114, 0.118);

          vec3 anoxSky = h >= 0.0
            ? mix(anoxHoriz, mix(anoxMid, anoxZenith, smoothstep(0.14, 0.68, h)), smoothstep(0.0, 0.36, h))
            : mix(anoxHoriz * 0.62, anoxNadir, smoothstep(0.0, -0.35, h));

          // Oxygenated Rayleigh-scattered sky (20% O2): clear deep azure zenith & pale blue horizon
          vec3 oxicZenith = vec3(0.085, 0.225, 0.435);
          vec3 oxicMid    = vec3(0.235, 0.455, 0.695);
          vec3 oxicHoriz  = vec3(0.685, 0.795, 0.875);
          vec3 oxicNadir  = vec3(0.085, 0.175, 0.255);

          vec3 oxicSky = h >= 0.0
            ? mix(oxicHoriz, mix(oxicMid, oxicZenith, smoothstep(0.12, 0.65, h)), smoothstep(0.0, 0.34, h))
            : mix(oxicHoriz * 0.56, oxicNadir, smoothstep(0.0, -0.35, h));

          vec3 sky = mix(anoxSky, oxicSky, clamp(uOxygen, 0.0, 1.0));

          // Subtle horizontal atmospheric cloud/dust strata
          float band = sin(h * 46.0 + dir.x * 2.4) * 0.5 + 0.5;
          float bandMask = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.26, 0.52, h));
          vec3 strataTint = mix(vec3(0.66, 0.52, 0.36), vec3(0.88, 0.93, 0.98), uOxygen);
          sky = mix(sky, strataTint, band * bandMask * 0.06);

          // Young Sun glow (warm diffused ochre at 0% O2 -> brighter warm-white at 20% O2)
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunHalo = pow(sunDot, 10.0) * 0.28 + pow(sunDot, 120.0) * 0.68;
          vec3 sunTint = mix(vec3(0.96, 0.72, 0.44), vec3(1.0, 0.97, 0.90), uOxygen);
          sky += sunTint * sunHalo * (1.0 - uAsh * 0.45);

          // Volcanic ash darkening near lower sky during eruptive intervals
          float ashBand = (1.0 - smoothstep(0.0, 0.48, max(h, 0.0))) * uAsh * 0.38;
          sky = mix(sky, vec3(0.18, 0.14, 0.12), ashBand);

          // Seamless fade into micro-scale dark background when zooming below mm
          sky = mix(sky, uMicroColor, smoothstep(0.32, 0.72, uMicroBlend));

          gl_FragColor = vec4(sky, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.skyDome.renderOrder = -10;
    this.scene.add(this.skyDome);

    this.fog = new THREE.FogExp2(0x4a423a, 0.0024);
    this.scene.fog = this.fog;

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.05, 3200);

    // Warm/Cool Hadean 3-point lighting rig
    this.keyLight = new THREE.DirectionalLight(0xebb87e, 2.35); // Faint young ochre Sun
    this.keyLight.position.set(-140, 110, -160);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 20;
      this.keyLight.shadow.camera.far = 420;
      this.keyLight.shadow.camera.left = -45;
      this.keyLight.shadow.camera.right = 45;
      this.keyLight.shadow.camera.top = 45;
      this.keyLight.shadow.camera.bottom = -45;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    // Cool atmospheric hemisphere fill + dark volcanic ground bounce
    this.hemiLight = new THREE.HemisphereLight(0x8899a8, 0x332922, 0.92);
    this.scene.add(this.hemiLight);

    // Subtle cool rim/backlight for micro-scale membrane and polymer legibility
    this.rimLight = new THREE.DirectionalLight(0x9fb8c7, 0.72);
    this.rimLight.position.set(18, 12, 22);
    this.scene.add(this.rimLight);

    // Mount nested spatial layers
    this.landscapeLayer = createLandscapeLayer(this.textures, this.isSoftwareGl);
    this.mineralLayer = createMineralLayer(this.textures, this.isSoftwareGl);
    this.protocellLayer = createProtocellLayer(this.textures);
    this.molecularLayer = createMolecularLayer();

    this.scene.add(this.landscapeLayer.group);
    this.scene.add(this.mineralLayer.group);
    this.scene.add(this.protocellLayer.group);
    this.scene.add(this.molecularLayer.group);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.tick();
  }

  public syncExternalState(next: SceneExternalState): void {
    this.externalState = next;
  }

  public setTargetLogScale(nextLogScale: number): void {
    this.targetLogScale = clampLogScale(nextLogScale);
  }

  public adjustOrbit(dAzimuth: number, dPolar: number): void {
    this.targetAzimuth += dAzimuth;
    this.targetPolar = THREE.MathUtils.clamp(this.targetPolar + dPolar, 0.28, 1.48);
  }

  public resetCameraOrientation(): void {
    this.targetAzimuth = 0.24;
    this.targetPolar = 1.22;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebglContextLost?.();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onWebglContextRestored?.();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.sketchPost.resize(w, h, this.renderer.getPixelRatio());
  };

  private emitZoomChangeCoalesced(): void {
    if (this.zoomEmitRafId) return;
    this.zoomEmitRafId = window.requestAnimationFrame(() => {
      this.zoomEmitRafId = 0;
      if (!this.disposed) {
        this.callbacks.onZoomChange(this.targetLogScale);
      }
    });
  }

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    // Normalize wheel deltas across pixel (trackpad), line (Firefox/Linux/Windows mice), and page modes
    let rawDy = e.deltaY;
    if (Math.abs(rawDy) < 0.001 && Math.abs(e.deltaX) > 0.001) return;
    if (e.deltaMode === 1) rawDy *= 32; // DOM_DELTA_LINE
    else if (e.deltaMode === 2) rawDy *= 320; // DOM_DELTA_PAGE
    if (e.ctrlKey) rawDy *= 2.4; // Trackpad pinch-to-zoom gesture

    // Scroll up zooms inward (smaller logScale), scroll down zooms outward (larger logScale)
    const delta = Math.sign(rawDy) * Math.min(0.72, Math.abs(rawDy) * 0.0032);
    if (delta === 0) return;

    const next = clampLogScale(this.targetLogScale + delta);
    if (Math.abs(next - this.targetLogScale) < 1e-6) return;
    this.targetLogScale = next;
    this.emitZoomChangeCoalesced();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 1) {
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (this.activePointers.size === 2) {
      this.isDragging = false;
      this.lastPinchDist = this.getPinchDistance();
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (this.activePointers.size === 2) {
      const dist = this.getPinchDistance();
      if (this.lastPinchDist > 1 && dist > 1) {
        const ratio = dist / this.lastPinchDist;
        const deltaLog = -Math.log10(ratio) * 2.4;
        const next = clampLogScale(this.targetLogScale + deltaLog);
        this.targetLogScale = next;
        this.emitZoomChangeCoalesced();
      }
      this.lastPinchDist = dist;
      return;
    }

    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.targetAzimuth -= dx * 0.0055;
    this.targetPolar = THREE.MathUtils.clamp(this.targetPolar - dy * 0.0045, 0.25, 1.48);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }
    if (this.activePointers.size === 0) {
      this.isDragging = false;
    }
  };

  private getPinchDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private updateSceneTransformAndCamera(dt: number): void {
    const dampRate = this.isSoftwareGl ? 14 : 7.5;
    this.currentLogScale = THREE.MathUtils.damp(this.currentLogScale, this.targetLogScale, dampRate, dt);
    this.azimuth = THREE.MathUtils.damp(this.azimuth, this.targetAzimuth, dampRate, dt);
    this.polar = THREE.MathUtils.damp(this.polar, this.targetPolar, dampRate, dt);

    const ls = this.currentLogScale;
    const weights = getScaleLayerWeights(ls);
    const sim = this.externalState.simulation;
    const env = sim.env;

    // 1. Continuous Camera Distance & Look Target across calibrated logScale [-8.6 .. 3.9]
    const pondTarget = getPondCameraTarget(this.externalState.focusedPond, env.seaLevelOffsetM);
    this._focusAnchor.x = THREE.MathUtils.damp(this._focusAnchor.x, pondTarget.x, dampRate, dt);
    this._focusAnchor.y = THREE.MathUtils.damp(this._focusAnchor.y, pondTarget.y, dampRate, dt);
    this._focusAnchor.z = THREE.MathUtils.damp(this._focusAnchor.z, pondTarget.z, dampRate, dt);

    // Smoothly blend macro pond/island camera into micro chamber camera across [-1.15 .. -0.35] (zero abrupt snap)
    const microCamMix = THREE.MathUtils.smoothstep(-ls, 0.35, 1.15);
    const normMacro = THREE.MathUtils.clamp((ls + 0.35) / 4.25, 0, 1);
    const macroRadius = 3.2 * Math.pow(144, normMacro);
    const landscapeBlend = THREE.MathUtils.smoothstep(ls, 1.6, 3.6);
    const focusWeight = 1 - landscapeBlend * 0.88;

    const macroLookX = this._focusAnchor.x * focusWeight - landscapeBlend * 6.0;
    const macroLookY = this._focusAnchor.y * focusWeight + landscapeBlend * 44.0 - 0.1;
    const macroLookZ = this._focusAnchor.z * focusWeight - landscapeBlend * 64.0;
    const macroAzimuthOffset = landscapeBlend * 0.24;

    const camRadius = THREE.MathUtils.lerp(macroRadius, 8.2, microCamMix);
    const lookX = THREE.MathUtils.lerp(macroLookX, 0, microCamMix);
    const lookY = THREE.MathUtils.lerp(macroLookY, -0.15, microCamMix);
    const lookZ = THREE.MathUtils.lerp(macroLookZ, 0, microCamMix);
    const azimuthOffset = macroAzimuthOffset * (1 - microCamMix);

    // Dynamically adjust camera.near for high 24-bit depth-buffer precision at both km and nm scales (prevents far edge z-fighting)
    const desiredNear = THREE.MathUtils.lerp(0.16, 1.25, landscapeBlend);
    if (Math.abs(desiredNear - this.camera.near) > 0.02) {
      this.camera.near = desiredNear;
      this.camera.updateProjectionMatrix();
    }

    const macroPolar = Math.min(this.polar + landscapeBlend * 0.13, ls > 2.2 ? 1.32 : 1.26);
    const effectivePolar = THREE.MathUtils.lerp(macroPolar, this.polar, microCamMix);

    const sinP = Math.sin(effectivePolar);
    const cosP = Math.cos(effectivePolar);
    const effAzimuth = this.azimuth + azimuthOffset;
    this._lookAt.set(lookX, lookY, lookZ);
    this._camPos.set(
      this._lookAt.x + camRadius * sinP * Math.sin(effAzimuth),
      this._lookAt.y + camRadius * cosP,
      this._lookAt.z + camRadius * sinP * Math.cos(effAzimuth),
    );
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._lookAt);

    // 2. Restrained Nested Scale Magnification (prevents outgoing meshes from inflating into the near clip plane)
    const mineralMag = Math.pow(1.42, THREE.MathUtils.clamp(-2.05 - ls, -1.45, 1.35));
    this.mineralLayer.group.scale.setScalar(mineralMag);

    const protoMag = Math.pow(1.42, THREE.MathUtils.clamp(-5.05 - ls, -1.45, 1.35));
    this.protocellLayer.group.scale.setScalar(protoMag);

    const molMag = Math.pow(1.38, THREE.MathUtils.clamp(-7.95 - ls, -1.35, 1.05));
    this.molecularLayer.group.scale.setScalar(molMag);

    // 3. Atmosphere, Background, Optical Transition Veil & Lighting
    const isSketch = this.externalState.aesthetic === 'sketch';
    const microBlend = THREE.MathUtils.smoothstep(-ls, 0.35, 1.25);
    this.lastMicroBlend = microBlend;
    const dryMix = 1 - env.waterLevel;
    const o2Frac = THREE.MathUtils.clamp(env.oxygenPercent / 20, 0, 1);

    // Soft optical focus-rack mist peaks narrowly at each scale seam so outgoing geometry dissolves smoothly
    const seamPondMin = Math.exp(-Math.pow((ls + 0.75) / 0.24, 2));
    const seamMinProto = Math.exp(-Math.pow((ls + 3.8) / 0.24, 2));
    const seamProtoMol = Math.exp(-Math.pow((ls + 6.6) / 0.24, 2));

    if (isSketch) {
      // Bright paper backdrop & balanced studio-drafting lighting so cross-hatching grades cleanly
      this._fogCurrent.copy(this._fogSketchPaper);
      this.fog.color.copy(this._fogSketchPaper);
      const sketchMacroDensity = 0.00075 + env.rainfall * 0.00055 + env.ashFallout * 0.00045;
      this.fog.density =
        THREE.MathUtils.lerp(sketchMacroDensity, 0.022, microBlend) +
        seamPondMin * 0.14 +
        Math.max(seamMinProto, seamProtoMol) * 0.12;
      this.skyDome.visible = false;
      this.keyLight.color.set('#fffaf0');
      this.hemiLight.color.set('#dfe9f5');
      this.keyLight.intensity = 2.65 + env.solarHeat * 0.45;
      this.hemiLight.intensity = 1.45 + microBlend * 0.25;
      this.rimLight.intensity = 0.85 + microBlend * 0.55;
    } else {
      this._fogCurrent.copy(this._fogWet).lerp(this._fogDry, dryMix);
      if (o2Frac > 0.005) {
        this._fogCurrent.lerp(this._fogOxic, o2Frac * 0.72 * (1 - microBlend));
      }
      if (env.ashFallout > 0.02) {
        this._fogCurrent.lerp(
          this._fogVolcanic,
          Math.min(0.75, env.ashFallout * 0.85) * (1 - microBlend),
        );
      }
      this._fogCurrent.lerp(this._fogMicro, microBlend);
      this.fog.color.copy(this._fogCurrent);

      const macroDensity =
        (0.0014 - o2Frac * 0.00032) +
        env.rainfall * 0.0015 +
        env.evaporation * 0.0005 +
        env.ashFallout * 0.0014;
      const microDensity = 0.038;
      this.fog.density =
        THREE.MathUtils.lerp(macroDensity, microDensity, microBlend) +
        seamPondMin * 0.16 +
        Math.max(seamMinProto, seamProtoMol) * 0.14;

      // Keep procedural sky dome centered on camera and smoothly synced with atmospheric O2 & ash
      this.skyDome.position.copy(this.camera.position);
      this.skyDome.visible = microBlend < 0.82;
      this.skyUniforms.uOxygen.value = o2Frac;
      this.skyUniforms.uAsh.value = env.ashFallout;
      this.skyUniforms.uMicroBlend.value = Math.max(microBlend, seamPondMin * 0.88);
      this.skyUniforms.uMicroColor.value.copy(this._fogCurrent);

      // Brighter warm sun during solar drying; cooler, clearer sunlight as atmospheric O2 rises
      this.keyLight.color.copy(this._keyAnoxic).lerp(this._keyOxic, o2Frac * (1 - microBlend));
      this.hemiLight.color.copy(this._hemiSkyAnoxic).lerp(this._hemiSkyOxic, o2Frac * (1 - microBlend));
      this.keyLight.intensity =
        1.75 + env.solarHeat * 1.05 + env.uvFlux * 0.45 - env.rainfall * 0.5 - env.ashFallout * 0.35;
      this.hemiLight.intensity = 0.82 + microBlend * 0.35 + env.volcanicActivity * 0.14 + o2Frac * 0.14;
      this.rimLight.intensity = 0.48 + microBlend * 0.88 + env.volcanicActivity * 0.28;
    }

    // 4. Update all spatial layers with clean disjoint focus-rack handoffs at each seam (-0.75, -3.8, -6.6)
    //    so two 3D scales never intersect or cast translucent wireframe/structure outlines over each other.
    const landscapePondVis = ls >= -0.75 ? THREE.MathUtils.smoothstep(ls, -0.75, -0.35) * weights.pond : 0;
    const mineralCleanVis =
      ls < -0.75 && ls >= -3.8
        ? THREE.MathUtils.smoothstep(-ls, 0.75, 1.15) * THREE.MathUtils.smoothstep(ls, -3.8, -3.4) * weights.mineral
        : 0;
    const protoCleanVis =
      ls < -3.8 && ls >= -6.6
        ? THREE.MathUtils.smoothstep(-ls, 3.8, 4.2) * THREE.MathUtils.smoothstep(ls, -6.6, -6.2) * weights.protocell
        : 0;
    const molCleanVis =
      ls < -6.6 ? THREE.MathUtils.smoothstep(-ls, 6.6, 7.0) * weights.molecular : 0;

    this.landscapeLayer.update(
      sim,
      this.elapsed,
      weights.landscape,
      landscapePondVis,
      this.camera.quaternion,
      this._camPos,
      this._lookAt,
      dt,
    );
    this.mineralLayer.update(sim, this.elapsed, mineralCleanVis, isSketch);
    this.protocellLayer.update(sim, this.elapsed, protoCleanVis, this.externalState.focusedPond, isSketch);
    this.molecularLayer.update(sim, this.elapsed, molCleanVis);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    // Subtle continuous physical motion (waves, steam, Brownian thermal drift) even when timeline is paused
    const motionFactor = this.externalState.isPlaying
      ? Math.max(0.5, Math.min(2.6, Math.abs(this.externalState.playbackSpeed)))
      : 0.35;
    this.elapsed += dt * motionFactor;

    this.updateSceneTransformAndCamera(dt);
    if (this.externalState.aesthetic === 'sketch') {
      this.renderer.setRenderTarget(this.sketchPost.renderTarget);
      this.renderer.render(this.scene, this.camera);
      this.sketchPost.render(this.renderer, this.camera, this.lastMicroBlend, this.elapsed);
    } else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    cancelAnimationFrame(this.zoomEmitRafId);
    clearTimeout(this.frameId);
    this.unbindEvents();

    this.landscapeLayer.dispose();
    this.mineralLayer.dispose();
    this.protocellLayer.dispose();
    this.molecularLayer.dispose();
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.sketchPost.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
