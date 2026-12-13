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

