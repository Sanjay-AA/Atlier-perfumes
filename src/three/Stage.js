import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PerfumeMist } from './PerfumeMist.js';

function createStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#0c0c0e');

  // Warm key softbox (upper-left, matching motion.html & model-hero lighting)
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2de').multiplyScalar(2.6), side: THREE.DoubleSide })
  );
  keyPanel.position.set(-5.5, 3.8, 4.5);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  // Soft warm-grey fill softbox (right)
  const fillPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(5, 7),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8cfc4').multiplyScalar(1.35), side: THREE.DoubleSide })
  );
  fillPanel.position.set(6.0, 2.2, 3.5);
  fillPanel.lookAt(0, 0, 0);
  envScene.add(fillPanel);

  // Overhead studio strip
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 3),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff8ed').multiplyScalar(1.9), side: THREE.DoubleSide })
  );
  topPanel.position.set(0, 7.0, 0.5);
  topPanel.lookAt(0, 0, 0);
  envScene.add(topPanel);

  // Subtle back rim
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#c9a86a').multiplyScalar(0.85), side: THREE.DoubleSide })
  );
  rimPanel.position.set(-2.5, 2.0, -6.0);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export class Stage {
  constructor(canvas, isMobile = false) {
    this.canvas = canvas;
    this.isMobile = isMobile;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, this.width / this.height, 0.1, 60);
    this.camera.position.set(0, 0.7, 6.2);

    this.scene.environment = createStudioEnvMap(this.renderer);

    // Studio Lights
    const ambient = new THREE.AmbientLight('#f5ede0', 0.45);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight('#fff0d8', 2.4);
    this.keyLight.position.set(-3.5, 4.2, 4.5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#c9a86a', 1.25);
    this.rimLight.position.set(3.8, 2.2, -2.5);
    this.scene.add(this.rimLight);

    // Sweeping specular highlight light (animated across glass on load)
    this.sweepLight = new THREE.PointLight('#fff6e5', 0, 8);
    this.sweepLight.position.set(-3.0, 1.4, 2.6);
    this.scene.add(this.sweepLight);

    // Glossy Reflective Floor (hidden in Hero, revealed in Sections 2 & 3)
    const floorGeo = new THREE.PlaneGeometry(36, 24);
    this.floorMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0c0c0e'),
      metalness: 0.75,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.9,
      transparent: true,
      opacity: 0.0,
    });
    this.floor = new THREE.Mesh(floorGeo, this.floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -0.58;
    this.scene.add(this.floor);

    // Volumetric Perfume Mist
    this.mist = new PerfumeMist(this.isMobile ? 2 : 3);
    this.mist.group.position.set(0, 0.25, -0.5);
    this.scene.add(this.mist.group);

    // Floating Dust Particles (lighter on mobile)
    this.dust = this._createDustParticles(this.isMobile ? 35 : 85);
    this.scene.add(this.dust);

    this.clock = new THREE.Clock();
    this.updatables = [];
    this.dofEnabled = false;

    // Post-processing composer for Depth of Field in Section 3
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 4.25,
      aperture: 0.0022,
      maxblur: 0.0075,
    });
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bokehPass);
    this.composer.addPass(this.outputPass);
  }

  setDepthOfField(enabled) {
    this.dofEnabled = enabled;
    this.scene.background = enabled ? new THREE.Color('#0b0b0c') : null;
  }

  setFocusDistance(dist) {
    if (this.bokehPass?.uniforms?.focus) {
      this.bokehPass.uniforms.focus.value = dist;
    }
  }

  _createDustParticles(count) {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4.5 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4.0 - 0.5;
      speeds[i] = 0.06 + Math.random() * 0.14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.userData.speeds = speeds;

    const mat = new THREE.PointsMaterial({
      color: '#d9bc86',
      size: this.isMobile ? 0.022 : 0.018,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return new THREE.Points(geo, mat);
  }

  /**
   * Projects a 2D viewport coordinate (clientX, clientY) onto the plane z = targetZ
   * in Three.js world space. Used to anchor the 3D hero bottle precisely to the model's hand.
   */
  screenToWorld(clientX, clientY, targetZ = 0) {
    const ndcX = (clientX / this.width) * 2 - 1;
    const ndcY = -(clientY / this.height) * 2 + 1;
    const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    const dir = vec.sub(this.camera.position).normalize();
    const dist = (targetZ - this.camera.position.z) / dir.z;
    return this.camera.position.clone().add(dir.multiplyScalar(dist));
  }

  onUpdate(fn) {
    this.updatables.push(fn);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = this.width <= 860;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.composer?.setSize(this.width, this.height);
  }

  renderFrame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (!this.reducedMotion) {
      this.mist.update(dt, elapsed);

      const pos = this.dust.geometry.attributes.position;
      const speeds = this.dust.geometry.userData.speeds;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + speeds[i] * dt;
        let x = pos.getX(i) + Math.sin(elapsed * 0.4 + i) * 0.0008;
        if (y > 2.8) y = -1.6;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
    }

    for (let i = 0; i < this.updatables.length; i++) {
      this.updatables[i](dt, elapsed);
    }

    if (this.dofEnabled && !this.isMobile) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
