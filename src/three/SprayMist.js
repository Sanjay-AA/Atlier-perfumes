import * as THREE from 'three';

const SPRAY_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (280.0 / -mvPos.z);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SPRAY_FRAG = /* glsl */ `
  precision highp float;
  varying float vAlpha;
  uniform vec3 uColor;
  void main() {
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float d = length(uv);
    if (d > 1.0) discard;
    // Ultra-soft Gaussian-like vapour puff, not a hard dot
    float soft = exp(-d * d * 3.6) * (1.0 - smoothstep(0.55, 1.0, d));
    float alpha = soft * vAlpha;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

export class SprayMist {
  constructor(count = 42) {
    this.count = count;
    this.intensity = 0;
    this.origin = new THREE.Vector3(0, 0.8, 0);

    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    this.seeds = [];

    for (let i = 0; i < count; i++) {
      this.seeds.push({
        phase: Math.random(),
        spreadX: (Math.random() - 0.5) * 0.55,
        spreadY: 0.15 + Math.random() * 0.55,
        spreadZ: 0.25 + Math.random() * 0.65,
        speed: 0.45 + Math.random() * 0.45,
        baseSize: 0.28 + Math.random() * 0.42,
      });
      sizes[i] = this.seeds[i].baseSize;
      alphas[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: SPRAY_VERT,
      fragmentShader: SPRAY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#e3ba7d') },
      },
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
  }

  setColor(hex) {
    this.material.uniforms.uColor.value.set(hex);
  }

  setOrigin(vec3) {
    this.origin.copy(vec3);
  }

  setIntensity(val) {
    this.intensity = Math.max(0, Math.min(1, val));
    this.points.visible = this.intensity > 0.01;
  }

  update(elapsed) {
    if (!this.points.visible) return;
    const pos = this.points.geometry.attributes.position;
    const sizes = this.points.geometry.attributes.aSize;
    const alphas = this.points.geometry.attributes.aAlpha;

    for (let i = 0; i < this.count; i++) {
      const s = this.seeds[i];
      const t = (elapsed * s.speed + s.phase) % 1.0;
      const easeOut = 1 - Math.pow(1 - t, 2.2);

      const x = this.origin.x + s.spreadX * easeOut + Math.sin(elapsed * 1.5 + i) * 0.04 * t;
      const y = this.origin.y + s.spreadY * easeOut + 0.08 * t;
      const z = this.origin.z + s.spreadZ * easeOut;

      pos.setXYZ(i, x, y, z);
      sizes.setX(i, s.baseSize * (0.45 + easeOut * 1.6));
      alphas.setX(i, Math.sin(t * Math.PI) * 0.14 * this.intensity);
    }

    pos.needsUpdate = true;
    sizes.needsUpdate = true;
    alphas.needsUpdate = true;
  }
}
