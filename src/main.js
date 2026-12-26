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
import { createScene } from './scene.js';
import { runPreloader } from './preloader.js';
import { sound } from './sound.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const COLORS = { field: '#d4af6a', code: '#c6d0db' }; // HOME = champagne gold, AWAY = platinum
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

  // marquee: wide outlined row + serif gold row
  const rowA = ticker.map((w) => `<span>${w}</span>`).join('');
  const rowB = [...roles.home, ...roles.away].map((w) => `<span>${titleCase(w)}</span>`).join('');
  $('.mq-a .mq-inner').innerHTML = rowA + rowA;
  $('.mq-b .mq-inner').innerHTML = rowB + rowB;

  // manifesto statements (*word* → gold serif)
  $('.mf-stage').innerHTML = manifesto
    .map((line) => {
      // split on *gold* segments, then into words
      const words = line.split(/(\*[^*]+\*)/).flatMap((seg) => {
        const gold = seg.startsWith('*') && seg.endsWith('*');
        return seg.replace(/\*/g, '').split(/\s+/).filter(Boolean).map((w) => `<span class="w${gold ? ' gold' : ''}">${w}</span>`);
      });
      return `<p class="mf-line">${words.join(' ')}</p>`;
    })
    .join('');
  $('.mf-total').textContent = pad(manifesto.length);

  // arenas
  $('.arenas-rows').innerHTML = arenas
    .map(
      (a, i) => `
      <div class="arena-row">
        <span class="ar-field"><span class="ar-num">${pad(i + 1)}</span>${a.field}</span>
        <span class="ar-arrow">⇄</span>
        <span class="ar-code">${a.code}</span>
      </div>`
    )
    .join('');

  // stats
  $('.board-stats').innerHTML = stats
    .map(
      (s) => `
      <div class="stat">
        <span class="stat-side">${s.tag}</span>
        <div class="stat-val"><span class="count" data-to="${s.value}">0</span>${s.suffix}</div>
        <div class="stat-label mono">${s.label}</div>
      </div>`
    )
    .join('');

  // playbook
  $('.pb-tabs').innerHTML = playbook
    .map((f, i) => `<button class="pb-tab" role="tab" data-i="${i}" data-magnetic type="button">${f.name}</button>`)
    .join('');
  const maxPlayers = Math.max(...playbook.map((f) => f.players.length));
  $('.pb-players').innerHTML = Array.from(
    { length: maxPlayers },
    (_, i) => `<div class="player"><span class="player-dot">${pad(i + 1)}</span><span class="player-label"></span></div>`
  ).join('');

  // projects
  $('.work-track').innerHTML =
    projects
      .map(
        (p, i) => `
      <a class="card" href="${p.link}" target="_blank" rel="noopener" data-cursor-label="VIEW" style="--h:${p.hue}">
        <div class="card-visual">
          <div class="cv-orb"></div>
          <div class="cv-big">${p.title}</div>
          <div class="cv-tag mono"><span>MATCH ${pad(i + 1)}</span><span>${p.year}</span></div>
        </div>
        <div class="card-body">
          <div class="card-title"><h3>${p.title}</h3><span class="arrow">↗</span></div>
          <span class="card-kind">${p.kind}</span>
          <p class="card-desc">${p.desc}</p>
          <div class="card-stack">${p.stack.map((s) => `<span>${s}</span>`).join('')}</div>
        </div>
      </a>`
      )
      .join('') +
    `<a class="card card-end" href="${socials[0]?.url || '#'}" target="_blank" rel="noopener" data-cursor-label="GO">
        <span class="mono">Full season archive</span>
        <span><span class="serif">More on</span><br/><span class="wide">GitHub</span></span>
        <span class="big-arrow">→</span>
     </a>`;
  $('.wc-total').textContent = pad(projects.length);

  // timeline
  $('.track-list').innerHTML = timeline
    .map(
      (e) => `
      <li class="tl-item">
        <div class="tl-card">
          <span class="tl-type ${e.type}">● ${{ match: 'MATCH DAY', training: 'TRAINING', transfer: 'TRANSFER' }[e.type] || e.type.toUpperCase()}</span>
          <h3>${e.title}</h3>
          <p>${e.text}</p>
        </div>
        <div class="tl-year">${e.year}</div>
      </li>`
    )
    .join('');

  // socials
  $('.socials').innerHTML = socials
    .map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener" data-magnetic>${s.label} ↗</a></li>`)
    .join('');
}

