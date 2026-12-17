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

/* ---------- shaders ---------- */
const shardVert = /* glsl */ `
  attribute float aEdge;
  attribute float aSide;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vEdge;
  varying float vSide;
  void main() {
    vUv = uv;
    vEdge = aEdge;
    vSide = aSide;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const shardFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uFade;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vEdge;
  varying float vSide;
  void main() {
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(vView);
    vec3 L1 = normalize(vec3(-0.45 + sin(uTime * 1.3) * 0.15, 0.62, 0.66));
    vec3 L2 = normalize(vec3(0.7, -0.25, 0.55));
    float s1 = pow(max(dot(n, normalize(L1 + v)), 0.0), 90.0);
    float s2 = pow(max(dot(n, normalize(L2 + v)), 0.0), 34.0);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);

    vec3 col;
    if (vSide > 0.75) {
      // the thickness of the glass: cool green-gold, catches the light
      float d = max(dot(n, L1), 0.0) * 0.8 + max(dot(n, L2), 0.0) * 0.35;
      col = vec3(0.42, 0.5, 0.44) * (0.25 + d) + vec3(1.0, 0.96, 0.88) * (s1 * 1.4 + s2 * 0.5);
    } else {
      vec3 base = texture2D(uMap, vUv).rgb;
      if (vSide > 0.25) base *= 0.5;                 // seen from behind
      col = base + vec3(0.004, 0.005, 0.004);
      col += vec3(1.0, 0.95, 0.86) * (s1 * 1.7 + s2 * 0.45);
      col += vec3(0.85, 0.76, 0.58) * fres * 0.45;
      float aa = fwidth(vEdge) * 1.8;
      float edge = 1.0 - smoothstep(0.0, aa, vEdge);
      col += vec3(1.0, 0.92, 0.76) * edge * 0.6;   // bright fracture edge
    }
    gl_FragColor = vec4(col, uFade);
  }
`;

const dustVert = /* glsl */ `
  attribute vec3 aVel;
  attribute float aSeed;
  attribute float aSize;
  uniform float uT;
  uniform float uDist;
  uniform float uPR;
  varying float vA;
  void main() {
    float t = max(uT - aSeed * 0.06, 0.0);
    vec3 p = position + aVel * t * (1.0 - t * 0.18) + vec3(0.0, -1100.0 * t * t, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPR * (uDist / max(-mv.z, 1.0));
    float tw = 0.55 + 0.45 * sin(uT * (18.0 + aSeed * 30.0) + aSeed * 60.0);
    vA = step(0.0001, t) * (1.0 - smoothstep(0.5, 1.7, t)) * tw;
  }
`;
const dustFrag = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.84) * a * vA, a * vA);
  }
