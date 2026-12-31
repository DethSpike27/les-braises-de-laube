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
// MATÉRIAUX PBR STYLE "BAD NORTH / DORFROMANTIK"
// =========================================================================

// Neige fraîche sculptée : blanche, légèrement bleutée, mate et douce
const snowMat = new THREE.MeshStandardMaterial({
  color: 0xeef2f6,
  roughness: 0.85,
  metalness: 0.02,
  flatShading: true,
});

// Tronc d'arbre : bois patiné sombre
const woodTrunkMat = new THREE.MeshStandardMaterial({
  color: 0x2e1c12,
  roughness: 0.9,
  flatShading: true,
});

// Feuillage des conifères : vert boréal profond
const pineFoliageMat = new THREE.MeshStandardMaterial({
  color: 0x133e2b,
  roughness: 0.7,
  flatShading: true,
});

// Calottes de neige épaisse sur les branches
const treeSnowMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.8,
  flatShading: true,
});

// Lit profond de rivière (roches sombres immergées)
const riverBedMat = new THREE.MeshStandardMaterial({
  color: 0x091e2b,
  roughness: 0.9,
});

// Eau glacée vivante : turquoise arctique translucide avec profondeur et chatoiement
const glacialWaterMat = new THREE.MeshPhysicalMaterial({
  color: 0x0ea5e9,
  emissive: 0x0284c7,
  emissiveIntensity: 0.45,
  roughness: 0.08,
  metalness: 0.1,
  transmission: 0.75,
  thickness: 0.6,
  transparent: true,
  opacity: 0.9,
});

// Banquise et plaques de glace craquelée (Ice Ford)
const iceFloeMat = new THREE.MeshStandardMaterial({
  color: 0xdbeafe,
  roughness: 0.25,
  metalness: 0.15,
  flatShading: true,
});

// Rochers glaciaires gris ardoise
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x475569,
  roughness: 0.85,
  metalness: 0.1,
  flatShading: true,
});

// Pierre de ruines anciennes
const stoneRuinMat = new THREE.MeshStandardMaterial({
  color: 0x334155,
  roughness: 0.85,
  flatShading: true,
});

// =========================================================================
// COMPOSANTS GÉOMÉTRIQUES SCULPTÉS
// =========================================================================

// Dalle de sol organique avec congères et relief arrondi (style Bad North)
function createOrganicSnowSlab(): THREE.Mesh {
  // Cylindre à 8 pans ou boîte biseautée pour adoucir les arêtes tranchantes
  const geo = new THREE.CylinderGeometry(0.68, 0.72, 0.28, 8);
  const mesh = new THREE.Mesh(geo, snowMat);
  mesh.position.y = 0.14;
  mesh.receiveShadow = true;
  return mesh;
}

// Rivière encaissée sinueuse avec eau turquoise et berges sculptées
function createRiverTile(): THREE.Group {
  const group = new THREE.Group();

  // Lit de rivière plus bas que le reste du sol
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.14, 8), riverBedMat);
  bed.position.y = 0.07;
  bed.receiveShadow = true;
  group.add(bed);

  // Nappe d'eau translucide turquoise
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 8), glacialWaterMat);
  water.position.y = 0.12;
  group.add(water);

  // Petits glaçons ou pierres de berge
  const pebbleGeo = new THREE.DodecahedronGeometry(0.08, 0);
  const p1 = new THREE.Mesh(pebbleGeo, iceFloeMat);
  p1.position.set(-0.35, 0.16, -0.2);
  const p2 = new THREE.Mesh(pebbleGeo, iceFloeMat);
  p2.position.set(0.32, 0.16, 0.25);
  group.add(p1, p2);

  return group;
}

// Gué gelé : plaques de banquise craquelées flottant sur l'eau profonde
function createIceFordTile(): THREE.Group {
  const group = new THREE.Group();

  // Lit de rivière
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.14, 8), riverBedMat);
  bed.position.y = 0.07;
  group.add(bed);

  // Eau profonde sous la glace
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 8), glacialWaterMat);
  water.position.y = 0.1;
  group.add(water);

  // 3 grandes dalles de banquise épaisses
  const floe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.1, 6), iceFloeMat);
  floe1.position.set(-0.18, 0.16, -0.12);
  floe1.receiveShadow = true;

  const floe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 5), iceFloeMat);
  floe2.position.set(0.2, 0.16, 0.15);
  floe2.receiveShadow = true;

  const floe3 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.09, 6), iceFloeMat);
  floe3.position.set(-0.05, 0.16, 0.28);
  floe3.receiveShadow = true;

  group.add(floe1, floe2, floe3);
  return group;
}