render();

/* =========================================================
   2. SMOOTH SCROLL (Lenis ⇄ GSAP)
   ========================================================= */
const lenis = new Lenis({ lerp: 0.075, smoothWheel: !reduced });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

$$('[data-scroll-to]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id?.startsWith('#')) return;
    e.preventDefault();
    lenis.scrollTo(id === '#home' ? 0 : id, { duration: 2, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) });
  })
);

/* =========================================================
   3. CURSOR + MAGNETIC + UI SOUND
   ========================================================= */
function initCursor() {
  if (isTouch) return;
  const cursor = $('.cursor');
  const ring = $('.cursor-ring');
  const dot = $('.cursor-dot');
  const label = $('.cursor-label');
  const rx = gsap.quickTo(ring, 'x', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.6, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3' });

  window.addEventListener('pointermove', (e) => { rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); });
  document.addEventListener('pointerover', (e) => {
    const lab = e.target.closest('[data-cursor-label]');
    const hov = e.target.closest('a, button');
    cursor.classList.toggle('is-label', !!lab);
    cursor.classList.toggle('is-hover', !!hov && !lab);
    if (lab) label.textContent = lab.dataset.cursorLabel;
  });
  document.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.8, duration: 0.2 }));
  document.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.5, ease: 'back.out(3)' }));
}

function initMagnetic() {
  if (isTouch) return;
  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'elastic.out(1, 0.45)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'elastic.out(1, 0.45)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

function initUiSound() {
  const toggle = $('.sound-toggle');
  sound.onChange((on) => {
    document.body.classList.toggle('sound-on', on);
    toggle.querySelector('.st-label').textContent = on ? 'SOUND ON' : 'SOUND OFF';
  });
  toggle.querySelector('.st-label').textContent = 'SOUND OFF';
  toggle.addEventListener('click', () => { sound.toggle(); sound.tick(2400); });
  if (isTouch) return;
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('.nav-links a, [data-magnetic], .pb-tab, .card, .arena-row');
    if (t && !t.contains(e.relatedTarget)) sound.tick(t.matches('.card, .arena-row') ? 1400 : 1900);
  });
}

/* =========================================================
   4. 3D SCENE + per-section states
   ========================================================= */
let scene;
let homeLock = null; // ball position measured from the hero reticle
function measureHome() {
  if (!scene) return;
  const core = $('.hero-core');
  const r = core.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + window.scrollY + r.height / 2;
  const [x, y] = scene.screenToWorld(cx, cy);
  homeLock = { x, y, scale: scene.pxToWorld(core.offsetWidth * 0.35) / scene.BALL_RADIUS };
}
const sceneStates = (m) => ({
  home:      { t: 0, x: homeLock?.x ?? 0, y: homeLock?.y ?? 0.4, rotX: 0.25, rotZ: 0, scale: homeLock?.scale ?? 0.8, alpha: 0.95, spin: 1 },
  manifesto: { t: 0, x: 0, y: 0, rotX: 0.4, rotZ: 0, scale: m ? 0.85 : 1.65, alpha: 0.22, spin: 0.6 },
  about:     { t: 1, x: 0, y: -0.4, rotX: 0.95, rotZ: 0, scale: m ? 0.65 : 1.15, alpha: 0.45, spin: 1 },
  stats:     { t: 1, x: 0, y: 0, rotX: 1.25, rotZ: 0, scale: m ? 0.8 : 1.5, alpha: 0.26, spin: 1 },
  skills:    { t: 2, x: m ? 0 : 1.9, y: m ? 0 : -0.1, rotX: 0, rotZ: 0, scale: m ? 0.5 : 1.05, alpha: m ? 0.35 : 0.6, spin: 0 },
  work:      { t: 2, x: 0, y: 0.2, rotX: 0, rotZ: 0, scale: m ? 0.7 : 1.7, alpha: 0.12, spin: 0 },
  career:    { t: 3, x: 0, y: 0, rotX: 0, rotZ: Math.PI / 2, scale: m ? 0.8 : 1.15, alpha: 0.34, spin: 1 },
  contact:   { t: 4, x: 0, y: 0.35, rotX: 0.25, rotZ: 0, scale: m ? 0.75 : 1.3, alpha: 0.55, spin: 1 },
});

function sceneTo(name, dur = 2.2) {
  if (!scene) return;
  const s = sceneStates(scene.isMobile)[name];
  gsap.to(scene.state, { ...s, duration: dur, ease: 'power3.inOut', overwrite: 'auto' });
}

