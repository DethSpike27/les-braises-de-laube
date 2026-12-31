import React, { useEffect, useRef, useState, useCallback } from "react";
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
// GÉNÉRATEURS DE MODÈLES 3D PROFESSIONNELS LOW-POLY (STYLE BAD NORTH / TUNIC)
// =========================================================================

// Matériaux PBR partagés
const snowGroundMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.65,
  metalness: 0.05,
  flatShading: true,
});

const riverBedMat = new THREE.MeshStandardMaterial({
  color: 0x0f172a,
  roughness: 0.9,
});

const waterIceMat = new THREE.MeshPhysicalMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.25,
  roughness: 0.1,
  metalness: 0.1,
  transmission: 0.7,
  thickness: 0.5,
  transparent: true,
  opacity: 0.88,
});

const crackedIceMat = new THREE.MeshPhysicalMaterial({
  color: 0xbae6fd,
  emissive: 0x0369a1,
  emissiveIntensity: 0.35,
  roughness: 0.25,
  metalness: 0.05,
  transmission: 0.5,
  transparent: true,
  opacity: 0.92,
});

// Modèle de Rivière Encaissée (lit d'eau plus bas que les berges de neige avec courant/reflets)
function createRiverTile(): THREE.Group {
  const group = new THREE.Group();

  // Lit de la rivière (dalle creusée plus basse)
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.96), riverBedMat);
  bed.position.y = -0.08;
  bed.receiveShadow = true;
  group.add(bed);

  // Surface d'eau glacée translucide vibrante
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.94), waterIceMat);
  water.position.y = -0.01;
  group.add(water);

  // Berges de neige légèrement surélevées sur les côtés pour donner de la profondeur
  const snowRimMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, flatShading: true });
  const rim1 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.12), snowRimMat);
  rim1.position.set(0, 0.03, -0.42);
  const rim2 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.12), snowRimMat);
  rim2.position.set(0, 0.03, 0.42);
  group.add(rim1, rim2);

  return group;
}

// Modèle du Gué Gelé (Ice Ford) : dalles de glace craquelée flottant sur l'eau profonde
function createIceFordTile(): THREE.Group {
  const group = new THREE.Group();

  // Eau sombre en profondeur
  const deepWater = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.96), riverBedMat);
  deepWater.position.y = -0.08;
  group.add(deepWater);

  const waterFlow = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.94), waterIceMat);
  waterFlow.position.y = -0.02;
  group.add(waterFlow);

  // 3 blocs de banquise craquelée avec fissures entre eux
  const floeOffsets = [
    { x: -0.22, z: -0.2, sx: 0.42, sz: 0.42, r: 0.1 },
    { x: 0.22, z: -0.15, sx: 0.38, sz: 0.46, r: -0.15 },
    { x: -0.05, z: 0.22, sx: 0.65, sz: 0.42, r: 0.05 },
  ];

  floeOffsets.forEach((f) => {
    const floe = new THREE.Mesh(new THREE.BoxGeometry(f.sx, 0.08, f.sz), crackedIceMat);
    floe.position.set(f.x, 0.03, f.z);
    floe.rotation.y = f.r;
    floe.receiveShadow = true;
    group.add(floe);
  });

  return group;
}

