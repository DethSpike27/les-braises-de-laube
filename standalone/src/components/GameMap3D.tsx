import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { TileData } from "../game/gameState";
import { MAP_SIZE, LIGHTHOUSE_POS } from "../game/gameState";

export interface Map3DProps {
  tiles: Record<string, TileData>;
  exploredTiles: Set<string>;
  playerX: number;
  playerY: number;
  lighthouseLit: boolean;
  collectedJournals: number[];
  onTileClick: (x: number, y: number) => void;
  isBlizzard?: boolean;
  onUnavailable: () => void;
}

const mat = (color: number, glow = 0) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, emissive: glow ? color : 0, emissiveIntensity: glow });

const M = {
  snow: mat(0xc9d8e6), fog: mat(0x141b29), pine: mat(0x2f5d50), frost: mat(0xe8f1f8),
  trunk: mat(0x5b4030), stone: mat(0x7d8898), ruin: mat(0x8d8274), water: mat(0x2b6c99),
  ice: mat(0xa6def0), wood: mat(0x8a5a34), berry: mat(0xc0395a), bush: mat(0x557a46),
  paper: mat(0xffe2a8, 0.8), flame: mat(0xff8a2a, 1.4), coat: mat(0xb8442f), skin: mat(0xe0b08a),
  wall: mat(0xe9e2d0), roof: mat(0x9c3b30), lamp: mat(0xffd76a, 1.6), ring: mat(0xf5b34a, 0.9),
};

const G = {
  block: new THREE.BoxGeometry(0.96, 0.4, 0.96),
  cube: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(0.5, 1, 6),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  ring: new THREE.TorusGeometry(0.4, 0.03, 4, 4),
};

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material,
  x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}

function pine(g: THREE.Group, x: number, z: number, s: number) {
  add(g, G.cyl, M.trunk, x, 0.1 * s, z, 0.09 * s, 0.2 * s, 0.09 * s);
  add(g, G.cone, M.pine, x, 0.4 * s, z, 0.42 * s, 0.5 * s, 0.42 * s);
  add(g, G.cone, M.frost, x, 0.66 * s, z, 0.26 * s, 0.3 * s, 0.26 * s);
}

/** Décor d'une case. L'origine du groupe est à la surface de la case. */
function decorate(g: THREE.Group, t: TileData, collected: number[], lit: boolean) {
  const rich = t.resourceRemaining > 0;
  switch (t.biome) {
    case "forest":
      if (rich) { pine(g, -0.2, -0.15, 1); pine(g, 0.22, 0.1, 0.8); pine(g, -0.1, 0.28, 0.6); }
      else add(g, G.cyl, M.trunk, 0, 0.06, 0, 0.2, 0.12, 0.2);
      break;
    case "rock":
      add(g, G.rock, M.stone, -0.1, 0.12, 0, rich ? 0.6 : 0.25, rich ? 0.55 : 0.2, rich ? 0.6 : 0.25);
      if (rich) add(g, G.rock, M.frost, 0.22, 0.08, 0.2, 0.3, 0.25, 0.3);
      break;
    case "clearing":
      if (rich) {
        add(g, G.rock, M.bush, 0, 0.1, 0, 0.45, 0.35, 0.45);
        [[-0.15, 0.1], [0.12, 0.16], [0.05, -0.18]].forEach(([x, z]) => add(g, G.rock, M.berry, x, 0.24, z, 0.1, 0.1, 0.1));
      }
      break;
    case "ruins":
      add(g, G.cube, M.ruin, -0.22, 0.22, -0.1, 0.18, 0.44, 0.45);
      add(g, G.cube, M.ruin, 0.15, 0.1, -0.28, 0.4, 0.2, 0.16);
      if (rich) add(g, G.cyl, M.ruin, 0.2, 0.28, 0.18, 0.16, 0.56, 0.16);
      break;
    case "bridge":
      for (let i = -2; i <= 2; i++) add(g, G.cube, M.wood, i * 0.18, 0.05, 0, 0.14, 0.08, 0.9);
      break;
    case "journal":
      add(g, G.cyl, M.stone, 0, 0.08, 0, 0.5, 0.16, 0.5);
      if (!(t.journalId && collected.includes(t.journalId)))
        add(g, G.cube, M.paper, 0, 0.42, 0, 0.26, 0.32, 0.04);
      break;
    case "lighthouse":
      add(g, G.cyl, M.wall, 0, 0.7, 0, 0.55, 1.4, 0.55);
      add(g, G.cyl, M.roof, 0, 0.7, 0, 0.57, 0.3, 0.57);
      add(g, G.cyl, lit ? M.lamp : M.stone, 0, 1.55, 0, 0.4, 0.3, 0.4);
      add(g, G.cone, M.roof, 0, 1.9, 0, 0.62, 0.4, 0.62);
      break;
  }
  if (t.hasCampfire) {
    add(g, G.cube, M.wood, 0.28, 0.04, 0.28, 0.34, 0.07, 0.08);
    add(g, G.cube, M.wood, 0.28, 0.04, 0.28, 0.08, 0.07, 0.34);
    add(g, G.cone, M.flame, 0.28, 0.2, 0.28, 0.2, 0.32, 0.2);
  }
  if (t.hasBeacon) {
    add(g, G.cyl, M.wood, -0.3, 0.35, 0.3, 0.07, 0.7, 0.07);
    add(g, G.rock, M.flame, -0.3, 0.75, 0.3, 0.18, 0.18, 0.18);
  }
}