function initSceneTriggers() {
  ['manifesto', 'about', 'stats', 'skills', 'work', 'career', 'contact'].forEach((id, i, arr) => {
    ScrollTrigger.create({
      trigger: `#${id}`,
      start: 'top 60%',
      end: 'bottom 60%',
      onEnter: () => sceneTo(id),
      onEnterBack: () => sceneTo(id),
      onLeaveBack: () => sceneTo(i === 0 ? 'home' : arr[i - 1]),
    });
  });
}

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

/* ---------- the reticle that locks onto the 3D ball ---------- */
function buildReticle() {
  const svg = $('.hero-reticle');
  const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [(Math.cos(a) * r).toFixed(1), (Math.sin(a) * r).toFixed(1)]; };
  const arc = (r, a0, a1) => { const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };
  let ticks = '';
  for (let i = 0; i < 120; i++) {
    const major = i % 10 === 0;
    const [x1, y1] = pt(major ? 262 : 268, i * 3), [x2, y2] = pt(278, i * 3);
    ticks += `<line class="tk${major ? ' major' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`;
  }
  const brackets = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    .map(([sx, sy]) => `<path class="rt-gold" d="M${sx * 206},${sy * 188} L${sx * 206},${sy * 206} L${sx * 188},${sy * 206}" stroke-width="1.4" />`).join('');
  svg.innerHTML = `
    <circle class="rt-dim rt-draw" r="296" stroke-width="1" />
    <g class="rt-dim" stroke-width="1">
      <line class="rt-draw" x1="-300" y1="0" x2="-222" y2="0" /><line class="rt-draw" x1="300" y1="0" x2="222" y2="0" />
      <line class="rt-draw" x1="0" y1="-300" x2="0" y2="-222" /><line class="rt-draw" x1="0" y1="300" x2="0" y2="222" />
    </g>
    <g class="rt-ticks" stroke-width="1.2">${ticks}</g>
    <g class="rt-ring-a"><circle class="rt-dim" r="246" stroke-width="1" stroke-dasharray="2 7" /></g>
    <g class="rt-ring-b">
      <path class="rt-gold rt-draw" d="${arc(232, 20, 62)}" stroke-width="1.4" />
      <path class="rt-gold rt-draw" d="${arc(232, 200, 242)}" stroke-width="1.4" />
      <path class="rt-dim rt-draw" d="${arc(232, 110, 160)}" stroke-width="1" />
      <path class="rt-dim rt-draw" d="${arc(232, 290, 340)}" stroke-width="1" />
    </g>
    <g class="rt-orbit"><path class="rt-lock" d="M0,-252 L-6,-262 L6,-262 Z" /></g>
    <g class="rt-brackets">${brackets}</g>
    <g class="rt-aim" stroke-width="1.2">
      <circle r="9" /><line x1="-18" y1="0" x2="-12" y2="0" /><line x1="18" y1="0" x2="12" y2="0" />
      <line x1="0" y1="-18" x2="0" y2="-12" /><line x1="0" y1="18" x2="0" y2="12" />
    </g>`;
  gsap.to('.rt-ring-a', { rotation: 360, svgOrigin: '0 0', duration: 60, repeat: -1, ease: 'none' });
  gsap.to('.rt-ring-b', { rotation: -360, svgOrigin: '0 0', duration: 34, repeat: -1, ease: 'none' });
  gsap.to('.rt-orbit', { rotation: 360, svgOrigin: '0 0', duration: 14, repeat: -1, ease: 'none' });
}

/* full-bleed name: font-size that makes it exactly the content width */
function fitName() {
  const el = $('.ht-first');
  const hero = $('.hero');
  const cs = getComputedStyle(hero);
  const target = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
  el.style.fontSize = '100px';
  const range = document.createRange(); // measure the glyphs, not the (stretched) block
  range.selectNodeContents(el);
  const w = range.getBoundingClientRect().width;
  if (w) el.style.fontSize = `${(100 * target) / w}px`;
}