// Sapins professionnels en quinconce avec neige sculptée
function createProForest(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2b1810, roughness: 0.9 });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x14402b, roughness: 0.65, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, flatShading: true });

  const trees = [
    { x: -0.24, z: -0.18, scale: 1.0 },
    { x: 0.22, z: 0.16, scale: 1.15 },
    { x: -0.08, z: 0.22, scale: 0.85 },
  ];

  trees.forEach((t, i) => {
    const isCut = resourceRemaining === 0 || (resourceRemaining === 1 && i === 2);

    if (isCut) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 8), trunkMat);
      stump.position.set(t.x, 0.16, t.z);
      stump.castShadow = true;
      group.add(stump);
    } else {
      const tree = new THREE.Group();
      tree.position.set(t.x, 0.12, t.z);
      tree.scale.set(t.scale, t.scale, t.scale);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.35, 8), trunkMat);
      trunk.position.y = 0.18;
      trunk.castShadow = true;
      tree.add(trunk);

      // 3 étages de branches coniques facettées
      const tiers = [
        { y: 0.42, r: 0.32, h: 0.38 },
        { y: 0.65, r: 0.24, h: 0.32 },
        { y: 0.84, r: 0.16, h: 0.26 },
      ];

      tiers.forEach((tier) => {
        const branch = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), needleMat);
        branch.position.y = tier.y;
        branch.castShadow = true;
        tree.add(branch);

        const snow = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.82, tier.h * 0.35, 7), snowMat);
        snow.position.y = tier.y + tier.h * 0.3;
        snow.castShadow = true;
        tree.add(snow);
      });

      group.add(tree);
    }
  });

  return group;
}

// Buisson de baies stylisé avec disparition progressive
function createProShrub(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();

  const bushMat = new THREE.MeshStandardMaterial({
    color: resourceRemaining > 0 ? 0x22543d : 0x1f2937,
    roughness: 0.75,
    flatShading: true,
  });

  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), bushMat);
  bush.position.y = 0.22;
  bush.scale.set(1.2, 0.85, 1.2);
  bush.castShadow = true;
  group.add(bush);

  const berryCount = resourceRemaining >= 2 ? 3 : resourceRemaining === 1 ? 1 : 0;
  if (berryCount > 0) {
    const berryMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0xbe123c,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    const berryGeo = new THREE.SphereGeometry(0.045, 6, 6);

    const berryPos = [
      { x: 0, y: 0.35, z: 0.02 },
      { x: 0.15, y: 0.3, z: 0.1 },
      { x: -0.14, y: 0.28, z: -0.1 },
    ];

    for (let i = 0; i < berryCount; i++) {
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.position.set(berryPos[i].x, berryPos[i].y, berryPos[i].z);
      group.add(b);
    }
  }

  return group;
}

// Rochers glaciaires réalistes
function createProRock(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1, flatShading: true });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.2 });

  if (resourceRemaining >= 2) {
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), rockMat);
    r1.position.set(-0.06, 0.24, 0.04);
    r1.rotation.set(0.4, 0.6, 0.1);
    r1.castShadow = true;
    group.add(r1);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), iceMat);
    cap.position.set(-0.06, 0.36, 0.04);
    group.add(cap);

    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
    r2.position.set(0.24, 0.16, -0.12);
    r2.castShadow = true;
    group.add(r2);
  } else if (resourceRemaining === 1) {
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), rockMat);
    r1.position.set(0, 0.18, 0);
    r1.castShadow = true;
    group.add(r1);
  } else {
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), rockMat);
    rubble.position.set(0, 0.14, 0);
    rubble.scale.set(1.1, 0.4, 1.1);
    group.add(rubble);
  }

  return group;
}

// Feu de camp chaleureux avec cercle de pierres et lueur
function createProCampfire(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.2, 0.12, 0.2);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), stoneMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  group.add(ring);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const log = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.05), woodMat);
  log.rotation.y = Math.PI / 4;
  log.position.y = 0.04;
  const log2 = log.clone();
  log2.rotation.y = -Math.PI / 4;
  group.add(log, log2);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), flameMat);
  flame.position.y = 0.12;
  group.add(flame);

  return group;
}

// Ruines en maçonnerie de pierre taillée
function createProRuins(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.1, 0.12, 0.1);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, flatShading: true });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.2), stoneMat);
  p1.position.set(-0.15, 0.27, -0.15);
  p1.castShadow = true;
  group.add(p1);

  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.2), stoneMat);
  beam.position.set(0.12, 0.38, -0.15);
  beam.castShadow = true;
  group.add(beam);

  return group;
}

