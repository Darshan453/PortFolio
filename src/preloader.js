import gsap from 'gsap';
import { animate, createDrawable, stagger } from 'animejs';
import { paintFace, fractureHi, createGlassShatter } from './shatter.js';

/* =========================================================
   PRELOADER — loading on a pane of glass, then a football is
   kicked from the far end of the stadium, smashes the glass
   and the site is revealed behind the falling shards.
   ========================================================= */

const NS = 'http://www.w3.org/2000/svg';
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- football (classic black & white panels) ---------- */
function footballSVG() {
  const pent = (cx, cy, r, rot) =>
    Array.from({ length: 5 }, (_, k) => {
      const a = rot + (k * Math.PI * 2) / 5;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
  const pts = (arr) => arr.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ');

  const centre = pent(0, 0, 13, -Math.PI / 2);
  let seams = '';
  let patches = `<polygon points="${pts(centre)}" />`;
  const outer = [];
  centre.forEach(([x, y], k) => {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
    const ex = Math.cos(a) * 27, ey = Math.sin(a) * 27;
    seams += `<line x1="${x.toFixed(2)}" y1="${y.toFixed(2)}" x2="${ex.toFixed(2)}" y2="${ey.toFixed(2)}" />`;
    const cx = Math.cos(a) * 40, cy = Math.sin(a) * 40;
    const p = pent(cx, cy, 13, a + Math.PI); // one vertex points back to the centre
    outer.push(p);
    patches += `<polygon points="${pts(p)}" />`;
  });
  // hexagon seams between neighbouring outer panels
  outer.forEach((p, k) => {
    const q = outer[(k + 1) % 5];
    const a = p[4], b = q[1];
    seams += `<line x1="${a[0].toFixed(2)}" y1="${a[1].toFixed(2)}" x2="${b[0].toFixed(2)}" y2="${b[1].toFixed(2)}" />`;
  });

  return `
  <svg viewBox="-50 -50 100 100" xmlns="${NS}">
    <defs><clipPath id="ballClip"><circle r="48" /></clipPath></defs>
    <g clip-path="url(#ballClip)">
      <circle r="48" fill="#f3f2ec" />
      <g fill="#121316" stroke="#121316" stroke-width="1.2" stroke-linejoin="round">${patches}</g>
      <g stroke="#2a2b2f" stroke-width="1.1" stroke-linecap="round">${seams}</g>
    </g>
  </svg>`;
}

/* ---------- radial fracture pattern around the impact point ---------- */
function fracture(w, h, ix, iy, mobile) {
  const rays = mobile ? 11 : 15;
  const reach = Math.hypot(Math.max(ix, w - ix), Math.max(iy, h - iy));
  const rings = [26, 85, 180, 320, 520, 780].filter((r) => r < reach * 0.85);
  rings.push(reach * 1.3);

  const sector = (Math.PI * 2) / rays;
  const angles = Array.from({ length: rays }, (_, k) => k * sector + rand(-0.3, 0.3) * sector);

  const P = rings.map((r, ri) =>
    angles.map((a) => {
      const rr = ri === rings.length - 1 ? r : r * rand(0.8, 1.2);
      return [ix + Math.cos(a) * rr, iy + Math.sin(a) * rr];
    })
  );

  const polys = [];
  for (let k = 0; k < rays; k++) {
    const k2 = (k + 1) % rays;
    polys.push({ pts: [[ix, iy], P[0][k], P[0][k2]], ring: 0 });
    for (let r = 0; r < rings.length - 1; r++) {
      const q = [P[r][k], P[r][k2], P[r + 1][k2], P[r + 1][k]];
      if (r < 3 && Math.random() < 0.65) {
        const tri = Math.random() < 0.5
          ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
          : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]];
        tri.forEach((t) => polys.push({ pts: t, ring: r + 1 }));
      } else {
        polys.push({ pts: q, ring: r + 1 });
      }
    }
  }
  return { polys, P, rays, rings };
}

