import '@fontsource-variable/outfit';
import '@fontsource-variable/space-grotesk';
import './styles/main.css';
import './styles/responsive.css';
import { initBooking, initReviews } from './js/booking.js';
import { initBusiness } from './js/business.js';
import { initComparison } from './js/comparison.js';
import arrowUp from 'lucide-static/icons/arrow-up.svg?raw';
import bike from 'lucide-static/icons/bike.svg?raw';
import box from 'lucide-static/icons/box.svg?raw';
import brushCleaning from 'lucide-static/icons/brush-cleaning.svg?raw';
import bubbles from 'lucide-static/icons/bubbles.svg?raw';
import car from 'lucide-static/icons/car.svg?raw';
import carFront from 'lucide-static/icons/car-front.svg?raw';
import check from 'lucide-static/icons/check.svg?raw';
import chevronLeft from 'lucide-static/icons/chevron-left.svg?raw';
import chevronRight from 'lucide-static/icons/chevron-right.svg?raw';
import clipboardCheck from 'lucide-static/icons/clipboard-check.svg?raw';
import clock3 from 'lucide-static/icons/clock-3.svg?raw';
import droplets from 'lucide-static/icons/droplets.svg?raw';
import globe from 'lucide-static/icons/globe.svg?raw';
import handshake from 'lucide-static/icons/handshake.svg?raw';
import mail from 'lucide-static/icons/mail.svg?raw';
import mapPin from 'lucide-static/icons/map-pin.svg?raw';
import maximize2 from 'lucide-static/icons/maximize-2.svg?raw';
import menuIcon from 'lucide-static/icons/menu.svg?raw';
import messageCircle from 'lucide-static/icons/message-circle.svg?raw';
import phone from 'lucide-static/icons/phone.svg?raw';
import showerHead from 'lucide-static/icons/shower-head.svg?raw';
import sparkles from 'lucide-static/icons/sparkles.svg?raw';
import star from 'lucide-static/icons/star.svg?raw';
import tractor from 'lucide-static/icons/tractor.svg?raw';
import truck from 'lucide-static/icons/truck.svg?raw';
import wind from 'lucide-static/icons/wind.svg?raw';
import x from 'lucide-static/icons/x.svg?raw';

const icons = {
  'arrow-up': arrowUp,
  'bike': bike,
  'box': box,
  'brush-cleaning': brushCleaning,
  'bubbles': bubbles,
  'car': car,
  'car-front': carFront,
  'check': check,
  'chevron-left': chevronLeft,
  'chevron-right': chevronRight,
  'clipboard-check': clipboardCheck,
  'clock-3': clock3,
  'droplets': droplets,
  'globe': globe,
  'handshake': handshake,
  'mail': mail,
  'map-pin': mapPin,
  'maximize-2': maximize2,
  'menu': menuIcon,
  'message-circle': messageCircle,
  'phone': phone,
  'shower-head': showerHead,
  'sparkles': sparkles,
  'star': star,
  'tractor': tractor,
  'truck': truck,
  'wind': wind,
  'x': x,
};

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const saveData = navigator.connection?.saveData;
const openers = new WeakMap();
const closingDialogs = new WeakSet();

document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = icons[element.dataset.icon] ?? '';
});

function openDialog(dialog, opener) {
  if (dialog.open) return;
  openers.set(dialog, opener);
  dialog.showModal();
}

function closeDialog(dialog) {
  if (!dialog.open || closingDialogs.has(dialog)) return;
  if (motion.matches) {
    dialog.close();
    return;
  }
  closingDialogs.add(dialog);
  dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in' })
    .finished.finally(() => {
      closingDialogs.delete(dialog);
      if (dialog.open) dialog.close();
    });
}

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(dialog));
  });
  let backdropDown = false;
  dialog.addEventListener('pointerdown', (event) => { backdropDown = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (backdropDown && event.target === dialog) closeDialog(dialog);
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('close', () => openers.get(dialog)?.focus({ preventScroll: true }));
});

