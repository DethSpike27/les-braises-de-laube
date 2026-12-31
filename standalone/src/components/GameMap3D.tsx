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

// ==========================================
// DÉCORATIONS SELON LA RÉFÉRENCE EXACTE
// ==========================================

// Sapins géométriques stylisés avec pointe enneigée
// resourceRemaining : 2 -> forêt dense (3 sapins), 1 -> bois coupé (2 sapins + 1 souche), 0 -> forêt déboisée (souches de bois)
function createReferenceForest(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x224838, flatShading: true });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0, flatShading: true });
  const stumpMat = new THREE.MeshLambertMaterial({ color: 0x452a1a, flatShading: true });

  const treeOffsets = [
    { x: -0.22, z: -0.2, scale: 0.95 },
    { x: 0.2, z: 0.15, scale: 1.1 },
    { x: -0.05, z: 0.24, scale: 0.8 },
  ];

  treeOffsets.forEach((t, index) => {
    // Si ressource = 0 : 3 souches de bois
    // Si ressource = 1 : 2 sapins restants + 1 souche coupée
    // Si ressource >= 2 : 3 sapins complets
    const isCut = resourceRemaining === 0 || (resourceRemaining === 1 && index === 2);

    if (isCut) {
      // Petite souche d'arbre coupé
      const stumpGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.1, 6);
      const stump = new THREE.Mesh(stumpGeo, stumpMat);
      stump.position.set(t.x, 0.15, t.z);
      stump.castShadow = true;
      group.add(stump);
    } else {
      const tree = new THREE.Group();
      tree.position.set(t.x, 0.12, t.z);
      tree.scale.set(t.scale, t.scale, t.scale);

      const bodyGeo = new THREE.ConeGeometry(0.18, 0.45, 6);
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.225;
      body.castShadow = true;
      tree.add(body);

      const capGeo = new THREE.ConeGeometry(0.11, 0.24, 6);
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.position.y = 0.38;
      cap.castShadow = true;
      tree.add(cap);

      group.add(tree);
    }
  });

  return group;
}

// Buissons ronds vert forêt avec petites baies rouges au sommet
// resourceRemaining : 2 -> plein de baies (3 baies), 1 -> récolté à moitié (1 baie), 0 -> toutes les baies ont disparu, juste le buisson
function createReferenceShrub(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();

  // Corps facetté du buisson (reste toujours présent)
  const bushGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const bushMat = new THREE.MeshLambertMaterial({
    color: resourceRemaining > 0 ? 0x3d5a45 : 0x2b3d30, // Un peu plus terne une fois complètement cueilli
    flatShading: true,
  });
  const bush = new THREE.Mesh(bushGeo, bushMat);
  bush.position.y = 0.2;
  bush.scale.set(1.2, 0.9, 1.2);
  bush.castShadow = true;
  group.add(bush);

  // Nombre de baies qui diminuent à chaque récolte :
  // >= 2 : 3 baies bien rouges
  // 1    : 1 baie restante
  // 0    : 0 baie (juste le buisson)
  const berryCount = resourceRemaining >= 2 ? 3 : resourceRemaining === 1 ? 1 : 0;

  if (berryCount > 0) {
    const berryMat = new THREE.MeshLambertMaterial({ color: 0xe11d48, flatShading: true });
    const berryGeo = new THREE.SphereGeometry(0.045, 5, 5);

    const berryPositions = [
      { x: 0, y: 0.32, z: 0 },
      { x: 0.14, y: 0.27, z: 0.08 },
      { x: -0.12, y: 0.26, z: -0.09 },
    ];

    for (let i = 0; i < berryCount; i++) {
      const bp = berryPositions[i];
      const berry = new THREE.Mesh(berryGeo, berryMat);
      berry.position.set(bp.x, bp.y, bp.z);
      group.add(berry);
    }
  }

  return group;
}

// Rochers facettés gris (minage progressif)
// resourceRemaining : 2 -> gros rocher + petit rocher, 1 -> juste gros rocher fissuré, 0 -> décombres / tas de cailloux taillés
function createReferenceRock(resourceRemaining: number): THREE.Group {
  const group = new THREE.Group();

  const rockMat = new THREE.MeshLambertMaterial({ color: 0x717f94, flatShading: true });

  if (resourceRemaining >= 2) {
    // Plein filon : grand rocher + éclat secondaire
    const mainGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const mainRock = new THREE.Mesh(mainGeo, rockMat);
    mainRock.position.set(-0.05, 0.22, 0.05);
    mainRock.rotation.set(0.4, 0.5, 0.1);
    mainRock.castShadow = true;
    group.add(mainRock);

    const smallGeo = new THREE.DodecahedronGeometry(0.14, 0);
    const smallRock = new THREE.Mesh(smallGeo, rockMat);
    smallRock.position.set(0.22, 0.16, -0.12);
    smallRock.castShadow = true;
    group.add(smallRock);
  } else if (resourceRemaining === 1) {
    // Partiellement extrait : rocher entamé
    const medGeo = new THREE.DodecahedronGeometry(0.21, 0);
    const medRock = new THREE.Mesh(medGeo, rockMat);
    medRock.position.set(-0.02, 0.18, 0.02);
    medRock.rotation.set(0.2, 0.8, 0.3);
    medRock.castShadow = true;
    group.add(medRock);
  } else {
    // Épuisé : petit débris plat de pierre taillée
    const rubbleGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const rubble = new THREE.Mesh(rubbleGeo, rockMat);
    rubble.position.set(0, 0.14, 0);
    rubble.scale.set(1.1, 0.5, 1.1);
    group.add(rubble);
  }

  return group;
}

