import { bottleDepth } from './BottleDepth.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function handPosition(portrait) {
  // Invert object-fit: cover using the portrait's hand position.
  const { offsetWidth: w, offsetHeight: h, offsetLeft: left } = portrait;
  const [px, py] = getComputedStyle(portrait).objectPosition.split(' ').map(n => parseFloat(n) / 100);
  const unit = Math.max(w / 470, h / 836);
  return {
    x: left + (w - 470 * unit) * px + 109 * unit,
    y: (h - 836 * unit) * py + 379 * unit,
    height: 214 * unit,
  };
}

export function sectionMotion(first) {
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const cover = document.querySelector('.cover');
    const portrait = cover.querySelector('img');
    const room = document.querySelector('.showroom');
    const runway = room.querySelector('.runway');
    const captions = room.querySelectorAll(':scope > :not(.runway)');
    const story = document.querySelector('.story');
    const flyer = first.firstElementChild.cloneNode();
    flyer.className = 'flight';
    flyer.setAttribute('aria-hidden', 'true');
    document.body.append(flyer);
    cover.classList.add('stationary');
    const clamp = gsap.utils.clamp(0, 1);
    const mix = gsap.utils.interpolate;
    let origin, destination;

    function measure() {
      origin = handPosition(portrait);
      destination = {
        x: room.offsetWidth / 2 + innerWidth * 0.18,
        y: runway.offsetTop + runway.offsetHeight - first.offsetHeight / 2,
        height: first.offsetHeight,
      };
    }

    const shadow = document.createElement('div');
    shadow.className = 'landing-shadow';
    runway.prepend(shadow);
    let depth;
    function prepare() {
      depth = bottleDepth(flyer);
      if (depth) {
        flyer.style.opacity = '0';
        fly(entry);
      }
    }

    function fly({progress: p}) {
      const t = gsap.parseEase('sine.inOut')(clamp((p - 0.04) / 0.96));
      const arc = Math.sin(Math.PI * t);
      const swing = Math.sin(2 * Math.PI * t);
      const x = mix(origin.x, destination.x, t) - innerWidth * 0.054 * swing;
      const y = mix(origin.y, destination.y, t) - innerHeight * (0.043 * Math.sin(Math.PI*p) + 0.03*arc);
      // Move toward the lens before easing down to the display surface.
      const size = mix(origin.height, destination.height, t) / (1 - 0.32 * arc);
      const object = depth?.canvas ?? flyer;
      const alpha = clamp(p / 0.075) * clamp((1-p) / 0.04);
      object.style.opacity = alpha;
      if (alpha > 0) {
        object.style.height = size * (depth ? 2/1.75 : 1) + 'px';
        object.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${-10*swing}deg)`;
        depth?.draw(-0.91*swing, -0.23*arc + 0.08*swing, arc);
      }
      shadow.style.opacity = clamp((p - 0.54) / 0.34) * clamp((1-p)/0.04);
      shadow.style.transform = `translateX(-50%) scale(${1 + arc})`;
      cover.style.opacity = clamp(1 - p / 0.19);
      first.style.visibility = p < 0.78 ? 'hidden' : '';
      first.lastElementChild.style.opacity = clamp((p - 0.78) / 0.22);
      first.style.setProperty('--contact', clamp((p - 0.96)/0.04));
      first.firstElementChild.style.opacity = clamp((p - 0.96) / 0.04);
      captions.forEach(el => { el.style.opacity = clamp((p - 0.64) / 0.31); });
      room.style.opacity = clamp((p - 0.1) / 0.5);
      room.style.pointerEvents = p < 0.92 ? 'none' : '';
      room.style.transform = p === 1 ? '' : `translateY(${-(1-p)*cover.offsetHeight}px) perspective(1200px) rotateX(${(1-t)*10}deg) scale(${1.18-0.18*t})`;
    }
    measure();
    const entry = ScrollTrigger.create({
      trigger: cover.parentElement, start: 'top top', end: () => '+=' + cover.offsetHeight,
      onUpdate: fly, onRefresh(self) { measure(); fly(self); },
    });
    fly(entry);
    if (flyer.complete && flyer.naturalWidth) prepare();
    else flyer.addEventListener('load', prepare, {once:true});
    const observer = new ResizeObserver(() => { measure(); fly(entry); });
    observer.observe(runway);

    gsap.timeline({scrollTrigger: {trigger: story, start:'top bottom', end:'top top', scrub:true}})
      .to(runway, { scale:1.45, rotationY:-24, transformPerspective:1000, opacity:0, ease:'none' }, 0)
      .from('.story__media', { rotationY:26, rotationX:8, scale:0.8, transformPerspective:1000, ease:'power1.out' }, 0)
      .from('.story__content', { y:80, opacity:0, ease:'power1.out' }, 0);

    return () => {
      observer.disconnect();
      captions.forEach(el => { el.style.opacity = ''; });
      flyer.removeEventListener('load', prepare);
      shadow.remove();
      depth?.dispose();
      flyer.remove();
      cover.classList.remove('stationary');
      cover.style.opacity = room.style.transform = room.style.opacity = room.style.pointerEvents = '';
      first.style.removeProperty('--contact');
      first.style.visibility = first.lastElementChild.style.opacity = first.firstElementChild.style.opacity = '';
    };
  });
}




