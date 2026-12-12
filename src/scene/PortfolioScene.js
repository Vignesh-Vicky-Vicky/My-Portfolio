import * as THREE from 'three';

/*
 * One GPU particle system that morphs between five sculptures as the visitor scrolls:
 *   0 Galaxy   (hero / overview)
 *   1 Helix    (experience / career journey)
 *   2 Linked rings + cloud shell (Angular × .NET × Cloud tech stack)
 *   3 Lattice  (projects / system architecture)
 *   4 Globe with arcs (contact / network)
 * All animation happens in the vertex shader: a single draw call, cheap on phones.
 */

const TAU = Math.PI * 2;

// Light mode: deeper, saturated inks (normal blending on a pale background)
// Vivid brand gradient (pink → violet → cyan), mid-tone so it reads as colour, not grey grain
const PALETTES_LIGHT = [
  ['#ec4899', '#7c3aed', '#0ea5e9'], // galaxy: hot pink core → violet arms → sky rim
  ['#f43f5e', '#c084fc', '#7c3aed'], // helix
  ['#f43f5e', '#7c3aed', '#06b6d4'], // rings
  ['#06b6d4', '#7c3aed', '#f43f5e'], // lattice
  ['#f97316', '#7c3aed', '#06b6d4'] // globe
];

const PALETTES = [
  // [A, B, C] — mix 0 → A, 0.5 → B, 1 → C
  ['#ffd6e4', '#7b61ff', '#00e5ff'], // galaxy: warm core → violet → cyan rim
  ['#ff2e63', '#b9a8ff', '#7b61ff'], // helix: angular strand / rungs / dotnet strand
  ['#ff2e63', '#7b61ff', '#00e5ff'], // rings: frontend / backend / cloud
  ['#00e5ff', '#7b61ff', '#ff2e63'], // lattice: gradient by height
  ['#ff8a3d', '#7b61ff', '#00e5ff'] // globe: arcs / grid / orbit
];

/* ---------- helpers ---------- */
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // ≈ N(0, 0.33)
function randomUnit() {
  const u = Math.random() * 2 - 1;
  const a = Math.random() * TAU;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(a), u, s * Math.sin(a)];
}
const damp = (a, b, lambda, dt) => THREE.MathUtils.lerp(a, b, 1 - Math.exp(-lambda * dt));

/* ---------- shape generators: each returns [x, y, z, mix, group] ---------- */
function galaxyPoint() {
  if (Math.random() < 0.14) {
    const [x, y, z] = randomUnit();
    const r = Math.pow(Math.random(), 2) * 0.6;
    return [x * r, y * r * 0.55, z * r, 0.02, 0];
  }
  const branches = 4;
  const r = 0.35 + Math.pow(Math.random(), 1.35) * 2.95;
  const branch = (Math.floor(Math.random() * branches) / branches) * TAU;
  const angle = branch + r * 1.15;
  const spread = 0.32 * r;
  const off = () => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? -1 : 1) * spread;
  return [Math.cos(angle) * r + off(), off() * 0.35, Math.sin(angle) * r + off(), Math.min(1, r / 3.3), 0];
}

function helixPoint() {
  const H = 6.2;
  const R = 1.15;
  const turns = 2.4;
  const part = Math.random();
  if (part < 0.76) {
    const strand = part < 0.38 ? 0 : 1;
    const u = Math.random();
    const a = u * turns * TAU + strand * Math.PI;
    return [
      Math.cos(a) * R + gauss() * 0.08,
      (u - 0.5) * H + gauss() * 0.08,
      Math.sin(a) * R + gauss() * 0.08,
      strand,
      0
    ];
  }
  const rungs = 26;
  const u = (Math.floor(Math.random() * rungs) + 0.5) / rungs;
  const a = u * turns * TAU;
  const s = Math.random() * 2 - 1;
  return [Math.cos(a) * R * s + gauss() * 0.03, (u - 0.5) * H + gauss() * 0.03, Math.sin(a) * R * s + gauss() * 0.03, 0.5, 0];
}