// Forêt boréale dense (Dorfromantik) : arbres majestueux et bien remplis
function createDenseForest(remaining: number): THREE.Group {
  const group = new THREE.Group();

  const treeOffsets = [
    { x: -0.22, z: -0.18, scale: 1.15 },
    { x: 0.22, z: -0.1, scale: 1.0 },
    { x: -0.05, z: 0.22, scale: 1.25 },
    { x: 0.25, z: 0.25, scale: 0.85 },
  ];

  treeOffsets.forEach((t, index) => {
    const isCut = remaining === 0 || (remaining === 1 && index >= 2);

    if (isCut) {
      // Souche de bois abattu
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 7), woodTrunkMat);
      stump.position.set(t.x, 0.28, t.z);
      stump.castShadow = true;
      group.add(stump);
    } else {
      const tree = new THREE.Group();
      tree.position.set(t.x, 0.22, t.z);
      tree.scale.set(t.scale, t.scale, t.scale);

      // Tronc
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 7), woodTrunkMat);
      trunk.position.y = 0.2;
      trunk.castShadow = true;
      tree.add(trunk);

      // 3 étages de feuillage sculpté avec manteaux de neige
      const tiers = [
        { y: 0.45, r: 0.38, h: 0.42 },
        { y: 0.72, r: 0.28, h: 0.36 },
        { y: 0.95, r: 0.18, h: 0.28 },
      ];

      tiers.forEach((tier) => {
        const branch = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 7), pineFoliageMat);
        branch.position.y = tier.y;
        branch.castShadow = true;
        tree.add(branch);

        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.82, tier.h * 0.35, 7), treeSnowMat);
        snowCap.position.y = tier.y + tier.h * 0.3;
        snowCap.castShadow = true;
        tree.add(snowCap);
      });

      group.add(tree);
    }
  });

  return group;
}

// Clairière avec grand buisson généreux et baies rouges lumineuses
function createGenerousShrub(remaining: number): THREE.Group {
  const group = new THREE.Group();

  const bushGeo = new THREE.DodecahedronGeometry(0.32, 1);
  const bushMat = new THREE.MeshStandardMaterial({
    color: remaining > 0 ? 0x22543d : 0x1f2937,
    roughness: 0.8,
    flatShading: true,
  });

  const bush = new THREE.Mesh(bushGeo, bushMat);
  bush.position.set(0, 0.35, 0);
  bush.scale.set(1.2, 0.9, 1.1);
  bush.castShadow = true;
  group.add(bush);

  // Petit buisson d'accompagnement
  const subBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), bushMat);
  subBush.position.set(0.26, 0.28, -0.2);
  subBush.castShadow = true;
  group.add(subBush);

  // Baies éclatantes
  const berryCount = remaining >= 2 ? 4 : remaining === 1 ? 2 : 0;
  if (berryCount > 0) {
    const berryMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    const berryGeo = new THREE.SphereGeometry(0.055, 6, 6);

    const berryPositions = [
      { x: 0, y: 0.52, z: 0.05 },
      { x: 0.18, y: 0.45, z: 0.12 },
      { x: -0.16, y: 0.44, z: -0.1 },
      { x: -0.08, y: 0.48, z: 0.2 },
    ];

    for (let i = 0; i < berryCount; i++) {
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.position.set(berryPositions[i].x, berryPositions[i].y, berryPositions[i].z);
      group.add(b);
    }
  }

  return group;
}

