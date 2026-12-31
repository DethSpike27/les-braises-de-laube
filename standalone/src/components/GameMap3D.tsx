import React, { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import type { TileData } from "../game/gameState";
import { MAP_SIZE, LIGHTHOUSE_POS } from "../game/gameState";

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
// MATÉRIAUX PARTAGÉS (RÉUTILISÉS POUR ÉVITER LES FUITES DE MÉMOIRE)
// =========================================================================

const cozySnowMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9, flatShading: true });
const fogMat = new THREE.MeshLambertMaterial({ color: 0x111624, flatShading: true });
const cozyWoodMat = new THREE.MeshLambertMaterial({ color: 0x5c3826, flatShading: true });
const cozyPineMat = new THREE.MeshLambertMaterial({ color: 0x1b4d3e, flatShading: true });
const cozySnowPuffMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
const riverFloorMat = new THREE.MeshLambertMaterial({ color: 0x1e3a5f, flatShading: true });
const riverWaterMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88, flatShading: true });
const iceFloeMat = new THREE.MeshLambertMaterial({ color: 0xe0f2fe, flatShading: true });
const cozyBushMat = new THREE.MeshLambertMaterial({ color: 0x2d6a4f, flatShading: true });
const candyBerryMat = new THREE.MeshLambertMaterial({ color: 0xf43f5e, flatShading: true });
const cozyRockMat = new THREE.MeshLambertMaterial({ color: 0x64748b, flatShading: true });
const cozyStoneMat = new THREE.MeshLambertMaterial({ color: 0x475569, flatShading: true });
const cozyFrameMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 3 });

// Matériau parchemin d'archive bien visible
const journalPedestalMat = new THREE.MeshLambertMaterial({ color: 0x1e293b, flatShading: true });
const journalParchmentMat = new THREE.MeshLambertMaterial({ color: 0xfef08a, flatShading: true });
const journalGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
const journalReadMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8, flatShading: true });

// =========================================================================
// GÉOMÉTRIES PARTAGÉES (ALLOUÉES UNE SEULE FOIS DANS LE GPU)
// =========================================================================

const slabGeo = new THREE.BoxGeometry(0.96, 0.22, 0.96);
const riverBedGeo = new THREE.BoxGeometry(0.96, 0.1, 0.96);
const riverWaterGeo = new THREE.BoxGeometry(0.96, 0.06, 0.96);
const iceCubeGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.02, 6);
const icePadGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.08, 6);

const stumpGeo = new THREE.CylinderGeometry(0.1, 0.11, 0.12, 8);
const trunkGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8);
const branchTier1Geo = new THREE.ConeGeometry(0.34, 0.28, 8);
const snowTier1Geo = new THREE.ConeGeometry(0.27, 0.13, 8);
const branchTier2Geo = new THREE.ConeGeometry(0.26, 0.24, 8);
const snowTier2Geo = new THREE.ConeGeometry(0.21, 0.11, 8);
const branchTier3Geo = new THREE.ConeGeometry(0.18, 0.2, 8);
const snowTier3Geo = new THREE.ConeGeometry(0.14, 0.09, 8);
const pomponGeo = new THREE.SphereGeometry(0.06, 8, 8);

const mainBushGeo = new THREE.DodecahedronGeometry(0.26, 1);
const smallBushGeo = new THREE.DodecahedronGeometry(0.16, 1);
const bushSnowGeo = new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2);
const berryGeo = new THREE.SphereGeometry(0.05, 8, 8);

const rock1Geo = new THREE.DodecahedronGeometry(0.3, 1);
const rockCapGeo = new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2);
const rock2Geo = new THREE.DodecahedronGeometry(0.18, 1);
const rockMedGeo = new THREE.DodecahedronGeometry(0.24, 1);
const pebbleGeo = new THREE.DodecahedronGeometry(0.14, 1);

const campfireRingGeo = new THREE.TorusGeometry(0.16, 0.04, 6, 12);
const campfireWoodGeo = new THREE.BoxGeometry(0.26, 0.06, 0.06);
const campfireFlameGeo = new THREE.ConeGeometry(0.1, 0.26, 6);

const ruinPillar1Geo = new THREE.BoxGeometry(0.2, 0.6, 0.2);
const ruinPillar2Geo = new THREE.BoxGeometry(0.2, 0.38, 0.2);
const ruinLintelGeo = new THREE.BoxGeometry(0.5, 0.16, 0.2);