// Phare de l'Aube professionnel
function createProLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const towerMat = new THREE.MeshStandardMaterial({ color: isLit ? 0xfef08a : 0x991b1b, roughness: 0.5 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xfef08a : 0x64748b,
    emissive: isLit ? 0xfde047 : 0x000000,
    emissiveIntensity: isLit ? 1.5 : 0.0,
    roughness: 0.1,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.3, 16), stoneMat);
  base.position.y = 0.15;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.5, 16), towerMat);
  tower.position.y = 1.0;
  tower.castShadow = true;
  group.add(tower);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16), metalMat);
  deck.position.y = 1.8;
  group.add(deck);

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.38, 12), glassMat);
  glass.position.y = 2.02;
  group.add(glass);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), metalMat);
  dome.position.y = 2.22;
  group.add(dome);

  return group;
}

// Sanctuaire d'archive avec stèle runique
function createProJournal(isRead: boolean): THREE.Group {
  const group = new THREE.Group();

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  pedestal.position.y = 0.1;
  group.add(pedestal);

  const steleMat = new THREE.MeshStandardMaterial({
    color: isRead ? 0x92400e : 0xf59e0b,
    emissive: isRead ? 0x451a03 : 0xd97706,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });
  const stele = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.08), steleMat);
  stele.position.y = 0.42;
  stele.castShadow = true;
  group.add(stele);

  return group;
}

// Personnage survivant détaillé professionnel (Manteau de survie, capuche, sac à dos, lanterne)
function createProCharacter(): THREE.Group {
  const group = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7, metalness: 0.1 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3f2314, roughness: 0.7 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Bottes
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.16), leatherMat);
  bootL.position.set(-0.08, 0.1, 0.02);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.16), leatherMat);
  bootR.position.set(0.08, 0.1, 0.02);
  group.add(bootL, bootR);

  // Manteau d'expédition
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.48, 10), coatMat);
  coat.position.y = 0.42;
  coat.castShadow = true;
  group.add(coat);

  // Ceinture
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), leatherMat);
  belt.position.y = 0.36;
  group.add(belt);

  // Sac à dos de randonnée
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.16), bagMat);
  pack.position.set(0, 0.48, -0.18);
  pack.castShadow = true;
  group.add(pack);

  // Capuche
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), coatMat);
  hood.position.set(0, 0.74, -0.02);
  hood.castShadow = true;
  group.add(hood);

  // Col de fourrure
  const fur = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 6, 12), furMat);
  fur.position.set(0, 0.7, 0.04);
  group.add(fur);

  // Lanterne
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lanternMat);
  lantern.position.set(0, 0.95, 0.05);
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xfef08a, 2.8, 6.5, 1.1);
  lanternLight.position.set(0, 0.95, 0.05);
  group.add(lanternLight);

  return group;
}

