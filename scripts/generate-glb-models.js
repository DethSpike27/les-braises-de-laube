import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

function exportToGLB(object, outputPath) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    try {
      exporter.parse(
        object,
        (gltf) => {
          try {
            const buf = Buffer.isBuffer(gltf) ? gltf : Buffer.from(gltf);
            fs.writeFileSync(outputPath, buf);
            console.log(`Saved ${outputPath} (${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB)`);
            resolve();
          } catch (e) {
            reject(e);
          }
        },
        (error) => {
          console.error('Exporter error:', error);
          reject(error);
        },
        { binary: true }
      );
    } catch (err) {
      console.error('Sync parse error:', err);
      reject(err);
    }
  });
}

function buildSurvivor() {
  const group = new THREE.Group();
  group.name = 'survivor';

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.2 });

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.2), leatherMat);
  bootL.position.set(-0.1, 0.09, 0.02);
  const bootR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.2), leatherMat);
  bootR.position.set(0.1, 0.09, 0.02);
  group.add(bootL, bootR);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.35, 10), pantsMat);
  legL.position.set(-0.1, 0.3, 0);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.35, 10), pantsMat);
  legR.position.set(0.1, 0.3, 0);
  group.add(legL, legR);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.5, 12), coatMat);
  body.position.y = 0.62;
  group.add(body);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), leatherMat);
  belt.position.y = 0.52;
  group.add(belt);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.2), bagMat);
  pack.position.set(0, 0.68, -0.22);
  group.add(pack);

  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 0.94, -0.22);
  group.add(roll);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skinMat);
  head.position.set(0, 0.98, 0.02);
  group.add(head);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), coatMat);
  hood.position.set(0, 1.0, -0.04);
  group.add(hood);

  const fur = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 16), furMat);
  fur.rotation.x = Math.PI / 2;
  fur.position.set(0, 0.88, 0);
  group.add(fur);

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.38, 8), coatMat);
  armL.rotation.z = Math.PI / 12;
  armL.position.set(-0.25, 0.65, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.38, 8), coatMat);
  armR.rotation.x = -Math.PI / 6;
  armR.position.set(0.25, 0.65, 0.1);
  group.add(armL, armR);

  const lantern = new THREE.Group();
  lantern.position.set(0.28, 0.52, 0.28);
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.2, 10), brassMat);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  lantern.add(frame, bulb);
  group.add(lantern);

  return group;
}

function buildPineTree() {
  const group = new THREE.Group();
  group.name = 'pine_tree';

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.6, 10), trunkMat);
  trunk.position.y = 0.3;
  group.add(trunk);

  const layers = [
    { y: 0.55, r: 0.52, h: 0.45 },
    { y: 0.85, r: 0.42, h: 0.4 },
    { y: 1.12, r: 0.32, h: 0.35 },
    { y: 1.36, r: 0.2, h: 0.3 },
  ];

  layers.forEach((l) => {
    const fol = new THREE.Mesh(new THREE.ConeGeometry(l.r, l.h, 10), foliageMat);
    fol.position.y = l.y;
    group.add(fol);

    const snow = new THREE.Mesh(new THREE.ConeGeometry(l.r * 0.85, l.h * 0.35, 10), snowMat);
    snow.position.y = l.y + l.h * 0.28;
    group.add(snow);
  });

  return group;
}

function buildRock() {
  const group = new THREE.Group();
  group.name = 'glacial_rock';

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1 });
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.2 });

  const rockGeo = new THREE.IcosahedronGeometry(0.38, 2);
  const pos = rockGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const noise = 1 + Math.sin(vx * 8) * Math.cos(vz * 8) * 0.12;
    pos.setXYZ(i, vx * noise, vy * (0.8 + noise * 0.2), vz * noise);
  }
  rockGeo.computeVertexNormals();

  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.position.y = 0.28;
  group.add(rock);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2), iceMat);
  cap.position.y = 0.42;
  group.add(cap);

  return group;
}

function buildLighthouse() {
  const group = new THREE.Group();
  group.name = 'lighthouse';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 1.2, roughness: 0.2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 0.4, 16), stoneMat);
  base.position.y = 0.2;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.0, 16), wallMat);
  tower.position.y = 1.4;
  group.add(tower);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 16), metalMat);
  deck.position.y = 2.45;
  group.add(deck);

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 12), glassMat);
  glass.position.y = 2.75;
  group.add(glass);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), metalMat);
  dome.position.y = 3.0;
  group.add(dome);

  return group;
}

function exportToJSON(object, outputPath) {
  const json = object.toJSON();
  fs.writeFileSync(outputPath, JSON.stringify(json));
  console.log(`Saved JSON ${outputPath} (${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB)`);
}

const outDir = path.resolve('standalone/public/models');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

exportToJSON(buildSurvivor(), path.join(outDir, 'survivor.json'));
exportToJSON(buildPineTree(), path.join(outDir, 'pine_tree.json'));
exportToJSON(buildRock(), path.join(outDir, 'rock.json'));
exportToJSON(buildLighthouse(), path.join(outDir, 'lighthouse.json'));

const tanstackDir = path.resolve('public/models');
if (!fs.existsSync(tanstackDir)) fs.mkdirSync(tanstackDir, { recursive: true });
fs.cpSync(outDir, tanstackDir, { recursive: true });
console.log('All 3D models exported successfully!');
