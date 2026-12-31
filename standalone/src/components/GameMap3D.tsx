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
// PALETTE & MATÉRIAUX STYLE "GARDEN (WINTER EDITION)" - COZY 3D LOW-POLY CARTOON
// =========================================================================

// Sol de neige pur, doux et net (dalle cubique plane sans biseau)
const cozySnowMat = new THREE.MeshLambertMaterial({
  color: 0xf1f5f9,
  flatShading: true,
});

// Sous-couche de terre gelée sur les tranches de la dalle
const frozenSoilMat = new THREE.MeshLambertMaterial({
  color: 0x334155,
  flatShading: true,
});

// Tronc d'arbre cartoon chocolat au lait
const cozyWoodMat = new THREE.MeshLambertMaterial({
  color: 0x5c3826,
  flatShading: true,
});

// Feuillage vert menthe boréale doux
const cozyPineMat = new THREE.MeshLambertMaterial({
  color: 0x1b4d3e,
  flatShading: true,
});

// Neige crème douce sur les sapins
const cozySnowPuffMat = new THREE.MeshLambertMaterial({
  color: 0xffffff,
  flatShading: true,
});

// Lit de rivière cartoon bleu nuit
const riverFloorMat = new THREE.MeshLambertMaterial({
  color: 0x1e3a5f,
  flatShading: true,
});

// Eau cartoon lumineuse turquoise clair (style Animal Crossing / Garden)
const riverWaterMat = new THREE.MeshLambertMaterial({
  color: 0x38bdf8,
  transparent: true,
  opacity: 0.88,
  flatShading: true,
});

// Plaques de banquise gué gelé pastel
const iceFloeMat = new THREE.MeshLambertMaterial({
  color: 0xe0f2fe,
  flatShading: true,
});

// Buisson vert pomme d'hiver
const cozyBushMat = new THREE.MeshLambertMaterial({
  color: 0x2d6a4f,
  flatShading: true,
});

// Baies rouges bonbon laquées
const candyBerryMat = new THREE.MeshLambertMaterial({
  color: 0xf43f5e,
  flatShading: true,
});

// Rochers cartoon arrondis galets pastel
const cozyRockMat = new THREE.MeshLambertMaterial({
  color: 0x64748b,
  flatShading: true,
});

// Ruines en pierre d'angle cartoon
const cozyStoneMat = new THREE.MeshLambertMaterial({
  color: 0x475569,
  flatShading: true,
});

// Cadre de sélection chaleureux jaune miel
const cozyFrameMat = new THREE.LineBasicMaterial({
  color: 0xfbbf24,
  linewidth: 3,
});

// =========================================================================
// ÉLÉMENTS DE DÉCOR STYLE "GARDEN"
// =========================================================================

// 1. Dalle de sol cubique plane nette (PAS DE BISEAU, arêtes vives, esthétique diorama)
function createGardenSlab(): THREE.Mesh {
  const geo = new THREE.BoxGeometry(0.96, 0.22, 0.96);
  const mesh = new THREE.Mesh(geo, cozySnowMat);
  mesh.position.y = 0.11;
  mesh.receiveShadow = true;
  return mesh;
}

// 2. Rivière encaissée nette (style Garden) : tranchée droite avec eau bleue vive
function createGardenRiver(): THREE.Group {
  const group = new THREE.Group();

  // Fond de la tranchée
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.96), riverFloorMat);
  bed.position.y = 0.05;
  bed.receiveShadow = true;
  group.add(bed);

  // Nappe d'eau brillante bleu azur
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.96), riverWaterMat);
  water.position.y = 0.08;
  group.add(water);

  // Petits glaçons ronds cartoon flottants
  const iceGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.02, 6);
  const i1 = new THREE.Mesh(iceGeo, iceFloeMat);
  i1.position.set(-0.24, 0.115, -0.15);
  const i2 = new THREE.Mesh(iceGeo, iceFloeMat);
  i2.position.set(0.22, 0.115, 0.2);
  group.add(i1, i2);

  return group;
}

// 3. Gué gelé cartoon : dalles de glace hexagonales nettes flottant sur l'eau
function createGardenIceFord(): THREE.Group {
  const group = new THREE.Group();

  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.96), riverFloorMat);
  bed.position.y = 0.05;
  group.add(bed);

  const water = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.96), riverWaterMat);
  water.position.y = 0.08;
  group.add(water);

  // Dalles de banquise cartoon (pas à pas)
  const padGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.08, 6);
  const f1 = new THREE.Mesh(padGeo, iceFloeMat);
  f1.position.set(-0.2, 0.13, -0.12);

  const f2 = new THREE.Mesh(padGeo, iceFloeMat);
  f2.position.set(0.18, 0.13, 0.14);

  group.add(f1, f2);
  return group;
}

