import * as THREE from 'three';
import { GLTFLoader } from '/vendor/GLTFLoader.js';
import { instrument, station } from '/workshop.js';

const loader = new GLTFLoader();
const lampTints = { success: 0x78bba2, running: 0xe7be72, failed: 0xd8876f };

export async function mountMachine(scene, job, position, baseline, pressed) {
  const root = new THREE.Group();
  root.position.set(...position);
  scene.add(root);
  let contract;

  if (baseline) {
    const stationRoot = new THREE.Group();
    stationRoot.position.y = 0.955;
    root.add(stationRoot);
    station(job, stationRoot)(0, job.status === 'success' ? 1 : 0);
    instrument(job, stationRoot)(null, job.status === 'success' ? 1 : 0);
  } else {
    const { scene: model } = await loader.loadAsync(`/${job.asset}.glb`);
    contract = validateMachine(model);
    root.add(model);
    if (pressed) {
      const ram = model.getObjectByName('PIVOT_RAM');
      ram.position.y -= ram.userData.stroke_m;
    }

    // Fit the existing instrument to the exported screen anchor.
    const display = model.getObjectByName('DISPLAY_MAIN');
    instrument(job, display, contract.display)(null, job.status === 'success' ? 1 : 0);

    const tint = lampTints[job.status];
    if (tint) {
      const lamp = model.getObjectByName('STATUS_LAMP');
      lamp.material = lamp.material.clone();
      lamp.material.color.setHex(tint);
      lamp.material.emissive.setHex(tint);
      lamp.material.emissiveIntensity = 0.14;
    }
  }

  root.traverse(part => {
    if (part.isMesh) {
      part.castShadow = !part.material.transparent;
      part.receiveShadow = !part.material.transparent;
    }
  });
  return contract;
}