// Roches massives facettées avec calotte de neige
function createMassiveRock(remaining: number): THREE.Group {
  const group = new THREE.Group();

  if (remaining >= 2) {
    const mainGeo = new THREE.DodecahedronGeometry(0.38, 0);
    const main = new THREE.Mesh(mainGeo, rockMat);
    main.position.set(-0.06, 0.38, 0.04);
    main.rotation.set(0.3, 0.5, 0.1);
    main.castShadow = true;
    group.add(main);

    // Manteau de neige sur le rocher
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), treeSnowMat);
    cap.position.set(-0.06, 0.54, 0.04);
    group.add(cap);

    const side = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), rockMat);
    side.position.set(0.28, 0.28, -0.16);
    side.castShadow = true;
    group.add(side);
  } else if (remaining === 1) {
    const med = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), rockMat);
    med.position.set(0, 0.3, 0);
    med.castShadow = true;
    group.add(med);
  } else {
    const rubble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), rockMat);
    rubble.position.set(0, 0.24, 0);
    rubble.scale.set(1.2, 0.4, 1.2);
    group.add(rubble);
  }

  return group;
}

// Ruines en pierre de taille médiévale/nordique
function createNordicRuins(): THREE.Group {
  const group = new THREE.Group();

  const pillar1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), stoneRuinMat);
  pillar1.position.set(-0.2, 0.45, -0.2);
  pillar1.castShadow = true;

  const pillar2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.24), stoneRuinMat);
  pillar2.position.set(0.22, 0.34, -0.18);
  pillar2.castShadow = true;

  const arch = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.24), stoneRuinMat);
  arch.position.set(0.01, 0.68, -0.19);
  arch.castShadow = true;

  group.add(pillar1, pillar2, arch);
  return group;
}

// Phare de l'Aube imposant
function createMajesticLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  const towerMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xfef08a : 0x991b1b,
    roughness: 0.5,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xfef08a : 0x475569,
    emissive: isLit ? 0xfde047 : 0x000000,
    emissiveIntensity: isLit ? 2.0 : 0.0,
    roughness: 0.1,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.4, 16), stoneRuinMat);
  base.position.y = 0.25;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 1.8, 16), towerMat);
  tower.position.y = 1.25;
  tower.castShadow = true;
  group.add(tower);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 16), stoneRuinMat);
  deck.position.y = 2.2;
  group.add(deck);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.45, 12), glassMat);
  lantern.position.y = 2.45;
  group.add(lantern);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 12), stoneRuinMat);
  dome.position.y = 2.85;
  group.add(dome);

  return group;
}

// Feu de camp vivant
function createCampfireGroup(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.2, 0.26, 0.2);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), stoneRuinMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const log1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.06), woodTrunkMat);
  log1.rotation.y = Math.PI / 4;
  log1.position.y = 0.04;
  const log2 = log1.clone();
  log2.rotation.y = -Math.PI / 4;
  group.add(log1, log2);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.28, 6),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  flame.position.y = 0.16;
  group.add(flame);

  return group;
}