function initHero() {
  buildReticle();
  fitName();
  window.addEventListener('resize', () => {
    fitName();
    measureHome();
    if (scene && window.scrollY < window.innerHeight * 0.5) sceneTo('home', 0.8);
  });

  // live readouts: spin, velocity (scroll + pointer), tracking coords
  const spinEl = $('.rt-spin'), velEl = $('.rt-vel'), xyEl = $('.rt-xy');
  const aim = $('.rt-aim');
  const core = $('.hero-core');
  let mx = 0, my = 0, speed = 0, lastX = 0, lastY = 0, scrollV = 0;
  window.addEventListener('pointermove', (e) => {
    speed += Math.hypot(e.clientX - lastX, e.clientY - lastY) * 0.02;
    lastX = e.clientX; lastY = e.clientY;
    const r = core.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    my = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
  });
  lenis.on('scroll', ({ velocity }) => (scrollV = Math.abs(velocity)));
  const aimX = gsap.quickTo(aim, 'x', { duration: 0.8, ease: 'power3' });
  const aimY = gsap.quickTo(aim, 'y', { duration: 0.8, ease: 'power3' });
  let acc = 0, vel = 0;
  gsap.ticker.add((t, dtMs) => {
    if (window.scrollY > window.innerHeight * 1.2) return;
    aimX(mx * 60); aimY(my * 60);
    speed *= 0.9;
    vel += (Math.min(140, 64 + speed * 6 + scrollV * 3) - vel) * 0.06;
    acc += dtMs;
    if (acc < 110) return;
    acc = 0;
    spinEl.textContent = String(Math.round(1180 + Math.sin(t * 0.9) * 46 + vel * 2)).padStart(4, '0');
    velEl.textContent = String(Math.round(vel)).padStart(3, '0');
    const f = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
    xyEl.textContent = `${f(mx)} / ${f(-my)}`;
  });

  // depth parallax on the pointer
  if (!isTouch) {
    const layers = [['.hero-card', -14, -10], ['.hero-side', -10, -8], ['.hero-reticle', 8, 6], ['.ht-first', 10, 0]];
    const tos = layers.map(([sel, ax, ay]) => [gsap.quickTo(sel, 'x', { duration: 1.2, ease: 'power3' }), gsap.quickTo(sel, 'y', { duration: 1.2, ease: 'power3' }), ax, ay]);
    window.addEventListener('pointermove', (e) => {
      if (window.scrollY > window.innerHeight) return;
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      tos.forEach(([x, y, ax, ay]) => { x(nx * ax * 2); y(ny * ay * 2); });
    });
    // card tilt
    const card = $('.hero-card');
    gsap.set(card, { transformPerspective: 900 });
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.8, ease: 'power3' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.8, ease: 'power3' });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 12);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 12);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}