// Petit feu de camp avec bûches croisées et flamme pyramidale jaune/orange (comme sur l'image)
function createReferenceCampfire(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.2, 0.12, 0.2); // Positionné dans le coin de la case comme sur la capture

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c4033, flatShading: true });
  const logGeo = new THREE.BoxGeometry(0.28, 0.06, 0.06);

  const log1 = new THREE.Mesh(logGeo, woodMat);
  log1.rotation.y = Math.PI / 4;
  group.add(log1);

  const log2 = new THREE.Mesh(logGeo, woodMat);
  log2.rotation.y = -Math.PI / 4;
  group.add(log2);

  const flameGeo = new THREE.ConeGeometry(0.1, 0.25, 4);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const flame = new THREE.Mesh(flameGeo, flameMat);
  flame.position.y = 0.12;
  group.add(flame);

  return group;
}

// Ruines en pierre d'angle brunes / grises (comme le L visible sur l'image)
function createReferenceRuins(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(0.1, 0.12, 0.1);

  const wallMat = new THREE.MeshLambertMaterial({ color: 0x6b5b54, flatShading: true });

  const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), wallMat);
  post1.position.set(-0.15, 0.25, -0.15);
  post1.castShadow = true;
  group.add(post1);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.18), wallMat);
  bar.position.set(0.1, 0.35, -0.15);
  bar.castShadow = true;
  group.add(bar);

  return group;
}

// Phare stylisé dans la même palette
function createReferenceLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  const towerMat = new THREE.MeshLambertMaterial({
    color: isLit ? 0xfef08a : 0x854d0e,
    flatShading: true,
  });

  const towerGeo = new THREE.CylinderGeometry(0.25, 0.4, 1.4, 8);
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.y = 0.75;
  tower.castShadow = true;
  group.add(tower);

  const capMat = new THREE.MeshLambertMaterial({
    color: isLit ? 0xf59e0b : 0x1e293b,
    flatShading: true,
  });
  const domeGeo = new THREE.ConeGeometry(0.28, 0.35, 8);
  const dome = new THREE.Mesh(domeGeo, capMat);
  dome.position.y = 1.55;
  group.add(dome);

  return group;
}

// Sanctuaire d'archive avec stèle
function createReferenceJournal(isRead: boolean): THREE.Group {
  const group = new THREE.Group();

  const steleMat = new THREE.MeshLambertMaterial({
    color: isRead ? 0x92400e : 0xd97706,
    flatShading: true,
  });

  const stele = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.1), steleMat);
  stele.position.y = 0.3;
  stele.castShadow = true;
  group.add(stele);

  return group;
}

// Personnage explorateur détaillé (capuche, parka rouge/orange chaude comme l'avatar de référence, sac d'expédition, torche/lanterne)
function createDetailedCharacter(): THREE.Group {
  const group = new THREE.Group();

  // Bottes de neige sombres
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x18181b, flatShading: true });
  const bootGeo = new THREE.BoxGeometry(0.1, 0.16, 0.14);
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  bootL.position.set(-0.08, 0.1, 0.02);
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootR.position.set(0.08, 0.1, 0.02);
  group.add(bootL);
  group.add(bootR);

  // Manteau d'expédition rouge vif / brique (identifiable sur la référence)
  const coatMat = new THREE.MeshLambertMaterial({ color: 0xd93829, flatShading: true });
  const coatGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.45, 8);
  const coat = new THREE.Mesh(coatGeo, coatMat);
  coat.position.y = 0.38;
  coat.castShadow = true;
  group.add(coat);

  // Ceinture en cuir brun
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x451a03, flatShading: true });
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8), beltMat);
  belt.position.y = 0.32;
  group.add(belt);

  // Sac à dos de survie avec équipement sanglé
  const bagMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21, flatShading: true });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.14), bagMat);
  bag.position.set(0, 0.42, -0.18);
  bag.castShadow = true;
  group.add(bag);

  const bedrollMat = new THREE.MeshLambertMaterial({ color: 0x334155, flatShading: true });
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 8), bedrollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.6, -0.18);
  group.add(bedroll);

  // Capuche chaude et visage
  const hoodMat = new THREE.MeshLambertMaterial({ color: 0xb91c1c, flatShading: true });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), hoodMat);
  hood.position.y = 0.68;
  hood.castShadow = true;
  group.add(hood);

  // Col de fourrure crème
  const furMat = new THREE.MeshLambertMaterial({ color: 0xfef08a, flatShading: true });
  const fur = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), furMat);
  fur.position.set(0, 0.65, 0.04);
  group.add(fur);

  // Lanterne / Torche lumineuse portée devant
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), lanternMat);
  lantern.position.set(0, 0.88, 0.05); // Placée au-dessus comme la lueur jaune visible dans l'image
  group.add(lantern);

  const lanternLight = new THREE.PointLight(0xfef08a, 2.5, 5.5, 1.2);
  lanternLight.position.set(0, 0.88, 0.05);
  group.add(lanternLight);

  return group;
}