// 4. Végétation cartoon détaillée : Sapins mignons boules/cônes étagés avec pompons de neige
function createGardenForest(remaining: number): THREE.Group {
  const group = new THREE.Group();

  // 3 sapins mignons disposés en triangle
  const treeConfigs = [
    { x: -0.22, z: -0.18, scale: 1.05 },
    { x: 0.22, z: -0.1, scale: 0.95 },
    { x: -0.02, z: 0.2, scale: 1.15 },
  ];

  treeConfigs.forEach((c, index) => {
    const isCut = remaining === 0 || (remaining === 1 && index === 2);

    if (isCut) {
      // Souche mignonne avec cernes de bois
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.12, 8), cozyWoodMat);
      stump.position.set(c.x, 0.24, c.z);
      stump.castShadow = true;
      group.add(stump);
    } else {
      const tree = new THREE.Group();
      tree.position.set(c.x, 0.18, c.z);
      tree.scale.set(c.scale, c.scale, c.scale);

      // Tronc
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 8), cozyWoodMat);
      trunk.position.y = 0.12;
      trunk.castShadow = true;
      tree.add(trunk);

      // 3 étages coniques arrondis avec bourrelet de neige façon dessin animé
      const layers = [
        { y: 0.32, r: 0.34, h: 0.28 },
        { y: 0.52, r: 0.26, h: 0.24 },
        { y: 0.7, r: 0.18, h: 0.2 },
      ];

      layers.forEach((l) => {
        const branch = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 8), cozyPineMat);
        branch.position.y = l.y;
        branch.castShadow = true;
        tree.add(branch);

        // Chapeau de neige moelleux
        const snow = new THREE.Mesh(new THREE.ConeGeometry(l.r * 0.8, l.h * 0.45, 8), cozySnowPuffMat);
        snow.position.y = l.y + l.h * 0.24;
        snow.castShadow = true;
        tree.add(snow);
      });

      // Petit pompon blanc au sommet du sapin
      const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), cozySnowPuffMat);
      pompon.position.y = 0.82;
      tree.add(pompon);

      group.add(tree);
    }
  });

  return group;
}

// 5. Buissons cartoon sphériques mignons avec baies
function createGardenShrub(remaining: number): THREE.Group {
  const group = new THREE.Group();

  // Corps sphérique facetté moelleux du buisson
  const mainBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), cozyBushMat);
  mainBush.position.set(-0.04, 0.32, 0.02);
  mainBush.scale.set(1.15, 0.95, 1.15);
  mainBush.castShadow = true;
  group.add(mainBush);

  // Petit buisson jumeau
  const smallBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 1), cozyBushMat);
  smallBush.position.set(0.22, 0.26, -0.16);
  smallBush.castShadow = true;
  group.add(smallBush);

  // Calottes de neige douce sur le buisson
  const bushSnow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), cozySnowPuffMat);
  bushSnow.position.set(-0.04, 0.46, 0.02);
  group.add(bushSnow);

  // Baies éclatantes style bonbon
  const berryCount = remaining >= 2 ? 4 : remaining === 1 ? 2 : 0;
  if (berryCount > 0) {
    const berryGeo = new THREE.SphereGeometry(0.05, 8, 8);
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

// 6. Rochers cartoon ronds style galets (Pebbles)
function createGardenRock(remaining: number): THREE.Group {
  const group = new THREE.Group();

  if (remaining >= 2) {
    const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), cozyRockMat);
    rock1.position.set(-0.08, 0.32, 0.02);
    rock1.rotation.set(0.2, 0.6, 0.1);
    rock1.castShadow = true;

    // Chapeau de neige
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), cozySnowPuffMat);
    cap.position.set(-0.08, 0.48, 0.02);

    const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), cozyRockMat);
    rock2.position.set(0.22, 0.24, -0.14);
    rock2.castShadow = true;

    group.add(rock1, cap, rock2);
  } else if (remaining === 1) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), cozyRockMat);
    rock.position.set(0, 0.26, 0);
    rock.castShadow = true;
    group.add(rock);
  } else {
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), cozyRockMat);
    pbleScale: pebble.scale.set(1.2, 0.4, 1.2);
    pebble.position.set(0, 0.2, 0);
    group.add(pebble);
  }

  return group;
}

// 7. Feu de camp cozy
function createGardenCampfire(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.2, 0.22, 0.2);

  const stoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), cozyStoneMat);
  stoneRing.rotation.x = Math.PI / 2;
  group.add(stoneRing);

  const wood1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.06), cozyWoodMat);
  wood1.rotation.y = Math.PI / 4;
  wood1.position.y = 0.03;
  const wood2 = wood1.clone();
  wood2.rotation.y = -Math.PI / 4;
  group.add(wood1, wood2);

  // Flamme douce jaune/orange vif
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.26, 6),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  flame.position.y = 0.16;
  group.add(flame);

  return group;
}

// 8. Ruines cartoon
function createGardenRuins(): THREE.Group {
  const group = new THREE.Group();

  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.2), cozyStoneMat);
  p1.position.set(-0.18, 0.42, -0.18);
  p1.castShadow = true;

  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.2), cozyStoneMat);
  p2.position.set(0.18, 0.32, -0.18);
  p2.castShadow = true;

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.2), cozyStoneMat);
  lintel.position.set(0, 0.62, -0.18);
  lintel.castShadow = true;

  group.add(p1, p2, lintel);
  return group;
}

