import * as THREE from 'three';

const palette = {
  grass: 0x96a771,
  limestone: 0xb9b39d,
  mortar: 0x96917d,
  pipe: 0x487f7a,
  brass: 0xb88c50,
  bark: 0x897152,
};

function opaque(color, roughness = 0.78, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function makePark(scene, positions) {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), opaque(palette.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.30;
  ground.receiveShadow = true;
  scene.add(ground);

  const stone = opaque(palette.limestone);
  const mortar = opaque(palette.mortar);
  const cap = new THREE.CylinderGeometry(1.61, 1.70, 0.13, 8);
  const plinth = new THREE.CylinderGeometry(1.70, 1.76, 0.17, 8);
  const step = new THREE.CylinderGeometry(0.52, 0.54, 0.13, 7);
  const add = (geometry, material, position, scale = [1, 1, 1], shadow = true) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    scene.add(mesh);
    return mesh;
  };
  for (const [x, , z] of positions) {
    add(cap, stone, [x, -0.065, z], [1.08, 1, 0.93]).rotation.y = Math.PI / 8;
    add(plinth, mortar, [x, -0.215, z], [1.08, 1, 0.93]).rotation.y = Math.PI / 8;
    add(step, stone, [x, -0.225, z + 1.55], [1.20, 1, 0.75]).rotation.y = Math.PI / 8;
  }
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.79;
    add(step, i % 4 === 1 ? mortar : stone, [x, -0.28, 2.25 + 0.10 * Math.sin(i * 1.4)],
      [0.78, 0.54, 0.55 + 0.10 * Math.cos(i * 1.8)]).rotation.y = 0.22 * Math.sin(i * 2.1);
  }

  const teal = opaque(palette.pipe, 0.59, 0.08);
  const brass = opaque(palette.brass, 0.51, 0.27);
  const seal = opaque(0x314847);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x9bd5c0, roughness: 0.22, transparent: true, opacity: 0.24, depthWrite: false,
  });
  const band = new THREE.CylinderGeometry(0.385, 0.385, 0.15, 28);
  const gasket = new THREE.CylinderGeometry(0.356, 0.356, 0.045, 28);
  function horizontal(geometry, material, x, shadow = true) {
    const mesh = add(geometry, material, [x, 1.955, 0], [1, 1, 1], shadow);
    mesh.rotation.z = Math.PI / 2;
  }
  for (let i = 1; i < positions.length; i++) {
    const start = positions[i - 1][0] + 1.05;
    const end = positions[i][0] - 1.05;
    const center = (end + start) / 2;
    const glassHalf = 0.43;
    const shellLength = center - glassHalf - start;
    const sleeve = new THREE.CylinderGeometry(0.34, 0.34, shellLength, 28, 1, true);
    horizontal(sleeve, teal, start + shellLength / 2);
    horizontal(sleeve, teal, end - shellLength / 2);
    horizontal(new THREE.CylinderGeometry(0.34, 0.34, 0.86, 28, 1, true), glass, center, false);
    for (const side of [-1, 1]) {
      horizontal(gasket, seal, center + side * (glassHalf - 0.09));
      horizontal(band, brass, center + side * glassHalf);
    }

    // The test fixture uses one capsule as an illustration of activity on the incoming link.
    if (i === 1) {
      horizontal(new THREE.CapsuleGeometry(0.145, 0.24, 5, 16), opaque(0xd6c9a9), center);
      horizontal(new THREE.CylinderGeometry(0.15, 0.15, 0.105, 16), opaque(0xb76d51), center);
    }
  }

  const leaves = [opaque(0x789354), opaque(0x8da46a), opaque(0x607d4f)];
  const bark = opaque(palette.bark);
  const crown = new THREE.IcosahedronGeometry(1, 1);
  const trunk = new THREE.CylinderGeometry(0.12, 0.21, 1, 7);
  function tree(x, z, size, turn) {
    const stem = add(trunk, bark, [x, 0.66 * size - 0.3, z], [size, 1.9 * size, size]);
    stem.rotation.z = turn * 0.12;
    const clusters = [
      [-0.38, 1.72, 0.07, 0.73, 0], [0.32, 1.89, -0.17, 0.75, 2],
      [-0.11, 2.31, 0.10, 0.77, 1], [0.43, 2.24, 0.20, 0.56, 0],
    ];
    for (const [dx, dy, dz, radius, index] of clusters) {
      add(crown, leaves[index], [x + dx * size, dy * size - 0.3, z + dz * size],
        [radius * size, radius * size, radius * size]).rotation.y = turn * (index + 1);
    }
  }
  for (const placement of [[-7.5, -2.2, 1.38, 0.7], [-6.65, -4.1, 0.94, -0.7],
    [6.8, -3.2, 1.3, -0.9], [7.6, -4.35, 0.88, 0.6], [1.8, -5.7, 0.9, 0.9]]) {
    tree(...placement);
  }

  const rock = new THREE.DodecahedronGeometry(1);
  for (const [x, z, scale] of [[-7.1, 1.1, 0.45], [-7.55, 1.4, 0.25], [6.8, 1.23, 0.37], [5.92, -2.6, 0.25]]) {
    add(rock, mortar, [x, -0.26, z], [scale, scale * 0.61, scale * 0.8]).rotation.y = x * 2;
  }
  const tuft = new THREE.IcosahedronGeometry(0.19, 0);
  const blossom = new THREE.IcosahedronGeometry(0.054, 0);
  const flowers = [opaque(0xdfc977), opaque(0x9d87ab), opaque(0xdfd7b3)];
  for (const [x, z] of [[-6.47, 1.40], [-3.6, 2.86], [-2.18, 1.32], [1.92, 1.18],
    [3.2, 2.95], [6.17, 1.8], [5.85, -1.84], [-3.25, -2.9]]) {
    for (let i = 0; i < 3; i++) {
      add(tuft, leaves[i], [x + 0.16 * i, -0.19, z + 0.07 * i], [0.62, 1.14, 0.54]);
      add(blossom, flowers[i], [x + 0.16 * i, 0.02 + i * 0.016, z + 0.07 * i]);
    }
  }
}