function ringsPoint() {
  const part = Math.random();
  const R = 1.55;
  if (part < 0.8) {
    const isA = part < 0.4;
    const u = Math.random() * TAU;
    const v = Math.random() * TAU;
    const tr = 0.2 * Math.sqrt(Math.random());
    const big = R + tr * Math.cos(v);
    if (isA) {
      // frontend ring in XY plane
      return [-0.85 + big * Math.cos(u), big * Math.sin(u), tr * Math.sin(v), 0, 0];
    }
    // backend ring in XZ plane — links through ring A
    return [0.85 + big * Math.cos(u), tr * Math.sin(v), big * Math.sin(u), 0.5, 1];
  }
  // cloud & data shell
  const [x, y, z] = randomUnit();
  const r = 2.95 + Math.random() * 0.35;
  return [x * r, y * r * 0.8, z * r, 1, 2];
}

function latticePoint() {
  const g = [-1.65, -0.55, 0.55, 1.65];
  const pick = () => g[Math.floor(Math.random() * 4)];
  if (Math.random() < 0.84) {
    const axis = Math.floor(Math.random() * 3);
    const t = rand(-1.65, 1.65);
    const a = pick();
    const b = pick();
    const j = () => gauss() * 0.02;
    const p = axis === 0 ? [t, a, b] : axis === 1 ? [a, t, b] : [a, b, t];
    return [p[0] + j(), p[1] + j(), p[2] + j(), (p[1] + 1.65) / 3.3, 0];
  }
  const p = [pick(), pick(), pick()];
  return [p[0] + gauss() * 0.07, p[1] + gauss() * 0.07, p[2] + gauss() * 0.07, (p[1] + 1.65) / 3.3, 0];
}

const GLOBE_R = 2.2;
const ARC_PAIRS = Array.from({ length: 11 }, () => [randomUnit(), randomUnit()]);
function slerp(a, b, t) {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(dot);
  if (om < 1e-4) return [a[0], a[1], a[2], om];
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s;
  const k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2, om];
}
function globePoint() {
  const part = Math.random();
  if (part < 0.5) {
    let lat;
    let lon;
    if (Math.random() < 0.5) {
      lat = ((Math.floor(Math.random() * 9) - 4) * Math.PI) / 10;
      lon = Math.random() * TAU;
    } else {
      lon = (Math.floor(Math.random() * 12) * TAU) / 12;
      lat = rand(-Math.PI / 2, Math.PI / 2);
    }
    const c = Math.cos(lat);
    return [c * Math.cos(lon) * GLOBE_R, Math.sin(lat) * GLOBE_R, c * Math.sin(lon) * GLOBE_R, 0.5, 0];
  }
  if (part < 0.62) {
    const [x, y, z] = randomUnit();
    return [x * GLOBE_R, y * GLOBE_R, z * GLOBE_R, 0.5, 0];
  }
  if (part < 0.88) {
    const [a, b] = ARC_PAIRS[Math.floor(Math.random() * ARC_PAIRS.length)];
    const t = Math.random();
    const [x, y, z, om] = slerp(a, b, t);
    const h = GLOBE_R + Math.sin(Math.PI * t) * 0.35 * om;
    return [x * h, y * h, z * h, 0, 0];
  }
  const u = Math.random() * TAU;
  const r = 3.05 + gauss() * 0.06;
  return [Math.cos(u) * r, gauss() * 0.04, Math.sin(u) * r, 1, 0];
}

const SHAPES = [galaxyPoint, helixPoint, ringsPoint, latticePoint, globePoint];

