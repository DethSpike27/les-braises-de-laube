import React, { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import type { TileData } from "../game/gameState";
import { MAP_SIZE } from "../game/gameState";

interface GameMap3DProps {
  tiles: Record<string, TileData>;
  exploredTiles: Set<string>;
  playerX: number;
  playerY: number;
  lighthouseLit: boolean;
  collectedJournals: number[];
  onTileClick: (x: number, y: number) => void;
  isBlizzard?: boolean;
}

// =========================================================================
// QUALITÉ ADAPTATIVE (DESKTOP / MOBILE)
// =========================================================================

type QualityTier = "low" | "medium" | "high";

interface QualitySettings {
  tier: QualityTier;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  shadowType: THREE.ShadowMapType;
  antialias: boolean;
  snowCount: number;
  blizzardCount: number;
  emberCount: number;
  mistCount: number;
  mountainCount: number;
}

function detectQuality(): QualitySettings {
  const hasWindow = typeof window !== "undefined";
  const dpr = hasWindow ? window.devicePixelRatio || 1 : 1;
  const coarse =
    hasWindow && typeof window.matchMedia === "function"
      ? window.matchMedia("(pointer: coarse)").matches
      : false;
  const cores =
    (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 4;
  const smallScreen = hasWindow
    ? Math.min(window.innerWidth, window.innerHeight) < 640
    : false;

  // Mobile / petit écran / petite machine : pas d'ombres GPU, pixel ratio réduit, moins de particules
  if (coarse || smallScreen || cores <= 4) {
    return {
      tier: "low",
      pixelRatio: Math.min(dpr, 1.25),
      shadows: false,
      shadowMapSize: 512,
      shadowType: THREE.PCFShadowMap,
      antialias: false,
      snowCount: 150,
      blizzardCount: 260,
      emberCount: 26,
      mistCount: 1,
      mountainCount: 14,
    };
  }
  if (cores <= 8 || dpr > 2) {
    return {
      tier: "medium",
      pixelRatio: Math.min(dpr, 1.5),
      shadows: true,
      shadowMapSize: 1024,
      shadowType: THREE.PCFShadowMap,
      antialias: true,
      snowCount: 280,
      blizzardCount: 460,
      emberCount: 60,
      mistCount: 2,
      mountainCount: 20,
    };
  }
  return {
    tier: "high",
    pixelRatio: Math.min(dpr, 2),
    shadows: true,
    shadowMapSize: 2048,
    shadowType: THREE.PCFShadowMap,
    antialias: true,
    snowCount: 430,
    blizzardCount: 680,
    emberCount: 95,
    mistCount: 3,
    mountainCount: 26,
  };
}

// =========================================================================
// OUTILS : HASH DÉTERMINISTE, TEXTURES PROCÉDURALES, PALETTES
// =========================================================================

function hash(x: number, y: number, salt = 0): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Relief doux et déterministe : chaque tuile repose sur un petit monticule de neige. */
function tileElevation(x: number, y: number): number {
  const broad = Math.sin(x * 0.42 + 0.6) * Math.cos(y * 0.36 - 0.4) * 0.15;
  const detail = Math.sin((x + y) * 0.85) * 0.045;
  const fine = (hash(x, y, 9) - 0.5) * 0.04;
  return Math.max(-0.14, Math.min(0.26, broad + detail + fine));
}

interface SharedTextures {
  glow: THREE.CanvasTexture;
  dot: THREE.CanvasTexture;
  shadow: THREE.CanvasTexture;
}

let sharedTextures: SharedTextures | null = null;

function makeRadialTexture(
  stops: Array<[number, string]>,
  size = 64
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function getSharedTextures(): SharedTextures | null {
  if (sharedTextures) return sharedTextures;
  if (typeof document === "undefined") return null;
  sharedTextures = {
    glow: makeRadialTexture(
      [
        [0, "rgba(255,255,255,1)"],
        [0.3, "rgba(255,255,255,0.62)"],
        [0.65, "rgba(255,255,255,0.16)"],
        [1, "rgba(255,255,255,0)"],
      ],
      64
    ),
    dot: makeRadialTexture(
      [
        [0, "rgba(255,255,255,1)"],
        [0.45, "rgba(255,255,255,0.85)"],
        [1, "rgba(255,255,255,0)"],
      ],
      32
    ),
    shadow: makeRadialTexture(
      [
        [0, "rgba(0,0,0,0.6)"],
        [0.55, "rgba(0,0,0,0.32)"],
        [1, "rgba(0,0,0,0)"],
      ],
      64
    ),
  };
  return sharedTextures;
}

// Palettes : nuit polaire -> aube dorée (phare rallumé) -> blizzard.
const PAL = {
  night: {
    top: 0x070c1c,
    horizon: 0x24375e,
    fog: 0x1b2845,
    sun: 0xa8c2f0,
    hemiSky: 0x4b64a0,
    hemiGround: 0x151d31,
    sunIntensity: 1.35,
    hemiIntensity: 1.3,
    fogDensity: 0.023,
    exposure: 1.1,
  },
  dawn: {
    top: 0x24407a,
    horizon: 0xf7ad6c,
    fog: 0xe0a57c,
    sun: 0xffc58a,
    hemiSky: 0xffd6b6,
    hemiGround: 0x64769c,
    sunIntensity: 2.3,
    hemiIntensity: 0.85,
    fogDensity: 0.0135,
    exposure: 1.0,
  },
  blizzard: {
    top: 0x39465e,
    horizon: 0x8090a6,
    fog: 0x8794a8,
    sun: 0xbcc9dc,
    hemiSky: 0x9dabc0,
    hemiGround: 0x2d3545,
    sunIntensity: 0.5,
    hemiIntensity: 1.05,
    fogDensity: 0.048,
    exposure: 1.05,
  },
};

const ATMOS_COLOR_KEYS = [
  "top",
  "horizon",
  "fog",
  "sun",
  "hemiSky",
  "hemiGround",
] as const;
const ATMOS_NUMBER_KEYS = [
  "sunIntensity",
  "hemiIntensity",
  "fogDensity",
  "exposure",
] as const;

// Eau : couleurs sRGB brutes (le shader n'est pas tone-mappé)
const WATER_PAL = {
  night: { deep: [0.035, 0.1, 0.2], shallow: [0.11, 0.27, 0.46] },
  dawn: { deep: [0.09, 0.24, 0.38], shallow: [0.3, 0.66, 0.78] },
  blizzard: { deep: [0.24, 0.3, 0.38], shallow: [0.5, 0.57, 0.64] },
};

// =========================================================================
// MATÉRIAUX PARTAGÉS
// =========================================================================

function std(opts: THREE.MeshStandardMaterialParameters) {
  return new THREE.MeshStandardMaterial({ flatShading: true, ...opts });
}

function basic(opts: THREE.MeshBasicMaterialParameters) {
  return new THREE.MeshBasicMaterial({ ...opts });
}

const MAT = {
  snow: std({ color: 0xedf3fc, roughness: 0.92, metalness: 0 }),
  snowCap: std({ color: 0xffffff, roughness: 0.88, metalness: 0 }),
  fog: std({ color: 0x141c30, roughness: 1, metalness: 0 }),
  ground: basic({ color: 0x1b2845, toneMapped: false }),
  mountain: basic({ color: 0x16203a, toneMapped: false }),
  wood: std({ color: 0x6e4526, roughness: 0.85, metalness: 0 }),
  darkWood: std({ color: 0x452a18, roughness: 0.9, metalness: 0 }),
  pine: std({ color: 0x1f5f47, roughness: 0.9, metalness: 0 }),
  riverBed: std({ color: 0x1d3350, roughness: 1, metalness: 0 }),
  ice: std({
    color: 0xd6eeff,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  }),
  bush: std({ color: 0x2e6b4e, roughness: 0.9, metalness: 0 }),
  berry: std({
    color: 0xe8455e,
    roughness: 0.5,
    metalness: 0,
    emissive: 0x5a0d18,
    emissiveIntensity: 0.6,
  }),
  rock: std({ color: 0x76808f, roughness: 0.95, metalness: 0 }),
  stone: std({ color: 0x4f596b, roughness: 0.95, metalness: 0 }),
  stoneDark: std({ color: 0x343d4f, roughness: 0.9, metalness: 0 }),
  grass: std({ color: 0x84a05c, roughness: 0.9, metalness: 0 }),
  ruinStone: std({ color: 0x7c88a0, roughness: 0.95, metalness: 0 }),
  woodCut: std({ color: 0xd9b987, roughness: 0.85, metalness: 0 }),
  gold: std({
    color: 0xffc65c,
    roughness: 0.35,
    metalness: 0.25,
    emissive: 0xff9a2e,
    emissiveIntensity: 1.5,
  }),
  goldDim: std({ color: 0x8d93a1, roughness: 0.8, metalness: 0 }),
  paper: std({
    color: 0xfff2c9,
    roughness: 0.75,
    metalness: 0,
    emissive: 0xffb347,
    emissiveIntensity: 0.5,
  }),
  flameOuter: basic({ color: 0xff8a2e, toneMapped: false }),
  flameInner: basic({ color: 0xffe08a, toneMapped: false }),
  lanternGlass: basic({ color: 0xffd98a, toneMapped: false }),
  lighthouseRed: std({ color: 0xd13b2a, roughness: 0.8, metalness: 0 }),
  lighthouseWhite: std({ color: 0xf6f1e6, roughness: 0.85, metalness: 0 }),
  metal: std({ color: 0x3a4353, roughness: 0.5, metalness: 0.6 }),
  coat: std({ color: 0xc8402b, roughness: 0.85, metalness: 0 }),
  coatTrim: std({ color: 0x9c2f20, roughness: 0.85, metalness: 0 }),
  boot: std({ color: 0x2b1810, roughness: 0.85, metalness: 0 }),
  skin: std({ color: 0xf6c9a8, roughness: 0.7, metalness: 0 }),
  fur: std({ color: 0xf7e6bd, roughness: 0.95, metalness: 0 }),
  bag: std({ color: 0x7a4a28, roughness: 0.85, metalness: 0 }),
  eye: std({ color: 0x1f1410, roughness: 0.4, metalness: 0 }),
  frame: new THREE.LineBasicMaterial({ color: 0xfbbf24 }),
  beam: new THREE.MeshBasicMaterial({
    color: 0xffd9a0,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }),
  aura: new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  }),
  auraDim: new THREE.MeshBasicMaterial({
    color: 0x8b93a3,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
};

// =========================================================================
// GÉOMÉTRIES PARTAGÉES (ALLUÉES UNE SEULE FOIS)
// =========================================================================

const slabGeo = new THREE.BoxGeometry(0.995, 0.8, 0.995);
const riverBedGeo = new THREE.BoxGeometry(0.97, 0.12, 0.97);
const riverWaterGeo = new THREE.PlaneGeometry(0.99, 0.99, 4, 4);
riverWaterGeo.rotateX(-Math.PI / 2);
const iceCubeGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.03, 6);
const icePadGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.06, 6);

const stumpGeo = new THREE.CylinderGeometry(0.095, 0.12, 0.18, 7);
const stumpCapGeo = new THREE.CylinderGeometry(0.085, 0.09, 0.02, 7);
const trunkGeo = new THREE.CylinderGeometry(0.055, 0.085, 0.26, 7);
const branchTier1Geo = new THREE.ConeGeometry(0.34, 0.3, 7);
const snowTier1Geo = new THREE.ConeGeometry(0.27, 0.14, 7);
const branchTier2Geo = new THREE.ConeGeometry(0.26, 0.26, 7);
const snowTier2Geo = new THREE.ConeGeometry(0.21, 0.12, 7);
const branchTier3Geo = new THREE.ConeGeometry(0.18, 0.22, 7);
const snowTier3Geo = new THREE.ConeGeometry(0.14, 0.1, 7);
const pomponGeo = new THREE.SphereGeometry(0.055, 6, 5);

const mainBushGeo = new THREE.DodecahedronGeometry(0.26, 0);
const smallBushGeo = new THREE.DodecahedronGeometry(0.16, 0);
const bushSnowGeo = new THREE.SphereGeometry(
  0.18,
  7,
  5,
  0,
  Math.PI * 2,
  0,
  Math.PI / 2.2
);
const berryGeo = new THREE.SphereGeometry(0.045, 6, 5);

const rock1Geo = new THREE.DodecahedronGeometry(0.3, 0);
const rockCapGeo = new THREE.SphereGeometry(
  0.22,
  7,
  5,
  0,
  Math.PI * 2,
  0,
  Math.PI / 2.2
);
const rock2Geo = new THREE.DodecahedronGeometry(0.18, 0);
const rockMedGeo = new THREE.DodecahedronGeometry(0.24, 0);
const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 0);
const stoneRingGeo = new THREE.DodecahedronGeometry(0.075, 0);

const campfireWoodGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.34, 6);
const campfireFlameOuterGeo = new THREE.ConeGeometry(0.12, 0.3, 5);
const campfireFlameInnerGeo = new THREE.ConeGeometry(0.065, 0.18, 5);

const ruinPillar1Geo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
const ruinPillar2Geo = new THREE.BoxGeometry(0.2, 0.38, 0.2);
const ruinLintelGeo = new THREE.BoxGeometry(0.5, 0.16, 0.2);
const ruinBlockGeo = new THREE.BoxGeometry(0.18, 0.12, 0.16);

const bridgePlankGeo = new THREE.BoxGeometry(0.86, 0.07, 0.17);
const bridgeBeamGeo = new THREE.BoxGeometry(0.09, 0.1, 0.94);
const bridgePostGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.34, 6);
const bridgeRopeGeo = new THREE.BoxGeometry(0.035, 0.035, 0.86);

const journalPedestalGeo = new THREE.CylinderGeometry(0.25, 0.32, 0.22, 8);
const journalParchmentGeo = new THREE.BoxGeometry(0.28, 0.07, 0.34);
const journalSealGeo = new THREE.SphereGeometry(0.055, 8, 6);
const journalRingGeo = new THREE.RingGeometry(0.3, 0.44, 20);
journalRingGeo.rotateX(-Math.PI / 2);
const beaconGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6);

const grassGeo = new THREE.ConeGeometry(0.022, 0.17, 4);
const snowMoundGeo = new THREE.SphereGeometry(
  0.3,
  7,
  4,
  0,
  Math.PI * 2,
  0,
  Math.PI / 2
);

const lhBaseGeo = new THREE.CylinderGeometry(0.5, 0.58, 0.28, 10);
const lhTower1Geo = new THREE.CylinderGeometry(0.4, 0.48, 0.42, 12);
const lhTower2Geo = new THREE.CylinderGeometry(0.33, 0.4, 0.42, 12);
const lhTower3Geo = new THREE.CylinderGeometry(0.26, 0.33, 0.42, 12);
const lhGalleryGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.05, 12);
const lhLanternGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.3, 8);
const lhRoofGeo = new THREE.ConeGeometry(0.28, 0.34, 8);
const lhDoorGeo = new THREE.BoxGeometry(0.16, 0.26, 0.06);
const lhWindowGeo = new THREE.BoxGeometry(0.07, 0.1, 0.04);
const lhBeamGeo = new THREE.ConeGeometry(0.5, 5.5, 12, 1, true);
lhBeamGeo.rotateX(-Math.PI / 2);
lhBeamGeo.translate(0, 0, 2.75);

const expBootGeo = new THREE.BoxGeometry(0.1, 0.13, 0.15);
const expLegGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.18, 6);
const expBodyGeo = new THREE.CapsuleGeometry(0.17, 0.18, 3, 8);
const expArmGeo = new THREE.CapsuleGeometry(0.045, 0.15, 2, 5);
const expHeadGeo = new THREE.SphereGeometry(0.19, 10, 8);
const expFaceGeo = new THREE.SphereGeometry(0.135, 8, 6);
const expHoodGeo = new THREE.SphereGeometry(
  0.21,
  10,
  8,
  0,
  Math.PI * 2,
  0,
  Math.PI * 0.58
);
const expFurGeo = new THREE.TorusGeometry(0.155, 0.04, 5, 12);
const expHatGeo = new THREE.ConeGeometry(0.13, 0.16, 7);
const expPomGeo = new THREE.SphereGeometry(0.045, 6, 5);
const expBagGeo = new THREE.BoxGeometry(0.22, 0.26, 0.13);
const expRollGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.26, 7);
const expLanternGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.1, 6);
const expLanternTopGeo = new THREE.ConeGeometry(0.07, 0.05, 6);
const expEyeGeo = new THREE.SphereGeometry(0.022, 5, 4);
const expShadowGeo = new THREE.PlaneGeometry(1, 1);
expShadowGeo.rotateX(-Math.PI / 2);

const skyGeo = new THREE.SphereGeometry(70, 24, 16);
const mountainGeo = new THREE.ConeGeometry(1, 1, 5);

// Contour doré des tuiles adjacentes
const borderGeo = new THREE.BufferGeometry();
const borderIndices = [0, 1, 1, 2, 2, 3, 3, 0];
const borderVertices = new Float32Array([
  -0.46, 0.235, -0.46, 0.46, 0.235, -0.46, 0.46, 0.235, 0.46, -0.46, 0.235, 0.46,
]);
borderGeo.setAttribute(
  "position",
  new THREE.BufferAttribute(borderVertices, 3)
);
borderGeo.setIndex(borderIndices);

// =========================================================================
// EAU ANIMÉE (SHADER PARTAGÉ, BROUILLARD INTÉGRÉ)
// =========================================================================

