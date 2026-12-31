import * as THREE from 'three';

/**
 * Builds clean procedural natural props (resin, flowers, wood, leaves)
 * grounded on the reflective floor beside each bottle.
 */
export function createNaturalProps(propType, accentHex = '#c9a86a') {
  const group = new THREE.Group();

  if (propType === 'resin') {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#a6531c'),
      emissive: new THREE.Color('#4a1c04'),
      emissiveIntensity: 0.25,
      roughness: 0.22,
      transmission: 0.55,
      ior: 1.54,
      thickness: 0.4,
    });
    const crystal1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mat);
    crystal1.scale.set(1.2, 0.85, 0.9);
    crystal1.position.set(-0.68, 0.12, 0.18);
    crystal1.rotation.set(0.4, 0.7, 0.2);

    const crystal2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mat);
    crystal2.position.set(0.62, 0.08, 0.26);
    crystal2.rotation.set(0.9, 0.2, 0.5);

    group.add(crystal1, crystal2);
  } else if (propType === 'flowers') {
    const petalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f4ede2'),
      roughness: 0.48,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const centerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      roughness: 0.5,
    });

    const makeFlower = (x, z, scale, rotY) => {
      const f = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), petalMat);
        petal.scale.set(1.1, 0.28, 0.7);
        petal.position.set(Math.cos(angle) * 0.09, 0.02, Math.sin(angle) * 0.09);
        petal.rotation.y = -angle;
        f.add(petal);
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), centerMat);
      core.position.y = 0.03;
      f.add(core);
      f.position.set(x, 0.01, z);
      f.scale.setScalar(scale);
      f.rotation.y = rotY;
      return f;
    };

    group.add(makeFlower(-0.62, 0.28, 1.0, 0.4), makeFlower(0.64, 0.16, 0.8, 1.2));
  } else if (propType === 'wood') {
    const woodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2b1e16'),
      roughness: 0.88,
      metalness: 0.04,
    });
    const bark1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.68, 9), woodMat);
    bark1.position.set(0.66, 0.26, -0.08);
    bark1.rotation.set(0.18, 0.4, -0.35);

    const bark2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 1), woodMat);
    bark2.scale.set(1.5, 0.65, 1.0);
    bark2.position.set(-0.60, 0.06, 0.26);

    group.add(bark1, bark2);
  } else {
    // 'leaves'
    const leafMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1f4d2e'),
      roughness: 0.36,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const makeLeaf = (x, y, z, rx, ry, rz, s) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), leafMat);
      leaf.scale.set(1.8, 0.08, 0.72);
      leaf.position.set(x, y, z);
      leaf.rotation.set(rx, ry, rz);
      leaf.scale.multiplyScalar(s);
      return leaf;
    };
    group.add(
      makeLeaf(-0.62, 0.05, 0.18, 0.1, 0.6, 0.15, 1.0),
      makeLeaf(-0.48, 0.12, -0.15, -0.2, 1.1, 0.45, 0.85),
      makeLeaf(0.60, 0.04, 0.24, 0.05, -0.5, -0.1, 0.9)
    );
  }

  return group;
}