/* ---------- shaders ---------- */
const particleVertex = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uScatter;
  uniform float uSize;
  uniform float uScale;
  uniform float uPixelRatio;
  uniform float uSpin;
  uniform float uMotion;
  uniform vec3 uPointer;
  uniform float uPointerStrength;
  uniform float uPulse;
  uniform vec3 uFocus;
  uniform vec3 uHi;
  uniform float uLight;
  uniform float uField;       // 0 sculpture → 1 ambient flow field (mobile, between chapters)
  uniform vec2 uFieldSize;    // visible half-extent in local units
  uniform float uFieldScroll;
  uniform vec3 uColA[5];
  uniform vec3 uColB[5];
  uniform vec3 uColC[5];

  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute vec4 aRand;   // x: morph delay, y: size, z: phase, w: skill group
  attribute vec4 aMixA;   // color mix for shapes 0..3
  attribute float aMixB;  // color mix for shape 4

  varying vec3 vColor;
  varying float vAlpha;

  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
  mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

  vec3 pal(vec3 a, vec3 b, vec3 c, float m) {
    return m < 0.5 ? mix(a, b, m * 2.0) : mix(b, c, m * 2.0 - 1.0);
  }

  void main() {
    float t = uTime;

    // Staggered per-particle morph so shapes dissolve in organic waves
    float base = floor(uMorph);
    float f = uMorph - base;
    float delay = aRand.x * 0.4;
    float fl = smoothstep(delay, delay + 0.6, f);
    float mp = base + fl;
    float w0 = clamp(1.0 - abs(mp - 0.0), 0.0, 1.0);
    float w1 = clamp(1.0 - abs(mp - 1.0), 0.0, 1.0);
    float w2 = clamp(1.0 - abs(mp - 2.0), 0.0, 1.0);
    float w3 = clamp(1.0 - abs(mp - 3.0), 0.0, 1.0);
    float w4 = clamp(1.0 - abs(mp - 4.0), 0.0, 1.0);

    float sp = uSpin;
    vec3 p0 = rotZ(0.16) * rotX(0.62) * (rotY(t * 0.07 + sp) * position);
    vec3 p1 = rotZ(-0.3) * (rotY(t * 0.32 + sp * 1.4) * aS1);
    vec3 p2 = rotX(0.38) * (rotY(t * 0.2 + sp) * aS2);
    vec3 p3 = rotX(0.52) * (rotY(t * 0.14 + 0.62 + sp) * aS3);
    vec3 p4 = rotX(0.32) * (rotY(t * 0.12 + sp) * aS4);
    vec3 p = p0 * w0 + p1 * w1 + p2 * w2 + p3 * w3 + p4 * w4;

    // Mid-transition burst + scroll-speed scatter
    vec3 dir = normalize(vec3(
      sin(aRand.z * 91.7 + 3.1),
      cos(aRand.x * 57.3 + aRand.z * 13.1),
      sin(aRand.y * 29.9 + aRand.z * 7.7)
    ) + 1e-4);
    float burst = sin(3.14159 * fl) * (0.7 + aRand.y * 0.5);
    p += dir * (burst * 0.9 + uScatter * (0.4 + aRand.x)) * uMotion;

    // Idle drift
    p += 0.035 * uMotion * vec3(
      sin(t * 0.9 + aRand.z * 6.283),
      cos(t * 0.8 + aRand.x * 6.283),
      sin(t * 0.7 + aRand.y * 6.283)
    );

    // Ambient flow field: the sculpture dissolves into screen-wide streams while reading content
    float fw = 0.0;
    if (uField > 0.001) {
      float h1 = fract(sin(aRand.z * 127.1 + aRand.x * 311.7) * 43758.5453);
      float h2 = fract(sin(aRand.x * 269.5 + aRand.z * 183.3) * 43758.5453);
      float h3 = fract(sin(aRand.y * 419.2 + aRand.z * 371.9) * 43758.5453);
      vec2 fs = uFieldSize;
      float span = fs.y * 2.3;
      float yy = mod(h2 * span + t * (0.1 + h1 * 0.18) + uFieldScroll * (0.5 + h3 * 0.9), span) - span * 0.5;
      vec3 fp;
      if (h3 < 0.62) {
        float k = floor(h3 / 0.2067);
        float cx = (k - 1.0) * fs.x * 0.6;
        float sway = sin(yy * 0.5 + t * 0.32 + k * 2.1) * fs.x * 0.5;
        float thick = (h1 - 0.5) * (0.3 + 0.22 * sin(yy * 1.3 + k + t * 0.5));
        fp = vec3(cx + sway + thick, yy, (h1 - 0.5) * 1.2 + sin(yy + t * 0.6 + k) * 0.35);
      } else {
        fp = vec3((h1 * 2.0 - 1.0) * fs.x * 1.05, yy, (h2 - 0.5) * 3.0);
      }
      fw = smoothstep(aRand.x * 0.5, aRand.x * 0.5 + 0.5, uField);
      p = mix(p, fp, fw);
    }

    // Pointer / touch repulsion + tap ripple
    vec2 diff = p.xy - uPointer.xy;
    float dist = length(diff);
    float force = (1.0 - smoothstep(0.0, 1.5, dist)) * uPointerStrength;
    float ring = uPulse * (1.0 - smoothstep(0.0, 0.6, abs(dist - (1.0 - uPulse) * 3.2)));
    vec2 push = normalize(diff + 1e-4);
    p.xy += push * (force * 0.65 + ring * 0.5);
    p.z += force * 0.5 + ring * 0.3;

    vec3 c0 = pal(uColA[0], uColB[0], uColC[0], aMixA.x);
    vec3 c1 = pal(uColA[1], uColB[1], uColC[1], aMixA.y);
    vec3 c2 = pal(uColA[2], uColB[2], uColC[2], aMixA.z);
    vec3 c3 = pal(uColA[3], uColB[3], uColC[3], aMixA.w);
    vec3 c4 = pal(uColA[4], uColB[4], uColC[4], aMixB);
    vec3 col = c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4;
    col = mix(col, uHi, clamp(force + ring, 0.0, 1.0) * 0.45);

    // Skill filter focus (only affects the rings sculpture)
    vec3 g = vec3(
      1.0 - step(0.5, aRand.w),
      step(0.5, aRand.w) * (1.0 - step(1.5, aRand.w)),
      step(1.5, aRand.w)
    );
    float focus = mix(1.0, dot(uFocus, g), w2);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.78 + 0.22 * sin(t * 1.7 + aRand.z * 40.0);
    gl_PointSize = uSize * aRand.y * uScale * uPixelRatio * twinkle * (1.0 + force * 0.8) * (1.0 - fw * 0.2) / -mv.z;

    vColor = col;
    vAlpha = (0.55 + 0.45 * twinkle) * focus * (1.0 - fw * mix(0.3, 0.62, uLight));
  }