// Géométries partagées pour le Pont de Bois
const bridgePlankGeo = new THREE.BoxGeometry(0.82, 0.08, 0.18);
const bridgeBeamGeo = new THREE.BoxGeometry(0.1, 0.1, 0.94);
const bridgePostGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.32, 6);
const bridgeRopeGeo = new THREE.BoxGeometry(0.04, 0.04, 0.88);

const journalPedestalGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.24, 8);
const journalParchmentGeo = new THREE.BoxGeometry(0.28, 0.08, 0.34);
const journalSealGeo = new THREE.SphereGeometry(0.06, 8, 8);
const journalAuraGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.02, 12);

// =========================================================================
// FABRIQUES DE DÉCOR
// =========================================================================

function createGardenRiver(): THREE.Group {
  const group = new THREE.Group();
  const bed = new THREE.Mesh(riverBedGeo, riverFloorMat);
  bed.position.y = 0.05;
  bed.receiveShadow = true;

  const water = new THREE.Mesh(riverWaterGeo, riverWaterMat);
  water.position.y = 0.08;

  const i1 = new THREE.Mesh(iceCubeGeo, iceFloeMat);
  i1.position.set(-0.24, 0.115, -0.15);
  const i2 = new THREE.Mesh(iceCubeGeo, iceFloeMat);
  i2.position.set(0.22, 0.115, 0.2);

  group.add(bed, water, i1, i2);
  return group;
}

function createGardenIceFord(): THREE.Group {
  const group = new THREE.Group();
  const bed = new THREE.Mesh(riverBedGeo, riverFloorMat);
  bed.position.y = 0.05;
  const water = new THREE.Mesh(riverWaterGeo, riverWaterMat);
  water.position.y = 0.08;

  const f1 = new THREE.Mesh(icePadGeo, iceFloeMat);
  f1.position.set(-0.2, 0.13, -0.12);
  const f2 = new THREE.Mesh(icePadGeo, iceFloeMat);
  f2.position.set(0.18, 0.13, 0.14);

  group.add(bed, water, f1, f2);
  return group;
}

function createGardenForest(remaining: number): THREE.Group {
  const group = new THREE.Group();
  const treeConfigs = [
    { x: -0.22, z: -0.18, scale: 1.05 },
    { x: 0.22, z: -0.1, scale: 0.95 },
    { x: -0.02, z: 0.2, scale: 1.15 },
  ];

  treeConfigs.forEach((c, index) => {
    const isCut = remaining === 0 || (remaining === 1 && index === 2);
    if (isCut) {
      const stump = new THREE.Mesh(stumpGeo, cozyWoodMat);
      stump.position.set(c.x, 0.24, c.z);
      stump.castShadow = true;
      group.add(stump);
    } else {
      const tree = new THREE.Group();
      tree.position.set(c.x, 0.18, c.z);
      tree.scale.set(c.scale, c.scale, c.scale);

      const trunk = new THREE.Mesh(trunkGeo, cozyWoodMat);
      trunk.position.y = 0.12;
      trunk.castShadow = true;

      const b1 = new THREE.Mesh(branchTier1Geo, cozyPineMat);
      b1.position.y = 0.32;
      const s1 = new THREE.Mesh(snowTier1Geo, cozySnowPuffMat);
      s1.position.y = 0.38;

      const b2 = new THREE.Mesh(branchTier2Geo, cozyPineMat);
      b2.position.y = 0.52;
      const s2 = new THREE.Mesh(snowTier2Geo, cozySnowPuffMat);
      s2.position.y = 0.58;

      const b3 = new THREE.Mesh(branchTier3Geo, cozyPineMat);
      b3.position.y = 0.7;
      const s3 = new THREE.Mesh(snowTier3Geo, cozySnowPuffMat);
      s3.position.y = 0.75;

      const pompon = new THREE.Mesh(pomponGeo, cozySnowPuffMat);
      pompon.position.y = 0.82;

      tree.add(trunk, b1, s1, b2, s2, b3, s3, pompon);
      group.add(tree);
    }
  });

  return group;
}

