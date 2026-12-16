import * as THREE from 'three';

/* =========================================================
   Real 3D glass shatter.
   The loader face is painted into a texture, cut into thick
   glass shards (front + back + lit edges) and thrown at the
   camera with spin, gravity, specular glints and glass dust.
   1 world unit = 1 CSS pixel on the z = 0 plane.
   ========================================================= */

const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- paint the DOM loader into a canvas ---------- */
export function paintFace(face, w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  // base + glow
  ctx.fillStyle = '#060605';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.47);
  ctx.scale(w * 0.6, h * 0.55);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, 'rgba(212,175,106,0.07)');
  g.addColorStop(0.7, 'rgba(212,175,106,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  // blueprint grid
  ctx.strokeStyle = 'rgba(236,230,218,0.022)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0.5; x < w; x += 56) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = 0.5; y < h; y += 56) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  const fr = face.getBoundingClientRect();
  const rel = (r) => ({ x: r.left - fr.left, y: r.top - fr.top, w: r.width, h: r.height });

  // stadium (already frozen into an <img>, or still an <svg>)
  const art = face.querySelector('.stadium img');
  if (art?.complete) {
    const r = rel(art.getBoundingClientRect());
    ctx.drawImage(art, r.x, r.y, r.w, r.h);
  }

  // HUD corner brackets
  face.querySelectorAll(':scope > .hud-corners i').forEach((i) => {
    const s = getComputedStyle(i);
    const r = rel(i.getBoundingClientRect());
    ctx.strokeStyle = s.borderTopColor;
    ctx.globalAlpha = +s.opacity || 1;
    ctx.beginPath();
    if (parseFloat(s.borderTopWidth)) { ctx.moveTo(r.x, r.y + 0.5); ctx.lineTo(r.x + r.w, r.y + 0.5); }
    if (parseFloat(s.borderBottomWidth)) { ctx.moveTo(r.x, r.y + r.h - 0.5); ctx.lineTo(r.x + r.w, r.y + r.h - 0.5); }
    if (parseFloat(s.borderLeftWidth)) { ctx.moveTo(r.x + 0.5, r.y); ctx.lineTo(r.x + 0.5, r.y + r.h); }
    if (parseFloat(s.borderRightWidth)) { ctx.moveTo(r.x + r.w - 0.5, r.y); ctx.lineTo(r.x + r.w - 0.5, r.y + r.h); }
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // every visible line of text, in its own font / colour / tracking
  const walker = document.createTreeWalker(face, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!el || el.closest('.gate, .gf-readout, .stadium, svg')) continue;
    const txt = node.textContent;
    const i0 = txt.search(/\S/);
    if (i0 < 0) continue;
    const i1 = txt.length - txt.split('').reverse().join('').search(/\S/);
    range.setStart(node, i0);
    range.setEnd(node, i1);
    const r = range.getBoundingClientRect();
    if (!r.width) continue;
    const s = getComputedStyle(el);
    let t = txt.slice(i0, i1).replace(/\s+/g, ' ');
    if (s.textTransform === 'uppercase') t = t.toUpperCase();
    ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    ctx.fillStyle = s.color;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, r.left - fr.left, r.top - fr.top + r.height / 2 + 0.5);
  }

  // sheen + inner vignette (matches .glass-sheen)
  const sh = ctx.createLinearGradient(0, 0, w, h * 0.6);
  sh.addColorStop(0.16, 'rgba(255,250,235,0)');
  sh.addColorStop(0.19, 'rgba(255,250,235,0.045)');
  sh.addColorStop(0.26, 'rgba(255,250,235,0)');
  sh.addColorStop(0.58, 'rgba(255,250,235,0)');
  sh.addColorStop(0.6, 'rgba(255,250,235,0.03)');
  sh.addColorStop(0.66, 'rgba(255,250,235,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, w, h);
  const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const v = ctx.createLinearGradient(x0, y0, x1, y1);
    v.addColorStop(0, 'rgba(0,0,0,0.45)');
    v.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = v;
    ctx.fillRect(rx, ry, rw, rh);
  };
  edge(0, 0, 0, 180, 0, 0, w, 180);
  edge(0, h, 0, h - 180, 0, h - 180, w, 180);
  edge(0, 0, 180, 0, 0, 0, 180, h);
  edge(w, 0, w - 180, 0, w - 180, 0, 180, h);

  // throws if the canvas is tainted, so the caller can fall back to DOM shards
  ctx.getImageData(0, 0, 1, 1);
  return c;
}

/* ---------- dense radial fracture with irregular rings ---------- */
export function fractureHi(w, h, ix, iy, mobile) {
  const rays = mobile ? 14 : 22;
  const reach = Math.hypot(Math.max(ix, w - ix), Math.max(iy, h - iy));
  const rings = [16, 50, 100, 170, 260, 380, 530, 720, 960].filter((r) => r < reach * 0.88);
  rings.push(reach * 1.35);

  const sector = (Math.PI * 2) / rays;
  const angles = Array.from({ length: rays }, (_, k) => k * sector + rand(-0.32, 0.32) * sector);
  const P = rings.map((r, ri) =>
    angles.map((a) => {
      const last = ri === rings.length - 1;
      const rr = last ? r : r * rand(0.82, 1.18);
      const aa = last ? a : a + rand(-0.05, 0.05);
      return [ix + Math.cos(aa) * rr, iy + Math.sin(aa) * rr];
    })
  );

  const polys = [];
  const diags = [];
  for (let k = 0; k < rays; k++) {
    const k2 = (k + 1) % rays;
    polys.push({ pts: [[ix, iy], P[0][k], P[0][k2]], ring: 0 });
    for (let r = 0; r < rings.length - 1; r++) {
      const q = [P[r][k], P[r][k2], P[r + 1][k2], P[r + 1][k]];
      if (Math.random() < (r < 4 ? 0.72 : 0.4)) {
        if (Math.random() < 0.5) {
          polys.push({ pts: [q[0], q[1], q[2]], ring: r + 1 }, { pts: [q[0], q[2], q[3]], ring: r + 1 });
          diags.push([q[0], q[2], r]);
        } else {
          polys.push({ pts: [q[0], q[1], q[3]], ring: r + 1 }, { pts: [q[1], q[2], q[3]], ring: r + 1 });
          diags.push([q[1], q[3], r]);
        }
      } else {
        polys.push({ pts: q, ring: r + 1 });
      }
    }
  }
  return { polys, P, rays, rings, diags };
}