const header = document.querySelector('.site-header');
const nav = document.querySelector('#site-nav');
const menu = document.querySelector('#menu-toggle');
const navLinks = [...nav.querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section')]
  .map((section) => [section, navLinks.find((link) => link.hash === '#' + section.id)])
  .filter(([, link]) => link);
const progress = document.querySelector('#scroll-progress');
const backTop = document.querySelector('#back-top');
const footer = document.querySelector('.site-footer');
let active = navLinks[0];
let scrollFrame = 0;

function menuOpen(open) {
  nav.dataset.open = String(open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  menu.querySelector('i').innerHTML = open ? icons.x : icons.menu;
}

menu.addEventListener('click', () => menuOpen(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  menuOpen(false);
  if (menu.getClientRects().length) {
    const target = document.querySelector(link.hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.dataset.open === 'true') {
    menuOpen(false);
    menu.focus();
  }
});
document.addEventListener('pointerdown', (event) => {
  if (!header.contains(event.target) && nav.dataset.open === 'true') menuOpen(false);
});
matchMedia('(min-width: 69.01rem)').addEventListener('change', () => menuOpen(false));

function positionNav() {
  nav.style.setProperty('--indicator-left', active.offsetLeft + 6 + 'px');
  nav.style.setProperty('--indicator-width', Math.max(0, active.offsetWidth - 12) + 'px');
}

function updateScroll() {
  scrollFrame = 0;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = 'scaleX(' + (maxScroll ? Math.min(1, scrollY / maxScroll) : 0) + ')';
  backTop.hidden = scrollY < 610;
  const marker = header.getBoundingClientRect().bottom + Math.min(120, innerHeight * .19);
  let selected = navLinks[0];
  for (const [section, link] of sections) {
    if (section.getBoundingClientRect().top <= marker) selected = link;
  }
  if (selected !== active) {
    active.removeAttribute('aria-current');
    active = selected;
    active.setAttribute('aria-current', 'location');
    positionNav();
  }
}

function queueScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}

addEventListener('scroll', queueScroll, { passive: true });
addEventListener('resize', () => { positionNav(); queueScroll(); }, { passive: true });
document.fonts.ready.then(positionNav);
queueScroll();

const footerObserver = new IntersectionObserver(([entry]) => {
  document.body.classList.toggle('footer-visible', entry.isIntersecting);
});
footerObserver.observe(footer);

const tabList = document.querySelector('#vehicle-tabs');
const tabs = [...tabList.querySelectorAll('[role="tab"]')];

function chooseTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.tabIndex = active ? 0 : -1;
    tab.setAttribute('aria-selected', String(active));
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    const changed = panel.hidden && active;
    panel.hidden = !active;
    if (changed && !motion.matches) {
      panel.animate([{ opacity: .45, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], 260);
    }
  }
}

tabList.addEventListener('click', (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) chooseTab(tab);
});
tabList.addEventListener('keydown', (event) => {
  const index = tabs.indexOf(event.target);
  if (index === -1) return;
  const destinations = {
    ArrowLeft: (index + tabs.length - 1) % tabs.length,
    ArrowRight: (index + 1) % tabs.length,
    Home: 0,
    End: tabs.length - 1,
  };
  if (!(event.key in destinations)) return;
  event.preventDefault();
  const tab = tabs[destinations[event.key]];
  chooseTab(tab);
  tab.focus();
});

const gallery = document.querySelector('#gallery-dialog');
const galleryImage = gallery.querySelector('img');
const galleryCaption = gallery.querySelector('#lightbox-caption');
const galleryItems = [...document.querySelectorAll('[data-gallery]')];
const filters = [...document.querySelectorAll('[data-filter]')];
const galleryStatus = document.querySelector('#gallery-status');
let visibleItems = galleryItems;
let galleryIndex = 0;

filters.forEach((filter) => filter.addEventListener('click', () => {
  const category = filter.dataset.filter;
  filters.forEach((button) => button.setAttribute('aria-pressed', String(button === filter)));
  visibleItems = galleryItems.filter((item) => category === 'all' || item.dataset.gallery === category);
  galleryItems.forEach((item) => {
    item.hidden = !visibleItems.includes(item);
    if (!item.hidden && !motion.matches) item.animate([{ opacity: .4 }, { opacity: 1 }], 220);
  });
  galleryStatus.textContent = visibleItems.length + (visibleItems.length === 1 ? ' photo displayed.' : ' photos displayed.');
}));