function createGardenShrub(remaining: number): THREE.Group {
  const group = new THREE.Group();

  const mainBush = new THREE.Mesh(mainBushGeo, cozyBushMat);
  mainBush.position.set(-0.04, 0.32, 0.02);
  mainBush.scale.set(1.15, 0.95, 1.15);
  mainBush.castShadow = true;

  const smallBush = new THREE.Mesh(smallBushGeo, cozyBushMat);
  smallBush.position.set(0.22, 0.26, -0.16);
  smallBush.castShadow = true;

  const bushSnow = new THREE.Mesh(bushSnowGeo, cozySnowPuffMat);
  bushSnow.position.set(-0.04, 0.46, 0.02);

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
      const b = new THREE.Mesh(berryGeo, candyBerryMat);
      b.position.set(posList[i].x, posList[i].y, posList[i].z);
      group.add(b);
    }
  }

  return group;
}

function createGardenRock(remaining: number): THREE.Group {
  const group = new THREE.Group();

  if (remaining >= 2) {
    const r1 = new THREE.Mesh(rock1Geo, cozyRockMat);
    r1.position.set(-0.08, 0.32, 0.02);
    r1.rotation.set(0.2, 0.6, 0.1);
    r1.castShadow = true;

    const cap = new THREE.Mesh(rockCapGeo, cozySnowPuffMat);
    cap.position.set(-0.08, 0.48, 0.02);

    const r2 = new THREE.Mesh(rock2Geo, cozyRockMat);
    r2.position.set(0.22, 0.24, -0.14);
    r2.castShadow = true;

    group.add(r1, cap, r2);
  } else if (remaining === 1) {
    const r = new THREE.Mesh(rockMedGeo, cozyRockMat);
    r.position.set(0, 0.26, 0);
    r.castShadow = true;
    group.add(r);
  } else {
    const p = new THREE.Mesh(pebbleGeo, cozyRockMat);
    p.scale.set(1.2, 0.4, 1.2);
    p.position.set(0, 0.2, 0);
    group.add(p);
  }

  return group;
}

function createGardenCampfire(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.2, 0.22, 0.2);

  const ring = new THREE.Mesh(campfireRingGeo, cozyStoneMat);
  ring.rotation.x = Math.PI / 2;

  const w1 = new THREE.Mesh(campfireWoodGeo, cozyWoodMat);
  w1.rotation.y = Math.PI / 4;
  w1.position.y = 0.03;

  const w2 = new THREE.Mesh(campfireWoodGeo, cozyWoodMat);
  w2.rotation.y = -Math.PI / 4;
  w2.position.y = 0.03;

  const flame = new THREE.Mesh(campfireFlameGeo, journalGlowMat);
  flame.position.y = 0.16;

  group.add(ring, w1, w2, flame);
  return group;
}

function createGardenRuins(): THREE.Group {
  const group = new THREE.Group();

  const p1 = new THREE.Mesh(ruinPillar1Geo, cozyStoneMat);
  p1.position.set(-0.18, 0.42, -0.18);
  p1.castShadow = true;

  const p2 = new THREE.Mesh(ruinPillar2Geo, cozyStoneMat);
  p2.position.set(0.18, 0.32, -0.18);
  p2.castShadow = true;

  const lintel = new THREE.Mesh(ruinLintelGeo, cozyStoneMat);
  lintel.position.set(0, 0.62, -0.18);
  lintel.castShadow = true;

  group.add(p1, p2, lintel);
  return group;
}