function heroIntro() {
  const first = new SplitText('.ht-first', { type: 'chars', charsClass: 'char' });
  const serif = new SplitText('.ht-serif .serif', { type: 'chars,words', charsClass: 'char' });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  // reticle powers up
  tl.from('.rt-ticks .tk', { opacity: 0, duration: 0.6, stagger: { each: 0.008, from: 'start' } }, 0.1);
  tl.add(() => animate(createDrawable($$('.hero-reticle .rt-draw')), { draw: ['0 0', '0 1'], duration: 1400, delay: stagger(60), ease: 'inOutQuart' }), 0.1);
  tl.from('.rt-brackets path', { opacity: 0, scale: 1.6, svgOrigin: '0 0', duration: 1.4, stagger: 0.06 }, 0.4);
  tl.from('.rt-aim, .rt-orbit, .rt-ring-a', { opacity: 0, duration: 1 }, 0.8);
  tl.add(() => $$('.rt-tag').forEach((el, i) => gsap.from(el, { opacity: 0, x: i % 2 ? 16 : -16, duration: 1.2, delay: i * 0.1, ease: 'expo.out' })), 0.9);

  // the name rises out of the floor, the serif line follows
  tl.from(first.chars, { yPercent: 115, duration: 1.9, stagger: 0.045 }, 0.15)
    .from(serif.chars, { yPercent: 110, opacity: 0, duration: 1.6, stagger: 0.02 }, 0.45)
    .from('.hm-item', { yPercent: 120, opacity: 0, duration: 1.2, stagger: 0.08 }, 0.5)
    .from('.scroll-cue', { opacity: 0, y: 16, duration: 1.2 }, 0.9);

  // player card: wipe in, ratings count up
  tl.fromTo('.hero-card', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'expo.inOut' }, 0.35);
  tl.add(() => {
    const ovr = { v: 0 };
    animate(ovr, { v: playerCard.rating, duration: 1800, ease: 'outExpo', onUpdate: () => ($('[data-rating]').textContent = pad(Math.round(ovr.v))) });
    $$('.pc-attrs li').forEach((li, i) => {
      const bar = li.querySelector('i'), num = li.querySelector('b');
      const o = { v: 0 };
      gsap.to(bar, { scaleX: getComputedStyle(bar).getPropertyValue('--v'), duration: 1.6, delay: 0.1 + i * 0.08, ease: 'expo.out' });
      animate(o, { v: +num.dataset.to, duration: 1500, delay: 100 + i * 80, ease: 'outExpo', onUpdate: () => (num.textContent = pad(Math.round(o.v))) });
    });
    animate('.pc-form i', { scale: [0, 1], duration: 700, delay: stagger(70, { start: 500 }), ease: 'outBack(2)' });
  }, 0.9);

  tl.from('.hero-side > *', { opacity: 0, y: 26, duration: 1.3, stagger: 0.09 }, 0.6)
    .from('.nav > *', { opacity: 0, y: -16, duration: 1.2, stagger: 0.08 }, 0.5)
    .from('.hud > *', { opacity: 0, duration: 1.4, stagger: 0.1 }, 0.7);

  if (scene) {
    const home = sceneStates(scene.isMobile).home;
    Object.assign(scene.state, { ...home, scale: home.scale * 0.2, alpha: 0 });
    scene.uniforms.uBurst.value = 3;
    gsap.to(scene.state, { scale: home.scale, alpha: home.alpha, duration: 3, ease: 'expo.out' });
    gsap.to(scene.uniforms.uBurst, { value: 0, duration: 3, ease: 'expo.out' });
  }

  // scrolling away: the name breaks apart from the centre, the HUD powers down
  const mid = (first.chars.length - 1) / 2;
  const out = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }, defaults: { ease: 'none' } });
  out.to(first.chars, { x: (i) => (i - mid) * (scene?.isMobile ? 10 : 34), opacity: 0.12, duration: 1 }, 0)
    .to('.ht-serif', { xPercent: -10, opacity: 0 }, 0)
    .to('.hero-reticle', { scale: 1.35, rotation: 50, opacity: 0 }, 0)
    .to('.rt-tag', { opacity: 0 }, 0)
    .to(['.hero-card', '.hero-side'], { yPercent: -30, opacity: 0, stagger: 0.05 }, 0);
  // the ball rides up with the reticle, then drifts back to centre for the manifesto
  if (scene) {
    const rise = scene.pxToWorld(window.innerHeight * 0.33);
    out.to(scene.state, { oy: rise, duration: 0.45 }, 0).to(scene.state, { oy: 0, duration: 0.55, ease: 'power1.inOut' }, 0.45);
  }

  startRoles();
}

/* =========================================================
   7. MARQUEE (two rows, opposite directions, velocity reactive)
   ========================================================= */
function initMarquee() {
  const a = gsap.to('.mq-a .mq-inner', { xPercent: -50, repeat: -1, duration: 40, ease: 'none' });
  const b = gsap.fromTo('.mq-b .mq-inner', { xPercent: -50 }, { xPercent: 0, repeat: -1, duration: 46, ease: 'none' });
  let dir = 1;
  lenis.on('scroll', ({ velocity, direction }) => {
    if (direction) dir = direction;
    const boost = 1 + Math.min(Math.abs(velocity) / 5, 6);
    [a, b].forEach((loop) => {
      gsap.to(loop, { timeScale: dir * boost, duration: 0.3, overwrite: true });
      gsap.to(loop, { timeScale: dir, duration: 1.4, delay: 0.3, overwrite: false });
    });
  });
  gsap.from('.marquee', { clipPath: 'inset(0 50% 0 50%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.marquee', start: 'top 90%' } });
}

/* =========================================================
   8. MANIFESTO — pinned, words light up with the scroll
   ========================================================= */
function initManifesto() {
  const lines = $$('.mf-line');
  const cur = $('.mf-cur');
  const bar = $('.mf-bar i');
  lines.forEach((l, i) => i && gsap.set(l, { opacity: 0, yPercent: 30 }));

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.manifesto',
      start: 'top top',
      end: () => `+=${window.innerHeight * 1.25 * lines.length}`,
      pin: true,
      scrub: 0.8,
      onUpdate: (self) => {
        bar.style.transform = `scaleX(${self.progress})`;
        const idx = Math.min(lines.length, Math.floor(self.progress * lines.length) + 1);
        if (cur.textContent !== pad(idx)) cur.textContent = pad(idx);
      },
    },
  });

  lines.forEach((line, i) => {
    const words = line.querySelectorAll('.w');
    if (i > 0) tl.to(line, { opacity: 1, yPercent: 0, duration: 0.4, ease: 'power2.out' });
    tl.to(words, { opacity: 1, duration: 0.3, stagger: 0.12 });
    tl.to({}, { duration: 0.35 }); // hold
    if (i < lines.length - 1) tl.to(line, { opacity: 0, yPercent: -30, filter: 'blur(8px)', duration: 0.4, ease: 'power2.in' });
  });
}

