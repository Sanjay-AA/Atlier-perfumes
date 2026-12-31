import * as THREE from 'three';

const MIST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MIST_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uFlow;
  uniform vec3 uColor;

  // Compact 2D value noise + FBM for soft organic vapour
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p = rot * p * 2.03 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float radial = 1.0 - smoothstep(0.18, 0.96, length(centered * vec2(0.85, 1.0)));

    vec2 uv = vUv * vec2(2.6, 2.2) + vec2(uSeed * 3.1, -uTime * uFlow);
    float n1 = fbm(uv);
    float n2 = fbm(uv * 1.6 - vec2(uTime * 0.08, uTime * uFlow * 0.6));
    float vapour = smoothstep(0.28, 0.85, n1 * 0.65 + n2 * 0.45);

    float alpha = radial * vapour * uOpacity;
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

export class PerfumeMist {
  constructor(layerCount = 3) {
    this.group = new THREE.Group();
    this.layers = [];
    this.targetColor = new THREE.Color('#e3ba7d');
    this.currentColor = new THREE.Color('#e3ba7d');
    this.baseOpacity = 0.16;

    const geo = new THREE.PlaneGeometry(1, 1);

    for (let i = 0; i < layerCount; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: i * 11.7 },
          uOpacity: { value: this.baseOpacity * (1 - i * 0.18) },
          uSeed: { value: i * 2.37 + 0.5 },
          uFlow: { value: 0.09 + i * 0.025 },
          uColor: { value: this.currentColor.clone() },
        },
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((i - 1) * 0.55, (i - 1) * 0.12, -0.35 - i * 0.25);
      mesh.scale.set(4.8 + i * 1.1, 3.2 + i * 0.7, 1);
      mesh.renderOrder = 5 + i;
      this.group.add(mesh);
      this.layers.push(mesh);
    }
  }

  setColor(hex) {
    this.targetColor.set(hex);
  }

  setOpacity(opacity) {
    this.baseOpacity = opacity;
  }

  update(dt, elapsed) {
    this.currentColor.lerp(this.targetColor, Math.min(1, dt * 2.5));
    for (let i = 0; i < this.layers.length; i++) {
      const u = this.layers[i].material.uniforms;
      u.uTime.value = elapsed + i * 7.3;
      u.uColor.value.copy(this.currentColor);
      u.uOpacity.value = this.baseOpacity * (1 - i * 0.18);
    }
  }
}
