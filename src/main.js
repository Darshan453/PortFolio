import '@fontsource/michroma/400.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './style.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { animate, createDraggable, createDrawable, stagger } from 'animejs';

import { profile, playerCard, roles, manifesto, socials, ticker, arenas, stats, score, playbook, projects, timeline } from './data.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const ROLES = { field: roles.home, code: roles.away };
const titleCase = (str) => str.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
const pad = (n, l = 2) => String(n).padStart(l, '0');

/* =========================================================
   1. RENDER CONTENT FROM data.js
   ========================================================= */
function render() {
  const year = new Date().getFullYear();
  const fill = (sel, val) => $$(sel).forEach((el) => (el.textContent = val));
  fill('[data-year]', year);
  fill('[data-jersey]', profile.jersey);
  fill('[data-initials]', profile.initials);
  fill('[data-name]', profile.name);
  fill('[data-line2]', profile.heroLine2);
  fill('[data-role]', profile.role);
  fill('[data-home]', score.home);
  fill('[data-away]', score.away);
  fill('.pos-left', score.possession.left);
  fill('.pos-right', score.possession.right);
  fill('[data-degree]', `${profile.degree} · ${profile.college}`);
  fill('[data-tagline]', profile.tagline);
  fill('[data-intro]', profile.intro);
  fill('[data-email]', profile.email);
  fill('[data-fullname]', titleCase(profile.name));
  $('.hero-title').setAttribute('aria-label', `${profile.name} — ${profile.heroLine2}`);
  $$('[data-email-link]').forEach((a) => (a.href = `mailto:${profile.email}`));
  if (!profile.available) $$('[data-available]').forEach((el) => el.remove());
  document.title = `${titleCase(profile.name)} — CS Major Portfolio`;

  // hero player card
  fill('[data-rating]', '00');
  fill('[data-position]', playerCard.position);
  $('.pc-attrs').innerHTML = playerCard.attributes
    .map((a) => `<li><span>${a.label}</span><span class="pc-bar"><i style="--v:${Math.max(0.05, (a.value - 40) / 59).toFixed(3)}"></i></span><b data-to="${a.value}">00</b></li>`)
    .join('');
  $('.pc-form').innerHTML = playerCard.form.map((f) => `<i class="${f === 'W' ? 'w' : ''}">${f}</i>`).join('');
  $$('[data-resume]').forEach((a) => (a.href = profile.resume));

}

render();

/* =========================================================
   2. SMOOTH SCROLL (Lenis ⇄ GSAP)
   ========================================================= */
const lenis = new Lenis({ lerp: 0.075, smoothWheel: !reduced });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

$$('[data-scroll-to]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id?.startsWith('#')) return;
    e.preventDefault();
    lenis.scrollTo(id === '#home' ? 0 : id, { duration: 2, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) });
  })
);

/* =========================================================
   5. TEXT SCRAMBLE (HUD style)
   ========================================================= */
function scramble(el, to, duration = 900) {
  const chars = '!<>-_\\/[]{}=+*^?#01';
  const from = el.textContent;
  const len = Math.max(from.length, to.length);
  const obj = { p: 0 };
  animate(obj, {
    p: 1,
    duration,
    ease: 'outQuad',
    onUpdate: () => {
      const revealed = Math.floor(obj.p * len);
      const visible = Math.round(from.length + (to.length - from.length) * obj.p);
      let out = '';
      for (let i = 0; i < visible; i++) out += i < revealed ? to[i] || '' : to[i] === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0];
      el.textContent = out;
    },
    onComplete: () => (el.textContent = to),
  });
}

/* =========================================================
   6. HERO
   ========================================================= */
let roleTimer;
function startRoles() {
  clearInterval(roleTimer);
  const el = $('.hr-word');
  let i = 0;
  const words = () => ROLES[document.body.dataset.mode];
  scramble(el, words()[0]);
  roleTimer = setInterval(() => { i = (i + 1) % words().length; scramble(el, words()[i]); }, 2800);
}

