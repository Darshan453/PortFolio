import * as THREE from 'three';

/* ------------------------------------------------------------------
   Morphing particle field:
   0 = ball (with seam)   1 = stadium track   2 = </> glyph
   3 = DNA double helix   4 = back to the ball
------------------------------------------------------------------- */

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uT;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uBurst;
  uniform vec2  uMouse;
  uniform float uAspect;

  attribute vec3  aTrack;
  attribute vec3  aCode;
  attribute vec3  aHelix;
  attribute float aRand;
  attribute float aScale;

  varying float vRand;
  varying float vDepth;

  float stage(float t, float k) {
    float v = clamp((t - k) * 1.6 - aRand * 0.6, 0.0, 1.0);
    return v * v * (3.0 - 2.0 * v);
  }

  void main() {
    vec3 p = position;
    p = mix(p, aTrack,   stage(uT, 0.0));
    p = mix(p, aCode,    stage(uT, 1.0));
    p = mix(p, aHelix,   stage(uT, 2.0));
    p = mix(p, position, stage(uT, 3.0));

    // organic drift
    float t = uTime * 0.6;
    p += 0.035 * vec3(
      sin(t * 1.3 + aRand * 40.0),
      cos(t * 1.1 + aRand * 25.0),
      sin(t * 0.9 + aRand * 12.0)
    );

    // burst outward (mode switch)
    p += normalize(p + 0.0001) * uBurst * (0.4 + aRand * 2.2);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;

    // screen-space mouse repel
    vec2 ndc = clip.xy / clip.w;
    vec2 diff = ndc - uMouse;
    diff.x *= uAspect;
    float d = length(diff);
    float force = smoothstep(0.32, 0.0, d) * 0.16;
    ndc += normalize(diff + 0.0001) * force * vec2(1.0 / uAspect, 1.0);
    clip.xy = ndc * clip.w;

    gl_Position = clip;
    gl_PointSize = uSize * aScale * uPixelRatio * (1.0 / -mv.z) * (1.0 + force * 4.0);

    vRand = aRand;
    vDepth = smoothstep(14.0, 4.0, -mv.z);
  }
`;

const fragment = /* glsl */ `
  uniform vec3  uColor;
  uniform float uAlpha;
  varying float vRand;
  varying float vDepth;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    vec3 col = mix(uColor, vec3(0.93, 0.90, 0.85), step(0.86, vRand) * 0.7);
    gl_FragColor = vec4(col, a * uAlpha * (0.35 + vDepth * 0.65));
    #include <colorspace_fragment>
  }
