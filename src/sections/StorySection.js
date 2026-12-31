import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BRAND } from '../config/brand.js';

export class StorySection {
  constructor({ stage }) {
    this.stage = stage;
    this.sectionEl = document.getElementById('section-story');
    this.imgEl = document.getElementById('story-model-img');
    this.linesWrap = document.getElementById('story-lines');

    this._renderLines();
    this._setupAnimations();
  }

  _renderLines() {
    if (!this.linesWrap) return;
    this.linesWrap.innerHTML = '';
    BRAND.story.forEach((line) => {
      const p = document.createElement('p');
      p.className = 'story__line';
      p.textContent = line;
      this.linesWrap.appendChild(p);
    });
  }

  _setupAnimations() {
    if (!this.sectionEl) return;

    // Fade out reflective floor when entering Brand Story
    ScrollTrigger.create({
      trigger: this.sectionEl,
      start: 'top 80%',
      onEnter: () => {
        gsap.to(this.stage.floorMat, { opacity: 0, duration: 0.6 });
        this.stage.mist.setColor('#c9a86a');
        this.stage.mist.setOpacity(0.10);
      },
      onLeaveBack: () => {
        gsap.to(this.stage.floorMat, { opacity: 0.92, duration: 0.6 });
      },
    });

    if (this.stage.reducedMotion) {
      this.linesWrap?.querySelectorAll('.story__line').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    // Slow parallax & zoom on model-story.png
    if (this.imgEl) {
      gsap.fromTo(
        this.imgEl,
        { scale: 1.0, yPercent: -4 },
        {
          scale: 1.12,
          yPercent: 5,
          ease: 'none',
          scrollTrigger: {
            trigger: this.sectionEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    // Line-by-line story reveal
    const lines = this.linesWrap?.querySelectorAll('.story__line') || [];
    gsap.fromTo(
      lines,
      { opacity: 0, y: 26 },
      {
        opacity: 1,
        y: 0,
        duration: 0.9,
        stagger: 0.18,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: this.linesWrap,
          start: 'top 76%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  }
}