`;

const particleFragment = /* glsl */ `
  uniform float uOpacity;
  uniform float uLight;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    // dark: soft additive glow · light: crisper ink dot
    float glow = pow(1.0 - d * 2.0, mix(2.0, 1.6, uLight));
    float core = 1.0 - smoothstep(0.0, 0.16, d);
    // light: lift the halo toward a tint of itself so overlaps stay vivid instead of muddy
    vec3 c = mix(vColor + core * 0.3, mix(vColor, vColor * 1.15 + 0.06, 1.0 - glow), uLight);
    gl_FragColor = vec4(c, glow * vAlpha * uOpacity * mix(1.0, 0.8, uLight));
  }
`;

const starVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  attribute vec4 aRand;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    vec3 p = position;
    float depth = clamp((p.z + 30.0) / 34.0, 0.0, 1.0);    // 0 far → 1 near
    p.y = mod(p.y + uScroll * (0.25 + depth * 1.4) + 20.0, 40.0) - 20.0;
    p.x += sin(uTime * 0.05 + aRand.x * 6.28) * 0.3;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (14.0 + aRand.y * 20.0) * uPixelRatio / -mv.z;
    vAlpha = (0.35 + 0.65 * depth) * (0.6 + 0.4 * sin(uTime * (0.6 + aRand.z) + aRand.x * 30.0));
    vColor = aRand.w < 0.12 ? vec3(1.0, 0.5, 0.7) : aRand.w < 0.24 ? vec3(0.6, 0.55, 1.0) : aRand.w < 0.36 ? vec3(0.5, 0.95, 1.0) : vec3(0.92, 0.94, 1.0);
  }
`;

const starFragment = /* glsl */ `
  uniform float uLight;
  varying float vAlpha;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 c = mix(vColor, vColor * vec3(0.32, 0.36, 0.62), uLight);
    gl_FragColor = vec4(c, pow(1.0 - d * 2.0, 2.5) * vAlpha * mix(1.0, 0.45, uLight));
  }
`;