// Pont de bois solide au-dessus de la rivière (traversée sécurisée)
function createGardenBridge(): THREE.Group {
  const group = new THREE.Group();

  // Lit de rivière et eau en dessous
  const bed = new THREE.Mesh(riverBedGeo, riverFloorMat);
  bed.position.y = 0.05;
  const water = new THREE.Mesh(riverWaterGeo, riverWaterMat);
  water.position.y = 0.08;
  group.add(bed, water);

  // Deux poutres maîtresses longitudinales en bois
  const beamLeft = new THREE.Mesh(bridgeBeamGeo, cozyWoodMat);
  beamLeft.position.set(-0.36, 0.16, 0);
  const beamRight = new THREE.Mesh(bridgeBeamGeo, cozyWoodMat);
  beamRight.position.set(0.36, 0.16, 0);
  group.add(beamLeft, beamRight);

  // 4 planches de bois transversales formant le tablier
  const zPositions = [-0.34, -0.11, 0.11, 0.34];
  zPositions.forEach((z) => {
    const plank = new THREE.Mesh(bridgePlankGeo, cozyWoodMat);
    plank.position.set(0, 0.22, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  });

  // 4 poteaux verticaux aux coins
  const postOffsets = [
    { x: -0.38, z: -0.4 },
    { x: 0.38, z: -0.4 },
    { x: -0.38, z: 0.4 },
    { x: 0.38, z: 0.4 },
  ];
  postOffsets.forEach((po) => {
    const post = new THREE.Mesh(bridgePostGeo, cozyWoodMat);
    post.position.set(po.x, 0.34, po.z);
    post.castShadow = true;
    group.add(post);
  });

  // Garde-corps en cordage/bois de chaque côté
  const ropeLeft = new THREE.Mesh(bridgeRopeGeo, cozyWoodMat);
  ropeLeft.position.set(-0.38, 0.42, 0);
  const ropeRight = new THREE.Mesh(bridgeRopeGeo, cozyWoodMat);
  ropeRight.position.set(0.38, 0.42, 0);
  group.add(ropeLeft, ropeRight);

  return group;
}

// 10. Sanctuaire d'Archive / Manuscrit TRÈS VISIBLE (stèle en pierre, lueur dorée, livre/parchemin ouvert)
function createGardenJournal(isCollected: boolean): THREE.Group {
  const group = new THREE.Group();

  // Piédestal sculpté
  const pedestal = new THREE.Mesh(journalPedestalGeo, journalPedestalMat);
  pedestal.position.y = 0.22;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Cercle de lueur magique au sol
  const aura = new THREE.Mesh(journalAuraGeo, isCollected ? journalReadMat : journalGlowMat);
  aura.position.y = 0.12;
  group.add(aura);

  // Manuscrit / Grimoire doré reposant sur le piédestal
  const manuscript = new THREE.Mesh(journalParchmentGeo, isCollected ? journalReadMat : journalParchmentMat);
  manuscript.position.set(0, 0.38, 0);
  manuscript.rotation.set(0.15, 0.2, 0);
  manuscript.castShadow = true;
  group.add(manuscript);

  // Sceau / Gemme étincelante au sommet du livre
  const seal = new THREE.Mesh(journalSealGeo, isCollected ? journalReadMat : journalGlowMat);
  seal.position.set(0, 0.44, 0);
  group.add(seal);

  // Balise verticale dorée pour être repéré de loin
  if (!isCollected) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), journalGlowMat);
    beacon.position.set(0, 0.65, 0);
    group.add(beacon);
  }

  return group;
}

function createGardenLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 12), cozyStoneMat);
  base.position.y = 0.22;
  group.add(base);

  const redMat = new THREE.MeshLambertMaterial({ color: 0xd93829, flatShading: true });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });

  const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.4, 12), redMat);
  r1.position.y = 0.55;
  const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.4, 12), whiteMat);
  r2.position.y = 0.95;
  const r3 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.4, 12), redMat);
  r3.position.y = 1.35;
  group.add(r1, r2, r3);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), isLit ? journalParchmentMat : cozyStoneMat);
  lantern.position.y = 1.72;
  group.add(lantern);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.35, 10), cozyStoneMat);
  roof.position.y = 2.02;
  group.add(roof);

  return group;
}

function createCuteExplorer(): THREE.Group {
  const group = new THREE.Group();

  const redCoatMat = new THREE.MeshLambertMaterial({ color: 0xd93829, flatShading: true });
  const brownBootMat = new THREE.MeshLambertMaterial({ color: 0x2b1810, flatShading: true });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xfbcfe8, flatShading: true });
  const furMat = new THREE.MeshLambertMaterial({ color: 0xfef08a, flatShading: true });
  const bagMat = new THREE.MeshLambertMaterial({ color: 0x78350f, flatShading: true });

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), brownBootMat);
  bootL.position.set(-0.08, 0.22, 0.02);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), brownBootMat);
  bootR.position.set(0.08, 0.22, 0.02);
  group.add(bootL, bootR);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redCoatMat);
  body.scale.set(1.1, 1.25, 1.05);
  body.position.y = 0.44;
  body.castShadow = true;
  group.add(body);

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.14), bagMat);
  bag.position.set(0, 0.48, -0.18);
  bag.castShadow = true;
  group.add(bag);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), redCoatMat);
  head.position.set(0, 0.74, 0.02);
  head.castShadow = true;
  group.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
  face.position.set(0, 0.73, 0.11);
  group.add(face);

  const furHood = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), furMat);
  furHood.position.set(0, 0.72, 0.08);
  group.add(furHood);

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), journalParchmentMat);
  lantern.position.set(0.24, 0.54, 0.16);
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xfef08a, 2.5, 5.5, 1.2);
  lanternLight.position.set(0.24, 0.54, 0.16);
  group.add(lanternLight);

  return group;
}

