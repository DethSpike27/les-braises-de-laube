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

// Couleurs biomes plus organiques et nuancées
const BIOME_COLORS: Record<string, number> = {
  forest: 0x1c4c34,
  rock: 0x5a6578,
  clearing: 0x8293a8,
  river: 0x1d4ed8,
  ice_ford: 0x93c5fd,
  ruins: 0x581c87,
  journal: 0xd97706,
  lighthouse: 0x9a3412,
  cache: 0x047857,
};

const BIOME_HEIGHTS: Record<string, number> = {
  forest: 0.18,
  rock: 0.45,
  clearing: 0.12,
  river: 0.01,
  ice_ford: 0.04,
  ruins: 0.28,
  journal: 0.22,
  lighthouse: 0.4,
  cache: 0.16,
};

// Modèle de sapin détaillé et adouci (plusieurs étages d'aiguilles + calottes de neige)
function createDetailedConifer(hasResources: boolean): THREE.Group {
  const group = new THREE.Group();

  // Tronc courbé / texturé
  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.45, 12);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.95 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.22;
  trunk.castShadow = true;
  group.add(trunk);

  const needleColor = hasResources ? 0x1e4a38 : 0x283630;
  const needleMat = new THREE.MeshStandardMaterial({ color: needleColor, roughness: 0.75 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });

  // 3 étages de feuillage conique adouci
  const tiers = [
    { y: 0.48, r: 0.42, h: 0.45 },
    { y: 0.75, r: 0.32, h: 0.4 },
    { y: 0.98, r: 0.22, h: 0.35 },
  ];

  tiers.forEach((t) => {
    const branchGeo = new THREE.ConeGeometry(t.r, t.h, 12);
    const branchMesh = new THREE.Mesh(branchGeo, needleMat);
    branchMesh.position.y = t.y;
    branchMesh.castShadow = true;
    branchMesh.receiveShadow = true;
    group.add(branchMesh);

    // Dépôt de neige au sommet de chaque étage
    const snowGeo = new THREE.ConeGeometry(t.r * 0.85, t.h * 0.3, 12);
    const snowMesh = new THREE.Mesh(snowGeo, snowCapMat);
    snowMesh.position.y = t.y + t.h * 0.32;
    snowMesh.castShadow = true;
    group.add(snowMesh);
  });

  return group;
}

// Rocher érodé aux formes naturelles et calotte de givre
function createDetailedRock(hasResources: boolean): THREE.Group {
  const group = new THREE.Group();

  const rockGeo = new THREE.IcosahedronGeometry(hasResources ? 0.35 : 0.2, 2);
  // Déformer légèrement les sommets pour un rendu géologique organique
  const pos = rockGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const noise = 1 + (Math.sin(vx * 7) * Math.cos(vz * 7)) * 0.15;
    pos.setXYZ(i, vx * noise, vy * noise, vz * noise);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: hasResources ? 0x64748b : 0x334155,
    roughness: 0.85,
    metalness: 0.05,
  });

  const rockMesh = new THREE.Mesh(rockGeo, rockMat);
  rockMesh.position.y = 0.22;
  rockMesh.rotation.set(0.3, 0.8, 0.2);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  group.add(rockMesh);

  // Calotte de glace / neige au-dessus du rocher
  const capGeo = new THREE.SphereGeometry(hasResources ? 0.24 : 0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.1,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 0.32;
  cap.rotation.x = -0.2;
  group.add(cap);

  return group;
}

// Phare détaillé : tour conique en pierre, galerie circulaire, lanterne vitrée et dôme en cuivre
function createDetailedLighthouse(isLit: boolean): THREE.Group {
  const group = new THREE.Group();

  // Base socle en pierre solide
  const baseGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.4, 16);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.2;
  base.receiveShadow = true;
  group.add(base);

  // Fût conique du phare avec texture rayée blanc/rouge bordeaux
  const towerGeo = new THREE.CylinderGeometry(0.28, 0.48, 1.8, 16);
  const towerMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xfef08a : 0x9a3412,
    roughness: 0.5,
  });
  const tower = new THREE.Mesh(towerGeo, towerMat);
  tower.position.y = 1.25;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Balustrade / Passerelle
  const deckGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 2.18;
  group.add(deck);

  // Lanterne vitrée lumineuse
  const glassGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.45, 16);
  const glassMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xfef08a : 0x475569,
    emissive: isLit ? 0xfde047 : 0x000000,
    emissiveIntensity: isLit ? 1.4 : 0.0,
    roughness: 0.2,
    metalness: 0.3,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.y = 2.44;
  group.add(glass);

  // Dôme du phare
  const domeGeo = new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMat = new THREE.MeshStandardMaterial({
    color: isLit ? 0xb45309 : 0x1e293b,
    metalness: 0.4,
    roughness: 0.4,
  });
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.y = 2.66;
  group.add(dome);

  return group;
}