// Personnage explorateur vivant avec vraie silhouette nordique
function createLivingExplorer(): THREE.Group {
  const group = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x271c14, roughness: 0.7 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Bottes d'hiver
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.18), leatherMat);
  bootL.position.set(-0.09, 0.24, 0.02);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.18), leatherMat);
  bootR.position.set(0.09, 0.24, 0.02);
  group.add(bootL, bootR);

  // Manteau polaire
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.52, 10), coatMat);
  coat.position.y = 0.56;
  coat.castShadow = true;
  group.add(coat);

  // Sac de randonnée
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.18), packMat);
  pack.position.set(0, 0.62, -0.2);
  pack.castShadow = true;
  group.add(pack);

  // Capuche et col de fourrure
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), coatMat);
  hood.position.set(0, 0.9, -0.02);
  hood.castShadow = true;
  group.add(hood);

  const fur = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), furMat);
  fur.position.set(0, 0.86, 0.04);
  group.add(fur);

  // Lanterne éclatante
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lantern.position.set(0, 1.12, 0.06);
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xfef08a, 3.2, 7.5, 1.2);
  lanternLight.position.set(0, 1.12, 0.06);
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

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const tileMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const playerMeshRef = useRef<THREE.Group | null>(null);
  const campfireLightsRef = useRef<Map<string, THREE.PointLight>>(new Map());
  const snowParticlesRef = useRef<THREE.Points | null>(null);
  const animFrameIdRef = useRef<number>(0);

  // Caméra isométrique verrouillée Sud vers Nord
  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 12.5,
    angleY: 0,
    angleX: Math.PI / 3.2, // Vue isométrique plongeante majestueuse (~56°)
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

  // Initialisation Three.js
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a101d);
    // Brouillard d'ambiance bleu nuit polaire qui fond l'horizon
    scene.fog = new THREE.FogExp2(0x0a101d, 0.035);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Lumière ambiante douce arctique
    const ambientLight = new THREE.AmbientLight(0x64748b, 1.4);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
    scene.add(hemiLight);

    // Lumière du soleil levant hivernal avec ombres nettes
    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
    sunLight.position.set(12, 24, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    scene.add(sunLight);

    // Chute de neige
    const snowCount = 250;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 35;
      snowPositions[i * 3 + 1] = Math.random() * 16;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 35;
    }

    snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowParticleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.12,
      transparent: true,
      opacity: 0.85,
    });
    const snowParticles = new THREE.Points(snowGeo, snowParticleMat);
    scene.add(snowParticles);
    snowParticlesRef.current = snowParticles;

    // Survivant
    const playerGroup = createLivingExplorer();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Grille du monde 20x20
    const tileMap = new Map<string, THREE.Group>();

    // Bordure d'adjacence discrète et élégante (cyan/dorée douce)
    const ringGeo = new THREE.RingGeometry(0.55, 0.6, 16);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, 0, y);
        group.userData = { x, y, key };

        // Dalle de base
        const slab = createOrganicSnowSlab();
        group.add(slab);

        // Anneau de déplacement
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.29;
        ring.visible = false;
        group.add(ring);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // Boucle d'animation
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      const orb = orbitRef.current;
      orb.currentX += (orb.targetX - orb.currentX) * 0.1;
      orb.currentZ += (orb.targetZ - orb.currentZ) * 0.1;

      const camX = orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camY = Math.max(3.5, orb.distance * Math.sin(orb.angleX));
      const camZ = orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(orb.currentX, 0.5, orb.currentZ);

      // Particules de neige
      if (snowParticlesRef.current) {
        const pos = snowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          pos[i * 3 + 1] -= 0.035;
          if (pos[i * 3 + 1] < -0.5) {
            pos[i * 3 + 1] = 15;
            pos[i * 3] = orb.currentX + (Math.random() - 0.5) * 32;
            pos[i * 3 + 2] = orb.currentZ + (Math.random() - 0.5) * 32;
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

  // Mise à jour de la scène selon l'état du jeu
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
        const ringMesh = group.children[1] as THREE.Mesh;

        // Vider les décorations précédentes
        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          // Brouillard de guerre : sol noir/bleu nuit profond
          (slabMesh.material as THREE.MeshStandardMaterial).color.setHex(0x101726);
          slabMesh.visible = true;
          ringMesh.visible = false;
        } else if (tile) {
          ringMesh.visible = isAdjacent;

          // A. RIVIÈRE & GUÉ GELÉ : Rendu spectaculaire de l'eau turquoise
          if (tile.biome === "river") {
            slabMesh.visible = false; // Remplacé par le lit de rivière 3D creusé
            const river = createRiverTile();
            group.add(river);
          } else if (tile.biome === "ice_ford") {
            slabMesh.visible = false;
            const ford = createIceFordTile();
            group.add(ford);
          } else {
            slabMesh.visible = true;
            (slabMesh.material as THREE.MeshStandardMaterial).color.setHex(0xeef2f6);

            const resRemaining = tile.resourceRemaining ?? 0;

            if (tile.biome === "forest") {
              const forest = createDenseForest(resRemaining);
              group.add(forest);
            } else if (tile.biome === "clearing") {
              const shrub = createGenerousShrub(resRemaining);
              group.add(shrub);
            } else if (tile.biome === "rock") {
              const rock = createMassiveRock(resRemaining);
              group.add(rock);
            } else if (tile.biome === "ruins") {
              const ruins = createNordicRuins();
              group.add(ruins);
            } else if (tile.biome === "lighthouse") {
              const lighthouse = createMajesticLighthouse(lighthouseLit);
              group.add(lighthouse);
            }
          }

          // Feu de camp
          if (tile.hasCampfire) {
            const fire = createCampfireGroup();
            group.add(fire);

            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf59e0b, 2.6, 4.5, 1.1);
              pLight.position.set(x + 0.2, 0.55, y + 0.2);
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

  // Clic sur case adjacente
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
        height: "450px",
        overflow: "hidden",
        borderRadius: "0.75rem",
        boxShadow: "inset 0 0 25px rgba(0,0,0,0.85)",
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