/* ---------- build the shard DOM (clones of the glass face) ---------- */
function buildShards(container, face, polys, w, h) {
  const frag = document.createDocumentFragment();
  const shards = polys.map(({ pts, ring }) => {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const left = Math.max(0, Math.floor(Math.min(...xs)));
    const top = Math.max(0, Math.floor(Math.min(...ys)));
    const right = Math.min(w, Math.ceil(Math.max(...xs)));
    const bottom = Math.min(h, Math.ceil(Math.max(...ys)));
    if (right - left < 1 || bottom - top < 1) return null;

    const local = pts.map(([x, y]) => [x - left, y - top]);
    const el = document.createElement('div');
    el.className = 'shard';
    Object.assign(el.style, {
      left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${bottom - top}px`,
      clipPath: `polygon(${local.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`,
    });

    const clone = face.cloneNode(true);
    Object.assign(clone.style, { left: `${-left}px`, top: `${-top}px`, width: `${w}px`, height: `${h}px` });
    el.appendChild(clone);

    // glass edge + reflection
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'shard-edge');
    svg.setAttribute('width', right - left);
    svg.setAttribute('height', bottom - top);
    svg.innerHTML = `<polygon points="${local.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" />`;
    el.appendChild(svg);
    el.style.setProperty('--glint', rand(0.02, 0.14).toFixed(3));
    el.style.setProperty('--glint-angle', `${Math.round(rand(0, 360))}deg`);

    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    el.style.transformOrigin = `${cx - left}px ${cy - top}px`;

    frag.appendChild(el);
    return { el, cx, cy, ring };
  }).filter(Boolean);
  container.appendChild(frag);
  return shards;
}

/* ---------- crack web drawn on impact (rays + one path per ring) ---------- */
function buildCracks(svg, { P, rays, rings, diags = [] }, ix, iy, w, h) {
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('width', w);
  svg.setAttribute('height', h);
  const f = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const last = rings.length - 1;
  let html = '';
  for (let k = 0; k < rays; k++) {
    let d = `M${ix},${iy}`;
    for (let r = 0; r <= last; r++) d += ` L${f(P[r][k])}`;
    html += `<path class="cr-ray" d="${d}" />`;
  }
  for (let r = 0; r < last; r++) {
    let d = '';
    for (let k = 0; k < rays; k++) d += `M${f(P[r][k])} L${f(P[r][(k + 1) % rays])}`;
    diags.filter((dg) => dg[2] === r).forEach(([a, b]) => (d += `M${f(a)} L${f(b)}`));
    html += `<path class="cr-ring" d="${d}" />`;
  }
  svg.innerHTML = html + `<circle cx="${ix}" cy="${iy}" r="10" class="crack-core" />`;
  return { rayPaths: [...svg.querySelectorAll('.cr-ray')], ringPaths: [...svg.querySelectorAll('.cr-ring')] };
}

/* =========================================================
   Stadium HUD (top-down seating bowl that fills with fans)
   Inline SVG attributes only, so it can be rasterised into
   an <img> right before the glass breaks (cheap to clone).
   ========================================================= */
const GOLD = '#d4af6a';
const IVORY = '#ece6da';

function superPt(a, b, t, n = 4) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)];
}
function superPath(a, b, steps = 160, start = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const [x, y] = superPt(a, b, start + (i / steps) * Math.PI * 2);
    d += `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`;
  }
  return d;
}

function buildStadium(host) {
  let s = '';
  // blueprint crosshair
  s += `<g stroke="${IVORY}" stroke-opacity="0.07" stroke-width="1">
          <line x1="-298" y1="0" x2="298" y2="0"/><line x1="0" y1="-298" x2="0" y2="298"/>
          <circle r="284" fill="none"/><circle r="236" fill="none" stroke-dasharray="2 6"/>
        </g>`;
  // gauge ticks
  const N_TICKS = 144;
  let ticks = '';
  for (let i = 0; i < N_TICKS; i++) {
    const a = -Math.PI / 2 + (i / N_TICKS) * Math.PI * 2;
    const major = i % 12 === 0;
    const r1 = 289, r2 = major ? 299 : 294;
    ticks += `<line class="tk" x1="${(Math.cos(a) * r1).toFixed(1)}" y1="${(Math.sin(a) * r1).toFixed(1)}" x2="${(Math.cos(a) * r2).toFixed(1)}" y2="${(Math.sin(a) * r2).toFixed(1)}" stroke="#3a362e" stroke-width="${major ? 1.6 : 1}"/>`;
  }
  s += `<g>${ticks}</g>`;
  // orbiting scanner arc
  s += `<g class="orbit"><path d="${arc(276, -100, -60)}" fill="none" stroke="${GOLD}" stroke-width="1.2" stroke-opacity="0.7"/>
         <circle cx="${(Math.cos((-60 * Math.PI) / 180) * 276).toFixed(1)}" cy="${(Math.sin((-60 * Math.PI) / 180) * 276).toFixed(1)}" r="2.4" fill="${GOLD}"/></g>`;

  // floodlights (4 towers) + beams
  const lights = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => [sx * 186, sy * 186]);
  s += lights.map(([x, y], i) => `
    <g class="fl" data-i="${i}" opacity="0.25">
      <polygon class="beam" points="${x},${y} ${(x * 0.12 - 40 * Math.sign(y)).toFixed(0)},${(y * 0.25).toFixed(0)} ${(x * 0.25).toFixed(0)},${(y * 0.12 + 40 * Math.sign(x)).toFixed(0)}" fill="${GOLD}" fill-opacity="0"/>
      <circle cx="${x}" cy="${y}" r="24" fill="${GOLD}" fill-opacity="0.06"/>
      <circle cx="${x}" cy="${y}" r="11" fill="${GOLD}" fill-opacity="0.14"/>
      <rect x="${x - 6}" y="${y - 6}" width="12" height="12" fill="none" stroke="${IVORY}" stroke-opacity="0.6"/>
      <rect class="core" x="${x - 3}" y="${y - 3}" width="6" height="6" fill="#3a362e"/>
    </g>`).join('');

  // seating tiers
  const seats = [];
  let seatSvg = '';
  for (let k = 0; k < 4; k++) {
    const ai = 108 + k * 29, bi = 74 + k * 29, depth = 23;
    const count = 30 + k * 8;
    for (let j = 0; j < count; j++) {
      const t0 = -Math.PI / 2 + (j / count) * Math.PI * 2;
      const t1 = t0 + (Math.PI * 2 / count) * 0.86;
      const pts = [];
      for (let q = 0; q <= 5; q++) pts.push(superPt(ai, bi, t0 + ((t1 - t0) * q) / 5));
      for (let q = 5; q >= 0; q--) pts.push(superPt(ai + depth, bi + depth, t0 + ((t1 - t0) * q) / 5));
      seatSvg += `<polygon class="seat" points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="#0e0d0b" stroke="${IVORY}" stroke-opacity="0.16" stroke-width="0.8"/>`;
      seats.push(1);
    }
  }
  s += `<g>${seatSvg}</g>`;

  // running track that fills with progress + ball at its head
  const trackD = superPath(96, 62);
  s += `<path d="${trackD}" fill="none" stroke="${IVORY}" stroke-opacity="0.12" stroke-width="5"/>
        <path class="trk" d="${trackD}" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linecap="round" pathLength="1" stroke-dasharray="0 1"/>
        <circle class="head-glow" r="11" fill="${GOLD}" fill-opacity="0.22" cx="0" cy="-62"/>
        <circle class="head" r="3.6" fill="${IVORY}" cx="0" cy="-62"/>`;

  // the pitch
  s += `<g stroke="${IVORY}" stroke-opacity="0.42" stroke-width="0.9" fill="none">
          <rect x="-72" y="-46" width="144" height="92" fill="${GOLD}" fill-opacity="0.025"/>
          <line x1="0" y1="-46" x2="0" y2="46"/>
          <circle r="12"/><circle r="1.4" fill="${IVORY}"/>
          <rect x="-72" y="-22" width="18" height="44"/><rect x="54" y="-22" width="18" height="44"/>
          <rect x="-72" y="-10" width="7" height="20"/><rect x="65" y="-10" width="7" height="20"/>
        </g>
        <text x="0" y="4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="10" letter-spacing="3" fill="${GOLD}" fill-opacity="0.9">DK</text>`;

  host.innerHTML = `<svg class="stadium-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-300 -300 600 600" width="600" height="600">${s}</svg>`;
  const svg = host.querySelector('svg');
  return {
    svg,
    ticks: [...svg.querySelectorAll('.tk')],
    seats: [...svg.querySelectorAll('.seat')],
    lights: [...svg.querySelectorAll('.fl')],
    trk: svg.querySelector('.trk'),
    trackPath: svg.querySelector('.trk'),
    head: svg.querySelector('.head'),
    headGlow: svg.querySelector('.head-glow'),
    orbit: svg.querySelector('.orbit'),
  };

  function arc(r, a0, a1) {
    const p = (a) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
}

async function freezeStadium(svg) {
  // swap the live SVG for an identical <img> so the 100+ shard clones stay light
  const xml = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.className = 'stadium-img';
  img.alt = '';
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  try { await img.decode(); } catch { /* fall back to the live svg */ return; }
  svg.replaceWith(img);
}

/* =========================================================
   run
   ========================================================= */
export function runPreloader({ reduced = false, sound, onShatter } = {}) {
  return new Promise((resolve) => {
    const pre = document.querySelector('.preloader');
    const pane = pre.querySelector('.pane');
    const face = pre.querySelector('.glass-face');
    const pct = pre.querySelector('.pl-pct');
    const seatsEl = pre.querySelector('.pl-seats');
    const call = pre.querySelector('.pl-call');
    const sys = pre.querySelector('.pl-sys');
    const clockEl = pre.querySelector('.pl-clock');
    const gate = pre.querySelector('.gate');
    const ball = pre.querySelector('.pl-ball');
    const spin = pre.querySelector('.ball-spin');
    const flash = pre.querySelector('.impact-flash');
    const shardBox = pre.querySelector('.shards');
    const crackSvg = pre.querySelector('.cracks');
    spin.innerHTML = footballSVG();

    const st = buildStadium(pre.querySelector('.stadium'));
    const trackLen = st.trackPath.getTotalLength();
    const order = st.seats.map((_, i) => i).sort(() => Math.random() - 0.5);
    const TOTAL_SEATS = 42180;

    const clockTimer = setInterval(() => {
      clockEl.textContent = new Date().toLocaleTimeString([], { hour12: false });
    }, 1000);
    clockEl.textContent = new Date().toLocaleTimeString([], { hour12: false });

    // orbit scanner + intro
    const orbitSpin = gsap.to(st.orbit, { rotation: 360, svgOrigin: '0 0', duration: 6, repeat: -1, ease: 'none' });
    gsap.from(face.querySelectorAll('.gf-top > *, .gf-bottom > *, .gf-readout > *'), { y: 14, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, delay: 0.1 });
    gsap.from('.stadium', { scale: 0.86, opacity: 0, duration: 1.6, ease: 'expo.out' });
    gsap.from(face.querySelectorAll('.hud-corners i'), { scale: 0, duration: 1, ease: 'expo.out', stagger: 0.05 });

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(clockTimer);
      onShatter?.();
      resolve();
    };

    /* ---------- loading progress ---------- */
    let litSeats = 0, litTicks = 0, lightsOn = 0;
    const calls = [[40, 'FLOODLIGHTS ON', 'SYNC'], [75, 'TEAMS IN THE TUNNEL', 'SYNC'], [100, 'STADIUM FULL', 'LIVE']];
    const counter = { v: 0 };
    animate(counter, {
      v: 100,
      duration: reduced ? 400 : 3400,
      ease: 'inOutSine',
      onUpdate: () => {
        const v = counter.v, p = v / 100;
        pct.textContent = String(Math.round(v)).padStart(3, '0');
        seatsEl.textContent = Math.round(p * TOTAL_SEATS).toLocaleString();

        const tTarget = Math.floor(p * st.ticks.length);
        for (; litTicks < tTarget; litTicks++) st.ticks[litTicks].setAttribute('stroke', GOLD);

        const sTarget = Math.floor(p * st.seats.length * 0.94);
        for (; litSeats < sTarget; litSeats++) {
          const el = st.seats[order[litSeats]];
          const r = Math.random();
          el.setAttribute('fill', r < 0.62 ? GOLD : r < 0.86 ? IVORY : '#5a4a2c');
          el.setAttribute('fill-opacity', (0.35 + Math.random() * 0.55).toFixed(2));
        }

        st.trk.setAttribute('stroke-dasharray', `${p.toFixed(4)} 1`);
        const pt = st.trackPath.getPointAtLength(p * trackLen);
        st.head.setAttribute('cx', pt.x.toFixed(1)); st.head.setAttribute('cy', pt.y.toFixed(1));
        st.headGlow.setAttribute('cx', pt.x.toFixed(1)); st.headGlow.setAttribute('cy', pt.y.toFixed(1));

        const lTarget = Math.min(4, Math.floor(v / 25));
        for (; lightsOn < lTarget; lightsOn++) {
          const fl = st.lights[lightsOn];
          fl.setAttribute('opacity', '1');
          fl.querySelector('.core').setAttribute('fill', GOLD);
          fl.querySelector('.beam').setAttribute('fill-opacity', '0.07');
        }

        while (calls.length && v >= calls[0][0]) {
          const [, text, s] = calls.shift();
          call.textContent = text;
          sys.textContent = s;
        }
      },
      onComplete: showGate,
    });

    /* ---------- the gate: enter with / without sound ---------- */
    function showGate() {
      gate.setAttribute('aria-hidden', 'false');
      gate.classList.add('is-open');
      gsap.fromTo(gate.querySelector('.gate-btn'), { clipPath: 'inset(0 50% 0 50%)', opacity: 0 }, { clipPath: 'inset(0 0% 0 0%)', opacity: 1, duration: 1.1, ease: 'expo.inOut' });
      gsap.fromTo(gate.querySelector('.gate-note'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, delay: 0.5, ease: 'expo.out' });
      gsap.to('.gf-readout', { y: -12, opacity: 0, duration: 0.6, ease: 'power2.in' });

      const choose = (withSound) => {
        if (gate.dataset.used) return;
        gate.dataset.used = '1';
        window.removeEventListener('keydown', onKey);
        sound?.set(withSound);
        sound?.whistle();
        call.textContent = 'KICK-OFF';
        gsap.to(gate, { opacity: 0, y: 10, duration: 0.45, ease: 'power2.in', onComplete: () => (gate.style.visibility = 'hidden') });
        orbitSpin.pause();
        freezeStadium(st.svg).then(() => {
          if (reduced) {
            gsap.to(pre, { opacity: 0, duration: 0.7, onComplete: () => pre.remove() });
            sound?.crowd(3);
            finish();
          } else {
            gsap.delayedCall(0.35, kickOff);
          }
        });
      };
      const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(true); } };
      window.addEventListener('keydown', onKey);
      gate.querySelector('.gate-btn').addEventListener('click', () => choose(true));
      gate.querySelector('.gate-mute').addEventListener('click', () => choose(false));
    }

    /* ---------- the kick, the impact, the shatter ---------- */
    function kickOff() {
      const w = window.innerWidth, h = window.innerHeight;
      const mobile = w < 768;
      const ix = w * 0.5, iy = h * (mobile ? 0.42 : 0.46);

      // real 3D glass if we can, DOM shards otherwise
      let glass = null;
      let frac = fractureHi(w, h, ix, iy, mobile);
      try {
        const texCanvas = paintFace(face, w, h, Math.min(window.devicePixelRatio || 1, 2));
        glass = createGlassShatter({ host: pre, texCanvas, polys: frac.polys, frac, ix, iy, w, h, mobile });
      } catch (err) {
        console.warn('3D shatter unavailable, using DOM shards', err);
        glass = null;
        frac = fracture(w, h, ix, iy, mobile);
      }
      const cracks = buildCracks(crackSvg, frac, ix, iy, w, h);
      const shards = glass ? [] : buildShards(shardBox, face, frac.polys, w, h);

      const size = Math.min(Math.max(w * 0.17, 130), 250);
      Object.assign(ball.style, { left: `${ix}px`, top: `${iy}px`, width: `${size}px`, height: `${size}px` });
      Object.assign(flash.style, { left: `${ix}px`, top: `${iy}px` });
      gsap.set(ball, { xPercent: -50, yPercent: -50, x: -w * 0.22, y: h * 0.3, scale: 0.04, opacity: 0, filter: 'blur(3px) brightness(0.6)' });

      sound?.kick(0.22);
      const tl = gsap.timeline({ delay: 0.1 });
      tl.to(ball, { opacity: 1, duration: 0.15 }, 0)
        .to(ball, { x: 0, duration: 1.05, ease: 'power2.in' }, 0)
        .to(ball, { y: 0, duration: 1.05, ease: 'sine.in' }, 0)
        .to(ball, { scale: 1, filter: 'blur(0px) brightness(1)', duration: 1.05, ease: 'power3.in' }, 0)
        .to(spin, { rotation: 1080, duration: 1.05, ease: 'power1.in' }, 0)

        // IMPACT — the web of cracks races outward
        .add(() => {
          sound?.shatter();
          gsap.fromTo(ball, { scaleX: 1.18, scaleY: 0.84 }, { scaleX: 1, scaleY: 1, duration: 0.35, ease: 'elastic.out(1, 0.4)' });
          gsap.fromTo(flash, { opacity: 0.95, scale: 0.2 }, { opacity: 0, scale: 3, duration: 0.55, ease: 'expo.out' });
          gsap.fromTo(pane, { x: -9, y: 6 }, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1.2, 0.25)' });
          crackSvg.style.opacity = 1;
          animate(createDrawable(cracks.rayPaths), { draw: ['0 0', '0 1'], duration: 380, delay: stagger(6), ease: 'outCubic' });
          animate(cracks.ringPaths, { opacity: [0, 1], duration: 140, delay: stagger(38, { start: 30 }), ease: 'outQuad' });
          animate(crackSvg.querySelector('.crack-core'), { r: [0, 26], opacity: [1, 0.85], duration: 320, ease: 'outExpo' });
        }, 1.05)

        // SHATTER
        .add(() => {
          sound?.crowd();
          pane.style.visibility = 'hidden';
          gsap.to(ball, { scale: 6, opacity: 0, filter: 'blur(8px)', duration: 0.6, ease: 'power2.in' });
          gsap.to(spin, { rotation: '+=260', duration: 0.6, ease: 'none' });

          if (glass) {
            glass.start(() => pre.remove());
          } else {
            shardBox.style.visibility = 'visible';
            const maxD = Math.max(w, h) * 0.75;
            shards.forEach(({ el, cx, cy, ring }) => {
              const dx = cx - ix, dy = cy - iy;
              const d = Math.hypot(dx, dy) || 1;
              const near = Math.max(0, 1 - d / maxD);
              const push = 60 + near * 420 + rand(0, 140);
              const grow = 1 + near * near * 1.8 + rand(0, 0.25);
              el.style.willChange = 'transform, opacity';
              gsap.to(el, { x: (dx / d) * push + rand(-30, 30), y: (dy / d) * push * 0.6, scale: grow, rotation: rand(-80, 80) * (0.35 + near), duration: 0.9, ease: 'expo.out' });
              gsap.to(el, { scaleY: -grow * rand(0.3, 1), duration: rand(0.25, 0.5), repeat: 3, yoyo: true, ease: 'sine.inOut', delay: 0.15 + rand(0, 0.2) });
              gsap.to(el, { y: `+=${h * rand(0.9, 1.5)}`, rotation: `+=${rand(-90, 90)}`, opacity: 0, duration: rand(1.1, 1.7), delay: 0.1 + ring * 0.03 + rand(0, 0.12), ease: 'power2.in' });
            });
            gsap.delayedCall(2.1, () => pre.remove());
          }
          finish();
        }, 1.47);
    }
  });
}
