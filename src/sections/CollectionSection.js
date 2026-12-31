import { sectionMotion } from './SectionMotion.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BRAND } from '../config/brand.js';

export function collection(products, lenis) {
  const section = document.querySelector('#section-collection');
  const find = selector => section.querySelector(selector);
  const last = products.length - 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bottles = products.map((product, i) => {
    const bottle = document.createElement('div');
    bottle.className = 'flacon';
    const img = new Image();
    img.src = '/assets/bottle-' + (i + 1) + (i === 5 ? '.jpg' : '.webp');
    img.alt = '';
    bottle.append(img, img.cloneNode());
    find('.runway').prepend(bottle);
    return bottle;
  });

  let active = -1;
  function render(progress) {
    const position = progress * (last + 0.6) - 0.3;
    const current = Math.round(position);
    // Project alternating positions around the vanishing point.
    bottles.forEach((bottle, i) => {
      const distance = i - (reduced.matches ? current : Math.max(0, Math.min(last, position)));
      const scale = 1 / Math.max(0.24, 1 + distance * 0.96);
      const x = (i % 2 ? -1 : 1) * 18 * scale;
      bottle.style.transform = 'translate(' + x + 'vw,' + (scale - 1) * 23 + '%) scale(' + scale + ')';
      bottle.style.opacity = Math.min(1, (distance + 0.78) * 3.5, 1.35 - distance * 0.49);
    });
    if (current === active) return;
    active = current;
    const p = products[current];
    find('#counter').textContent = p.index + ' / 0' + products.length;
    find('#prev').disabled = current === 0;
    find('#next').disabled = current === last;
    find('#details').innerHTML = `
      <h2>${p.name}</h2>
      <p>${p.subtitle} · ${p.size} &nbsp; / &nbsp; ${BRAND.currency}${p.price.toLocaleString('en-IN')}</p>
      <p class="description">${p.description}</p>
      <details><summary>Fragrance notes</summary>
        ${Object.entries(p.notes).map(([key,value]) => '<p><b>' + key + '</b> · ' + value + '</p>').join('')}
      </details>`;
  }

  const journey = ScrollTrigger.create({
    trigger: section, start: 'top top', end: 'bottom bottom',
    onUpdate: self => render(self.progress),
    onRefresh: self => render(self.progress),
  });
  render(journey.progress);
  sectionMotion(bottles[0]);
  function go(step) {
    const fraction = (active + step + 0.3) / (last + 0.6);
    lenis.scrollTo(journey.start + fraction * (journey.end - journey.start),
      { duration: 0.9, immediate: reduced.matches });
  }
  find('#prev').onclick = () => go(-1);
  find('#next').onclick = () => go(1);
  for (const [id, event] of [['#add','add-to-cart'], ['#buy','buy-now']]) {
    find(id).onclick = () => window.dispatchEvent(new CustomEvent('atlier:' + event, { detail: products[active] }));
  }
}