const WATER_VERTEX = /* glsl */ `
  uniform float uTime;
  varying float vWave;
  varying float vFogDepth;
  varying vec3 vWorld;
  void main() {
    vec3 pos = position;
    float w1 = sin(pos.x * 5.5 + uTime * 1.7) * 0.5;
    float w2 = sin(pos.z * 6.5 - uTime * 1.3) * 0.5;
    float w3 = sin((pos.x + pos.z) * 3.2 + uTime * 0.9) * 0.35;
    float wave = w1 + w2 + w3;
    pos.y += wave * 0.028;
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    vWave = wave;
    vec4 mv = viewMatrix * world;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  varying float vWave;
  varying float vFogDepth;
  varying vec3 vWorld;
  void main() {
    float t = smoothstep(-0.85, 0.85, vWave);
    vec3 col = mix(uDeep, uShallow, t);
    vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    vec3 sunDir = normalize(vec3(0.4, 0.72, 0.45));
    float spec = pow(abs(dot(n, sunDir)), 14.0);
    col += vec3(1.0, 0.86, 0.68) * spec * 0.5;
    float foam = smoothstep(0.62, 1.05, vWave) * 0.22;
    col = mix(col, vec3(0.92, 0.97, 1.0), foam);
    float f = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    col = mix(col, uFogColor, clamp(f, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const WATER_MAT = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Vector3(0.035, 0.1, 0.2) },
    uShallow: { value: new THREE.Vector3(0.11, 0.27, 0.46) },
    uFogColor: { value: new THREE.Vector3(0.11, 0.16, 0.27) },
    uFogDensity: { value: 0.023 },
  },
  vertexShader: WATER_VERTEX,
  fragmentShader: WATER_FRAGMENT,
});

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBottom;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, h));
    col = mix(uBottom, col, smoothstep(-0.25, 0.02, h));
    float sd = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * (pow(sd, 6.0) * 0.32 + pow(sd, 48.0) * 0.55);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// =========================================================================
// ANIMATIONS PAR TUILE
// =========================================================================

interface GlowFx {
  mode: "fire" | "pulse";
  sprite: THREE.Sprite | null;
  mat: THREE.SpriteMaterial | null;
  baseOpacity: number;
  baseScale: number;
  light: THREE.PointLight | null;
  lightBase: number;
  flames: THREE.Object3D[];
  extraMats: Array<{ mat: THREE.MeshBasicMaterial; base: number }>;
  seed: number;
}

interface BobFx {
  obj: THREE.Object3D;
  baseY: number;
  amp: number;
  speed: number;
  phase: number;
}

interface BeamFx {
  obj: THREE.Object3D;
  speed: number;
}

interface TileAnims {
  glows: GlowFx[];
  bobs: BobFx[];
  beams: BeamFx[];
}

function createGlowSprite(
  color: number,
  opacity: number,
  scale: number
): THREE.Sprite {
  const textures = getSharedTextures();
  const mat = new THREE.SpriteMaterial({
    map: textures ? textures.glow : null,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(scale);
  sprite.userData.ownMaterial = true;
  return sprite;
}

// =========================================================================
// FABRIQUES DE DÉCOR
// =========================================================================

function addWater(group: THREE.Group) {
  const bed = new THREE.Mesh(riverBedGeo, MAT.riverBed);
  bed.position.y = -0.02; // sous la surface : l'eau ne laisse jamais voir le lit
  bed.receiveShadow = true;
  const water = new THREE.Mesh(riverWaterGeo, WATER_MAT);
  water.position.y = 0.12;
  group.add(bed, water);
}

function addGrassTuft(group: THREE.Group, seed: number, count: number) {
  for (let i = 0; i < count; i++) {
    const blade = new THREE.Mesh(grassGeo, MAT.grass);
    const a = hash(seed, i, 1) * Math.PI * 2;
    const r = 0.16 + hash(seed, i, 2) * 0.28;
    const sc = 0.6 + hash(seed, i, 6) * 0.5;
    blade.position.set(Math.cos(a) * r, 0.22 + 0.085 * sc, Math.sin(a) * r);
    blade.rotation.set(
      (hash(seed, i, 3) - 0.5) * 0.5,
      hash(seed, i, 4) * 3,
      (hash(seed, i, 5) - 0.5) * 0.5
    );
    blade.scale.setScalar(sc);
    group.add(blade);
  }
}

function createGardenRiver(anim: TileAnims, seed: number): THREE.Group {
  const group = new THREE.Group();
  addWater(group);

  const floes = [
    { x: -0.24, z: -0.16, s: 1.2 },
    { x: 0.2, z: 0.22, s: 0.9 },
    { x: 0.02, z: -0.3, s: 0.7 },
  ];
  floes.forEach((f, i) => {
    const ice = new THREE.Mesh(iceCubeGeo, MAT.ice);
    ice.position.set(f.x, 0.165, f.z);
    ice.scale.setScalar(f.s);
    ice.rotation.y = seed + i;
    group.add(ice);
    anim.bobs.push({
      obj: ice,
      baseY: 0.165,
      amp: 0.012,
      speed: 1.1 + i * 0.25,
      phase: seed * 3 + i,
    });
  });

  return group;
}

function createGardenIceFord(anim: TileAnims, seed: number): THREE.Group {
  const group = new THREE.Group();
  addWater(group);

  const pads = [
    { x: -0.2, z: -0.12, s: 1 },
    { x: 0.18, z: 0.14, s: 0.82 },
  ];
  pads.forEach((p, i) => {
    const pad = new THREE.Mesh(icePadGeo, MAT.ice);
    pad.position.set(p.x, 0.16, p.z);
    pad.scale.setScalar(p.s);
    pad.castShadow = true;
    group.add(pad);
    anim.bobs.push({
      obj: pad,
      baseY: 0.16,
      amp: 0.008,
      speed: 0.9 + i * 0.2,
      phase: seed * 2 + i,
    });
  });

  return group;
}

function createGardenBridge(anim: TileAnims): THREE.Group {
  const group = new THREE.Group();
  addWater(group);

  const beamLeft = new THREE.Mesh(bridgeBeamGeo, MAT.darkWood);
  beamLeft.position.set(-0.36, 0.17, 0);
  const beamRight = new THREE.Mesh(bridgeBeamGeo, MAT.darkWood);
  beamRight.position.set(0.36, 0.17, 0);
  group.add(beamLeft, beamRight);

  const zPositions = [-0.36, -0.12, 0.12, 0.36];
  zPositions.forEach((z) => {
    const plank = new THREE.Mesh(bridgePlankGeo, MAT.wood);
    plank.position.set(0, 0.23, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  });

  const postOffsets = [
    { x: -0.38, z: -0.4 },
    { x: 0.38, z: -0.4 },
    { x: -0.38, z: 0.4 },
    { x: 0.38, z: 0.4 },
  ];
  postOffsets.forEach((po) => {
    const post = new THREE.Mesh(bridgePostGeo, MAT.darkWood);
    post.position.set(po.x, 0.36, po.z);
    post.castShadow = true;
    group.add(post);
  });

  const ropeLeft = new THREE.Mesh(bridgeRopeGeo, MAT.wood);
  ropeLeft.position.set(-0.38, 0.45, 0);
  const ropeRight = new THREE.Mesh(bridgeRopeGeo, MAT.wood);
  ropeRight.position.set(0.38, 0.45, 0);
  group.add(ropeLeft, ropeRight);

  // Petite lanterne du pont (purement décorative)
  const lamp = createGlowSprite(0xffb45c, 0.45, 0.55);
  lamp.position.set(-0.38, 0.62, 0.4);
  group.add(lamp);
  anim.glows.push({
    mode: "pulse",
    sprite: lamp,
    mat: lamp.material as THREE.SpriteMaterial,
    baseOpacity: 0.45,
    baseScale: 0.55,
    light: null,
    lightBase: 0,
    flames: [],
    extraMats: [],
    seed: 0.37,
  });

  return group;
}

function createPine(scale: number, seed: number): THREE.Group {
  const tree = new THREE.Group();
  tree.rotation.y = seed * Math.PI * 2;
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(trunkGeo, MAT.wood);
  trunk.position.y = 0.13;
  trunk.castShadow = true;

  const b1 = new THREE.Mesh(branchTier1Geo, MAT.pine);
  b1.position.y = 0.33;
  b1.castShadow = true;
  const s1 = new THREE.Mesh(snowTier1Geo, MAT.snowCap);
  s1.position.y = 0.385;

  const b2 = new THREE.Mesh(branchTier2Geo, MAT.pine);
  b2.position.y = 0.52;
  b2.castShadow = true;
  const s2 = new THREE.Mesh(snowTier2Geo, MAT.snowCap);
  s2.position.y = 0.565;

  const b3 = new THREE.Mesh(branchTier3Geo, MAT.pine);
  b3.position.y = 0.69;
  const s3 = new THREE.Mesh(snowTier3Geo, MAT.snowCap);
  s3.position.y = 0.73;

  const pom = new THREE.Mesh(pomponGeo, MAT.snowCap);
  pom.position.y = 0.82;

  tree.add(trunk, b1, s1, b2, s2, b3, s3, pom);
  return tree;
}

function createGardenForest(remaining: number, seed: number): THREE.Group {
  const group = new THREE.Group();
  const treeConfigs = [
    { x: -0.22, z: -0.18, scale: 1.08 },
    { x: 0.23, z: -0.08, scale: 0.94 },
    { x: -0.02, z: 0.2, scale: 1.22 },
  ];

  treeConfigs.forEach((c, index) => {
    const isCut = remaining === 0 || (remaining === 1 && index === 2);
    const treeSeed = hash(seed, index, 1);
    if (isCut) {
      const stump = new THREE.Mesh(stumpGeo, MAT.wood);
      stump.position.set(c.x, 0.28, c.z);
      stump.rotation.y = treeSeed * 3;
      stump.castShadow = true;
      const cut = new THREE.Mesh(stumpCapGeo, MAT.woodCut);
      cut.position.set(c.x, 0.385, c.z);
      cut.rotation.y = treeSeed * 2;
      group.add(stump, cut);

      // Petit rondin coupé posé au sol
      const log = new THREE.Mesh(campfireWoodGeo, MAT.darkWood);
      log.position.set(c.x + 0.16, 0.27, c.z + 0.12);
      log.rotation.set(Math.PI / 2, 0, 0.5 + treeSeed);
      group.add(log);
    } else {
      const tree = createPine(c.scale * (0.92 + treeSeed * 0.16), treeSeed);
      tree.position.set(c.x, 0.22, c.z);
      group.add(tree);
    }
  });

  // Congère et caillou décoratifs
  const mound = new THREE.Mesh(snowMoundGeo, MAT.snowCap);
  mound.position.set(0.04, 0.22, -0.02);
  mound.scale.set(0.45, 0.16, 0.45);
  group.add(mound);

  const peb = new THREE.Mesh(rock2Geo, MAT.rock);
  peb.position.set(-0.32, 0.27, 0.3);
  peb.scale.setScalar(0.55);
  peb.rotation.y = seed * 4;
  group.add(peb);

  return group;
}

function createGardenShrub(remaining: number, seed: number): THREE.Group {
  const group = new THREE.Group();

  const mainBush = new THREE.Mesh(mainBushGeo, MAT.bush);
  mainBush.position.set(-0.04, 0.34, 0.02);
  mainBush.scale.set(1.15, 0.95, 1.15);
  mainBush.rotation.y = seed * 3;
  mainBush.castShadow = true;

  const smallBush = new THREE.Mesh(smallBushGeo, MAT.bush);
  smallBush.position.set(0.22, 0.28, -0.16);
  smallBush.rotation.y = seed * 5;
  smallBush.castShadow = true;

  const bushSnow = new THREE.Mesh(bushSnowGeo, MAT.snowCap);
  bushSnow.position.set(-0.04, 0.43, 0.02);
  bushSnow.scale.set(1.25, 0.8, 1.25);

  group.add(mainBush, smallBush, bushSnow);

  const berryCount = remaining >= 2 ? 4 : remaining === 1 ? 2 : 0;
  if (berryCount > 0) {
    const posList = [
      { x: -0.02, y: 0.46, z: 0.2 },
      { x: 0.16, y: 0.38, z: 0.16 },
      { x: -0.2, y: 0.38, z: -0.08 },
      { x: 0.08, y: 0.42, z: -0.18 },
    ];
    for (let i = 0; i < berryCount; i++) {
      const b = new THREE.Mesh(berryGeo, MAT.berry);
      b.position.set(posList[i].x, posList[i].y, posList[i].z);
      group.add(b);
    }
  }

  addGrassTuft(group, seed + remaining * 7, 3);
  return group;
}

function createGardenRock(remaining: number, seed: number): THREE.Group {
  const group = new THREE.Group();

  if (remaining >= 2) {
    const r1 = new THREE.Mesh(rock1Geo, MAT.rock);
    r1.position.set(-0.08, 0.34, 0.02);
    r1.rotation.set(0.2, 0.6 + seed, 0.1);
    r1.castShadow = true;

    const cap = new THREE.Mesh(rockCapGeo, MAT.snowCap);
    cap.position.set(-0.08, 0.5, 0.02);

    const r2 = new THREE.Mesh(rock2Geo, MAT.rock);
    r2.position.set(0.22, 0.27, -0.14);
    r2.rotation.y = seed * 4;
    r2.castShadow = true;

    group.add(r1, cap, r2);
  } else if (remaining === 1) {
    const r = new THREE.Mesh(rockMedGeo, MAT.rock);
    r.position.set(0, 0.3, 0);
    r.rotation.y = seed * 3;
    r.castShadow = true;
    const cap = new THREE.Mesh(rockCapGeo, MAT.snowCap);
    cap.position.set(0, 0.42, 0);
    cap.scale.setScalar(0.85);
    group.add(r, cap);
  } else {
    const p = new THREE.Mesh(pebbleGeo, MAT.rock);
    p.scale.set(1.2, 0.4, 1.2);
    p.position.set(0, 0.24, 0);
    p.rotation.y = seed * 2;
    group.add(p);
  }

  addGrassTuft(group, seed + 13, 1);
  return group;
}

function createGardenRuins(seed: number): THREE.Group {
  const group = new THREE.Group();

  const p1 = new THREE.Mesh(ruinPillar1Geo, MAT.ruinStone);
  p1.position.set(-0.18, 0.52, -0.18);
  p1.castShadow = true;

  const p2 = new THREE.Mesh(ruinPillar2Geo, MAT.ruinStone);
  p2.position.set(0.18, 0.41, -0.18);
  p2.castShadow = true;

  const lintel = new THREE.Mesh(ruinLintelGeo, MAT.ruinStone);
  lintel.position.set(0, 0.74, -0.18);
  lintel.castShadow = true;

  // Bloc tombé et débris
  const block = new THREE.Mesh(ruinBlockGeo, MAT.ruinStone);
  block.position.set(0.2, 0.28, 0.18);
  block.rotation.set(0.2, seed + 0.6, 0.35);
  block.castShadow = true;

  const rubble = new THREE.Mesh(pebbleGeo, MAT.rock);
  rubble.position.set(-0.24, 0.25, 0.22);
  rubble.scale.setScalar(0.7);
  rubble.rotation.y = seed * 3;

  group.add(p1, p2, lintel, block, rubble);
  return group;
}

function createGardenJournal(isCollected: boolean, anim: TileAnims): THREE.Group {
  const group = new THREE.Group();

  const pedestal = new THREE.Mesh(journalPedestalGeo, MAT.stoneDark);
  pedestal.position.y = 0.33;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  const aura = new THREE.Mesh(
    journalRingGeo,
    isCollected ? MAT.auraDim : MAT.aura
  );
  aura.position.y = 0.235;
  group.add(aura);

  const book = new THREE.Group();
  book.position.y = 0.52;
  const cover = new THREE.Mesh(
    journalParchmentGeo,
    isCollected ? MAT.goldDim : MAT.paper
  );
  cover.rotation.set(0.16, 0.22, 0);
  cover.castShadow = true;
  const seal = new THREE.Mesh(journalSealGeo, isCollected ? MAT.goldDim : MAT.gold);
  seal.position.set(0, 0.06, 0.02);
  book.add(cover, seal);
  group.add(book);

  if (!isCollected) {
    anim.bobs.push({
      obj: book,
      baseY: 0.52,
      amp: 0.03,
      speed: 1.7,
      phase: 1.2,
    });

    const beacon = new THREE.Mesh(
      beaconGeo,
      basic({
        color: 0xffc65c,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    beacon.position.y = 0.95;
    const beaconMat = beacon.material as THREE.MeshBasicMaterial;
    beacon.userData.ownMaterial = true;
    group.add(beacon);

    const sprite = createGlowSprite(0xffb347, 0.6, 1.3);
    sprite.position.set(0, 0.62, 0);
    group.add(sprite);

    const light = new THREE.PointLight(0xffbe5c, 2.6, 3.4, 2);
    light.position.set(0, 0.7, 0);
    group.add(light);

    anim.glows.push({
      mode: "pulse",
      sprite,
      mat: sprite.material as THREE.SpriteMaterial,
      baseOpacity: 0.55,
      baseScale: 1.3,
      light,
      lightBase: 2.6,
      flames: [],
      extraMats: [{ mat: beaconMat, base: 0.42 }],
      seed: 0.71,
    });
  }

  return group;
}

function createGardenLighthouse(isLit: boolean, anim: TileAnims): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(lhBaseGeo, MAT.stone);
  base.position.y = 0.3;
  base.castShadow = true;
  base.receiveShadow = true;

  const t1 = new THREE.Mesh(lhTower1Geo, MAT.lighthouseRed);
  t1.position.y = 0.64;
  t1.castShadow = true;
  const t2 = new THREE.Mesh(lhTower2Geo, MAT.lighthouseWhite);
  t2.position.y = 1.04;
  t2.castShadow = true;
  const t3 = new THREE.Mesh(lhTower3Geo, MAT.lighthouseRed);
  t3.position.y = 1.44;
  t3.castShadow = true;

  const gallery = new THREE.Mesh(lhGalleryGeo, MAT.stoneDark);
  gallery.position.y = 1.65;

  const lantern = new THREE.Mesh(
    lhLanternGeo,
    isLit ? MAT.lanternGlass : MAT.stoneDark
  );
  lantern.position.y = 1.82;

  const roof = new THREE.Mesh(lhRoofGeo, MAT.stoneDark);
  roof.position.y = 2.12;

  const door = new THREE.Mesh(lhDoorGeo, MAT.darkWood);
  door.position.set(0, 0.48, 0.47);

  const w1 = new THREE.Mesh(lhWindowGeo, isLit ? MAT.lanternGlass : MAT.metal);
  w1.position.set(0, 1.04, 0.37);
  const w2 = new THREE.Mesh(lhWindowGeo, isLit ? MAT.lanternGlass : MAT.metal);
  w2.position.set(0, 1.44, 0.31);

  group.add(base, t1, t2, t3, gallery, lantern, roof, door, w1, w2);

  if (isLit) {
    // Faisceau tournant + lueur + lumière chaude
    const beamGroup = new THREE.Group();
    beamGroup.position.y = 1.82;
    const b1 = new THREE.Mesh(lhBeamGeo, MAT.beam);
    const b2 = new THREE.Mesh(lhBeamGeo, MAT.beam);
    b2.rotation.y = Math.PI;
    beamGroup.add(b1, b2);
    group.add(beamGroup);
    anim.beams.push({ obj: beamGroup, speed: 0.55 });

    const sprite = createGlowSprite(0xffc773, 0.85, 3.2);
    sprite.position.set(0, 1.82, 0);
    group.add(sprite);

    const light = new THREE.PointLight(0xffc773, 16, 10, 2);
    light.position.set(0, 1.9, 0);
    group.add(light);

    anim.glows.push({
      mode: "pulse",
      sprite,
      mat: sprite.material as THREE.SpriteMaterial,
      baseOpacity: 0.8,
      baseScale: 3.2,
      light,
      lightBase: 16,
      flames: [],
      extraMats: [],
      seed: 0.23,
    });
  } else {
    // Veilleuse froide du phare éteint
    const sprite = createGlowSprite(0x8fb6ff, 0.22, 1.1);
    sprite.position.set(0, 1.82, 0);
    group.add(sprite);
    anim.glows.push({
      mode: "pulse",
      sprite,
      mat: sprite.material as THREE.SpriteMaterial,
      baseOpacity: 0.22,
      baseScale: 1.1,
      light: null,
      lightBase: 0,
      flames: [],
      extraMats: [],
      seed: 0.53,
    });
  }

  return group;
}

function createCampfire(
  anim: TileAnims,
  seed: number,
  withLight: boolean
): THREE.Group {
  const group = new THREE.Group();

  // Cercle de pierres
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + seed;
    const stone = new THREE.Mesh(stoneRingGeo, MAT.stone);
    const s = 0.8 + hash(i, seed, 3) * 0.5;
    stone.position.set(Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17);
    stone.scale.setScalar(s);
    stone.rotation.set(hash(i, seed, 1) * 3, hash(i, seed, 2) * 3, 0);
    stone.castShadow = true;
    group.add(stone);
  }

  // Bûches croisées
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / 3) * Math.PI * 2 + seed;
    const log = new THREE.Mesh(campfireWoodGeo, MAT.darkWood);
    log.position.set(0.09, 0.09, 0);
    log.rotation.z = Math.PI / 2 - 0.32;
    log.castShadow = true;
    pivot.add(log);
    group.add(pivot);
  }

  const outer = new THREE.Mesh(campfireFlameOuterGeo, MAT.flameOuter);
  outer.position.y = 0.2;
  const inner = new THREE.Mesh(campfireFlameInnerGeo, MAT.flameInner);
  inner.position.y = 0.17;
  group.add(outer, inner);

  const sprite = createGlowSprite(0xff9a3c, 0.6, 1.5);
  sprite.position.set(0, 0.24, 0);
  group.add(sprite);

  let light: THREE.PointLight | null = null;
  if (withLight) {
    light = new THREE.PointLight(0xff9a3c, 6, 6.5, 2);
    light.position.set(0, 0.38, 0);
    group.add(light);
  }

  anim.glows.push({
    mode: "fire",
    sprite,
    mat: sprite.material as THREE.SpriteMaterial,
    baseOpacity: 0.6,
    baseScale: 1.5,
    light,
    lightBase: 6,
    flames: [outer, inner],
    extraMats: [],
    seed,
  });

  return group;
}

// =========================================================================
// PERSONNAGE (EXPLORATEUR) + SQUELETTE D'ANIMATION
// =========================================================================

interface ExplorerRig {
  root: THREE.Group;
  bob: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  lanternPivot: THREE.Group;
  lanternLight: THREE.PointLight;
}

function createCuteExplorer(): ExplorerRig {
  const root = new THREE.Group();
  const bob = new THREE.Group();
  root.add(bob);

  // Ombre de contact (toujours présente, remplace les ombres GPU sur mobile)
  const textures = getSharedTextures();
  if (textures) {
    const shadowMat = new THREE.MeshBasicMaterial({
      map: textures.shadow,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(expShadowGeo, shadowMat);
    shadow.scale.set(1.5, 1, 1.5);
    shadow.position.y = 0.045;
    shadow.userData.ownMaterial = true;
    root.add(shadow);
  }

  // Jambes
  const legL = new THREE.Group();
  const legR = new THREE.Group();
  legL.position.set(-0.085, 0.36, 0);
  legR.position.set(0.085, 0.36, 0);
  for (const leg of [legL, legR]) {
    const legMesh = new THREE.Mesh(expLegGeo, MAT.coatTrim);
    legMesh.position.y = -0.09;
    legMesh.castShadow = true;
    const boot = new THREE.Mesh(expBootGeo, MAT.boot);
    boot.position.set(0, -0.2, 0.025);
    boot.castShadow = true;
    leg.add(legMesh, boot);
  }
  bob.add(legL, legR);

  // Torse
  const torso = new THREE.Group();
  const body = new THREE.Mesh(expBodyGeo, MAT.coat);
  body.position.y = 0.58;
  body.castShadow = true;
  torso.add(body);

  // Sac à dos + couverture roulée
  const bag = new THREE.Mesh(expBagGeo, MAT.bag);
  bag.position.set(0, 0.62, -0.17);
  bag.castShadow = true;
  const roll = new THREE.Mesh(expRollGeo, MAT.fur);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.79, -0.18);
  torso.add(bag, roll);

  // Bras
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  armL.position.set(-0.2, 0.74, 0);
  armR.position.set(0.2, 0.74, 0);
  for (const arm of [armL, armR]) {
    const armMesh = new THREE.Mesh(expArmGeo, MAT.coat);
    armMesh.position.y = -0.09;
    armMesh.rotation.z = arm === armL ? -0.18 : 0.18;
    armMesh.castShadow = true;
    arm.add(armMesh);
  }
  torso.add(armL, armR);

  // Lanterne tenue dans la main droite
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, -0.2, 0.02);
  const lanternGlass = new THREE.Mesh(expLanternGeo, MAT.lanternGlass);
  lanternGlass.position.y = -0.08;
  const lanternTop = new THREE.Mesh(expLanternTopGeo, MAT.metal);
  lanternTop.position.y = -0.005;
  const lanternBase = new THREE.Mesh(expLanternTopGeo, MAT.metal);
  lanternBase.rotation.x = Math.PI;
  lanternBase.position.y = -0.155;
  const lanternLight = new THREE.PointLight(0xffcf7a, 2.6, 3.6, 2);
  lanternLight.position.set(0, -0.08, 0.05);
  lanternPivot.add(lanternGlass, lanternTop, lanternBase, lanternLight);
  if (textures) {
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 5),
      basic({
        color: 0xffc46b,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    halo.position.y = -0.08;
    halo.userData.ownMaterial = true;
    lanternPivot.add(halo);
  }
  armR.add(lanternPivot);

  // Tête
  const head = new THREE.Group();
  head.position.y = 0.96;
  const skull = new THREE.Mesh(expHeadGeo, MAT.coat);
  skull.castShadow = true;
  const face = new THREE.Mesh(expFaceGeo, MAT.skin);
  face.position.set(0, -0.015, 0.085);
  const hood = new THREE.Mesh(expHoodGeo, MAT.coat);
  hood.position.y = 0.01;
  hood.rotation.x = -0.15;
  const fur = new THREE.Mesh(expFurGeo, MAT.fur);
  fur.position.set(0, -0.02, 0.02);
  fur.rotation.x = Math.PI / 2;
  const hat = new THREE.Mesh(expHatGeo, MAT.coatTrim);
  hat.position.y = 0.2;
  const pom = new THREE.Mesh(expPomGeo, MAT.fur);
  pom.position.y = 0.3;
  const eyeL = new THREE.Mesh(expEyeGeo, MAT.eye);
  eyeL.position.set(-0.055, 0.01, 0.195);
  const eyeR = new THREE.Mesh(expEyeGeo, MAT.eye);
  eyeR.position.set(0.055, 0.01, 0.195);
  head.add(skull, face, hood, fur, hat, pom, eyeL, eyeR);

  torso.add(head);
  bob.add(torso);

  root.scale.setScalar(0.86);

  return { root, bob, legL, legR, armL, armR, lanternPivot, lanternLight };
}

// =========================================================================
// MÉTÉO (NEIGE, BLIZZARD, BRAISES, BRUME)
// =========================================================================

interface SnowLayer {
  points: THREE.Points;
  geo: THREE.BufferGeometry;
  mat: THREE.PointsMaterial;
  positions: Float32Array;
  speeds: Float32Array;
  count: number;
}

interface EmberLayer {
  points: THREE.Points;
  geo: THREE.BufferGeometry;
  mat: THREE.PointsMaterial;
  positions: Float32Array;
  data: Float32Array;
  count: number;
}

interface MistLayer {
  sprites: THREE.Sprite[];
  mat: THREE.SpriteMaterial | null;
}

interface WeatherRig {
  snow: SnowLayer;
  blizzard: SnowLayer;
  embers: EmberLayer;
  mist: MistLayer;
}

function createSnowLayer(
  count: number,
  size: number,
  opacity: number,
  map: THREE.Texture | null
): SnowLayer {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 28;
    positions[i * 3 + 1] = Math.random() * 12;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    speeds[i] = 0.6 + Math.random() * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size,
    map,
    transparent: true,
    opacity,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, geo, mat, positions, speeds, count };
}

function createEmberLayer(
  count: number,
  map: THREE.Texture | null
): EmberLayer {
  const positions = new Float32Array(count * 3);
  const data = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = Math.random() * 4.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    data[i * 2] = 0.25 + Math.random() * 0.55; // vitesse d'ascension
    data[i * 2 + 1] = Math.random() * Math.PI * 2; // phase
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffa04a,
    size: 0.15,
    map,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    toneMapped: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, geo, mat, positions, data, count };
}

function createWeather(
  scene: THREE.Scene,
  quality: QualitySettings
): WeatherRig {
  const textures = getSharedTextures();
  const dot = textures ? textures.dot : null;
  const glow = textures ? textures.glow : null;

  const snow = createSnowLayer(quality.snowCount, 0.11, 0.78, dot);
  const blizzard = createSnowLayer(quality.blizzardCount, 0.12, 0.0, dot);
  blizzard.points.visible = false;
  const embers = createEmberLayer(quality.emberCount, glow);

  const mistMat = new THREE.SpriteMaterial({
    map: glow,
    color: 0xd8e6f7,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
    blending: THREE.NormalBlending,
    toneMapped: false,
  });
  const mistSprites: THREE.Sprite[] = [];
  for (let i = 0; i < quality.mistCount; i++) {
    const s = new THREE.Sprite(mistMat);
    s.scale.set(15 + i * 3, 5.5 + i, 1);
    s.position.set(
      (hash(i, 1, 4) - 0.5) * 18,
      1.1 + i * 0.5,
      (hash(i, 2, 5) - 0.5) * 18
    );
    s.renderOrder = 2;
    scene.add(s);
    mistSprites.push(s);
  }

  scene.add(snow.points, blizzard.points, embers.points);
  return { snow, blizzard, embers, mist: { sprites: mistSprites, mat: mistMat } };
}

// =========================================================================
// NETTOYAGE GPU
// =========================================================================

function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const anyO = o as unknown as {
      isLight?: boolean;
      dispose?: () => void;
      material?: THREE.Material | THREE.Material[];
      userData?: { ownMaterial?: boolean };
    };
    if (anyO.isLight && typeof anyO.dispose === "function") anyO.dispose();
    if (anyO.userData?.ownMaterial) {
      const mat = anyO.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    }
  });
  for (let i = obj.children.length - 1; i >= 0; i--) {
    obj.remove(obj.children[i]);
  }
}

// =========================================================================
// ÉTAT D'ATMOSPHÈRE (COURANT, INTERPOLÉ)
// =========================================================================

interface AtmosphereState {
  day: number;
  blizzard: number;
  top: THREE.Color;
  horizon: THREE.Color;
  fog: THREE.Color;
  sun: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  sunIntensity: number;
  hemiIntensity: number;
  fogDensity: number;
  exposure: number;
  sunDir: THREE.Vector3;
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _sunDawn = new THREE.Vector3(0.55, 0.3, 0.62).normalize();
const _sunNight = new THREE.Vector3(-0.45, 0.62, 0.5).normalize();
const _sunBlizzard = new THREE.Vector3(0.2, 0.8, 0.3).normalize();
const _sunTarget = new THREE.Vector3();

// =========================================================================
// COMPOSANT PRINCIPAL
// =========================================================================

export const GameMap3D: React.FC<GameMap3DProps> = ({
  tiles,
  exploredTiles,
  playerX,
  playerY,
  lighthouseLit,
  collectedJournals,
  onTileClick,
  isBlizzard = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const tileMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const playerMeshRef = useRef<THREE.Group | null>(null);
  const rigRef = useRef<ExplorerRig | null>(null);
  const animFrameIdRef = useRef<number>(0);
  const animRef = useRef<TileAnims>({ glows: [], bobs: [], beams: [] });

  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    currentLookY: 0.55,
    distance: 12.5,
    angleY: 0,
    angleX: Math.PI / 3.4,
    lastMouseX: 0,
    lastMouseY: 0,
  });

  const moveRef = useRef({
    face: 0,
    targetFace: 0,
    phase: 0,
    prevX: playerX,
    prevY: playerY,
    lastMoveAt: -10,
  });

  const propsRef = useRef({
    playerX,
    playerY,
    lighthouseLit,
    isBlizzard,
    onTileClick,
    tiles,
    exploredTiles,
    collectedJournals,
  });

  useEffect(() => {
    propsRef.current = {
      playerX,
      playerY,
      lighthouseLit,
      isBlizzard,
      onTileClick,
      tiles,
      exploredTiles,
      collectedJournals,
    };
  }, [
    playerX,
    playerY,
    lighthouseLit,
    isBlizzard,
    onTileClick,
    tiles,
    exploredTiles,
    collectedJournals,
  ]);

  useEffect(() => {
    orbitRef.current.targetX = playerX;
    orbitRef.current.targetZ = playerY;
  }, [playerX, playerY]);

  // -----------------------------------------------------------------------
  // MONTAGE INITIAL
  // -----------------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const quality = detectQuality();
    const textures = getSharedTextures();

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    // --- Scène, caméra, rendu ---
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(PAL.night.fog, PAL.night.fogDensity);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 150);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: quality.antialias,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(quality.pixelRatio);
    renderer.shadowMap.enabled = quality.shadows;
    renderer.shadowMap.type = quality.shadowType;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.style.display = "block";
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // --- Lumières ---
    const hemi = new THREE.HemisphereLight(0x4b64a0, 0x151d31, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xa8c2f0, 1.1);
    sun.castShadow = quality.shadows;
    if (quality.shadows) {
      sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
      sun.shadow.camera.left = -9;
      sun.shadow.camera.right = 9;
      sun.shadow.camera.top = 9;
      sun.shadow.camera.bottom = -9;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 70;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.03;
    }
    scene.add(sun);
    scene.add(sun.target);

    // --- Ciel en dégradé ---
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Vector3(0.03, 0.05, 0.11) },
        uHorizon: { value: new THREE.Vector3(0.14, 0.21, 0.37) },
        uBottom: { value: new THREE.Vector3(0.1, 0.15, 0.26) },
        uSunColor: { value: new THREE.Vector3(1.0, 0.72, 0.42) },
        uSunDir: { value: new THREE.Vector3(0.55, 0.3, 0.62).normalize() },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    scene.add(sky);

    // --- Étoiles (visibles la nuit, masquées par l'aube / le blizzard) ---
    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const a = hash(i, 3, 7) * Math.PI * 2;
      const e = 0.18 + hash(i, 5, 9) * 1.2;
      const r = 62;
      starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      starPos[i * 3 + 1] = Math.sin(e) * r;
      starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xdfe8ff,
      size: 0.55,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false,
      toneMapped: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    stars.renderOrder = -9;
    scene.add(stars);

    // --- Sol lointain + montagnes ---
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 260),
      MAT.ground
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.42;
    ground.receiveShadow = true;
    scene.add(ground);

    const mountains = new THREE.Group();
    for (let i = 0; i < quality.mountainCount; i++) {
      const a = (i / quality.mountainCount) * Math.PI * 2 + hash(i, 7, 2) * 0.16;
      const r = 34 + hash(i, 3, 5) * 10;
      const h = 7 + hash(i, 5, 1) * 9;
      const w = 7 + hash(i, 11, 2) * 7;
      const m = new THREE.Mesh(mountainGeo, MAT.mountain);
      m.position.set(Math.cos(a) * r, h / 2 - 1.4, Math.sin(a) * r);
      m.scale.set(w, h, w);
      m.rotation.y = hash(i, 13, 3) * Math.PI;
      mountains.add(m);
    }
    scene.add(mountains);

    // --- Météo ---
    const weather = createWeather(scene, quality);

    // --- Personnage ---
    const rig = createCuteExplorer();
    rig.root.position.set(playerX, tileElevation(playerX, playerY) + 0.2, playerY);
    scene.add(rig.root);
    rigRef.current = rig;
    playerMeshRef.current = rig.root;

    // --- Grille de tuiles ---
    const tileMap = new Map<string, THREE.Group>();
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, tileElevation(x, y), y);
        group.userData = { x, y, key };

        const slab = new THREE.Mesh(slabGeo, MAT.fog);
        slab.position.y = -0.18; // dessus de dalle à y local +0.22
        slab.receiveShadow = true;
        group.add(slab);

        const frame = new THREE.LineSegments(borderGeo, MAT.frame);
        frame.visible = false;
        group.add(frame);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // --- État d'atmosphère courant ---
    const atmos: AtmosphereState = {
      day: 0,
      blizzard: 0,
      top: new THREE.Color(PAL.night.top),
      horizon: new THREE.Color(PAL.night.horizon),
      fog: new THREE.Color(PAL.night.fog),
      sun: new THREE.Color(PAL.night.sun),
      hemiSky: new THREE.Color(PAL.night.hemiSky),
      hemiGround: new THREE.Color(PAL.night.hemiGround),
      sunIntensity: PAL.night.sunIntensity,
      hemiIntensity: PAL.night.hemiIntensity,
      fogDensity: PAL.night.fogDensity,
      exposure: PAL.night.exposure,
      sunDir: _sunNight.clone(),
    };

    // --- Boucle d'animation ---
    let isRunning = true;
    let last = performance.now();

    const animate = () => {
      if (!isRunning) return;
      animFrameIdRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const t = now / 1000;
      const props = propsRef.current;
      const orb = orbitRef.current;

      // ---- Caméra lissée ----
      const kCam = 1 - Math.exp(-dt * 5.0);
      orb.currentX += (orb.targetX - orb.currentX) * kCam;
      orb.currentZ += (orb.targetZ - orb.currentZ) * kCam;

      const camX =
        orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camBaseY = Math.max(3.5, orb.distance * Math.sin(orb.angleX));
      const camZ =
        orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      const lookTargetY = tileElevation(orb.targetX, orb.targetZ) + 0.62;
      orb.currentLookY += (lookTargetY - orb.currentLookY) * kCam;
      camera.position.set(camX, camBaseY + orb.currentLookY * 0.4, camZ);
      camera.lookAt(orb.currentX, orb.currentLookY, orb.currentZ);

      sky.position.copy(camera.position);
      stars.position.copy(camera.position);

      // ---- Atmosphère (nuit polaire <-> aube dorée <-> blizzard) ----
      const kAtmo = 1 - Math.exp(-dt * 1.8);
      const dayTarget = props.lighthouseLit ? 1 : 0;
      const blizTarget = props.isBlizzard ? 1 : 0;
      atmos.day += (dayTarget - atmos.day) * kAtmo;
      atmos.blizzard += (blizTarget - atmos.blizzard) * kAtmo;
      const day = atmos.day;
      const bliz = atmos.blizzard;

      for (const key of ATMOS_COLOR_KEYS) {
        _cA.setHex(PAL.night[key]).lerp(_cB.setHex(PAL.dawn[key]), day);
        _cA.lerp(_cB.setHex(PAL.blizzard[key]), bliz);
        atmos[key].lerp(_cA, kAtmo);
      }
      for (const key of ATMOS_NUMBER_KEYS) {
        const nightVal = PAL.night[key];
        const dawnVal = PAL.dawn[key];
        const blizVal = PAL.blizzard[key];
        const target = lerp(lerp(nightVal, dawnVal, day), blizVal, bliz);
        atmos[key] += (target - atmos[key]) * kAtmo;
      }
      _sunTarget
        .copy(_sunNight)
        .lerp(_sunDawn, day)
        .lerp(_sunBlizzard, bliz)
        .normalize();
      atmos.sunDir.lerp(_sunTarget, kAtmo).normalize();

      const fog = scene.fog as THREE.FogExp2;
      fog.color.copy(atmos.fog);
      fog.density = atmos.fogDensity;

      hemi.color.copy(atmos.hemiSky);
      hemi.groundColor.copy(atmos.hemiGround);
      hemi.intensity = atmos.hemiIntensity;
      sun.color.copy(atmos.sun);
      sun.intensity = atmos.sunIntensity;
      renderer.toneMappingExposure = atmos.exposure;

      // Position du soleil (rasant à l'aube → longues ombres douces)
      const sunFocusY = orb.currentLookY;
      sun.target.position.set(orb.currentX, sunFocusY, orb.currentZ);
      sun.position
        .set(orb.currentX, sunFocusY, orb.currentZ)
        .addScaledVector(atmos.sunDir, 30);
      sun.target.updateMatrixWorld();

      // Ciel (couleurs sRGB brutes pour le shader)
      _cA.copy(atmos.top).convertLinearToSRGB();
      skyMat.uniforms.uTop.value.set(_cA.r, _cA.g, _cA.b);
      _cA.copy(atmos.horizon).convertLinearToSRGB();
      skyMat.uniforms.uHorizon.value.set(_cA.r, _cA.g, _cA.b);
      _cA.copy(atmos.fog).convertLinearToSRGB();
      skyMat.uniforms.uBottom.value.set(_cA.r, _cA.g, _cA.b);
      _cA.copy(atmos.sun).convertLinearToSRGB();
      skyMat.uniforms.uSunColor.value.set(_cA.r, _cA.g, _cA.b);
      skyMat.uniforms.uSunDir.value.copy(atmos.sunDir);

      starMat.opacity = Math.max(0, (1 - day) * (1 - bliz) * 0.9);

      // Sol lointain = couleur du brouillard (neige qui se fond dans la brume) ;
      // montagnes = silhouettes légèrement plus sombres que la brume.
      MAT.ground.color.copy(atmos.fog).multiplyScalar(0.9);
      MAT.mountain.color.copy(atmos.fog).multiplyScalar(0.8);

      // Eau : teinte + brouillard
      WATER_MAT.uniforms.uTime.value = t;
      const waterMix = (out: THREE.Vector3, key: "deep" | "shallow") => {
        const n = WATER_PAL.night[key];
        const d = WATER_PAL.dawn[key];
        const b = WATER_PAL.blizzard[key];
        for (let i = 0; i < 3; i++) {
          const v = n[i] + (d[i] - n[i]) * day;
          out.setComponent(i, v + (b[i] - v) * bliz);
        }
      };
      waterMix(WATER_MAT.uniforms.uDeep.value as THREE.Vector3, "deep");
      waterMix(WATER_MAT.uniforms.uShallow.value as THREE.Vector3, "shallow");
      _cA.copy(atmos.fog).convertLinearToSRGB();
      (WATER_MAT.uniforms.uFogColor.value as THREE.Vector3).set(
        _cA.r,
        _cA.g,
        _cA.b
      );
      WATER_MAT.uniforms.uFogDensity.value = atmos.fogDensity;

      // ---- Météo ----
      const wind = 0.35 + bliz * 3.6;
      const wrapArea = 26;
      const px = orb.currentX;
      const pz = orb.currentZ;

      const stepSnow = (layer: SnowLayer, fall: number, windScale: number) => {
        const arr = layer.positions;
        for (let i = 0; i < layer.count; i++) {
          const ix = i * 3;
          arr[ix + 1] -= layer.speeds[i] * fall * dt;
          arr[ix] += wind * windScale * dt;
          arr[ix + 2] += wind * windScale * 0.35 * dt;
          if (arr[ix + 1] < -0.3) {
            arr[ix + 1] = 10 + Math.random() * 4;
            arr[ix] = px + (Math.random() - 0.5) * wrapArea;
            arr[ix + 2] = pz + (Math.random() - 0.5) * wrapArea;
          }
          if (Math.abs(arr[ix] - px) > wrapArea * 0.6) {
            arr[ix] = px + (Math.random() - 0.5) * wrapArea;
          }
          if (Math.abs(arr[ix + 2] - pz) > wrapArea * 0.6) {
            arr[ix + 2] = pz + (Math.random() - 0.5) * wrapArea;
          }
        }
        layer.geo.attributes.position.needsUpdate = true;
      };

      stepSnow(weather.snow, 1.1, 0.25);
      weather.snow.mat.opacity = 0.72 + bliz * 0.18;

      weather.blizzard.points.visible = bliz > 0.02;
      if (bliz > 0.02) {
        stepSnow(weather.blizzard, 1.6, 1.0);
        weather.blizzard.mat.opacity = 0.85 * Math.min(1, bliz * 1.4);
      }

      // Braises flottantes
      const em = weather.embers;
      for (let i = 0; i < em.count; i++) {
        const ix = i * 3;
        const speed = em.data[i * 2];
        const phase = em.data[i * 2 + 1];
        em.positions[ix + 1] += speed * dt;
        em.positions[ix] +=
          Math.sin(t * 1.3 + phase) * 0.14 * dt + wind * 0.04 * dt;
        em.positions[ix + 2] += Math.cos(t * 1.1 + phase) * 0.12 * dt;
        if (em.positions[ix + 1] > 5.5) {
          em.positions[ix + 1] = 0.1 + Math.random() * 0.4;
          em.positions[ix] = px + (Math.random() - 0.5) * 18;
          em.positions[ix + 2] = pz + (Math.random() - 0.5) * 18;
        }
        if (Math.abs(em.positions[ix] - px) > 11) {
          em.positions[ix] = px + (Math.random() - 0.5) * 18;
        }
        if (Math.abs(em.positions[ix + 2] - pz) > 11) {
          em.positions[ix + 2] = pz + (Math.random() - 0.5) * 18;
        }
      }
      em.geo.attributes.position.needsUpdate = true;
      em.mat.opacity = (0.75 + 0.15 * Math.sin(t * 2.1)) * (1 - bliz * 0.55);

      // Brume dérivante
      if (weather.mist.mat) {
        weather.mist.mat.opacity = 0.045 + bliz * 0.16;
        for (let i = 0; i < weather.mist.sprites.length; i++) {
          const s = weather.mist.sprites[i];
          s.position.x += (wind * 0.18 + 0.08) * dt;
          s.position.z += wind * 0.05 * dt;
          if (s.position.x - px > 13) s.position.x = px - 13;
          if (s.position.x - px < -13) s.position.x = px + 13;
          if (s.position.z - pz > 13) s.position.z = pz - 13;
          if (s.position.z - pz < -13) s.position.z = pz + 13;
        }
      }

      // ---- Animations des décors (feux, sanctuaires, phare, glaces) ----
      const anim = animRef.current;
      for (let i = 0; i < anim.glows.length; i++) {
        const g = anim.glows[i];
        if (g.mode === "fire") {
          const n =
            Math.sin(t * 7 + g.seed * 10) * 0.5 +
            Math.sin(t * 13.3 + g.seed * 5) * 0.5;
          if (g.flames.length > 0) {
            g.flames[0].scale.set(1 + n * 0.08, 1 + n * 0.14, 1 + n * 0.08);
            if (g.flames[1]) {
              g.flames[1].scale.set(1 - n * 0.06, 1 + n * 0.18, 1 - n * 0.06);
            }
          }
          if (g.mat) g.mat.opacity = g.baseOpacity * (0.8 + n * 0.2);
          if (g.sprite) g.sprite.scale.setScalar(g.baseScale * (0.9 + n * 0.12));
          if (g.light) g.light.intensity = g.lightBase * (0.78 + n * 0.3);
        } else {
          const s = 0.8 + 0.2 * Math.sin(t * 2.2 + g.seed * 6);
          if (g.mat) g.mat.opacity = g.baseOpacity * s;
          if (g.sprite) g.sprite.scale.setScalar(g.baseScale * (0.92 + 0.1 * s));
          if (g.light) g.light.intensity = g.lightBase * s;
          for (let k = 0; k < g.extraMats.length; k++) {
            const e = g.extraMats[k];
            e.mat.opacity =
              e.base * (0.52 + 0.48 * Math.sin(t * 3 + g.seed * 4));
          }
        }
      }
      for (let i = 0; i < anim.bobs.length; i++) {
        const b = anim.bobs[i];
        b.obj.position.y = b.baseY + Math.sin(t * b.speed + b.phase) * b.amp;
      }
      for (let i = 0; i < anim.beams.length; i++) {
        const b = anim.beams[i];
        b.obj.rotation.y = t * b.speed;
      }

      // ---- Personnage : déplacement, inclinaison, marche, lanterne ----
      const mv = moveRef.current;
      const isMoving = t - mv.lastMoveAt < 0.32;
      mv.phase += dt * (isMoving ? 10 : 0);
      let diff = mv.targetFace - mv.face;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      mv.face += diff * (1 - Math.exp(-dt * 9));
      rig.root.rotation.y = mv.face;

      const swing = isMoving ? Math.sin(mv.phase) : 0;
      rig.bob.position.y =
        Math.abs(swing) * (isMoving ? 0.045 : 0) + Math.sin(t * 1.8) * 0.008;
      rig.legL.rotation.x = swing * 0.55;
      rig.legR.rotation.x = -swing * 0.55;
      rig.armL.rotation.x = -swing * 0.4;
      rig.armR.rotation.x = swing * 0.22;
      rig.lanternPivot.rotation.x = -swing * 0.38 + Math.sin(t * 1.4) * 0.04;
      rig.bob.rotation.z = isMoving ? Math.sin(mv.phase) * 0.03 : 0;
      rig.lanternLight.intensity = 2.6 * (0.9 + 0.1 * Math.sin(t * 5.3));

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // NETTOYAGE COMPLET AU DÉMONTAGE
    return () => {
      isRunning = false;
      cancelAnimationFrame(animFrameIdRef.current);
      resizeObserver.disconnect();

      // Libère les objets propres aux tuiles (matériaux clonés, lumières)
      tileMap.forEach((group) => {
        for (let i = group.children.length - 1; i >= 2; i--) {
          disposeHierarchy(group.children[i]);
        }
      });
      tileMap.clear();

      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();

      ground.geometry.dispose();
      if (weather.mist.mat) weather.mist.mat.dispose();
      weather.snow.geo.dispose();
      weather.blizzard.geo.dispose();
      weather.embers.geo.dispose();
      starGeo.dispose();
      starMat.dispose();
      skyMat.dispose();
      disposeHierarchy(rig.root);
      void textures;
      scene.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -----------------------------------------------------------------------
  // MISE À JOUR DES TUILES
  // -----------------------------------------------------------------------
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const anim = animRef.current;
    anim.glows.length = 0;
    anim.bobs.length = 0;
    anim.beams.length = 0;

    if (playerMeshRef.current) {
      playerMeshRef.current.position.x = playerX;
      playerMeshRef.current.position.z = playerY;
      playerMeshRef.current.position.y = tileElevation(playerX, playerY) + 0.2;
    }

    // Orientation du personnage vers le dernier déplacement
    const mv = moveRef.current;
    if (mv.prevX !== playerX || mv.prevY !== playerY) {
      const dx = playerX - mv.prevX;
      const dz = playerY - mv.prevY;
      if (dx !== 0 || dz !== 0) {
        mv.targetFace = Math.atan2(dx, dz);
        mv.lastMoveAt = performance.now() / 1000;
      }
      mv.prevX = playerX;
      mv.prevY = playerY;
    }

    const tileMap = tileMeshesRef.current;

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = tileMap.get(key);
        if (!group) continue;

        const tile = tiles[key];
        const isExplored = lighthouseLit || exploredTiles.has(key);
        const hasBeaconOrFire = Boolean(
          tile && (tile.hasCampfire || tile.hasBeacon)
        );
        const isVisible = isExplored || hasBeaconOrFire;
        const isPlayer = playerX === x && playerY === y;
        const isAdjacent =
          Math.abs(playerX - x) <= 1 && Math.abs(playerY - y) <= 1 && !isPlayer;
        const seed = hash(x, y, 17);
        const nearPlayer = Math.abs(playerX - x) + Math.abs(playerY - y) <= 9;

        const slabMesh = group.children[0] as THREE.Mesh;
        const frameMesh = group.children[1] as THREE.LineSegments;

        // Vider proprement les enfants ajoutés au tour précédent
        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          disposeHierarchy(child);
          group.remove(child);
        }

        if (!isVisible) {
          slabMesh.material = MAT.fog;
          slabMesh.visible = true;
          frameMesh.visible = false;
        } else if (tile) {
          frameMesh.visible = isAdjacent;

          if (tile.biome === "river") {
            slabMesh.visible = false;
            group.add(createGardenRiver(anim, seed));
          } else if (tile.biome === "ice_ford") {
            slabMesh.visible = false;
            group.add(createGardenIceFord(anim, seed));
          } else if (tile.biome === "bridge") {
            slabMesh.visible = false;
            group.add(createGardenBridge(anim));
          } else {
            slabMesh.visible = true;
            slabMesh.material = MAT.snow;

            const resRemaining = tile.resourceRemaining ?? 0;

            if (tile.biome === "forest") {
              group.add(createGardenForest(resRemaining, seed));
            } else if (tile.biome === "clearing") {
              group.add(createGardenShrub(resRemaining, seed));
            } else if (tile.biome === "rock") {
              group.add(createGardenRock(resRemaining, seed));
            } else if (tile.biome === "ruins") {
              group.add(createGardenRuins(seed));
            } else if (tile.biome === "journal") {
              const isCollected = Boolean(
                tile.journalId && collectedJournals.includes(tile.journalId)
              );
              group.add(createGardenJournal(isCollected, anim));
            } else if (tile.biome === "lighthouse") {
              group.add(createGardenLighthouse(lighthouseLit, anim));
            }
          }

          // Feu de camp (+ lumière chaude uniquement à proximité du joueur)
          if (tile.hasCampfire) {
            group.add(createCampfire(anim, seed, nearPlayer));
          }
        }
      }
    }
  }, [
    tiles,
    exploredTiles,
    playerX,
    playerY,
    lighthouseLit,
    collectedJournals,
    isBlizzard,
  ]);

  // -----------------------------------------------------------------------
  // CLIC DÉPLACEMENT (INCHANGÉ)
  // -----------------------------------------------------------------------
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      orbitRef.current.lastMouseX = e.clientX;
      orbitRef.current.lastMouseY = e.clientY;
    },
    []
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;

      const orb = orbitRef.current;
      const distSq = Math.hypot(
        e.clientX - orb.lastMouseX,
        e.clientY - orb.lastMouseY
      );
      if (distSq > 8) return;

      const container = containerRef.current;
      const camera = cameraRef.current;
      if (!container || !camera) return;

      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const grounds: THREE.Mesh[] = [];
      tileMeshesRef.current.forEach((group) => {
        if (group.children[0] instanceof THREE.Mesh) {
          grounds.push(group.children[0] as THREE.Mesh);
        }
      });

      const intersects = raycaster.intersectObjects(grounds);
      if (intersects.length > 0) {
        const parent = intersects[0].object.parent;
        if (parent && parent.userData) {
          const { x, y } = parent.userData;
          const pX = propsRef.current.playerX;
          const pY = propsRef.current.playerY;
          const isAdj =
            Math.abs(pX - x) <= 1 &&
            Math.abs(pY - y) <= 1 &&
            !(pX === x && pY === y);
          const isPl = pX === x && pY === y;

          if (isAdj || isPl) {
            propsRef.current.onTileClick(x, y);
          }
        }
      }
    },
    []
  );

  return (
    <div
      className="map-card"
      style={{
        position: "relative",
        width: "100%",
        height: "440px",
        overflow: "hidden",
        borderRadius: "0.5rem",
        boxShadow: "inset 0 0 20px rgba(0,0,0,0.8)",
      }}
    >
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: "100%",
          height: "100%",
          cursor: "pointer",
          touchAction: "none",
        }}
      />
    </div>
  );
};
