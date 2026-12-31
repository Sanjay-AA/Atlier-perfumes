import gsap from 'gsap';
import { handPosition } from './SectionMotion.js';

// Sample the transparent product photo so the particles retain its contours and highlights.
function sampleBottle(image, count) {
  const source = document.createElement('canvas');
  const h = source.height = 400;
  const w = source.width = Math.round(h * image.naturalWidth / image.naturalHeight);
  const ctx = source.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const colors = ['#af6a36', '#edac66', '#ffda98', '#fff1ce', '#fffdf5'];
  const grains = [];
  for (let i = 0; i < count * 4 && grains.length < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const j = (Math.floor(y) * w + Math.floor(x)) * 4;
    if (pixels[j + 3] < 155) continue;
    const depth = Math.random();
    grains.push({
      x: (x - w / 2) / h, y: y / h - 0.5,
      arrival: 0.79 - 0.56 * y / h + Math.random() * 0.12,
      angle: Math.random() * Math.PI * 2,
      radius: 0.08 + Math.random() ** 2 * 0.53,
      speed: 0.6 + Math.random() * 0.95,
      size: 0.7 + depth ** 4 * 1.8,
      color: colors[Math.floor(pixels[j + 1] / 52)],
    });
  }
  return grains;
}

export function heroIntro() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const image = document.querySelector('.flight');
  if (reduced.matches || scrollY > 0 || !image?.naturalWidth) return;
  const cover = document.querySelector('.cover');
  const portrait = cover.querySelector('img');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { x, y, height } = handPosition(portrait);
  const particles = sampleBottle(image, innerWidth < 760 ? 6500 : 15500);
  if (!particles.length) return;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = cover.offsetWidth * ratio;
  canvas.height = cover.offsetHeight * ratio;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  portrait.after(canvas);
  ctx.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
  const clamp = gsap.utils.clamp(0, 1);
  const clock = { t: 0 };

  function draw() {
    const t = clock.t;
    ctx.clearRect(-x, -y, canvas.width / ratio, canvas.height / ratio);
    // The solid photograph follows the settling front, from the foot to the cap.
    const front = (1.12 - 1.8 * t) * height;
    const width = height * image.naturalWidth / image.naturalHeight;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-width / 2, front, width, height * 2);
    ctx.clip();
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
    for (const g of particles) {
      const free = clamp((g.arrival - t) * 1.85);
      const fade = clamp((g.arrival + 0.21 - t) * 9);
      if (!fade) continue;
      const rise = free * g.speed;
      const theta = g.angle + rise * 5;
      const curl = Math.sin(6 * rise + t * 5) * 0.29;
      const dx = free * (curl + g.radius * Math.cos(theta));
      const dy = free * (g.radius * Math.sin(theta) * 0.48 - g.speed * 0.7);
      ctx.globalAlpha = fade * (0.72 + 0.27 * Math.sin(theta + t * 23));
      ctx.fillStyle = free > 0.1 && g.size > 1.4 ? '#fff4da' : g.color;
      ctx.fillRect((g.x + dx) * height, (g.y + dy) * height, g.size, g.size);
    }
    ctx.globalAlpha = 1;
  }

  const copy = cover.querySelectorAll('.lead > *, .qualities');
  const intro = gsap.timeline({ onComplete: finish });
  function finish() {
    intro.kill();
    canvas.remove();
    gsap.set(portrait, { clearProps: 'opacity' });
    gsap.set(copy, { clearProps: 'opacity,transform' });
    window.removeEventListener('scroll', finish);
    window.removeEventListener('resize', finish);
    reduced.removeEventListener('change', finish);
  }
  window.addEventListener('scroll', finish, { passive: true });
  window.addEventListener('resize', finish);
  reduced.addEventListener('change', finish);
  intro.from(copy, { opacity: 0, y: 23, stagger: 0.12, duration: 1, ease: 'power2.out' }, 0.4)
    .to(clock, { t: 1, duration: 3.25, ease: 'none', onUpdate: draw }, 0.25)
    .from(portrait, { opacity: 0, duration: 1.05, ease: 'power2.inOut' }, 2.65)
    .to(canvas, { opacity: 0, duration: 0.48 }, 3.22);
}