`;

/* ---------- one shard: front, back and edge faces ---------- */
function shardGeometry(pts, w, h, T) {
  const n = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const L = pts.map(([x, y]) => [x - cx, cy - y]);
  const pos = [], nor = [], uv = [], edge = [], side = [];
  const push = (x, y, z, nx, ny, nz, e, s) => {
    pos.push(x, y, z); nor.push(nx, ny, nz);
    uv.push((x + cx) / w, 1 - (cy - y) / h);
    edge.push(e); side.push(s);
  };
  const hz = T / 2;
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[(i + 1) % n];
    push(0, 0, hz, 0, 0, 1, 1, 0); push(a[0], a[1], hz, 0, 0, 1, 0, 0); push(b[0], b[1], hz, 0, 0, 1, 0, 0);
    push(0, 0, -hz, 0, 0, -1, 1, 0.5); push(b[0], b[1], -hz, 0, 0, -1, 0, 0.5); push(a[0], a[1], -hz, 0, 0, -1, 0, 0.5);
    let nx = b[1] - a[1], ny = -(b[0] - a[0]);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len; ny /= len;
    if (nx * (a[0] + b[0]) + ny * (a[1] + b[1]) < 0) { nx = -nx; ny = -ny; }
    push(a[0], a[1], hz, nx, ny, 0, 0, 1); push(b[0], b[1], hz, nx, ny, 0, 0, 1); push(b[0], b[1], -hz, nx, ny, 0, 0, 1);
    push(a[0], a[1], hz, nx, ny, 0, 0, 1); push(b[0], b[1], -hz, nx, ny, 0, 0, 1); push(a[0], a[1], -hz, nx, ny, 0, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  return { g, cx, cy };
}

/* ---------- build the scene; call start() at the moment of impact ---------- */
export function createGlassShatter({ host, texCanvas, polys, frac, ix, iy, w, h, mobile }) {
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'shatter-gl';
  host.appendChild(canvas);

  const fov = 30;
  const dist = h / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const camera = new THREE.PerspectiveCamera(fov, w / h, 1, dist * 4);
  camera.position.set(0, 0, dist);
  const scene = new THREE.Scene();

  const tex = new THREE.CanvasTexture(texCanvas);
  tex.colorSpace = THREE.NoColorSpace; // pass the painted pixels straight through
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 4;

  const uniforms = { uMap: { value: tex }, uFade: { value: 1 }, uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: shardVert, fragmentShader: shardFrag, uniforms,
    side: THREE.DoubleSide, transparent: true,
  });

  const T = mobile ? 5 : 7;
  const maxD = Math.hypot(w, h) * 0.6;
  const toWorld = (x, y) => [x - w / 2, h / 2 - y];
  const [iwx, iwy] = toWorld(ix, iy);

  const shards = polys.map(({ pts }) => {
    const { g, cx, cy } = shardGeometry(pts, w, h, T);
    const m = new THREE.Mesh(g, mat);
    const [wx, wy] = toWorld(cx, cy);
    m.position.set(wx, wy, 0);
    scene.add(m);

    const dx = wx - iwx, dy = wy - iwy;
    const d = Math.hypot(dx, dy) || 1;
    const near = Math.max(0, 1 - d / maxD);
    const speed = 90 + near * near * 1500 + rand(0, 160);
    const vel = new THREE.Vector3(
      (dx / d) * speed + rand(-60, 60),
      (dy / d) * speed * 0.85 + rand(0, 140),
      near ** 1.4 * rand(900, 2300) + rand(40, 260)
    );
    // hinge mostly around the tangent so pieces topple toward you
    const axis = new THREE.Vector3(-dy / d, dx / d, 0).multiplyScalar(1.2)
      .add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.7)).normalize();
    return {
      m, vel, axis,
      spin: (0.8 + near * 7) * rand(0.6, 1.4) * (Math.random() < 0.5 ? -1 : 1),
      t0: d / 3800 + rand(0, 0.04),     // the shock travels outward
      alive: true,
    };
  });

  /* glass dust */
  const N = mobile ? 260 : 650;
  const dp = new Float32Array(N * 3), dv = new Float32Array(N * 3), ds = new Float32Array(N), dz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let x = ix, y = iy;
    if (Math.random() < 0.55) {
      const a = rand(0, Math.PI * 2), r = rand(0, 70) ** 1;
      x += Math.cos(a) * r; y += Math.sin(a) * r;
    } else {
      // along a crack line
      const k = (Math.random() * frac.rays) | 0;
      const ring = Math.min(frac.P.length - 2, (Math.random() ** 1.6 * 5) | 0);
      const p = frac.P[ring][k];
      const t = Math.random();
      x = ix + (p[0] - ix) * t; y = iy + (p[1] - iy) * t;
    }
    const [wx, wy] = toWorld(x, y);
    dp.set([wx, wy, rand(0, 6)], i * 3);
    const a = Math.atan2(wy - iwy, wx - iwx) + rand(-0.6, 0.6);
    const sp = rand(120, 1300) * (Math.random() < 0.15 ? 1.6 : 1);
    dv.set([Math.cos(a) * sp, Math.sin(a) * sp + rand(0, 200), rand(150, 1800)], i * 3);
    ds[i] = Math.random();
    dz[i] = rand(1.5, 4.5) * (Math.random() < 0.06 ? 2.4 : 1);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  dg.setAttribute('aVel', new THREE.BufferAttribute(dv, 3));
  dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
  dg.setAttribute('aSize', new THREE.BufferAttribute(dz, 1));
  const dustU = { uT: { value: 0 }, uDist: { value: dist }, uPR: { value: dpr } };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
    vertexShader: dustVert, fragmentShader: dustFrag, uniforms: dustU,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  dust.visible = false;
  scene.add(dust);

  canvas.style.visibility = 'hidden';
  renderer.compile(scene, camera);
  renderer.render(scene, camera);

  let raf = 0;
  const q = new THREE.Quaternion();
  const G = 2300;

  function start(onDone) {
    canvas.style.visibility = 'visible';
    dust.visible = true;
    let last = performance.now();
    let sim = 0, real = 0;

    const frame = () => {
      const now = performance.now();
      const dtR = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      real += dtR;
      // a breath of slow motion right after the break, then full speed
      const k = Math.min(1, Math.max(0, (real - 0.04) / 0.5));
      const ts = 0.3 + 0.7 * k * k * (3 - 2 * k);
      const dt = dtR * ts;
      sim += dt;
      uniforms.uTime.value = sim;
      dustU.uT.value = sim;

      let alive = 0;
      for (const s of shards) {
        if (!s.alive) continue;
        const t = sim - s.t0;
        if (t > 0) {
          s.vel.y -= G * dt;
          s.vel.x *= 1 - 0.25 * dt;
          s.m.position.addScaledVector(s.vel, dt);
          q.setFromAxisAngle(s.axis, s.spin * dt);
          s.m.quaternion.premultiply(q);
          if (s.m.position.z > dist - 60 || s.m.position.y < -h / 2 - 600) { s.m.visible = false; s.alive = false; continue; }
        }
        alive++;
      }

      // a short camera shake from the hit
      const shake = Math.max(0, 1 - real / 0.35);
      camera.position.x = Math.sin(real * 90) * 7 * shake;
      camera.position.y = Math.cos(real * 77) * 5 * shake;

      if (real > 2.2) uniforms.uFade.value = Math.max(0, 1 - (real - 2.2) / 0.5);
      renderer.render(scene, camera);

      if ((alive === 0 && sim > 1.8) || real > 2.8) { destroy(); onDone?.(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  function destroy() {
    cancelAnimationFrame(raf);
    scene.traverse((o) => { o.geometry?.dispose(); });
    mat.dispose(); tex.dispose(); dust.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
  }

  return { start, destroy };
}