function validateMachine(asset) {
  asset.updateMatrixWorld(true);
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }

  const machine = asset.getObjectByName('MCH_ROOT');
  check(machine && machine.position.length() < 0.0001 && machine.quaternion.angleTo(new THREE.Quaternion()) < 0.0001 &&
    machine.scale.distanceTo(new THREE.Vector3(1, 1, 1)) < 0.0001, 'Expected an identity MCH_ROOT');

  const bounds = new THREE.Box3().setFromObject(machine, true);
  check(Math.abs(bounds.min.y) < 0.01 && bounds.max.y <= 4.81 &&
    Math.max(-bounds.min.x, bounds.max.x) <= 1.31 &&
    Math.max(-bounds.min.z, bounds.max.z) <= 1.21, 'Machine exceeds the proposed envelope');

  for (const [role, sign] of [['IN', -1], ['OUT', 1]]) {
    const name = `PORT_${role}_01`;
    const port = machine.getObjectByName(name);
    check(port && port.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(sign * 1.05, 1.955, 0)) <= 0.01,
      `${name} has an incorrect mating center`);
    const rotation = port.getWorldQuaternion(new THREE.Quaternion());
    check(new THREE.Vector3(0, 0, 1).applyQuaternion(rotation).angleTo(new THREE.Vector3(sign, 0, 0)) < Math.PI / 180 &&
      new THREE.Vector3(0, 1, 0).applyQuaternion(rotation).angleTo(new THREE.Vector3(0, 1, 0)) < Math.PI / 180,
    `${name} has incorrect mating axes`);
    const center = port.getWorldPosition(new THREE.Vector3());
    const flange = machine.getObjectByName(`PORT_${role}_FLANGE`);
    check(flange?.isMesh, `Missing ${role} flange geometry`);
    const positions = flange.geometry.getAttribute('position');
    let bore = Infinity;
    let outer = 0;
    let back = Infinity;
    let face = -Infinity;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(flange.matrixWorld).sub(center);
      const radius = Math.hypot(vertex.y, vertex.z);
      bore = Math.min(bore, radius);
      outer = Math.max(outer, radius);
      back = Math.min(back, sign * vertex.x);
      face = Math.max(face, sign * vertex.x);
    }
    check(Math.abs(bore * 2 - 0.56) <= 0.01 && Math.abs(outer * 2 - 0.86) <= 0.01 && Math.abs(face) <= 0.01,
      `${name} has incorrect flange dimensions`);
    const socket = machine.getObjectByName(`PORT_${role}_COLLAR`);
    check(socket?.isMesh, `Missing ${role} socket geometry`);
    const socketBounds = new THREE.Box3().setFromObject(socket, true);
    const socketFace = sign > 0 ? socketBounds.max.x - center.x : center.x - socketBounds.min.x;
    check(Math.abs(socketFace - back) < 0.002, `${name} socket does not meet the rear flange face`);
    const approach = new THREE.Box3().setFromCenterAndSize(
      center.clone().add(new THREE.Vector3(sign * 0.255, 0, 0)), new THREE.Vector3(0.49, 0.68, 0.68));
    machine.traverse(part => {
      if (part.isMesh) {
        check(!approach.intersectsBox(new THREE.Box3().setFromObject(part)),
          `${part.name} crosses the straight approach to ${name}`);
      }
    });
  }
  const display = machine.getObjectByName('DISPLAY_MAIN');
  check(display && display.getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion()) < Math.PI / 180,
    'Expected a forward-facing display');
  check(machine.getObjectByName('STATUS_LAMP')?.material?.name === 'MAT_STATUS_LENS', 'Missing separate status lens material');
  const size = machine.userData.display_opening_m;
  check(Array.isArray(size) && size.length === 2 && size.every(value => Number.isFinite(value) && value > 0),
    'Expected display opening dimensions');
  const displayCenter = display.getWorldPosition(new THREE.Vector3());
  const towardScreen = new THREE.Vector3(0, 0, -1);
  const ray = new THREE.Raycaster(undefined, undefined, 0, 0.498);
  const samples = [-0.45, -0.225, 0, 0.225, 0.45];
  for (const column of samples) {
    for (const row of samples) {
      ray.set(displayCenter.clone().add(new THREE.Vector3(column * size[0], row * size[1], 0.5)), towardScreen);
      const obstruction = ray.intersectObject(machine, true)[0];
      check(!obstruction, `${obstruction?.object.name} obstructs the display opening`);
    }
  }

  const ram = machine.getObjectByName('PIVOT_RAM');
  if (ram) {
    check(ram.children.some(part => part.isMesh), 'Expected meshes parented to PIVOT_RAM');
    const stroke = ram.userData.stroke_m;
    check(Number.isFinite(stroke) && stroke > 0, 'Expected a positive ram stroke');
    ram.position.y -= stroke;
    asset.updateMatrixWorld(true);
    const pressedBounds = new THREE.Box3().setFromObject(ram, true);
    check(bounds.containsBox(pressedBounds), 'Pressed ram exceeds the static machine envelope');
    const blank = new THREE.Box3().setFromObject(machine.getObjectByName('WORKPIECE'), true);
    check(pressedBounds.min.y >= blank.max.y && pressedBounds.min.y - blank.max.y <= 0.015,
      'Expected the die to meet the workpiece at full stroke');
    ram.position.y += stroke;
  }

  const reel = machine.getObjectByName('PIVOT_TAPE_ROLL');
  if (reel) {
    const stroke = reel.userData.stroke_m;
    check(Number.isFinite(stroke) && stroke > 0, 'Expected a positive reel travel');
    reel.position.x += stroke;
    asset.updateMatrixWorld(true);
    check(bounds.containsBox(new THREE.Box3().setFromObject(reel, true)), 'Reel travel exceeds the station envelope');
    reel.position.x -= stroke;
  }
  const rocket = machine.getObjectByName('RELEASE_ROCKET');
  if (rocket) {
    const travel = rocket.userData.launch_travel_m;
    check(Number.isFinite(travel) && travel > 0, 'Expected a positive rocket travel');
    rocket.position.y += travel;
    asset.updateMatrixWorld(true);
    check(new THREE.Box3().setFromObject(rocket, true).max.y <= 7.60, 'Rocket travel exceeds the moving envelope');
    rocket.position.y -= travel;
  }
  return { min: bounds.min.toArray(), max: bounds.max.toArray(), display: size, stroke: ram?.userData.stroke_m };
}