/* =========================================================
   9. SECTION REVEALS
   ========================================================= */
function initTitles() {
  $$('[data-split]').forEach((el) => {
    const split = new SplitText(el, { type: 'lines', mask: 'lines' });
    gsap.from(split.lines, {
      yPercent: 110, duration: 1.6, ease: 'expo.out', stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });
  $$('.sec-idx').forEach((el) => {
    const text = el.textContent;
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { el.textContent = ''; scramble(el, text, 1100); } });
  });
  $$('.sec-rule').forEach((el) =>
    gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 50%', scrub: true } })
  );
}

function initAbout() {
  const split = new SplitText('.about-intro', { type: 'words', wordsClass: 'word' });
  gsap.to(split.words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: '.about-intro', start: 'top 80%', end: 'bottom 45%', scrub: true },
  });
  gsap.from('.arenas-head > *', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.arenas', start: 'top 80%' } });
  ScrollTrigger.batch('.arena-row', {
    start: 'top 92%',
    once: true,
    onEnter: (rows) => gsap.from(rows, { clipPath: 'inset(0 100% 0 0)', duration: 1.4, ease: 'expo.inOut', stagger: 0.08, overwrite: true }),
  });
}

/* =========================================================
   10. SCOREBOARD (anime.js counters)
   ========================================================= */
function initScoreboard() {
  gsap.from('.board', {
    clipPath: 'inset(50% 0% 50% 0%)', duration: 1.6, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.board', start: 'top 80%' },
  });

  ScrollTrigger.create({
    trigger: '.board',
    start: 'top 65%',
    once: true,
    onEnter: () => {
      $$('.count').forEach((el, i) => {
        const o = { v: 0 };
        animate(o, { v: +el.dataset.to, duration: 2400, delay: 500 + i * 150, ease: 'outExpo', onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString()) });
      });
      $$('.team-score').forEach((el) => {
        const to = score[`${el.dataset.team}Score`] ?? 0;
        const o = { v: 0 };
        animate(o, { v: to, duration: 2000, delay: 400, ease: 'outQuart', onUpdate: () => (el.textContent = pad(Math.round(o.v))) });
      });
      const pf = score.possession.value;
      animate('.pos-field', { width: `${pf}%`, duration: 1800, ease: 'outExpo', delay: 600 });
      animate('.pos-code', { width: `${100 - pf}%`, duration: 1800, ease: 'outExpo', delay: 600 });
      $('.pos-label').textContent = `${pf} — ${100 - pf}`;
    },
  });
}

/* =========================================================
   11. PLAYBOOK (anime.js formations, draggable players, drawn routes)
   ========================================================= */
