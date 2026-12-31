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

// Biome color palettes for low-poly rendering (palette plus lumineuse et contrastée)
const BIOME_COLORS: Record<string, number> = {
  forest: 0x22543d,
  rock: 0x64748b,
  clearing: 0x94a3b8,
  river: 0x2563eb,
  ice_ford: 0x7dd3fc,
  ruins: 0x6b21a8,
  journal: 0xf59e0b,
  lighthouse: 0xb45309,
  cache: 0x059669,
};

const BIOME_HEIGHTS: Record<string, number> = {
  forest: 0.15,
  rock: 0.4,
  clearing: 0.1,
  river: 0.02,
  ice_ford: 0.05,
  ruins: 0.25,
  journal: 0.2,
  lighthouse: 0.35,
  cache: 0.15,
};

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

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const tileMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const playerMeshRef = useRef<THREE.Group | null>(null);
  const lighthouseBeamRef = useRef<THREE.SpotLight | null>(null);
  const campfireLightsRef = useRef<Map<string, THREE.PointLight>>(new Map());
  const snowParticlesRef = useRef<THREE.Points | null>(null);
  const animFrameIdRef = useRef<number>(0);

  // Camera Orbit / Pan state
  const orbitRef = useRef({
    targetX: playerX,
    targetZ: playerY,
    currentX: playerX,
    currentZ: playerY,
    distance: 14,
    minDistance: 6,
    maxDistance: 28,
    angleY: 0, // Face au nord (regard orienté vers le nord, caméra placée au sud)
    angleX: Math.PI / 3.2, // ~56 deg pitch
    isDragging: false,
    dragButton: 0,
    lastMouseX: 0,
    lastMouseY: 0,
    touchDist: 0,
  });

  // Track latest props in refs for event listeners and raycasting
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

  // Recenter camera on player when in follow mode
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

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x131c2e);
    scene.fog = new THREE.FogExp2(0x131c2e, 0.028);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 100);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    // Ambient light - aube / neige bleutée bien éclairée
    const ambientLight = new THREE.AmbientLight(0x64748b, 1.8);
    scene.add(ambientLight);

    // Hemisphere light pour déboucher les ombres sous tous les angles
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.1);
    scene.add(hemiLight);

    // Directional sunlight / moon
    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
    dirLight.position.set(12, 22, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 50;
    const shadowSize = 18;
    dirLight.shadow.camera.left = -shadowSize;
    dirLight.shadow.camera.right = shadowSize;
    dirLight.shadow.camera.top = shadowSize;
    dirLight.shadow.camera.bottom = -shadowSize;
    scene.add(dirLight);

    // Snow particle system
    const snowCount = 700;
    const snowGeo = new THREE.BufferGeometry();
    const snowPositions = new Float32Array(snowCount * 3);
    const snowVelocities = new Float32Array(snowCount * 3);

    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 40;
      snowPositions[i * 3 + 1] = Math.random() * 20;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 40;

      snowVelocities[i * 3] = (Math.random() - 0.5) * 0.05;
      snowVelocities[i * 3 + 1] = -(0.04 + Math.random() * 0.08);
      snowVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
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

    // Player Mesh (Low-Poly Explorer with warm lantern/hood)
    const playerGroup = new THREE.Group();
    // Torso / Parka
    const parkaGeo = new THREE.CylinderGeometry(0.2, 0.28, 0.55, 6);
    const parkaMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
    const parka = new THREE.Mesh(parkaGeo, parkaMat);
    parka.position.y = 0.35;
    parka.castShadow = true;
    playerGroup.add(parka);

    // Fur Hood / Head
    const hoodGeo = new THREE.DodecahedronGeometry(0.22, 0);
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const hood = new THREE.Mesh(hoodGeo, hoodMat);
    hood.position.y = 0.72;
    hood.castShadow = true;
    playerGroup.add(hood);

    // Warm Lantern Light
    const lanternLight = new THREE.PointLight(0xf59e0b, 3.5, 7, 1.0);
    lanternLight.position.set(0.25, 0.45, 0.2);
    lanternLight.castShadow = true;
    playerGroup.add(lanternLight);

    // Small glowing lantern mesh
    const lanternMeshGeo = new THREE.BoxGeometry(0.08, 0.12, 0.08);
    const lanternMeshMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const lanternMesh = new THREE.Mesh(lanternMeshGeo, lanternMeshMat);
    lanternMesh.position.set(0.25, 0.45, 0.2);
    playerGroup.add(lanternMesh);

    scene.add(playerGroup);
    playerMeshRef.current = playerGroup;

    // Lighthouse Beam
    const lighthouseLight = new THREE.SpotLight(0xfef08a, 0, 35, Math.PI / 6, 0.4, 1.2);
    lighthouseLight.position.set(LIGHTHOUSE_POS.x, 3.5, LIGHTHOUSE_POS.y);
    lighthouseLight.castShadow = true;
    scene.add(lighthouseLight);
    scene.add(lighthouseLight.target);
    lighthouseBeamRef.current = lighthouseLight;

    // Build static tile grid meshes
    const tileMap = new Map<string, THREE.Group>();
    const boxGeo = new THREE.BoxGeometry(0.96, 0.2, 0.96);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const key = `${x},${y}`;
        const group = new THREE.Group();
        group.position.set(x, 0, y);
        group.userData = { x, y, key };

        // Ground base slab
        const baseMat = new THREE.MeshStandardMaterial({
          color: 0x111827,
          roughness: 0.8,
          metalness: 0.1,
        });
        const ground = new THREE.Mesh(boxGeo, baseMat);
        ground.receiveShadow = true;
        group.add(ground);

        scene.add(group);
        tileMap.set(key, group);
      }
    }
    tileMeshesRef.current = tileMap;

    // Animation Loop
    let clock = new THREE.Clock();
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();

      // Smooth camera interpolation towards orbit target
      const orb = orbitRef.current;
      orb.currentX += (orb.targetX - orb.currentX) * 0.1;
      orb.currentZ += (orb.targetZ - orb.currentZ) * 0.1;

      const camX = orb.currentX + orb.distance * Math.sin(orb.angleY) * Math.cos(orb.angleX);
      const camY = Math.max(3, orb.distance * Math.sin(orb.angleX));
      const camZ = orb.currentZ + orb.distance * Math.cos(orb.angleY) * Math.cos(orb.angleX);

      camera.position.set(camX, camY, camZ);
      camera.lookAt(orb.currentX, 0.4, orb.currentZ);

      // Player idle breath/bob
      if (playerMeshRef.current) {
        playerMeshRef.current.position.y = Math.sin(time * 2.5) * 0.03;
      }

      // Lighthouse beam rotation if lit
      if (lighthouseBeamRef.current && propsRef.current.lighthouseLit) {
        lighthouseBeamRef.current.intensity = 4.5 + Math.sin(time * 5) * 0.4;
        const beamAngle = time * 0.9;
        const targetX = LIGHTHOUSE_POS.x + Math.cos(beamAngle) * 15;
        const targetZ = LIGHTHOUSE_POS.y + Math.sin(beamAngle) * 15;
        lighthouseBeamRef.current.target.position.set(targetX, 0, targetZ);
      } else if (lighthouseBeamRef.current) {
        lighthouseBeamRef.current.intensity = 0;
      }

      // Campfire flicker
      campfireLightsRef.current.forEach((light) => {
        light.intensity = 2.0 + Math.sin(time * 12 + light.position.x) * 0.4 + (Math.random() - 0.5) * 0.2;
      });

      // Snow particle drift
      if (snowParticlesRef.current) {
        const positions = snowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        const blizzardFactor = propsRef.current.isBlizzard ? 2.8 : 1.0;
        const windX = (Math.sin(time * 0.5) + (propsRef.current.isBlizzard ? 2.0 : 0.5)) * 0.04;

        for (let i = 0; i < snowCount; i++) {
          positions[i * 3] += windX * blizzardFactor;
          positions[i * 3 + 1] -= (0.05 + (i % 5) * 0.015) * blizzardFactor;

          // Wrap boundaries around camera target
          if (positions[i * 3 + 1] < -0.5) {
            positions[i * 3 + 1] = 16;
            positions[i * 3] = orb.currentX + (Math.random() - 0.5) * 35;
            positions[i * 3 + 2] = orb.currentZ + (Math.random() - 0.5) * 35;
          }
        }
        snowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Window / container resize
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
        renderer.domElement.parentNode.removeChild(renderer.domElement.parentNode.contains(renderer.domElement) ? renderer.domElement : renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update tiles, props, props objects, and decorative 3D low-poly models
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Update Player position smoothly
    if (playerMeshRef.current) {
      playerMeshRef.current.position.x = playerX;
      playerMeshRef.current.position.z = playerY;
    }

    // Update Blizzard fog density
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

        // Ground slab mesh is child 0
        const groundMesh = group.children[0] as THREE.Mesh;
        const groundMat = groundMesh.material as THREE.MeshStandardMaterial;

        // Clear dynamic decoration children (keep only child[0] ground)
        while (group.children.length > 1) {
          const child = group.children[group.children.length - 1];
          group.remove(child);
        }

        if (!isVisible) {
          // Fog of war / unvisited
          groundMat.color.setHex(0x0a0f1d);
          groundMat.emissive.setHex(0x000000);
          groundMesh.scale.set(1, 0.5, 1);
          groundMesh.position.y = -0.05;
        } else if (tile) {
          // Explored tile
          const baseColor = BIOME_COLORS[tile.biome] || 0x334155;
          const height = BIOME_HEIGHTS[tile.biome] || 0.1;

          groundMat.color.setHex(baseColor);
          groundMesh.scale.set(1, 1 + height * 2, 1);
          groundMesh.position.y = height * 0.1;

          // Highlight adjacent reachable tiles
          if (isAdjacent) {
            groundMat.emissive.setHex(0x1e3a5f);
            groundMat.emissiveIntensity = 0.4;
          } else {
            groundMat.emissive.setHex(0x000000);
          }

          // Add Low-Poly decor according to biome and items
          const hasResources = tile.resourceRemaining > 0;

          if (tile.biome === "forest") {
            // Low-poly evergreen tree
            const treeGroup = new THREE.Group();
            const trunkGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.35, 5);
            const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 });
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.y = 0.25;
            trunk.castShadow = true;
            treeGroup.add(trunk);

            const foliageColor = hasResources ? 0x14532d : 0x1f2937;
            const coneGeo = new THREE.ConeGeometry(0.32, 0.7, 5);
            const coneMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.8 });
            const cone1 = new THREE.Mesh(coneGeo, coneMat);
            cone1.position.y = 0.65;
            cone1.castShadow = true;
            treeGroup.add(cone1);

            if (hasResources) {
              const cone2 = new THREE.Mesh(coneGeo, coneMat);
              cone2.scale.set(0.75, 0.75, 0.75);
              cone2.position.y = 0.95;
              cone2.castShadow = true;
              treeGroup.add(cone2);
            }

            group.add(treeGroup);
          } else if (tile.biome === "rock") {
            // Low-poly boulder
            const rockGeo = new THREE.DodecahedronGeometry(hasResources ? 0.32 : 0.18, 0);
            const rockMat = new THREE.MeshStandardMaterial({
              color: hasResources ? 0x475569 : 0x1e293b,
              roughness: 0.9,
              flatShading: true,
            });
            const rock = new THREE.Mesh(rockGeo, rockMat);
            rock.position.set(0, 0.22, 0);
            rock.rotation.set(0.4, 0.6, 0.2);
            rock.castShadow = true;
            group.add(rock);
          } else if (tile.biome === "ruins") {
            // Broken low-poly stone pillars
            const ruinsGroup = new THREE.Group();
            const pillarGeo = new THREE.BoxGeometry(0.18, 0.6, 0.18);
            const pillarMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.85 });
            const p1 = new THREE.Mesh(pillarGeo, pillarMat);
            p1.position.set(-0.2, 0.35, -0.15);
            p1.rotation.y = 0.3;
            p1.castShadow = true;
            ruinsGroup.add(p1);

            const p2 = new THREE.Mesh(pillarGeo, pillarMat);
            p2.scale.set(0.8, 0.5, 0.8);
            p2.position.set(0.18, 0.22, 0.2);
            p2.rotation.z = 0.2;
            p2.castShadow = true;
            ruinsGroup.add(p2);

            group.add(ruinsGroup);
          } else if (tile.biome === "journal") {
            // Lore Archive Obelisk
            const isRead = Boolean(tile.journalId && collectedJournals.includes(tile.journalId));
            const obeliskGeo = new THREE.ConeGeometry(0.22, 0.8, 4);
            const obeliskMat = new THREE.MeshStandardMaterial({
              color: isRead ? 0x92400e : 0xf59e0b,
              emissive: isRead ? 0x451a03 : 0xd97706,
              emissiveIntensity: 0.5,
              roughness: 0.4,
            });
            const obelisk = new THREE.Mesh(obeliskGeo, obeliskMat);
            obelisk.position.y = 0.45;
            obelisk.castShadow = true;
            group.add(obelisk);
          } else if (tile.biome === "lighthouse") {
            // Tall Lighthouse Tower
            const lhGroup = new THREE.Group();
            const towerGeo = new THREE.CylinderGeometry(0.25, 0.4, 1.8, 8);
            const towerMat = new THREE.MeshStandardMaterial({
              color: lighthouseLit ? 0xfef08a : 0x7c2d12,
              roughness: 0.6,
            });
            const tower = new THREE.Mesh(towerGeo, towerMat);
            tower.position.y = 0.95;
            tower.castShadow = true;
            lhGroup.add(tower);

            // Dome on top
            const domeGeo = new THREE.SphereGeometry(0.24, 8, 8);
            const domeMat = new THREE.MeshStandardMaterial({
              color: lighthouseLit ? 0xfffbeb : 0x451a03,
              emissive: lighthouseLit ? 0xfef08a : 0x000000,
              emissiveIntensity: lighthouseLit ? 1.0 : 0.0,
            });
            const dome = new THREE.Mesh(domeGeo, domeMat);
            dome.position.y = 1.85;
            lhGroup.add(dome);

            group.add(lhGroup);
          }

          // Campfire on tile
          if (tile.hasCampfire) {
            const fireGroup = new THREE.Group();
            // Wood logs
            const logGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.3, 4);
            const logMat = new THREE.MeshStandardMaterial({ color: 0x3e2723 });
            const log1 = new THREE.Mesh(logGeo, logMat);
            log1.rotation.z = Math.PI / 3;
            log1.position.y = 0.15;
            fireGroup.add(log1);

            const log2 = new THREE.Mesh(logGeo, logMat);
            log2.rotation.z = -Math.PI / 3;
            log2.position.y = 0.15;
            fireGroup.add(log2);

            // Flame crystal
            const flameGeo = new THREE.OctahedronGeometry(0.14, 0);
            const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
            const flame = new THREE.Mesh(flameGeo, flameMat);
            flame.position.y = 0.28;
            fireGroup.add(flame);

            group.add(fireGroup);

            // Point light for campfire
            if (!existingLights.has(key)) {
              const pLight = new THREE.PointLight(0xf97316, 2.2, 4.5, 1.2);
              pLight.position.set(x, 0.5, y);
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

  // Raycasting tile clicks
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
      // Left click drag: Orbit around target
      orb.angleY -= deltaX * 0.008;
      orb.angleX = Math.max(Math.PI / 8, Math.min(Math.PI / 2.2, orb.angleX + deltaY * 0.008));
    } else if (orb.dragButton === 2) {
      // Right click drag: Pan target position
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

    // Check if it was a quick click rather than a drag to pick tile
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

    // Collect all ground meshes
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

  // Wheel Zoom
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
      {/* 3D Canvas Mount Point */}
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

      {/* Floating 3D Controls Overlay */}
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

      {/* Info tooltip overlay */}
      <div
        style={{
          position: "absolute",
          bottom: "0.4rem",
          right: "0.5rem",
          fontSize: "0.68rem",
          color: "rgba(255,255,255,0.6)",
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
