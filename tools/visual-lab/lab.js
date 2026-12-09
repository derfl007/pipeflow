import * as THREE from 'three';
import { mountMachine } from './machines.js';
import { makePark } from './park.js';

const params = new URLSearchParams(location.search);
const view = params.get('view') ?? 'three-quarter';
const asset = params.get('asset') ?? 'build';
const slice = asset === 'slice' || asset === 'slice-baseline';
const baseline = asset === 'baseline' || asset === 'slice-baseline';
const pressed = params.get('pose') === 'pressed';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(slice ? 0xdce9de : 0xe6ebe2);
scene.add(new THREE.HemisphereLight(0xfff3da, 0x7b8e9a, 2.15));
const sun = new THREE.DirectionalLight(0xfff4e3, 2.2);
sun.position.set(-5, 9, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const shadowRange = slice ? 11 : 5;
Object.assign(sun.shadow.camera, {
  left: -shadowRange, right: shadowRange, top: shadowRange, bottom: -shadowRange, far: slice ? 30 : 25,
});
sun.shadow.normalBias = 0.02;
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

const views = {
  front: [0, 2.02, 10, 5.2],
  side: [10, 2.02, 0, 5.2],
  'three-quarter': [6, 4.65, 10, 5.4],
  overview: [7, 7, 11, 7.5],
  'rear-detail': [0.26, 3.25, -8, 2.5, 2.38],
  'bay-detail': [0.36, 2.40, 8, 2.35, 1.73],
  'head-side': [10, 3.53, 0, 2.65, 3.12],
  'head-front': [5, 4.35, 10, 2.65, 3.12],
  'port-detail': [8, 3.90, 4, 1.93, 1.97],
};
const jointViews = {
  deploy: [-5.4, 5.15, 7, 2.45, 2.30],
  generic: [-5.5, 6, 8, 2.08, 2.68],
  package: [10, 1.955, 0, 3, 1.955],
  publish: [10, 2.13, 0, 2.9, 2.13],
  security: [-5.5, 5.25, 8, 2.25, 2.44],
  test: [5, 6.7, 8, 1.83, 3.61],
};
const singleView = view === 'joint-detail' ? jointViews[asset] : views[view];
const [x, y, z, height, targetHeight = 2.02] = slice ? [5, 7.65, 16, 8.15, 1.65] : singleView;
const width = height * innerWidth / innerHeight;
const camera = new THREE.OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0.1, 50);
camera.position.set(x, y, z);
camera.lookAt(0, targetHeight, 0);

function fixtureMesh(geometry, color, position) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  mesh.position.set(...position);
  scene.add(mesh);
  return mesh;
}

let contract;
if (slice) {
  const jobs = [
    { asset: 'build', name: 'Build', stage: 'build', status: 'success' },
    { asset: 'test', name: 'Test', stage: 'test', status: 'running' },
    { asset: 'package', name: 'Package', stage: 'package', status: 'pending' },
  ];
  const positions = [[-4.45, 0, 0], [0, 0, 0], [4.45, 0, 0]];
  makePark(scene, positions);
  contract = await Promise.all(jobs.map((job, index) => mountMachine(scene, job, positions[index], baseline, false)));
} else {
  const ground = fixtureMesh(new THREE.PlaneGeometry(200, 200), 0xc3cfac, [0, -0.29, 0]);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const pad = fixtureMesh(new THREE.CylinderGeometry(2.28, 2.33, 0.28, 8), 0xb7b2a1, [0, -0.14, 0]);
  pad.rotation.y = Math.PI / 8;
  pad.receiveShadow = true;
  pad.castShadow = true;

  const name = asset === 'baseline' ? 'Build' : asset[0].toUpperCase() + asset.slice(1);
  contract = await mountMachine(scene, { asset, name, stage: name.toLowerCase(), status: 'pending' },
    [0, 0, 0], baseline, pressed);

  // Show the mating faces in the close-ups and fit tubes in the overview.
  if (view === 'overview') {
    for (const sign of [-1, 1]) {
      const stub = fixtureMesh(new THREE.CylinderGeometry(0.34, 0.34, 1.1, 32, 1, true),
        0x408887, [sign * 1.6, 1.955, 0]);
      stub.rotation.z = Math.PI / 2;
      stub.castShadow = true;
      stub.receiveShadow = true;
    }
  }
}

renderer.render(scene, camera);
window.visualLab = {
  contract,
  drawCalls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
};