export default function GameMap3D(props: Map3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const sync = useRef<() => void>(() => {});

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      latest.current.onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0e17);
    scene.fog = new THREE.Fog(0x0a0e17, 14, 38);
    scene.add(new THREE.HemisphereLight(0xbcd2ff, 0x1b2030, 1.5));
    const moon = new THREE.DirectionalLight(0xdfe9ff, 1.2);
    moon.position.set(-6, 12, 5);
    scene.add(moon);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controls.maxPolarAngle = 1.25;

    const world = new THREE.Group();
    scene.add(world);

    const player = new THREE.Group();
    add(player, G.cone, M.coat, 0, 0.3, 0, 0.42, 0.6, 0.42);
    add(player, G.rock, M.skin, 0, 0.68, 0, 0.24, 0.24, 0.24);
    const torch = new THREE.PointLight(0xffa64d, 6, 5, 1.6);
    torch.position.set(0.3, 0.9, 0.2);
    player.add(torch);
    scene.add(player);

    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 12, 16, 1, true).rotateZ(Math.PI / 2).translate(6, 0, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    );
    scene.add(beam);

    const flakes = 900;
    const pos = new Float32Array(flakes * 3);
    for (let i = 0; i < flakes; i++) pos.set([Math.random() * 20 - 10, Math.random() * 8, Math.random() * 20 - 10], i * 3);
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.8 }));
    scene.add(snow);

    const half = (MAP_SIZE - 1) / 2;
    const target = new THREE.Vector3();
    let first = true;

    sync.current = () => {
      const p = latest.current;
      world.clear();
      for (let y = 0; y < MAP_SIZE; y++) {
        for (let x = 0; x < MAP_SIZE; x++) {
          const key = `${x},${y}`;
          const t = p.tiles[key];
          const visible = !!t && (p.lighthouseLit || p.exploredTiles.has(key) || !!t.hasCampfire || !!t.hasBeacon);
          const g = new THREE.Group();
          g.position.set(x - half, 0, y - half);
          const water = visible && t!.biome === "river";
          const ice = visible && t!.biome === "ice_ford";
          const top = !visible ? 0.02 : water || t!.biome === "bridge" ? -0.08 : 0;
          const block = add(g, G.block, !visible ? M.fog : water || t!.biome === "bridge" ? M.water : ice ? M.ice : M.snow, 0, top - 0.2, 0);
          block.userData = { x, y };
          if (visible) {
            const deco = new THREE.Group();
            deco.position.y = top;
            decorate(deco, t!, p.collectedJournals, p.lighthouseLit);
            g.add(deco);
          }
          const near = Math.abs(p.playerX - x) <= 1 && Math.abs(p.playerY - y) <= 1;
          if (near && !(p.playerX === x && p.playerY === y)) {
            add(g, G.ring, M.ring, 0, top + 0.03, 0, 1.4, 1.4, 1).rotation.set(Math.PI / 2, 0, Math.PI / 4);
          }
          world.add(g);
        }
      }
      player.position.set(p.playerX - half, 0, p.playerY - half);
      target.set(player.position.x, 0, player.position.z);
      if (first) {
        controls.target.copy(target);
        camera.position.set(target.x, 7.5, target.z + 8);
        first = false;
      }
      beam.visible = p.lighthouseLit;
      beam.position.set(LIGHTHOUSE_POS.x - half, 1.55, LIGHTHOUSE_POS.y - half);
    };
    sync.current();

    // Un clic (sans glissement de caméra) sur une case adjacente déplace le joueur
    const ray = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (e.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      for (const hit of ray.intersectObjects(world.children, true)) {
        let o: THREE.Object3D | null = hit.object;
        while (o && o.parent !== world) o = o.parent;
        const data = o?.children[0].userData;
        if (!data) continue;
        const p = latest.current;
        if (Math.abs(p.playerX - data.x) <= 1 && Math.abs(p.playerY - data.y) <= 1) p.onTileClick(data.x, data.y);
        return;
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    resize.observe(el);

    const delta = new THREE.Vector3();
    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      delta.copy(target).sub(controls.target).multiplyScalar(Math.min(1, dt * 6));
      controls.target.add(delta);
      camera.position.add(delta);
      controls.update();
      const storm = !!latest.current.isBlizzard;
      (scene.fog as THREE.Fog).far = storm ? 24 : 38;
      snowGeo.setDrawRange(0, storm ? flakes : 250);
      if (!still) {
        for (let i = 0; i < flakes; i++) {
          pos[i * 3 + 1] -= dt * (storm ? 2.5 : 0.7);
          pos[i * 3] += dt * (storm ? 5 : 0.2);
          if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 8;
          if (pos[i * 3] > 10) pos[i * 3] = -10;
        }
        snowGeo.attributes.position.needsUpdate = true;
        beam.rotation.y += dt * 0.7;
        torch.intensity = 6 + Math.sin(clock.elapsedTime * 9) * 0.6;
      }
      snow.position.set(controls.target.x, 0, controls.target.z);
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => { sync.current(); }, [props.tiles, props.exploredTiles, props.playerX, props.playerY, props.lighthouseLit, props.collectedJournals]);

  return <div ref={host} style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: "0.5rem", overflow: "hidden", cursor: "grab" }} />;
}