function showGallery(index) {
  galleryIndex = (index + visibleItems.length) % visibleItems.length;
  const item = visibleItems[galleryIndex];
  galleryImage.src = item.href;
  galleryImage.alt = item.querySelector('img').alt;
  galleryCaption.textContent = item.querySelector('strong').textContent + ' · ' + (galleryIndex + 1) + ' of ' + visibleItems.length;
  if (!motion.matches) galleryImage.animate([{ opacity: .5 }, { opacity: 1 }], 240);
}

galleryItems.forEach((item) => item.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showGallery(visibleItems.indexOf(item));
  openDialog(gallery, item);
}));
gallery.querySelector('[data-gallery-prev]').addEventListener('click', () => showGallery(galleryIndex - 1));
gallery.querySelector('[data-gallery-next]').addEventListener('click', () => showGallery(galleryIndex + 1));
gallery.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showGallery(galleryIndex + (event.key === 'ArrowRight' ? 1 : -1));
});

const hero = document.querySelector('#hero-visual');
const heroImage = hero.querySelector('img');
const heroWebp = document.querySelector('#hero-webp');
const vehicles = [...document.querySelectorAll('[data-hero-vehicle]')];
const modelButton = document.querySelector('#model-toggle');
const modelLabel = modelButton.querySelector('span');
const modelStatus = document.querySelector('#model-status');
let modelAvailable = import.meta.env.VITE_CAR_MODEL;
const modelUrl = import.meta.env.BASE_URL + 'models/car-concept.glb';
const stage = document.querySelector('#wash-visual');
const stageChoices = [...document.querySelectorAll('[data-stage-choice]')];
let effectsPromise;
let displayModel = false;
let modelReady = false;

function showModelIfSelected() {
  const enabled = hero.dataset.vehicle === 'car' && displayModel && modelReady && !motion.matches;
  hero.classList.toggle('has-model', enabled);
  hero.closest('.hero').classList.toggle('has-model', enabled);
  modelButton.setAttribute('aria-pressed', String(enabled));
  modelButton.hidden = !modelAvailable || hero.dataset.vehicle !== 'car' || motion.matches || saveData;
  if (!modelButton.hasAttribute('aria-busy')) modelLabel.textContent = enabled ? 'View Photo' : 'View in 3D';
}

vehicles.forEach((button) => button.addEventListener('click', () => {
  hero.dataset.vehicle = button.dataset.heroVehicle;
  heroImage.src = button.dataset.photo;
  const filename = button.dataset.photo.split('/').at(-1);
  const webp = import.meta.env.BASE_URL + 'images/optimized/' + filename;
  const width = button.dataset.photoMax || 1280;
  heroWebp.srcset = webp + '-640.webp 640w, ' + webp + '-' + width + '.webp ' + width + 'w';
  vehicles.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
  showModelIfSelected();
}));

function disableModel() {
  modelAvailable = false;
  modelReady = false;
  displayModel = false;
  modelStatus.textContent = 'The vehicle photo is shown.';
  showModelIfSelected();
}

function loadEffects() {
  effectsPromise ??= import('./js/hero3d.js')
    .then(({ mountWater }) => mountWater({ hero, stage, onUnavailable: disableModel }))
    .catch(() => null);
  return effectsPromise;
}

modelButton.addEventListener('click', async () => {
  if (modelReady) {
    displayModel = !displayModel;
    showModelIfSelected();
    return;
  }
  displayModel = true;
  modelButton.disabled = true;
  modelButton.setAttribute('aria-busy', 'true');
  modelLabel.textContent = 'Loading 3D';
  modelStatus.textContent = 'Loading 3D vehicle.';
  try {
    const effects = await loadEffects();
    if (!effects) throw new Error('WebGL unavailable');
    await effects.loadModel(modelUrl);
    modelReady = true;
    modelStatus.textContent = '3D vehicle ready. Drag the vehicle to rotate it.';
  } catch {
    displayModel = false;
    modelStatus.textContent = '3D is unavailable. The vehicle photo is shown.';
  } finally {
    modelButton.disabled = false;
    modelButton.removeAttribute('aria-busy');
    showModelIfSelected();
  }
});