// =========================================================================
// COMPOSANT REACT PRINCIPAL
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
  const [cameraMode, setCameraMode] = useState<"follow" | "free">("follow");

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
    distance: 13,
    minDistance: 6,
    maxDistance: 26,
    angleY: 0,
    angleX: Math.PI / 3.4,
    isDragging: false,
    dragButton: 0,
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
    if (cameraMode === "follow") {
      orbitRef.current.targetX = playerX;
      orbitRef.current.targetZ = playerY;
    }
  }, [playerX, playerY, cameraMode]);

  // Initial Scene Setup
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Éclairage ambiant + hémisphérique doux
    const ambientLight = new THREE.AmbientLight(0x64748b, 1.4);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.0);
    scene.add(hemiLight);

    // Lumière solaire zénithale avec ombres douces
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    dirLight.position.set(10, 22, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // Particules de neige
    const snowCount = 220;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 35;
      snowPositions[i * 3 + 1] = Math.random() * 15;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 35;
    }

    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    const snowParticles = new THREE.Points(snowGeo, snowMat);
    scene.add(snowParticles);
    snowParticlesRef.current = snowParticles;

    // Survivant
    const playerGroup = createProCharacter();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Plateau 20x20
    const tileMap = new Map<string, THREE.Group>();
    const slabGeo = new THREE.BoxGeometry(0.94, 0.24, 0.94);

    const borderGeo = new THREE.BufferGeometry();
    const borderIndices = [0, 1, 1, 2, 2, 3, 3, 0];
    const borderVertices = new Float32Array([
      -0.42, 0.13, -0.42,
       0.42, 0.13, -0.42,
       0.42, 0.13,  0.42,
      -0.42, 0.13,  0.42,
    ]);
    borderGeo.setAttribute("position", new THREE.BufferAttribute(borderVertices, 3));
    borderGeo.setIndex(borderIndices);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, 0, y);
        group.userData = { x, y, key };

        const ground = new THREE.Mesh(slabGeo, new THREE.MeshStandardMaterial({ color: 0x111624, flatShading: true }));
        ground.receiveShadow = true;
        group.add(ground);

        const frame = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 }));
        frame.visible = false;
        group.add(frame);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      const orb = orbitRef.current;
      orb.currentX += (orb.targetX - orb.currentX) * 0.1;
      orb.currentZ += (orb.targetZ - orb.currentZ) * 0.1;

      const camX = orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camY = Math.max(3.5, orb.distance * Math.sin(orb.angleX));
      const camZ = orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(orb.currentX, 0.4, orb.currentZ);

      if (snowParticlesRef.current) {
        const pos = snowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          pos[i * 3 + 1] -= 0.03;
          if (pos[i * 3 + 1] < -0.5) {
            pos[i * 3 + 1] = 14;
            pos[i * 3] = orb.currentX + (Math.random() - 0.5) * 30;
            pos[i * 3 + 2] = orb.currentZ + (Math.random() - 0.5) * 30;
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

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(animFrameIdRef.current);
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update logic on gameState changes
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

        const groundMesh = group.children[0] as THREE.Mesh;
        const groundMat = groundMesh.material as THREE.MeshStandardMaterial;
        const frameMesh = group.children[1] as THREE.LineSegments;

        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          groundMat.color.setHex(0x111624);
          groundMesh.visible = true;
          frameMesh.visible = false;
        } else if (tile) {
          frameMesh.visible = isAdjacent;

          // Gestion spéciale de la Rivière et du Gué Gelé
          if (tile.biome === "river") {
            groundMesh.visible = false; // Remplacée par la rivière encaissée 3D
            const river = createRiverTile();
            group.add(river);
          } else if (tile.biome === "ice_ford") {
            groundMesh.visible = false;
            const ford = createIceFordTile();
            group.add(ford);
          } else {
            groundMesh.visible = true;
            groundMat.color.setHex(0xe2e8f0); // Neige propre

            const resRemaining = tile.resourceRemaining ?? 0;

            if (tile.biome === "forest") {
              const forest = createProForest(resRemaining);
              group.add(forest);
            } else if (tile.biome === "clearing") {
              const shrub = createProShrub(resRemaining);
              group.add(shrub);
            } else if (tile.biome === "rock") {
              const rock = createProRock(resRemaining);
              group.add(rock);
            } else if (tile.biome === "ruins") {
              const ruins = createProRuins();
              group.add(ruins);
            } else if (tile.biome === "lighthouse") {
              const lighthouse = createProLighthouse(lighthouseLit);
              group.add(lighthouse);
            } else if (tile.biome === "journal") {
              const journal = createProJournal(Boolean(tile.journalId && collectedJournals.includes(tile.journalId)));
              group.add(journal);
            }
          }

          // Feu de camp
          if (tile.hasCampfire) {
            const fire = createProCampfire();
            group.add(fire);

            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf59e0b, 2.4, 4.0, 1.1);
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

  // Raycasting & Controls
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const orb = orbitRef.current;
    orb.isDragging = true;
    orb.dragButton = e.button;
    orb.lastMouseX = e.clientX;
    orb.lastMouseY = e.clientY;
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const orb = orbitRef.current;
    if (!orb.isDragging) return;

    const deltaX = e.clientX - orb.lastMouseX;
    const deltaY = e.clientY - orb.lastMouseY;
    orb.lastMouseX = e.clientX;
    orb.lastMouseY = e.clientY;

    if (orb.dragButton === 0) {
      orb.angleY -= deltaX * 0.008;
      orb.angleX = Math.max(Math.PI / 8, Math.min(Math.PI / 2.2, orb.angleX + deltaY * 0.008));
    } else if (orb.dragButton === 2) {
      setCameraMode("free");
      const forward = new THREE.Vector3(-Math.sin(orb.angleY), 0, -Math.cos(orb.angleY));
      const right = new THREE.Vector3(Math.cos(orb.angleY), 0, -Math.sin(orb.angleY));

      const panSpeed = 0.02 * (orb.distance / 12);
      orb.targetX += (right.x * -deltaX + forward.x * deltaY) * panSpeed;
      orb.targetZ += (right.z * -deltaX + forward.z * deltaY) * panSpeed;

      orb.targetX = Math.max(0, Math.min(MAP_SIZE - 1, orb.targetX));
      orb.targetZ = Math.max(0, Math.min(MAP_SIZE - 1, orb.targetZ));
    }
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const orb = orbitRef.current;
    orb.isDragging = false;

    const distSq = Math.hypot(e.clientX - orb.lastMouseX, e.clientY - orb.lastMouseY);
    if (distSq > 5 || e.button !== 0) return;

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

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const orb = orbitRef.current;
    orb.distance = Math.max(orb.minDistance, Math.min(orb.maxDistance, orb.distance + e.deltaY * 0.02));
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
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: "100%",
          height: "100%",
          cursor: "grab",
          touchAction: "none",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "0.5rem",
          left: "0.5rem",
          display: "flex",
          gap: "0.3rem",
          zIndex: 10,
        }}
      >
        <button
          onClick={() => {
            setCameraMode("follow");
            orbitRef.current.targetX = playerX;
            orbitRef.current.targetZ = playerY;
            orbitRef.current.angleY = 0;
            orbitRef.current.angleX = Math.PI / 3.4;
            orbitRef.current.distance = 13;
          }}
          style={{
            padding: "0.25rem 0.5rem",
            fontSize: "0.72rem",
            background: cameraMode === "follow" ? "rgba(245, 158, 11, 0.85)" : "rgba(30, 41, 59, 0.8)",
            color: cameraMode === "follow" ? "#0f172a" : "#cbd5e1",
            fontWeight: "bold",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: "0.3rem",
            cursor: "pointer",
            backdropFilter: "blur(4px)",
          }}
          title="Recentrer la caméra sur le survivant"
        >
          🎯 Suivre
        </button>

        <button
          onClick={() => {
            orbitRef.current.angleY += Math.PI / 4;
          }}
          style={{
            padding: "0.25rem 0.5rem",
            fontSize: "0.72rem",
            background: "rgba(30, 41, 59, 0.8)",
            color: "#cbd5e1",
            border: "1px solid rgba(255,255,255,0.2)",
            borderRadius: "0.3rem",
            cursor: "pointer",
            backdropFilter: "blur(4px)",
          }}
          title="Pivoter la vue de 45°"
        >
          🔄 Pivoter
        </button>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: "0.4rem",
          right: "0.5rem",
          fontSize: "0.68rem",
          color: "rgba(255,255,255,0.7)",
          background: "rgba(15, 23, 42, 0.75)",
          padding: "0.2rem 0.45rem",
          borderRadius: "0.25rem",
          pointerEvents: "none",
          backdropFilter: "blur(4px)",
        }}
      >
        Clic gauche : tourner | Molette : zoomer | Clic droit : glisser
      </div>
    </div>
  );
};
