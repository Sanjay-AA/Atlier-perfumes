import * as THREE from 'three';
import gsap from 'gsap';

export class HeroSection {
  constructor({ stage, heroBottle, lenis }) {
    this.stage = stage;
    this.bottle = heroBottle;
    this.lenis = lenis;

    this.modelWrap = document.getElementById('hero-model-wrap');
    this.modelImg = document.getElementById('hero-model-img');
    this.content = document.getElementById('hero-content');
    this.discoverBtn = document.getElementById('hero-discover-btn');
    this.topbar = document.getElementById('topbar');

    this.isActive = true;
    this.departureActive = false;
    this.handPose = {
      position: new THREE.Vector3(),
      scale: 0.7,
      rotation: new THREE.Euler(0.04, 0.18, -0.05),
    };
    this.parallax = { x: 0, y: 0, tx: 0, ty: 0 };

    // Hide floor contact shadow while bottle is held in hand
    if (this.bottle.userData.shadowMesh) {
      this.bottle.userData.shadowMesh.visible = false;
    }

    this._bindEvents();
    this.syncBottleToHand();
  }

  _bindEvents() {
    if (!this.stage.reducedMotion) {
      window.addEventListener('pointermove', (e) => {
        if (!this.isActive || this.stage.isMobile) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        this.parallax.tx = nx;
        this.parallax.ty = ny;
      });
    }

    if (this.discoverBtn) {
      this.discoverBtn.addEventListener('click', () => {
        const target = document.getElementById('section-departure') || document.getElementById('next-section-anchor');
        if (target && this.lenis) {
          this.lenis.scrollTo(target, { duration: 1.4 });
        }
      });
    }
  }

  setDepartureActive(active) {
    this.departureActive = active;
    if (!active) {
      if (this.bottle.userData.shadowMesh) {
        this.bottle.userData.shadowMesh.visible = false;
      }
      this.stage.floorMat.opacity = 0;
      if (this.modelWrap) this.modelWrap.style.opacity = '1';
      if (this.content) this.content.style.opacity = '1';
      if (this.discoverBtn) this.discoverBtn.style.opacity = '1';
      this.syncBottleToHand();
    }
  }

  getHandPose() {
    this._computeHandPose();
    return this.handPose;
  }

  _computeHandPose() {
    if (!this.modelImg) return;
    const rect = this.modelImg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const handClientX = rect.left + rect.width * 0.215;
    const handClientY = rect.top + rect.height * 0.56;

    const worldPos = this.stage.screenToWorld(handClientX, handClientY, 0);
    const topWorld = this.stage.screenToWorld(handClientX, rect.top, 0);
    const botWorld = this.stage.screenToWorld(handClientX, rect.bottom, 0);
    const portraitWorldHeight = Math.abs(topWorld.y - botWorld.y);

    this.handPose.position.copy(worldPos);
    this.handPose.scale = portraitWorldHeight * 0.165;
    this.handPose.rotation.set(0.04, 0.18 + this.parallax.x * 0.08, -0.05);
  }

  /**
   * Computes the exact rendered coordinates of the model's palm in #hero-model-img
   * and places the 3D hero bottle into her hand in world space.
   */
  syncBottleToHand() {
    if (!this.modelImg || !this.isActive || this.departureActive) return;
    this._computeHandPose();
    this.bottle.position.copy(this.handPose.position);
    this.bottle.scale.setScalar(this.handPose.scale);
    this.bottle.rotation.copy(this.handPose.rotation);
  }

  playIntro() {
    const reduced = this.stage.reducedMotion;
    const dur = reduced ? 0.01 : 1.25;

    this.stage.mist.setColor('#e3ba7d');
    this.stage.mist.setOpacity(0.0);

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.to(this.modelWrap, { opacity: 1, duration: dur * 1.1 }, 0.1)
      .to(this.topbar, { opacity: 1, y: 0, duration: dur * 0.8, onStart: () => this.topbar?.classList.add('is-visible') }, 0.2)
      .fromTo(
        '.hero__eyebrow',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: dur * 0.8 },
        0.35
      )
      .fromTo(
        '.hero__title',
        { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: dur },
        0.45
      )
      .fromTo(
        '.hero__divider',
        { opacity: 0, scaleX: 0, transformOrigin: 'left center' },
        { opacity: 1, scaleX: 1, duration: dur * 0.85 },
        0.65
      )
      .fromTo(
        '.hero__tagline',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: dur * 0.85 },
        0.75
      )
      .fromTo(
        this.discoverBtn,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: dur * 0.8 },
        0.95
      );

    // Volumetric mist drifts in
    gsap.to(this.stage.mist, {
      baseOpacity: 0.16,
      duration: reduced ? 0.01 : 2.2,
      ease: 'power2.out',
      delay: 0.3,
    });

    // Light sweeps across the glass bottle
    if (!reduced) {
      this.stage.sweepLight.position.set(-2.8, 1.2, 2.2);
      gsap
        .timeline({ delay: 0.45 })
        .to(this.stage.sweepLight, { intensity: 4.5, duration: 0.55, ease: 'power2.in' })
        .to(this.stage.sweepLight.position, { x: 2.8, duration: 1.3, ease: 'power2.inOut' }, '<')
        .to(this.stage.sweepLight, { intensity: 0, duration: 0.7, ease: 'power2.out' }, '-=0.5');
    }
  }

  update(dt) {
    if (!this.isActive) return;

    const lerpFactor = Math.min(1, dt * 4.5);
    this.parallax.x += (this.parallax.tx - this.parallax.x) * lerpFactor;
    this.parallax.y += (this.parallax.ty - this.parallax.y) * lerpFactor;

    if (!this.stage.reducedMotion && !this.stage.isMobile) {
      if (this.modelWrap) {
        this.modelWrap.style.transform = `translate3d(${(-this.parallax.x * 10).toFixed(2)}px, ${(-this.parallax.y * 6).toFixed(2)}px, 0)`;
      }
      if (this.content) {
        this.content.style.transform = `translate3d(${(this.parallax.x * 6).toFixed(2)}px, ${(this.parallax.y * 4).toFixed(2)}px, 0)`;
      }
    }

    this.syncBottleToHand();
  }
}