// 9. Phare cartoon mignon rouge et blanc (Candy Cane)
function createGardenLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 12), cozyStoneMat);
  base.position.y = 0.22;
  group.add(base);

  // Tour à rayures cartoon
  const redMat = new THREE.MeshLambertMaterial({ color: 0xd93829, flatShading: true });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });

  const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 0.4, 12), redMat);
  ring1.position.y = 0.55;
  const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.4, 12), whiteMat);
  ring2.position.y = 0.95;
  const ring3 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.4, 12), redMat);
  ring3.position.y = 1.35;
  group.add(ring1, ring2, ring3);

  // Lanterne vitrée dorée
  const glassMat = new THREE.MeshBasicMaterial({ color: isLit ? 0xfef08a : 0x475569 });
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), glassMat);
  lantern.position.y = 1.72;
  group.add(lantern);

  // Toit conique
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.35, 10), cozyStoneMat);
  roof.position.y = 2.02;
  group.add(roof);

  return group;
}

// 10. Explorateur mignon cartoon (chibi style, parka polaire rouge vif, sac à dos & lanterne)
function createCuteExplorer(): THREE.Group {
  const group = new THREE.Group();

  const redCoatMat = new THREE.MeshLambertMaterial({ color: 0xd93829, flatShading: true });
  const brownBootMat = new THREE.MeshLambertMaterial({ color: 0x2b1810, flatShading: true });
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xfbcfe8, flatShading: true });
  const furMat = new THREE.MeshLambertMaterial({ color: 0xfef08a, flatShading: true });
  const bagMat = new THREE.MeshLambertMaterial({ color: 0x78350f, flatShading: true });

  // Petites bottes mignonnes
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), brownBootMat);
  bootL.position.set(-0.08, 0.22, 0.02);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.14), brownBootMat);
  bootR.position.set(0.08, 0.22, 0.02);
  group.add(bootL, bootR);

  // Corps rondouillard en doudoune rouge
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redCoatMat);
  body.scale.set(1.1, 1.25, 1.05);
  body.position.y = 0.44;
  body.castShadow = true;
  group.add(body);

  // Petit sac à dos d'expédition
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.14), bagMat);
  bag.position.set(0, 0.48, -0.18);
  bag.castShadow = true;
  group.add(bag);

  // Grande tête mignonne ronde avec capuche
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), redCoatMat);
  head.position.set(0, 0.74, 0.02);
  head.castShadow = true;
  group.add(head);

  // Visage stylisé
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), skinMat);
  face.position.set(0, 0.73, 0.11);
  group.add(face);

  // Bordure de capuche en fourrure jaune crème
  const furHood = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 12), furMat);
  furHood.position.set(0, 0.72, 0.08);
  group.add(furHood);

  // Lanterne joyeuse tenue en main
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), lanternMat);
  lantern.position.set(0.24, 0.54, 0.16);
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xfef08a, 2.8, 6.0, 1.2);
  lanternLight.position.set(0.24, 0.54, 0.16);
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

  // Vue isométrique fixe face au Nord (du Sud vers le Nord)
  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 12.5,
    angleY: 0,
    angleX: Math.PI / 3.4, // Inclinaison isométrique optimale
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

  // Initialisation du moteur Three.js
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1422); // Bleu nuit d'hiver
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Lumière ambiante chaleureuse + soleil direct
    const ambientLight = new THREE.AmbientLight(0x64748b, 1.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(10, 22, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // Flocons de neige doux
    const snowCount = 200;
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
      size: 0.12,
      transparent: true,
      opacity: 0.85,
    });
    const snowParticles = new THREE.Points(snowGeo, snowMat);
    scene.add(snowParticles);
    snowParticlesRef.current = snowParticles;

    // Explorateur mignon
    const playerGroup = createCuteExplorer();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Grille 20x20
    const tileMap = new Map<string, THREE.Group>();

    // Cadre carré net jaune doré pour les cases accessibles (SANS BISEAU)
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

        // Dalle cubique plane nette (PAS DE BISEAU)
        const slab = createGardenSlab();
        group.add(slab);

        // Cadre de déplacement doré
        const frame = new THREE.LineSegments(borderGeo, cozyFrameMat);
        frame.visible = false;
        group.add(frame);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    const animate = () => {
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

  // Mise à jour de la scène selon le jeu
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

        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          // Brouillard sombre
          (slabMesh.material as THREE.MeshLambertMaterial).color.setHex(0x111624);
          slabMesh.visible = true;
          frameMesh.visible = false;
        } else if (tile) {
          frameMesh.visible = isAdjacent;

          // RIVIÈRE & GUÉ GELÉ CARTOON
          if (tile.biome === "river") {
            slabMesh.visible = false;
            const river = createGardenRiver();
            group.add(river);
          } else if (tile.biome === "ice_ford") {
            slabMesh.visible = false;
            const ford = createGardenIceFord();
            group.add(ford);
          } else {
            slabMesh.visible = true;
            (slabMesh.material as THREE.MeshLambertMaterial).color.setHex(0xf1f5f9);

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
              const pLight = new THREE.PointLight(0xf59e0b, 2.5, 4.2, 1.1);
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

  // Déplacement au clic gauche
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
