import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
      // Invert object-fit: cover using the portrait's hand position.
      const { offsetWidth: w, offsetHeight: h, offsetLeft: left } = portrait;
      const [px, py] = getComputedStyle(portrait).objectPosition.split(' ').map(n => parseFloat(n) / 100);
      const unit = Math.max(w / 470, h / 836);
      origin = {
        x: left + (w - 470 * unit) * px + 109 * unit,
        y: (h - 836 * unit) * py + 379 * unit,
        height: 214 * unit,
      };
      destination = {
        x: room.offsetWidth / 2 + innerWidth * 0.18,
        y: runway.offsetTop + runway.offsetHeight - first.offsetHeight / 2,
        height: first.offsetHeight,
      };
    }

    function fly({progress: p}) {
      const lift = clamp(p / 0.18);
      const t = gsap.parseEase('power1.inOut')(clamp((p - 0.09) / 0.91));
      const arc = Math.sin(Math.PI * t);
      const bend = Math.sin(Math.PI * Math.sqrt(t));
      const x = mix(origin.x, destination.x, t) - innerWidth * 0.14 * Math.sin(2 * Math.PI * t);
      const y = mix(origin.y, destination.y, t) - innerHeight * (0.06 * lift * (1-t) + 0.1 * arc);
      const size = mix(origin.height, destination.height, t) * (1 + 0.34 * arc);
      flyer.style.height = size + 'px';
      flyer.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) perspective(1100px) rotateZ(${-19*bend + 23*arc}deg) rotateY(${-55*Math.sin(2*Math.PI*t)}deg) rotateX(${12*arc}deg)`;
      flyer.style.opacity = clamp(p / 0.075) * clamp((1-p) / 0.04);
      cover.style.opacity = clamp(1 - p / 0.19);
      first.style.visibility = p < 0.96 ? 'hidden' : '';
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
    const observer = new ResizeObserver(() => { measure(); fly(entry); });
    observer.observe(runway);

    gsap.timeline({scrollTrigger: {trigger: story, start:'top bottom', end:'top top', scrub:true}})
      .to(runway, { scale:1.45, rotationY:-24, transformPerspective:1000, opacity:0, ease:'none' }, 0)
      .from('.story__media', { rotationY:26, rotationX:8, scale:0.8, transformPerspective:1000, ease:'power1.out' }, 0)
      .from('.story__content', { y:80, opacity:0, ease:'power1.out' }, 0);

    return () => {
      observer.disconnect();
      captions.forEach(el => { el.style.opacity = ''; });
      flyer.remove();
      cover.classList.remove('stationary');
      cover.style.opacity = room.style.transform = room.style.opacity = room.style.pointerEvents = '';
      first.style.visibility = first.firstElementChild.style.opacity = '';
    };
  });
}