function showStage(index) {
  const value = String(index);
  if (stage.dataset.stage === value) return;
  stage.dataset.stage = value;
  stageChoices.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.stageChoice === value));
  });
}
stageChoices.forEach((button) => button.addEventListener('click', () => showStage(button.dataset.stageChoice)));

function startWaterObserver() {
  if (motion.matches || saveData) return;
  const supportsWebGL = Boolean(window.WebGL2RenderingContext);
  if (!supportsWebGL) {
    modelButton.hidden = true;
    return;
  }
  requestAnimationFrame(showModelIfSelected);

  // Defer the renderer until the hero photo has had time to paint.
  const revealWater = () => {
    const observer = new IntersectionObserver((entries) => {
      if (motion.matches || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      loadEffects().then((effects) => { if (!effects) disableModel(); });
    });
    observer.observe(hero);
    observer.observe(stage);
  };
  if (document.readyState === 'complete') setTimeout(revealWater, 3000);
  else addEventListener('load', () => setTimeout(revealWater, 3000), { once: true });
}

function runScrollAnimations() {
  if (motion.matches) return;
  const reveals = new IntersectionObserver((entries, observer) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      if (motion.matches || target.getBoundingClientRect().top < 120) return;
      target.animate([
        { opacity: .66, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' },
      ], { easing: 'cubic-bezier(.2,.75,.25,1)', duration: 540 });
    });
  }, { threshold: .15 });
  document.querySelectorAll('[data-reveal]').forEach((node) => reveals.observe(node));

  const processObserver = new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({
          trigger: '.wash-demo',
          start: 'top 75%',
          end: 'bottom 65%',
          onUpdate: ({ progress, isActive }) => {
            if (isActive) showStage(Math.min(4, Math.floor(progress * 5)));
          },
          onLeave: () => showStage(4),
          onLeaveBack: () => showStage(0),
        });
        gsap.fromTo('.timeline', { '--timeline-progress': 0 }, {
          '--timeline-progress': 1,
          ease: 'none',
          scrollTrigger: { trigger: '.timeline', start: 'top 88%', end: 'bottom 72%', scrub: .35 },
        });
        gsap.fromTo('.about-photo img', { yPercent: -3 }, {
          yPercent: 3,
          ease: 'none',
          scrollTrigger: { trigger: '.about-photo', start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });
    }).catch(() => {});
  }, { rootMargin: '500px 0px' });
  processObserver.observe(document.querySelector('#process'));

  document.querySelectorAll('.hero-copy > *').forEach((element, index) => {
    element.animate([{ opacity: .2, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], {
      delay: index * 65, duration: 650, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards',
    });
  });
}

if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.service-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      if (motion.matches) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--tilt-x', ((.5 - (event.clientY - rect.top) / rect.height) * 3) + 'deg');
      card.style.setProperty('--tilt-y', (((event.clientX - rect.left) / rect.width - .5) * 3) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    });
  });
}

document.addEventListener('pointerdown', (event) => {
  const button = event.target.closest('.btn');
  if (!button || motion.matches) return;
  const ripple = document.createElement('span');
  const bounds = button.getBoundingClientRect();
  ripple.className = 'ripple';
  ripple.setAttribute('aria-hidden', 'true');
  ripple.style.left = (event.clientX - bounds.left - 8) + 'px';
  ripple.style.top = (event.clientY - bounds.top - 8) + 'px';
  button.append(ripple);
  ripple.animate([{ opacity: .21, transform: 'scale(0)' }, { opacity: 0, transform: 'scale(22)' }], 450)
    .finished.finally(() => ripple.remove());
});

motion.addEventListener('change', showModelIfSelected);
initBooking(openDialog);
initReviews(openDialog);
initBusiness();
initComparison();
startWaterObserver();
runScrollAnimations();