function initPlaybook() {
  const board = $('.pb-board');
  const routesSvg = $('.pb-routes');
  const players = $$('.player');
  const tabs = $$('.pb-tab');
  const links = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]];
  const runs = [[1, 2], [3, 4]];
  const NS = 'http://www.w3.org/2000/svg';

  const mk = (cls) => { const p = document.createElementNS(NS, 'path'); if (cls) p.setAttribute('class', cls); routesSvg.appendChild(p); return p; };
  const solid = links.map(() => mk());
  const dashed = runs.map(() => mk('dash'));

  const center = (el) => {
    const b = board.getBoundingClientRect();
    const r = el.querySelector('.player-dot').getBoundingClientRect();
    return [((r.left + r.width / 2 - b.left) / b.width) * 100, ((r.top + r.height / 2 - b.top) / b.height) * 100];
  };
  const curve = (a, b, bend) => {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return `M${a[0]},${a[1]} Q${mx - dy * bend},${my + dx * bend} ${b[0]},${b[1]}`;
  };
  const updateRoutes = () => {
    const c = players.map(center);
    links.forEach(([a, b], i) => c[a] && c[b] && solid[i].setAttribute('d', curve(c[a], c[b], 0.12)));
    runs.forEach(([a, b], i) => c[a] && c[b] && dashed[i].setAttribute('d', curve(c[a], c[b], -0.25)));
  };

  const drags = isTouch ? [] : players.map((p) =>
    createDraggable(p, { container: '.pb-players', cursor: false, releaseStiffness: 120, onDrag: updateRoutes, onUpdate: updateRoutes })
  );

  let current = -1;
  const setFormation = (idx, first = false) => {
    if (idx === current) return;
    current = idx;
    const f = playbook[idx];
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    scramble($('.pb-formation'), `${f.name} · ${f.players.length} players`.toUpperCase(), 700);
    drags.forEach((d) => d.reset());
    if (!first) sound.tick(1200);

    players.forEach((p, i) => {
      const data = f.players[i];
      p.style.display = data ? '' : 'none';
      if (data) scramble(p.querySelector('.player-label'), data.label.toUpperCase());
    });

    animate(players.filter((p, i) => f.players[i]), {
      left: (_, i) => `${f.players[i].x}%`,
      top: (_, i) => `${f.players[i].y}%`,
      scale: first ? [0, 1] : [{ to: 0.8, duration: 200 }, { to: 1, duration: 700 }],
      duration: 1200,
      delay: stagger(70),
      ease: 'outElastic(1, .8)',
      onUpdate: updateRoutes,
      onComplete: updateRoutes,
    });
    animate(createDrawable(solid), { draw: ['0 0', '0 1'], duration: 1200, delay: stagger(110, { start: 350 }), ease: 'inOutQuad' });
    animate(dashed, { opacity: [0, 0.5], duration: 600, delay: 1300 });
  };

  tabs.forEach((t, i) => t.addEventListener('click', () => setFormation(i)));
  window.addEventListener('resize', updateRoutes);
  ScrollTrigger.create({ trigger: board, start: 'top 75%', once: true, onEnter: () => setFormation(0, true) });
  gsap.from(board, { clipPath: 'inset(0 0 100% 0)', duration: 1.8, ease: 'expo.inOut', scrollTrigger: { trigger: board, start: 'top 85%' } });
}

/* =========================================================
   12. WORK (pinned horizontal scroll)
   ========================================================= */
function initWork() {
  const track = $('.work-track');
  const cards = $$('.card');
  const mm = gsap.matchMedia();

  mm.add('(min-width: 769px)', () => {
    const dist = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.work',
        start: 'top top',
        end: () => `+=${dist()}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          $('.work-progress i').style.transform = `scaleX(${self.progress})`;
          const n = Math.min(projects.length, Math.floor(self.progress * projects.length) + 1);
          $('.wc-cur').textContent = pad(n);
        },
      },
    });
    cards.forEach((card) => {
      const big = card.querySelector('.cv-big');
      const orb = card.querySelector('.cv-orb');
      if (big) gsap.fromTo(big, { xPercent: 10 }, { xPercent: -10, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      if (orb) gsap.fromTo(orb, { xPercent: 30 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(card, { clipPath: 'inset(0 0 0 100%)', ease: 'none', scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 70%', scrub: true } });
    });
  });

  mm.add('(max-width: 768px)', () => {
    cards.forEach((card) => gsap.from(card, { clipPath: 'inset(100% 0 0 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: card, start: 'top 90%' } }));
  });

  if (!isTouch) {
    cards.forEach((card) => {
      gsap.set(card, { transformPerspective: 1100 });
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.8, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.8, ease: 'power3' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 7);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 7);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }
}

/* =========================================================
   13. CAREER TRACK
   ========================================================= */
function initCareer() {
  const wrap = $('.track-wrap');
  gsap.to('.track-fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top 60%', end: 'bottom 60%', scrub: true } });
  gsap.fromTo('.track-runner', { top: '0%' }, { top: '100%', ease: 'none', scrollTrigger: { trigger: wrap, start: 'top 60%', end: 'bottom 60%', scrub: true } });

  $$('.tl-item').forEach((item, i) => {
    const card = item.querySelector('.tl-card');
    const fromLeft = i % 2 === 0;
    gsap.from(card, {
      clipPath: fromLeft ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', duration: 1.5, ease: 'expo.inOut',
      scrollTrigger: { trigger: item, start: 'top 82%' },
    });
    ScrollTrigger.create({ trigger: item, start: 'top 60%', end: 'bottom 60%', toggleClass: 'is-active' });
  });
}

/* =========================================================
   14. CONTACT
   ========================================================= */
function initContact() {
  const split = new SplitText('.ct-line', { type: 'chars', charsClass: 'char' });
  gsap.from(split.chars, {
    yPercent: 115, duration: 1.8, ease: 'expo.out', stagger: 0.05,
    scrollTrigger: { trigger: '.contact-title', start: 'top 80%' },
  });
  split.chars.forEach((c) =>
    c.addEventListener('pointerenter', () =>
      animate(c, { translateY: [{ to: '-10%', duration: 260, ease: 'outQuad' }, { to: '0%', duration: 900, ease: 'outElastic(1, .5)' }] })
    )
  );
  gsap.from(['.contact-copy', '.contact-btn', '.socials li'], {
    y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08,
    scrollTrigger: { trigger: '.contact-copy', start: 'top 90%' },
  });
}

/* =========================================================
   15. HUD FRAME — scroll readout, rail, section index
   ========================================================= */
function initHud() {
  const scrollEl = $('.hud-scroll');
  const totalEl = $('.hud-total');
  const fill = $('.hud-rail-fill');
  const mark = $('.hud-rail-mark');
  const mc = $('.mc-time');

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const p = self.progress;
      scrollEl.textContent = pad(Math.round(self.scroll()), 5);
      fill.style.transform = `scaleY(${p})`;
      mark.style.top = `${p * 100}%`;
      const m = Math.round(p * 90);
      mc.textContent = p > 0.995 ? 'FT' : `${pad(m)}'`;
    },
    onRefresh: (self) => (totalEl.textContent = pad(Math.round(self.end), 5)),
  });

  const sections = $$('[data-hud]');
  $('.hud-count').textContent = pad(sections.length);
  const idx = $('.hud-idx'), name = $('.hud-name');
  sections.forEach((sec, i) =>
    ScrollTrigger.create({
      // pinned sections are wrapped in a spacer that spans the whole pin
      trigger: sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (!self.isActive) return;
        idx.textContent = pad(i + 1);
        scramble(name, sec.dataset.hud, 600);
      },
    })
  );

  const clock = $('.ft-clock');
  const tick = () => (clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  tick(); setInterval(tick, 30000);
}