`;

/* ---------- shape generators ---------- */

function ballPoints(n) {
  const out = new Float32Array(n * 3);
  const R = 2.1;
  const seamCount = Math.floor(n * 0.22);
  for (let i = 0; i < n; i++) {
    let x, y, z;
    if (i < seamCount) {
      // tennis-ball style seam curve
      const t = (i / seamCount) * Math.PI * 2;
      const a = 0.75, b = 0.25, c = 2 * Math.sqrt(a * b);
      x = a * Math.cos(t) + b * Math.cos(3 * t);
      y = a * Math.sin(t) - b * Math.sin(3 * t);
      z = c * Math.sin(2 * t);
      const len = Math.hypot(x, y, z);
      const r = R * (1.0 + (Math.random() - 0.5) * 0.03);
      x = (x / len) * r; y = (y / len) * r; z = (z / len) * r;
    } else {
      // fibonacci sphere
      const k = i - seamCount, m = n - seamCount;
      const phi = Math.acos(1 - (2 * (k + 0.5)) / m);
      const theta = Math.PI * (1 + Math.sqrt(5)) * k;
      const r = R * (1 + (Math.random() - 0.5) * 0.02);
      x = r * Math.cos(theta) * Math.sin(phi);
      y = r * Math.sin(theta) * Math.sin(phi);
      z = r * Math.cos(phi);
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

function trackPoints(n) {
  // running track (stadium shape) with a pitch in the middle, in the XZ plane
  const out = new Float32Array(n * 3);
  const lanes = 7;
  const L = 2.6; // half straight length
  const stadium = (r, u) => {
    const straight = 2 * L, arc = Math.PI * r;
    const per = 2 * straight + 2 * arc;
    let s = u * per;
    if (s < straight) return [-L + s, r];
    s -= straight;
    if (s < arc) { const a = Math.PI / 2 - s / r; return [L + Math.cos(a) * r, Math.sin(a) * r]; }
    s -= arc;
    if (s < straight) return [L - s, -r];
    s -= straight;
    const a = -Math.PI / 2 - s / r;
    return [-L + Math.cos(a) * r, Math.sin(a) * r];
  };
  const trackN = Math.floor(n * 0.78);
  for (let i = 0; i < n; i++) {
    let x, z, y = (Math.random() - 0.5) * 0.04;
    if (i < trackN) {
      const lane = i % (lanes + 1);
      const r = 1.25 + lane * 0.16;
      [x, z] = stadium(r, Math.random());
    } else {
      // pitch markings inside the track
      const k = Math.random();
      if (k < 0.6) { // outline
        const u = Math.random() * 4;
        const w = 2.9, h = 1.0;
        if (u < 1) { x = -w + u * 2 * w; z = h; }
        else if (u < 2) { x = -w + (u - 1) * 2 * w; z = -h; }
        else if (u < 3) { x = -w; z = -h + (u - 2) * 2 * h; }
        else { x = w; z = -h + (u - 3) * 2 * h; }
      } else if (k < 0.8) { x = 0; z = (Math.random() * 2 - 1) * 1.0; }
      else { const a = Math.random() * Math.PI * 2; x = Math.cos(a) * 0.5; z = Math.sin(a) * 0.5; }
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

function glyphPoints(n, text = '</>') {
  const c = document.createElement('canvas');
  const W = 600, H = 260;
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 230px "JetBrains Mono", monospace';
  ctx.fillText(text, W / 2, H / 2 + 8);
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (data[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    }
  }
  const out = new Float32Array(n * 3);
  const scale = 5.6 / W;
  for (let i = 0; i < n; i++) {
    const [px, py] = pts.length ? pts[(Math.random() * pts.length) | 0] : [W / 2, H / 2];
    out.set([
      (px - W / 2) * scale + (Math.random() - 0.5) * 0.02,
      -(py - H / 2) * scale + (Math.random() - 0.5) * 0.02,
      (Math.random() - 0.5) * 0.45,
    ], i * 3);
  }
  return out;
}

function helixPoints(n) {
  const out = new Float32Array(n * 3);
  const len = 7.0, R = 1.05, turns = 2.6;
  const rungs = 26;
  for (let i = 0; i < n; i++) {
    let x, y, z;
    const u = Math.random();
    if (u < 0.72) {
      const s = Math.random();
      const strand = Math.random() < 0.5 ? 0 : Math.PI;
      const a = s * turns * Math.PI * 2 + strand;
      x = (s - 0.5) * len;
      y = Math.cos(a) * R + (Math.random() - 0.5) * 0.06;
      z = Math.sin(a) * R + (Math.random() - 0.5) * 0.06;
    } else {
      const r = Math.floor(Math.random() * rungs);
      const s = (r + 0.5) / rungs;
      const a = s * turns * Math.PI * 2;
      const k = Math.random() * 2 - 1;
      x = (s - 0.5) * len;
      y = Math.cos(a) * R * k;
      z = Math.sin(a) * R * k;
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

/* ---------- scene ---------- */

export function createScene(canvas) {
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const COUNT = isMobile ? 9000 : 18000;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(ballPoints(COUNT), 3));
  geo.setAttribute('aTrack', new THREE.BufferAttribute(trackPoints(COUNT), 3));
  geo.setAttribute('aCode', new THREE.BufferAttribute(glyphPoints(COUNT), 3));
  geo.setAttribute('aHelix', new THREE.BufferAttribute(helixPoints(COUNT), 3));
  const rand = new Float32Array(COUNT), scales = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) { rand[i] = Math.random(); scales[i] = 0.5 + Math.random() ** 3 * 1.8; }
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const uniforms = {
    uTime: { value: 0 },
    uT: { value: 0 },
    uSize: { value: isMobile ? 30 : 36 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uBurst: { value: 0 },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uAspect: { value: window.innerWidth / window.innerHeight },
    uColor: { value: new THREE.Color('#d4af6a') },
    uAlpha: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const group = new THREE.Group();
  const points = new THREE.Points(geo, mat);
  group.add(points);
  scene.add(group);

  /* background dust / stadium lights */
  const dustN = isMobile ? 300 : 700;
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) dp.set([(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 18, -Math.random() * 14 - 2], i * 3);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    size: 0.035, color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(dust);

  /* state driven from the outside (GSAP) */
  const state = { t: 0, x: 0, y: 0, oy: 0, rotX: 0.25, rotZ: 0, scale: 1, alpha: 0, spin: 1 }; // oy = scroll offset
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };

  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });
  window.addEventListener('pointerleave', () => { mouse.x = 9; mouse.y = 9; });

  const onResize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = w / h;
  };
  window.addEventListener('resize', onResize);

  // compile shaders up-front so the first animated frame doesn't stall
  renderer.compile(scene, camera);
  renderer.render(scene, camera);

  let last = performance.now();
  let elapsed = 0;
  let ang = 0;
  let running = true;

  function tick() {
    if (!running) return;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    const time = elapsed;
    uniforms.uTime.value = time;
    uniforms.uT.value = state.t;
    uniforms.uAlpha.value = state.alpha;

    // smooth mouse
    mouse.sx += (mouse.x - mouse.sx) * 0.08;
    mouse.sy += (mouse.y - mouse.sy) * 0.08;
    uniforms.uMouse.value.set(mouse.sx, mouse.sy);

    // spin: when spin is low, settle back to front-facing (keeps </> readable)
    if (state.spin < 0.5) {
      const target = Math.round(ang / (Math.PI * 2)) * Math.PI * 2;
      ang += (target - ang) * (1 - Math.exp(-dt * 3.5));
    } else {
      ang += dt * 0.22 * state.spin;
    }

    const mx = Math.abs(mouse.sx) > 2 ? 0 : mouse.sx;
    const my = Math.abs(mouse.sy) > 2 ? 0 : mouse.sy;
    group.rotation.y = ang + mx * 0.35;
    group.rotation.x = state.rotX - my * 0.2;
    group.rotation.z = state.rotZ;
    group.position.set(state.x, state.y + state.oy, 0);
    group.scale.setScalar(state.scale);

    dust.rotation.y = time * 0.01;
    dust.position.x = -mx * 0.4;
    dust.position.y = -my * 0.25;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  });

  // map screen pixels to the z = 0 plane, so DOM elements can line up with the ball
  const visH = () => 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const screenToWorld = (px, py) => {
    const vh = visH(), vw = vh * camera.aspect;
    return [(px / window.innerWidth - 0.5) * vw, -(py / window.innerHeight - 0.5) * vh];
  };
  const pxToWorld = (px) => (px / window.innerHeight) * visH();
  const BALL_RADIUS = 2.1;

  return { state, uniforms, isMobile, screenToWorld, pxToWorld, BALL_RADIUS };
}
