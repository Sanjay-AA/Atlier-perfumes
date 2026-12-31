import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BRAND } from '../config/brand.js';

function quadraticBezier(p0, p1, p2, t, out) {
  const inv = 1 - t;
  out.x = inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x;
  out.y = inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y;
  out.z = inv * inv * p0.z + 2 * inv * t * p1.z + t * t * p2.z;
  return out;
}

const smoothstep = (min, max, val) => {
  const x = Math.max(0, Math.min(1, (val - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

export class DepartureSection {
  constructor({ stage, heroSection, bottle, sprayMist, product }) {
    this.stage = stage;
    this.hero = heroSection;
    this.bottle = bottle;
    this.sprayMist = sprayMist;
    this.product = product;

    this.sectionEl = document.getElementById('section-departure');
    this.heroEl = document.getElementById('section-hero');
    this.progress = 0;

    this._populateDetails();
    this._setupScrollTrigger();
  }

  _populateDetails() {
    if (!this.sectionEl || !this.product) return;
    const set = (sel, txt) => {
      const el = this.sectionEl.querySelector(sel);
      if (el) el.textContent = txt;
    };
    set('[data-dep-name]', this.product.name);
    set('[data-dep-subtitle]', this.product.subtitle);
    set('[data-dep-desc]', this.product.description);
    set('[data-dep-top]', this.product.notes.top);
    set('[data-dep-heart]', this.product.notes.heart);
    set('[data-dep-base]', this.product.notes.base);
    set('[data-dep-size]', this.product.size);
    set('[data-dep-price]', `${BRAND.currency}${this.product.price.toLocaleString('en-IN')}`);
  }

  _setupScrollTrigger() {
    if (!this.sectionEl) return;

    this.detailEls = [
      this.sectionEl.querySelector('.dep__left'),
      this.sectionEl.querySelector('[data-dep-step="1"]'),
      this.sectionEl.querySelector('[data-dep-step="2"]'),
      this.sectionEl.querySelector('[data-dep-step="3"]'),
      this.sectionEl.querySelector('[data-dep-step="4"]'),
    ].filter(Boolean);

    // Initialize hidden state
    this.detailEls.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translate3d(0, 18px, 0)';
    });

    this.trigger = ScrollTrigger.create({
      trigger: this.sectionEl,
      start: 'top top',
      end: '+=240%',
      pin: true,
      scrub: 0.65,
      onUpdate: (self) => {
        this.progress = self.progress;
        this._applyProgress(self.progress);
      },
      onLeaveBack: () => {
        this.progress = 0;
        this.hero.setDepartureActive(false);
        this.sprayMist.setIntensity(0);
      },
    });
  }

  _applyProgress(p) {
    // Hand off control from HeroSection as soon as user scrolls into Section 2
    const active = p > 0.002;
    this.hero.setDepartureActive(active);
    if (!active) return;

    const hand = this.hero.getHandPose();
    const isMobile = this.stage.isMobile;

    // Target center-stage resting pose on the reflective floor
    const targetPos = new THREE.Vector3(0, isMobile ? -0.18 : -0.58, isMobile ? 0.2 : 0.45);
    const targetScale = isMobile ? 0.92 : 1.32;

    // Curved arc control point (lifts upward and forward out of her hand)
    const arcCtrl = new THREE.Vector3(
      (hand.position.x + targetPos.x) * 0.5 - 0.35,
      Math.max(hand.position.y, targetPos.y) + 0.95,
      1.15
    );

    // Phase 1 (0 -> 0.52): Bottle lifts, rotates, grows, and arcs to center
    const flyT = smoothstep(0.0, 0.52, p);
    const currentPos = new THREE.Vector3();
    quadraticBezier(hand.position, arcCtrl, targetPos, flyT, currentPos);
    this.bottle.position.copy(currentPos);

    const scale = THREE.MathUtils.lerp(hand.scale, targetScale, flyT);
    this.bottle.scale.setScalar(scale);

    // Continuous 360-degree turn during flight, settling facing forward
    const rotY = THREE.MathUtils.lerp(hand.rotation.y, Math.PI * 2, flyT);
    const rotX = THREE.MathUtils.lerp(hand.rotation.x, 0.03, flyT);
    const rotZ = THREE.MathUtils.lerp(hand.rotation.z, 0, flyT);
    this.bottle.rotation.set(rotX, rotY, rotZ);

    // Fade hero model & hero text into shadow
    const heroFade = 1 - smoothstep(0.0, 0.32, p);
    if (this.hero.modelWrap) {
      this.hero.modelWrap.style.opacity = String(heroFade);
    }
    if (this.hero.content) {
      this.hero.content.style.opacity = String(heroFade);
    }
    if (this.hero.discoverBtn) {
      this.hero.discoverBtn.style.opacity = String(heroFade);
    }

    // Reveal glossy floor & bottle contact shadow
    const floorReveal = smoothstep(0.25, 0.55, p);
    this.stage.floorMat.opacity = floorReveal * 0.92;
    const shadow = this.bottle.userData.shadowMesh;
    if (shadow) {
      shadow.visible = floorReveal > 0.02;
      shadow.material.opacity = floorReveal * 0.55;
    }

    // Phase 2 (0.52 -> 0.85): Sequential detail reveal around the centered bottle
    const steps = [
      smoothstep(0.50, 0.62, p),
      smoothstep(0.56, 0.68, p),
      smoothstep(0.62, 0.74, p),
      smoothstep(0.68, 0.80, p),
      smoothstep(0.74, 0.86, p),
    ];
    this.detailEls.forEach((el, idx) => {
      const a = steps[idx] ?? 0;
      el.style.opacity = a.toFixed(3);
      el.style.transform = `translate3d(0, ${((1 - a) * 18).toFixed(1)}px, 0)`;
    });

    // Phase 3 (0.68 -> 0.95): Cap lifts & tilts, fine spray releases
    const capT = smoothstep(0.68, 0.90, p);
    const { capGroup, capBaseY, nozzleWorldOffset } = this.bottle.userData;
    if (capGroup) {
      capGroup.position.y = capBaseY + capT * 0.48;
      capGroup.position.x = -capT * 0.14;
      capGroup.rotation.z = capT * 0.28;
      capGroup.rotation.x = -capT * 0.22;
    }

    const sprayT = smoothstep(0.76, 0.96, p);
    if (sprayT > 0.01) {
      const worldNozzle = nozzleWorldOffset.clone().applyMatrix4(this.bottle.matrixWorld);
      this.sprayMist.setOrigin(worldNozzle);
      this.sprayMist.setColor(this.product.mistColor || '#e3ba7d');
    }
    this.sprayMist.setIntensity(sprayT);
  }
}