/* Per-section layout: where the sculpture sits on screen */
const LAYOUT_DESKTOP = [
  { x: 2.7, y: 0.1, s: 0.95 },
  { x: 2.6, y: 0.0, s: 0.82 },
  { x: -2.7, y: 0.0, s: 0.95 },
  { x: 2.5, y: -0.1, s: 0.82 },
  { x: -2.6, y: 0.0, s: 1.0 }
];
// Mobile: y is replaced by the chapter-stage anchor at runtime
// Approximate on-screen [width, height] of each sculpture at scale 1 (incl. tilt / orbit rings).
// Used on mobile to fit each shape inside its chapter stage.
const SHAPE_EXTENTS = [
  [6.8, 3.2], // galaxy
  [3.6, 6.6], // helix
  [6.6, 5.8], // rings + shell
  [5.9, 5.6], // lattice
  [6.6, 5.4] // globe + orbit
];

const LAYOUT_MOBILE = [
  { x: 0, y: 2.55, s: 0.64 },
  { x: 0, y: 1.6, s: 0.62 },
  { x: 0, y: 1.6, s: 0.62 },
  { x: 0, y: 1.6, s: 0.7 },
  { x: 0, y: 1.6, s: 0.72 }
];

// Keep in sync with the chapter-stage media query in main.css
export const MOBILE_QUERY = '(max-width: 767px), (max-width: 1024px) and (orientation: portrait)';