/* =========================================================
   16. KIT TOGGLE (HOME gold ⇄ AWAY platinum)
   ========================================================= */
function initModeToggle() {
  $('.mode-toggle').addEventListener('click', () => {
    const next = document.body.dataset.mode === 'field' ? 'code' : 'field';
    const flash = $('.mode-flash');
    sound.tick(next === 'field' ? 1500 : 2100);
    gsap.timeline()
      .set(flash, { background: COLORS[next] })
      .fromTo(flash, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.55, ease: 'expo.in' })
      .add(() => { document.body.dataset.mode = next; startRoles(); })
      .to(flash, { clipPath: 'inset(0 0 100% 0)', duration: 0.75, ease: 'expo.out' });

    if (scene) {
      const c = new (scene.uniforms.uColor.value.constructor)(COLORS[next]);
      gsap.to(scene.uniforms.uColor.value, { r: c.r, g: c.g, b: c.b, duration: 1.2, delay: 0.5 });
      gsap.timeline()
        .to(scene.uniforms.uBurst, { value: 1.4, duration: 0.6, ease: 'expo.out' })
        .to(scene.uniforms.uBurst, { value: 0, duration: 1.8, ease: 'elastic.out(1, 0.45)' });
    }
  });
}

/* =========================================================
   BOOT
   ========================================================= */
async function boot() {
  initCursor();
  initUiSound();

  // fonts must be ready before the </> glyph is rasterised for the particles
  try { await Promise.race([document.fonts.load('700 230px "JetBrains Mono"'), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  try { await Promise.race([document.fonts.load('400 100px Michroma'), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  initHero();
  try { scene = createScene($('#webgl')); } catch (err) { console.warn('WebGL unavailable', err); }
  measureHome();

  // creation order = page order (pins push everything after them)
  initMarquee();
  initManifesto();
  initTitles();
  initAbout();
  initScoreboard();
  initPlaybook();
  initWork();
  initCareer();
  initContact();
  initSceneTriggers();
  initHud();
  initModeToggle();
  initMagnetic();
  ScrollTrigger.sort();

  await runPreloader({
    reduced,
    sound,
    onShatter: () => {
      document.body.classList.remove('is-loading');
      lenis.start();
      heroIntro();
      ScrollTrigger.refresh();
    },
  });
}

window.scrollTo(0, 0);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
boot();