// Personnage survivant détaillé (capuche, parka avec texture, sac d'expédition, lanterne en laiton)
function createDetailedPlayer(): THREE.Group {
  const group = new THREE.Group();

  // Jambes / Bottes de neige
  const bootGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.3, 10);
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 });
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  bootL.position.set(-0.1, 0.15, 0);
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootR.position.set(0.1, 0.15, 0);
  group.add(bootL);
  group.add(bootR);

  // Manteau d'expédition / Parka épaisse
  const coatGeo = new THREE.CylinderGeometry(0.22, 0.32, 0.6, 12);
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const coat = new THREE.Mesh(coatGeo, coatMat);
  coat.position.y = 0.52;
  coat.castShadow = true;
  group.add(coat);

  // Ceinture et sacoche
  const beltGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12);
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.position.y = 0.45;
  group.add(belt);

  // Sac à dos d'expédition
  const bagGeo = new THREE.BoxGeometry(0.24, 0.38, 0.18);
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const bag = new THREE.Mesh(bagGeo, bagMat);
  bag.position.set(0, 0.56, -0.22);
  bag.castShadow = true;
  group.add(bag);

  // Sac de couchage roulé sur le sac
  const rollGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.32, 10);
  const rollMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
  const roll = new THREE.Mesh(rollGeo, rollMat);
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.8, -0.22);
  group.add(roll);

  // Capuche avec col de fourrure douce
  const hoodGeo = new THREE.SphereGeometry(0.24, 14, 12);
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const hood = new THREE.Mesh(hoodGeo, hoodMat);
  hood.position.y = 0.92;
  hood.castShadow = true;
  group.add(hood);

  // Bordure de fourrure
  const furGeo = new THREE.TorusGeometry(0.22, 0.05, 8, 16);
  const furMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 1.0 });
  const fur = new THREE.Mesh(furGeo, furMat);
  fur.position.set(0, 0.92, 0.08);
  group.add(fur);

  // Lanterne tempête en laiton
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0.32, 0.55, 0.22);

  const lanternFrameGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.18, 10);
  const lanternFrameMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.6, roughness: 0.3 });
  const lanternFrame = new THREE.Mesh(lanternFrameGeo, lanternFrameMat);
  lanternGroup.add(lanternFrame);

  const flameCoreGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const flameCoreMat = new THREE.MeshBasicMaterial({ color: 0xffedd5 });
  const flameCore = new THREE.Mesh(flameCoreGeo, flameCoreMat);
  lanternGroup.add(flameCore);

  const lanternLight = new THREE.PointLight(0xf59e0b, 3.8, 8, 1.0);
  lanternLight.castShadow = true;
  lanternGroup.add(lanternLight);

  group.add(lanternGroup);

  return group;
}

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
  const lighthouseBeamRef = useRef<THREE.SpotLight | null>(null);
  const campfireLightsRef = useRef<Map<string, THREE.PointLight>>(new Map());
  const embersParticlesRef = useRef<THREE.Points | null>(null);
  const snowParticlesRef = useRef<THREE.Points | null>(null);
  const animFrameIdRef = useRef<number>(0);

  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 14,
    minDistance: 6,
    maxDistance: 28,
    angleY: 0, // Face du Sud vers le Nord
    angleX: Math.PI / 3.2,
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
    scene.background = new THREE.Color(0x131c2e);
    scene.fog = new THREE.FogExp2(0x131c2e, 0.026);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 100);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Lumières de la scène
    const ambientLight = new THREE.AmbientLight(0x64748b, 1.8);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    dirLight.position.set(12, 22, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    const shadowSize = 18;
    dirLight.shadow.camera.left = -shadowSize;
    dirLight.shadow.camera.right = shadowSize;
    dirLight.shadow.camera.top = shadowSize;
    dirLight.shadow.camera.bottom = -shadowSize;
    scene.add(dirLight);

    // Particules de neige
    const snowCount = 800;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 45;
      snowPositions[i * 3 + 1] = Math.random() * 20;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 45;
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

    // Particules de braises flottantes
    const emberCount = 80;
    const emberGeo = new THREE.BufferGeometry();
    const emberPositions = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      emberPositions[i * 3] = playerX + (Math.random() - 0.5) * 3;
      emberPositions[i * 3 + 1] = Math.random() * 2;
      emberPositions[i * 3 + 2] = playerY + (Math.random() - 0.5) * 3;
    }
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xf59e0b,
      size: 0.08,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);
    embersParticlesRef.current = embers;

    // Personnage survivant détaillé
    const playerGroup = createDetailedPlayer();
    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Faisceau lumineux du Phare
    const lighthouseLight = new THREE.SpotLight(0xfef08a, 0, 38, Math.PI / 5.5, 0.3, 1.1);
    lighthouseLight.position.set(LIGHTHOUSE_POS.x, 3.8, LIGHTHOUSE_POS.y);
    lighthouseLight.castShadow = true;
    scene.add(lighthouseLight);
    scene.add(lighthouseLight.target);
    lighthouseBeamRef.current = lighthouseLight;

    // Génération des dalles de terrain (bords biseautés adoucis)
    const tileMap = new Map<string, THREE.Group>();
    const groundGeo = new THREE.BoxGeometry(0.97, 0.22, 0.97, 2, 2, 2);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, 0, y);
        group.userData = { x, y, key };

        const baseMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          roughness: 0.8,
          metalness: 0.05,
        });
        const ground = new THREE.Mesh(groundGeo, baseMat);
        ground.receiveShadow = true;
        group.add(ground);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // Boucle d'animation fluide
    let clock = new THREE.Clock();
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Interpolation caméra
      const orb = orbitRef.current;
      orb.currentX += (orb.targetX - orb.currentX) * 0.1;
      orb.currentZ += (orb.targetZ - orb.currentZ) * 0.1;

      const camX = orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camY = Math.max(3.5, orb.distance * Math.sin(orb.angleX));
      const camZ = orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(orb.currentX, 0.5, orb.currentZ);

      // Respiration du personnage
      if (playerMeshRef.current) {
        playerMeshRef.current.position.y = Math.sin(time * 2.8) * 0.025;
      }

      // Faisceau rotatif du Phare
      if (lighthouseBeamRef.current && propsRef.current.lighthouseLit) {
        lighthouseBeamRef.current.intensity = 5.0 + Math.sin(time * 4) * 0.5;
        const beamAngle = time * 0.85;
        const targetX = LIGHTHOUSE_POS.x + Math.cos(beamAngle) * 16;
        const targetZ = LIGHTHOUSE_POS.y + Math.sin(beamAngle) * 16;
        lighthouseBeamRef.current.target.position.set(targetX, 0, targetZ);
      } else if (lighthouseBeamRef.current) {
        lighthouseBeamRef.current.intensity = 0;
      }

      // Scintillement des feux
      campfireLightsRef.current.forEach((light) => {
        light.intensity = 2.4 + Math.sin(time * 14 + light.position.x) * 0.45;
      });

      // Particules de neige
      if (snowParticlesRef.current) {
        const positions = snowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        const blizzardFactor = propsRef.current.isBlizzard ? 2.6 : 1.0;
        const windX = (Math.sin(time * 0.4) + (propsRef.current.isBlizzard ? 1.8 : 0.4)) * 0.035;

        for (let i = 0; i < snowCount; i++) {
          positions[i * 3] += windX * blizzardFactor;
          positions[i * 3 + 1] -= (0.045 + (i % 6) * 0.012) * blizzardFactor;

          if (positions[i * 3 + 1] < -0.5) {
            positions[i * 3 + 1] = 18;
            positions[i * 3] = orb.currentX + (Math.random() - 0.5) * 40;
            positions[i * 3 + 2] = orb.currentZ + (Math.random() - 0.5) * 40;
          }
        }
        snowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Particules de braises ascendantes
      if (embersParticlesRef.current) {
        const ep = embersParticlesRef.current.geometry.attributes.position.array as Float32Array;
        const pX = propsRef.current.playerX;
        const pY = propsRef.current.playerY;

        for (let i = 0; i < emberCount; i++) {
          ep[i * 3 + 1] += 0.015;
          ep[i * 3] += (Math.sin(time * 3 + i) * 0.008);

          if (ep[i * 3 + 1] > 2.5) {
            ep[i * 3 + 1] = 0.2;
            ep[i * 3] = pX + (Math.random() - 0.5) * 1.2;
            ep[i * 3 + 2] = pY + (Math.random() - 0.5) * 1.2;
          }
        }
        embersParticlesRef.current.geometry.attributes.position.needsUpdate = true;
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

  // Rendu dynamique des décors détaillés selon l'état de la carte
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (playerMeshRef.current) {
      playerMeshRef.current.position.x = playerX;
      playerMeshRef.current.position.z = playerY;
    }

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = isBlizzard ? 0.055 : 0.025;
      scene.fog.color.setHex(isBlizzard ? 0x1e293b : 0x131c2e);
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

        // Supprimer les éléments décoratifs précédents
        while (group.children.length > 1) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          // Brouillard d'obscurité
          groundMat.color.setHex(0x0a0f1d);
          groundMat.emissive.setHex(0x000000);
          groundMesh.scale.set(1, 0.5, 1);
          groundMesh.position.y = -0.05;
        } else if (tile) {
          const baseColor = BIOME_COLORS[tile.biome] || 0x334155;
          const height = BIOME_HEIGHTS[tile.biome] || 0.1;

          groundMat.color.setHex(baseColor);
          groundMesh.scale.set(1, 1 + height * 1.8, 1);
          groundMesh.position.y = height * 0.08;

          if (isAdjacent) {
            groundMat.emissive.setHex(0x1e40af);
            groundMat.emissiveIntensity = 0.35;
          } else {
            groundMat.emissive.setHex(0x000000);
          }

          const hasResources = tile.resourceRemaining > 0;

          if (tile.biome === "forest") {
            const tree = createDetailedConifer(hasResources);
            group.add(tree);
          } else if (tile.biome === "rock") {
            const rock = createDetailedRock(hasResources);
            group.add(rock);
          } else if (tile.biome === "ruins") {
            // Arches et maçonnerie de ruines détaillées
            const ruinsGroup = new THREE.Group();
            const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
            const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), stoneMat);
            p1.position.set(-0.22, 0.35, -0.15);
            p1.castShadow = true;
            ruinsGroup.add(p1);

            const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), stoneMat);
            p2.position.set(0.2, 0.28, 0.18);
            p2.castShadow = true;
            ruinsGroup.add(p2);

            const arch = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.18), stoneMat);
            arch.position.set(-0.02, 0.65, -0.15);
            arch.rotation.z = 0.15;
            ruinsGroup.add(arch);

            group.add(ruinsGroup);
          } else if (tile.biome === "journal") {
            // Sanctuaire d'archives avec stèle dorée et halo mystique
            const sanctuaryGroup = new THREE.Group();
            const isRead = Boolean(tile.journalId && collectedJournals.includes(tile.journalId));

            const pedestalGeo = new THREE.CylinderGeometry(0.25, 0.3, 0.2, 12);
            const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
            const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
            pedestal.position.y = 0.1;
            sanctuaryGroup.add(pedestal);

            const steleGeo = new THREE.BoxGeometry(0.18, 0.65, 0.08);
            const steleMat = new THREE.MeshStandardMaterial({
              color: isRead ? 0x92400e : 0xf59e0b,
              emissive: isRead ? 0x451a03 : 0xd97706,
              emissiveIntensity: 0.6,
              roughness: 0.3,
              metalness: 0.2,
            });
            const stele = new THREE.Mesh(steleGeo, steleMat);
            stele.position.y = 0.48;
            stele.castShadow = true;
            sanctuaryGroup.add(stele);

            group.add(sanctuaryGroup);
          } else if (tile.biome === "lighthouse") {
            const lighthouse = createDetailedLighthouse(lighthouseLit);
            group.add(lighthouse);
          }

          // Feu de camp chaleureux
          if (tile.hasCampfire) {
            const fireGroup = new THREE.Group();
            const stoneRingGeo = new THREE.TorusGeometry(0.2, 0.04, 8, 12);
            const stoneRingMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
            const stoneRing = new THREE.Mesh(stoneRingGeo, stoneRingMat);
            stoneRing.rotation.x = Math.PI / 2;
            stoneRing.position.y = 0.05;
            fireGroup.add(stoneRing);

            const logGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.32, 8);
            const logMat = new THREE.MeshStandardMaterial({ color: 0x2b1d12 });
            const log1 = new THREE.Mesh(logGeo, logMat);
            log1.rotation.set(0, 0, Math.PI / 3);
            log1.position.y = 0.12;
            fireGroup.add(log1);

            const log2 = new THREE.Mesh(logGeo, logMat);
            log2.rotation.set(0, 0, -Math.PI / 3);
            log2.position.y = 0.12;
            fireGroup.add(log2);

            const flameGeo = new THREE.ConeGeometry(0.12, 0.3, 8);
            const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
            const flame = new THREE.Mesh(flameGeo, flameMat);
            flame.position.y = 0.24;
            fireGroup.add(flame);

            group.add(fireGroup);

            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf97316, 2.4, 5, 1.1);
              pLight.position.set(x, 0.55, y);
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

  // Événements souris / tactile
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
            orbitRef.current.angleX = Math.PI / 3.2;
            orbitRef.current.distance = 14;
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