// Fonction de nettoyage récursif pour libérer la mémoire GPU
function disposeHierarchy(obj: THREE.Object3D) {
  for (let i = obj.children.length - 1; i >= 0; i--) {
    const child = obj.children[i];
    disposeHierarchy(child);
    obj.remove(child);
  }
}

// =========================================================================
// COMPOSANT PRINCIPAL OPTIMISÉ (ZÉRO FUITE MÉMOIRE)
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
  const campfireLightsRef = useRef<Map<string, THREE.PointLight>>(new Map());
  const snowParticlesRef = useRef<THREE.Points | null>(null);
  const animFrameIdRef = useRef<number>(0);

  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 12.5,
    angleY: 0,
    angleX: Math.PI / 3.4,
    lastMouseX: 0,
    lastMouseY: 0,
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
  }, [playerX, playerY, lighthouseLit, isBlizzard, onTileClick, tiles, exploredTiles, collectedJournals]);

  useEffect(() => {
    orbitRef.current.targetX = playerX;
    orbitRef.current.targetZ = playerY;
  }, [playerX, playerY]);

  // Montage initial
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1422);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: false, // Évite la surconsommation GPU sur mobile/laptop
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0x64748b, 1.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    dirLight.position.set(10, 20, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 512;
    dirLight.shadow.mapSize.height = 512;
    scene.add(dirLight);

    // Particules légères
    const snowCount = 120;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 30;
      snowPositions[i * 3 + 1] = Math.random() * 14;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }

    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.8,
    });
    const snowParticles = new THREE.Points(snowGeo, snowMat);
    scene.add(snowParticles);
    snowParticlesRef.current = snowParticles;

    // Personnage
    const playerGroup = createCuteExplorer();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Grille 20x20
    const tileMap = new Map<string, THREE.Group>();

    const borderGeo = new THREE.BufferGeometry();
    const borderIndices = [0, 1, 1, 2, 2, 3, 3, 0];
    const borderVertices = new Float32Array([
      -0.46, 0.23, -0.46,
       0.46, 0.23, -0.46,
       0.46, 0.23,  0.46,
      -0.46, 0.23,  0.46,
    ]);
    borderGeo.setAttribute("position", new THREE.BufferAttribute(borderVertices, 3));
    borderGeo.setIndex(borderIndices);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, 0, y);
        group.userData = { x, y, key };

        const slab = new THREE.Mesh(slabGeo, fogMat);
        slab.position.y = 0.11;
        slab.receiveShadow = true;
        group.add(slab);

        const frame = new THREE.LineSegments(borderGeo, cozyFrameMat);
        frame.visible = false;
        group.add(frame);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    let isRunning = true;
    const animate = () => {
      if (!isRunning) return;
      animFrameIdRef.current = requestAnimationFrame(animate);

      const orb = orbitRef.current;
      orb.currentX += (orb.targetX - orb.currentX) * 0.1;
      orb.currentZ += (orb.targetZ - orb.currentZ) * 0.1;

      const camX = orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camY = Math.max(3.5, orb.distance * Math.sin(orb.angleX));
      const camZ = orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(orb.currentX, 0.45, orb.currentZ);

      if (snowParticlesRef.current) {
        const pos = snowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          pos[i * 3 + 1] -= 0.03;
          if (pos[i * 3 + 1] < -0.5) {
            pos[i * 3 + 1] = 14;
            pos[i * 3] = orb.currentX + (Math.random() - 0.5) * 28;
            pos[i * 3 + 2] = orb.currentZ + (Math.random() - 0.5) * 28;
          }
        }
        snowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // NETTOYAGE COMPLET AU DÉMONTAGE POUR ÉVITER LE GEL / CRASH DU NAVIGATEUR
    return () => {
      isRunning = false;
      cancelAnimationFrame(animFrameIdRef.current);
      resizeObserver.disconnect();

      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }

      renderer.dispose();
      borderGeo.dispose();
      snowGeo.dispose();
    };
  }, []);

  // Mise à jour des tuiles
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (playerMeshRef.current) {
      playerMeshRef.current.position.x = playerX;
      playerMeshRef.current.position.z = playerY;
    }

    const tileMap = tileMeshesRef.current;
    const existingLights = campfireLightsRef.current;

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = tileMap.get(key);
        if (!group) continue;

        const tile = tiles[key];
        const isExplored = lighthouseLit || exploredTiles.has(key);
        const hasBeaconOrFire = Boolean(tile && (tile.hasCampfire || tile.hasBeacon));
        const isVisible = isExplored || hasBeaconOrFire;
        const isPlayer = playerX === x && playerY === y;
        const isAdjacent = Math.abs(playerX - x) <= 1 && Math.abs(playerY - y) <= 1 && !isPlayer;

        const slabMesh = group.children[0] as THREE.Mesh;
        const frameMesh = group.children[1] as THREE.LineSegments;

        // Vider proprement les enfants ajoutés au tour précédent
        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          disposeHierarchy(child);
          group.remove(child);
        }

        if (!isVisible) {
          slabMesh.material = fogMat;
          slabMesh.visible = true;
          frameMesh.visible = false;
        } else if (tile) {
          frameMesh.visible = isAdjacent;

          if (tile.biome === "river") {
            slabMesh.visible = false;
            const river = createGardenRiver();
            group.add(river);
          } else if (tile.biome === "ice_ford") {
            slabMesh.visible = false;
            const ford = createGardenIceFord();
            group.add(ford);
          } else if (tile.biome === "bridge") {
            // PONT DE BOIS CONSTRUIT AU-DESSUS DE L'EAU
            slabMesh.visible = false;
            const bridge = createGardenBridge();
            group.add(bridge);
          } else {
            slabMesh.visible = true;
            slabMesh.material = cozySnowMat;

            const resRemaining = tile.resourceRemaining ?? 0;

            if (tile.biome === "forest") {
              const forest = createGardenForest(resRemaining);
              group.add(forest);
            } else if (tile.biome === "clearing") {
              const shrub = createGardenShrub(resRemaining);
              group.add(shrub);
            } else if (tile.biome === "rock") {
              const rock = createGardenRock(resRemaining);
              group.add(rock);
            } else if (tile.biome === "ruins") {
              const ruins = createGardenRuins();
              group.add(ruins);
            } else if (tile.biome === "journal") {
              // MANUSCRIT D'ARCHIVE : Rendu très visible avec stèle et balise dorée
              const isCollected = Boolean(tile.journalId && collectedJournals.includes(tile.journalId));
              const journal = createGardenJournal(isCollected);
              group.add(journal);
            } else if (tile.biome === "lighthouse") {
              const lighthouse = createGardenLighthouse(lighthouseLit);
              group.add(lighthouse);
            }
          }

          // Feu de camp
          if (tile.hasCampfire) {
            const fire = createGardenCampfire();
            group.add(fire);

            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf59e0b, 2.2, 4.0, 1.1);
              pLight.position.set(x + 0.2, 0.45, y + 0.2);
              scene.add(pLight);
              existingLights.set(key, pLight);
            }
          } else if (existingLights.has(key)) {
            const pLight = existingLights.get(key);
            if (pLight) {
              scene.remove(pLight);
              pLight.dispose();
            }
            existingLights.delete(key);
          }
        }
      }
    }
  }, [tiles, exploredTiles, playerX, playerY, lighthouseLit, collectedJournals, isBlizzard]);

  // Clic déplacement
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.lastMouseX = e.clientX;
    orbitRef.current.lastMouseY = e.clientY;
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    const orb = orbitRef.current;
    const distSq = Math.hypot(e.clientX - orb.lastMouseX, e.clientY - orb.lastMouseY);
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
        const isAdj = Math.abs(pX - x) <= 1 && Math.abs(pY - y) <= 1 && !(pX === x && pY === y);
        const isPl = pX === x && pY === y;

        if (isAdj || isPl) {
          propsRef.current.onTileClick(x, y);
        }
      }
    }
  }, []);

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
