import { heroIntro } from './sections/HeroIntro.js';
import './styles/main.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { BRAND } from './config/brand.js';
import products from './data/products.json';
import { collection } from './sections/CollectionSection.js';
import { CartCheckout } from './ui/CartCheckout.js';

gsap.registerPlugin(ScrollTrigger);

function applyBrandConfig() {
  document.title = `${BRAND.name} — ${BRAND.subtitle}`;
  document.querySelectorAll('[data-brand-name]').forEach((el) => {
    el.textContent = BRAND.name;
  });
  document.querySelectorAll('[data-brand-subtitle]').forEach((el) => {
    el.textContent = BRAND.subtitle;
  });
  document.querySelectorAll('[data-brand-tagline]').forEach((el) => {
    el.textContent = BRAND.tagline;
  });
  document.querySelectorAll('[data-brand-cue]').forEach((el) => {
    el.textContent = BRAND.scrollCue;
  });
}

function preloadAssets(onProgress) {
  const urls = [BRAND.heroModelImage, '/assets/bottle-1.webp', BRAND.storyModelImage];
  let loaded = 0;

  const tick = () => {
    loaded += 1;
    onProgress(Math.round((loaded / (urls.length + 1)) * 100));
  };

  const imagePromises = urls.map(
    (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          tick();
          resolve();
        };
        img.onerror = () => {
          tick();
          resolve();
        };
        img.src = src;
      })
  );

  const fontPromise = document.fonts.ready.then(() => tick());

  return Promise.race([
    Promise.all([...imagePromises, fontPromise]),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
}

async function init() {
  applyBrandConfig();

  const loaderEl = document.getElementById('loader');
  const loaderBar = document.getElementById('loader-bar');
  const loaderPercent = document.getElementById('loader-percent');

  await preloadAssets((pct) => {
    if (loaderBar) loaderBar.style.width = `${pct}%`;
    if (loaderPercent) loaderPercent.textContent = `${pct}%`;
  });

  if (loaderBar) loaderBar.style.width = '100%';
  if (loaderPercent) loaderPercent.textContent = '100%';

  // Lenis Smooth Scroll synced with GSAP ScrollTrigger
  const lenis = new Lenis({
    anchors: true, duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);


  document.querySelector('.topbar').classList.add('is-visible');
  document.querySelector('#story-lines').textContent = BRAND.story.join(' ');
  collection(products, lenis);
  // Footer navigation, socials & newsletter
  const footerNav = document.getElementById('footer-nav');
  if (footerNav) {
    footerNav.innerHTML = BRAND.nav
      .map((item) => `<li><a href="${item.href}">${item.label}</a></li>`)
      .join('');
  }
  const footerSocials = document.getElementById('footer-socials');
  if (footerSocials) {
    footerSocials.innerHTML = BRAND.socials
      .map((item) => `<li><a href="${item.href}">${item.label}</a></li>`)
      .join('');
  }
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterMsg = document.getElementById('newsletter-msg');
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (newsletterMsg) newsletterMsg.textContent = 'Thank you. You are on the private dispatch list.';
    newsletterForm.reset();
  });

  // Cart & Mock Checkout
  new CartCheckout();

  // Reveal site from black
  requestAnimationFrame(() => {
    heroIntro();
    document.body.classList.remove('is-loading');
    loaderEl?.classList.add('is-done');

  });
}

init();