export class PortfolioScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    this.updateViewportFlags();

    this.targetMorph = 0;
    this.anchors = [];
    this.field = 0;
    this.morph = 0;
    this.scrollY = window.scrollY;
    this.smoothScrollY = this.scrollY;
    this.lastScrollY = this.scrollY;
    this.scatter = 0;
    this.pulse = 0;
    this.focus = new THREE.Vector3(1, 1, 1);
    this.focusTarget = new THREE.Vector3(1, 1, 1);
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0, strength: 0, active: false };
    this.pointerLocal = new THREE.Vector3(99, 99, 0);
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.tmpV = new THREE.Vector3();

    this.clock = new THREE.Clock();
    this.rafId = null;
    this.running = true;
    this.perf = { frames: 0, time: 0, settled: false };

    this.initRenderer();
    this.initScene();
    this.buildStars();
    this.buildParticles();

    this.setTheme(document.documentElement.dataset.theme);
    this.onResize(true);
    this.bindEvents();
    this.animate();
  }

  updateViewportFlags() {
    this.isMobile = window.matchMedia(MOBILE_QUERY).matches;
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(0x05060d, 1);
    this.maxPixelRatio = this.isMobile ? 1.75 : 2;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
    this.renderer.setPixelRatio(this.pixelRatio);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, 0, 9.4);
    this.group = new THREE.Group();
    this.scene.add(this.group);
  }

  buildStars() {
    const count = this.isMobile ? 700 : 1400;
    const pos = new Float32Array(count * 3);
    const rnd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rand(-26, 26);
      pos[i * 3 + 1] = rand(-20, 20);
      pos[i * 3 + 2] = rand(-30, 2);
      rnd.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    this.starUniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uLight: { value: 0 },
      uPixelRatio: { value: this.pixelRatio }
    };
    this.stars = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: starVertex,
        fragmentShader: starFragment,
        uniforms: this.starUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.stars.frustumCulled = false;
    this.scene.add(this.stars);
  }

  buildParticles() {
    const count = this.isMobile ? 14000 : 26000;
    this.particleCount = count;

    const shapes = SHAPES.map(() => new Float32Array(count * 3));
    const mixA = new Float32Array(count * 4);
    const mixB = new Float32Array(count);
    const rnd = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      for (let s = 0; s < SHAPES.length; s++) {
        const [x, y, z, m, group] = SHAPES[s]();
        shapes[s][i * 3] = x;
        shapes[s][i * 3 + 1] = y;
        shapes[s][i * 3 + 2] = z;
        if (s < 4) mixA[i * 4 + s] = m;
        else mixB[i] = m;
        if (s === 2) rnd[i * 4 + 3] = group;
      }
      rnd[i * 4] = Math.random();
      // mostly small dust, a few bright "stars"
      rnd[i * 4 + 1] = Math.random() < 0.06 ? rand(1.8, 2.8) : rand(0.5, 1.3);
      rnd[i * 4 + 2] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
    geo.setAttribute('aS1', new THREE.BufferAttribute(shapes[1], 3));
    geo.setAttribute('aS2', new THREE.BufferAttribute(shapes[2], 3));
    geo.setAttribute('aS3', new THREE.BufferAttribute(shapes[3], 3));
    geo.setAttribute('aS4', new THREE.BufferAttribute(shapes[4], 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
    geo.setAttribute('aMixA', new THREE.BufferAttribute(mixA, 4));
    geo.setAttribute('aMixB', new THREE.BufferAttribute(mixB, 1));
    this.particleGeo = geo;

    const col = (i) => PALETTES.map((p) => new THREE.Color(p[i]));
    this.uniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uScatter: { value: 0 },
      uSize: { value: this.isMobile ? 34 : 30 },
      uScale: { value: 1 },
      uPixelRatio: { value: this.pixelRatio },
      uSpin: { value: 0 },
      uMotion: { value: this.reducedMotion ? 0.15 : 1 },
      uPointer: { value: new THREE.Vector3(99, 99, 0) },
      uPointerStrength: { value: 0 },
      uPulse: { value: 0 },
      uFocus: { value: this.focus },
      uHi: { value: new THREE.Color(1, 1, 1) },
      uLight: { value: 0 },
      uField: { value: 0 },
      uFieldSize: { value: new THREE.Vector2(3, 6) },
      uFieldScroll: { value: 0 },
      uOpacity: { value: 1 },
      uColA: { value: col(0) },
      uColB: { value: col(1) },
      uColC: { value: col(2) }
    };

    this.particles = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: particleVertex,
        fragmentShader: particleFragment,
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.particles.frustumCulled = false;
    this.group.add(this.particles);
  }

  /* ---------- public API ---------- */
  setScrollState(morph, scrollY) {
    this.targetMorph = THREE.MathUtils.clamp(morph, 0, SHAPES.length - 1);
    this.scrollY = scrollY;
  }

  /* Mobile: each chapter's open stage area — { c: document-space centre Y, h: height in px } */
  setAnchors(anchors) {
    this.anchors = anchors;
  }

  setSkillFilter(filter) {
    const map = { all: [1, 1, 1], frontend: [1.25, 0.12, 0.12], backend: [0.12, 1.25, 0.12], cloud: [0.12, 0.12, 1.4] };
    this.focusTarget.set(...(map[filter] || map.all));
    this.pulse = 1;
  }

  setTheme(theme) {
    const light = theme === 'light';
    this.renderer.setClearColor(light ? 0xf4f5fb : 0x05060d, 1);
    (light ? PALETTES_LIGHT : PALETTES).forEach((p, i) => {
      this.uniforms.uColA.value[i].set(p[0]);
      this.uniforms.uColB.value[i].set(p[1]);
      this.uniforms.uColC.value[i].set(p[2]);
    });
    this.uniforms.uHi.value.set(light ? '#10132a' : '#ffffff');
    this.uniforms.uLight.value = light ? 1 : 0;
    this.uniforms.uSize.value = (this.isMobile ? 34 : 30) * (light ? 1.22 : 1);
    this.starUniforms.uLight.value = light ? 1 : 0;
    // Additive glow only works on dark; light mode paints particles like ink
    const blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    [this.particles.material, this.stars.material].forEach((m) => {
      m.blending = blending;
      m.needsUpdate = true;
    });
  }

  getStats() {
    return { count: this.particleCount, morph: this.morph };
  }

  /* ---------- events ---------- */
  bindEvents() {
    this._onResize = () => this.onResize(false);
    this._onPointerMove = (e) => {
      this.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
      this.pointer.active = true;
    };
    this._onPointerDown = (e) => {
      this._onPointerMove(e);
      this.pointer.x = this.pointer.tx;
      this.pointer.y = this.pointer.ty;
      this.pulse = 1;
    };
    this._onPointerLeave = () => (this.pointer.active = false);
    this._onVisibility = () => {
      this.running = !document.hidden;
      if (this.running) {
        this.clock.getDelta();
        this.animate();
      } else cancelAnimationFrame(this.rafId);
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerdown', this._onPointerDown, { passive: true });
    document.addEventListener('pointerleave', this._onPointerLeave);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  onResize(force) {
    // Measure the canvas as actually laid out (100lvh): with the mobile address bar visible it is
    // taller than window.innerHeight, and anchoring must use its real on-screen centre.
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.round(rect.width) || window.innerWidth;
    const h = Math.round(rect.height) || window.innerHeight;
    this.canvasTop = rect.top || 0;
    if (!force && this.size && w === this.size.w && Math.abs(h - this.size.h) < 160) return;
    this.size = { w, h };
    this.updateViewportFlags();

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = this.isMobile ? 55 : 40;
    this.baseCamZ = this.isMobile ? 11 : aspect < 1.25 ? 11 : 9.4;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  /* ---------- adaptive quality ---------- */
  trackPerformance(dt) {
    if (this.perf.settled) return;
    this.perf.frames++;
    this.perf.time += dt;
    if (this.perf.frames < 90) return;
    const avg = this.perf.time / this.perf.frames;
    if (avg > 0.024) {
      // Running slow — drop resolution and particle count
      this.pixelRatio = Math.max(1, this.pixelRatio * 0.7);
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setSize(this.size.w, this.size.h, false);
      this.uniforms.uPixelRatio.value = this.pixelRatio;
      this.starUniforms.uPixelRatio.value = this.pixelRatio;
      this.particleCount = Math.floor(this.particleCount * 0.65);
      this.particleGeo.setDrawRange(0, this.particleCount);
      this.perf.frames = 0;
      this.perf.time = 0;
      if (this.pixelRatio <= 1) this.perf.settled = true;
    } else {
      this.perf.settled = true;
    }
  }

  /* ---------- loop ---------- */
  animate() {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    this.trackPerformance(dt);

    // Scroll-driven state (frame-rate independent damping)
    this.smoothScrollY = damp(this.smoothScrollY, this.scrollY, 8, dt);
    const velocity = dt > 0 ? Math.abs(this.scrollY - this.lastScrollY) / dt : 0;
    this.lastScrollY = this.scrollY;
    this.scatter = damp(this.scatter, Math.min(velocity / 5000, 0.45), velocity > 0 ? 6 : 2.5, dt);
    this.pulse = Math.max(0, this.pulse - dt * 0.9);
    this.focus.lerp(this.focusTarget, 1 - Math.exp(-5 * dt));

    // Pointer: desktop hover follows smoothly; touch decays after a tap
    this.pointer.x = damp(this.pointer.x, this.pointer.tx, 7, dt);
    this.pointer.y = damp(this.pointer.y, this.pointer.ty, 7, dt);
    const wantStrength = this.isTouch ? this.pulse : this.pointer.active ? 1 : 0;
    this.pointer.strength = damp(this.pointer.strength, wantStrength, 5, dt);

    // Mobile: the sculpture lives inside the nearest chapter stage and scrolls with the page.
    // Shapes switch while off-screen, so cards are never covered.
    let anchoredY = null;
    if (this.isMobile && this.anchors.length === SHAPES.length) {
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const center = sy + vh * 0.5;
      let nearest = 0;
      for (let i = 1; i < this.anchors.length; i++) {
        if (Math.abs(this.anchors[i].c - center) < Math.abs(this.anchors[nearest].c - center)) nearest = i;
      }
      this.targetMorph = nearest;
      // Glued to the open area of the stage, biased toward its top (close to the chapter label)
      const ap = this.anchors[nearest].c - sy;
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.baseCamZ;
      const pxToWorld = (2 * halfH) / this.size.h;
      const canvasCenter = (this.canvasTop || 0) + this.size.h * 0.5;
      anchoredY = (canvasCenter - ap) * pxToWorld;
      // Fit the shape inside the open area (82% of its height, 88% of screen width)
      const [ew, eh] = SHAPE_EXTENTS[nearest];
      const freeH = this.anchors[nearest].h * pxToWorld;
      const fit = Math.min((freeH * 0.78) / eh, (2 * halfH * this.camera.aspect * 0.88) / ew, 1.35);
      this.mobileFit = this.mobileFit ? damp(this.mobileFit, fit, 6, dt) : fit;
      // Sculpture while its stage is on screen; flow field once the stage scrolls away
      const lo = vh * 0.12;
      const hi = vh * 0.8;
      const outside = ap < lo ? lo - ap : ap > hi ? ap - hi : 0;
      const fieldTarget = THREE.MathUtils.smoothstep(outside, 0, vh * 0.32);
      this.field = damp(this.field, fieldTarget, 9, dt);
    }
    this.morph = damp(this.morph, this.targetMorph, this.reducedMotion ? 20 : anchoredY === null ? 3.6 : 2.4, dt);

    // Layout: glide between per-section positions
    const layout = this.isMobile ? LAYOUT_MOBILE : LAYOUT_DESKTOP;
    const i0 = Math.floor(this.morph);
    const i1 = Math.min(i0 + 1, layout.length - 1);
    const k = THREE.MathUtils.smootherstep(this.morph - i0, 0, 1);
    const a = layout[i0];
    const b = layout[i1];
    const x = THREE.MathUtils.lerp(a.x, b.x, k);
    const y = THREE.MathUtils.lerp(a.y, b.y, k);
    const field = anchoredY === null ? 0 : this.field;
    const sShape = anchoredY === null ? THREE.MathUtils.lerp(a.s, b.s, k) : this.mobileFit;
    const s = THREE.MathUtils.lerp(sShape, 1, field);
    const midFlight = Math.sin(Math.PI * (this.morph - i0));

    const gy = anchoredY === null ? y : THREE.MathUtils.lerp(anchoredY, 0, field);
    this.group.position.set(x, gy + (anchoredY === null ? Math.sin(t * 0.6) * 0.06 : 0), 0);
    this.group.scale.setScalar(s);
    this.group.rotation.x = damp(this.group.rotation.x, this.isTouch ? 0 : -this.pointer.y * 0.12, 3, dt);
    this.group.rotation.y = damp(this.group.rotation.y, this.isTouch ? 0 : this.pointer.x * 0.18, 3, dt);

    // Camera: gentle dolly-in through each transition + desktop parallax
    const cam = this.camera;
    const px = this.isTouch ? 0 : this.pointer.x * 0.35;
    const py = this.isTouch ? 0 : this.pointer.y * 0.25;
    cam.position.x = damp(cam.position.x, px, 3, dt);
    cam.position.y = damp(cam.position.y, py, 3, dt);
    cam.position.z = this.baseCamZ - (anchoredY === null ? midFlight * 0.9 : 0);
    cam.lookAt(0, 0, 0);

    // Pointer → local particle space (ray onto z=0 plane)
    if (this.pointer.strength > 0.01) {
      this.raycaster.setFromCamera({ x: this.pointer.x, y: this.pointer.y }, cam);
      if (this.raycaster.ray.intersectPlane(this.plane, this.tmpV)) {
        this.pointerLocal.copy(this.tmpV).sub(this.group.position).divideScalar(s);
      }
    }

    const u = this.uniforms;
    u.uTime.value = t;
    u.uMorph.value = this.morph;
    u.uScatter.value = this.reducedMotion ? 0 : this.scatter;
    u.uScale.value = s;
    u.uSpin.value = this.smoothScrollY * 0.00035;
    u.uPointer.value.copy(this.pointerLocal);
    u.uPointerStrength.value = this.reducedMotion ? 0 : this.pointer.strength;
    u.uPulse.value = this.reducedMotion ? 0 : this.pulse;
    // On phones the sculpture sits behind content after the hero — soften it for legibility
    u.uOpacity.value = 1;
    u.uField.value = this.reducedMotion ? Math.min(field, 0.6) : field;
    const fieldHalfH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    u.uFieldSize.value.set((fieldHalfH * cam.aspect) / s, (fieldHalfH * 1.1) / s);
    u.uFieldScroll.value = this.smoothScrollY * 0.0035;

    this.starUniforms.uTime.value = t;
    this.starUniforms.uScroll.value = this.smoothScrollY * 0.004;

    this.renderer.render(this.scene, cam);

    if (!this.firstFrame) {
      this.firstFrame = true;
      document.getElementById('loader-screen')?.classList.add('hidden');
    }
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerdown', this._onPointerDown);
    document.removeEventListener('pointerleave', this._onPointerLeave);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.particleGeo.dispose();
    this.renderer.dispose();
  }
}