// ==========================================
// COMPOSANT PRINCIPAL
// ==========================================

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

  // Caméra isométrique inclinée (style fidèle à l'image : légèrement inclinée et regardant vers le nord)
  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 13,
    minDistance: 6,
    maxDistance: 26,
    angleY: 0, // Vue Sud -> Nord
    angleX: Math.PI / 3.4, // ~53° inclinaison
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

  // Initialisation Three.js
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    // Fond bleu nuit profond (identique à l'image)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1320);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Lumière ambiante douce pour préserver le contraste
    const ambientLight = new THREE.AmbientLight(0x475569, 1.2);
    scene.add(ambientLight);

    // Lumière directionnelle zénithale douce
    const dirLight = new THREE.DirectionalLight(0xf1f5f9, 1.1);
    dirLight.position.set(8, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    // Petits flocons de neige discrets qui descendent (comme sur l'image)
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
      size: 0.1,
      transparent: true,
      opacity: 0.8,
    });
    const snowParticles = new THREE.Points(snowGeo, snowMat);
    scene.add(snowParticles);
    snowParticlesRef.current = snowParticles;

    // Personnage explorateur détaillé
    const playerGroup = createDetailedCharacter();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Création des 400 cases du plateau (blocs surélevés nets)
    const tileMap = new Map<string, THREE.Group>();
    const slabGeo = new THREE.BoxGeometry(0.94, 0.24, 0.94);

    // Bords jaunes surélevés pour cases adjacentes (cadre d'action visible sur l'image)
    const borderGeo = new THREE.BufferGeometry();
    // 4 segments formant un cadre rectangle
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

        // Dalle de base
        const groundMat = new THREE.MeshLambertMaterial({
          color: 0x111624, // Sombre par défaut dans le brouillard
          flatShading: true,
        });
        const ground = new THREE.Mesh(slabGeo, groundMat);
        ground.receiveShadow = true;
        group.add(ground);

        // Cadre jaune d'adjacence (initialement invisible)
        const frameMat = new THREE.LineBasicMaterial({ color: 0xfacc15, linewidth: 2 });
        const frame = new THREE.LineSegments(borderGeo, frameMat);
        frame.visible = false;
        group.add(frame);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // Animation loop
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

      // Animation des flocons de neige légers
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

  // Mise à jour de l'état des cases et des décors 3D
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
        const groundMat = groundMesh.material as THREE.MeshLambertMaterial;
        const frameMesh = group.children[1] as THREE.LineSegments;

        // Effacer les décors dynamiques (conserver sol + cadre)
        while (group.children.length > 2) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          // Brouillard / cases inexplorées : blocs noirs / gris très sombres découpés
          groundMat.color.setHex(0x111624);
          frameMesh.visible = false;
        } else if (tile) {
          // Cases explorées : couleur blanche/bleutée claire de neige (comme sur l'image)
          groundMat.color.setHex(0xdce3ea);

          // Cadre jaune doré sur les cases adjacentes accessibles (comme sur l'image de référence)
          frameMesh.visible = isAdjacent;

          const resRemaining = tile.resourceRemaining ?? 0;

          if (tile.biome === "forest") {
            const forest = createReferenceForest(resRemaining);
            group.add(forest);
          } else if (tile.biome === "clearing") {
            const shrub = createReferenceShrub(resRemaining);
            group.add(shrub);
          } else if (tile.biome === "rock") {
            const rock = createReferenceRock(resRemaining);
            group.add(rock);
          } else if (tile.biome === "ruins") {
            const ruins = createReferenceRuins();
            group.add(ruins);
          } else if (tile.biome === "lighthouse") {
            const lighthouse = createReferenceLighthouse(lighthouseLit);
            group.add(lighthouse);
          } else if (tile.biome === "journal") {
            const journal = createReferenceJournal(Boolean(tile.journalId && collectedJournals.includes(tile.journalId)));
            group.add(journal);
          }

          // Feu de camp (visuellement identique au modèle de l'image)
          if (tile.hasCampfire) {
            const fire = createReferenceCampfire();
            group.add(fire);

            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf59e0b, 2.2, 3.5, 1.2);
              pLight.position.set(x + 0.2, 0.4, y + 0.2);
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

  // Clics et contrôles souris / tactile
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

      {/* Boutons de contrôle caméra */}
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
