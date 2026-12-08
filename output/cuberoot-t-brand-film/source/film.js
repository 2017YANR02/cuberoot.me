// 魔方根 CubeRoot · T — a 15 s match-cut brand film.
// Eight scenes keep one red capital T locked to the same place on screen while
// material, setting and scale change around it; the T then becomes the brand mark.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { W, H, FPS, DURATION, CUTS, BLACK, LOGO } from './timeline.mjs';

// ───────────────────────── utilities ─────────────────────────
const TAU = Math.PI * 2;
const clamp01 = x => Math.min(1, Math.max(0, x));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const easeOutCubic = u => 1 - (1 - clamp01(u)) ** 3;
const easeInOutCubic = u => { u = clamp01(u); return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; };
const easeOutBack = u => { u = clamp01(u); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const easeInOutQuart = u => { u = clamp01(u); return u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2; };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Periodic value noise (periods ≤ 256, powers of two) for tileable textures.
function makeNoise(seed) {
  const r = rng(seed), p = new Float32Array(65536);
  for (let i = 0; i < p.length; i++) p[i] = r();
  const noise = (x, y, P) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = ((xi % P) + P) % P, b = ((yi % P) + P) % P, a1 = (a + 1) % P, b1 = (b + 1) % P;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const g = (i, j) => p[(i & 255) * 256 + (j & 255)];
    return lerp(lerp(g(a, b), g(a1, b), u), lerp(g(a, b1), g(a1, b1), u), v);
  };
  const fbm = (x, y, P, oct = 5, gain = 0.5) => {
    let s = 0, amp = 0.5, norm = 0;
    for (let o = 0; o < oct; o++) { s += amp * noise(x, y, P); norm += amp; x *= 2; y *= 2; P *= 2; amp *= gain; }
    return s / norm;
  };
  return { noise, fbm };
}
function canvasTexture(size, fn, { color = true, repeat = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, a = 255] = fn(x / size, y / size, x, y);
    const i = (y * size + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  return tex;
}
function drawTexture(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

// ───────────────────────── the T ─────────────────────────
// Same proportions as the red tiles of the CubeRoot mark: 3 tiles + 2 gaps wide,
// bar and stem one tile thick (88.71 / 300 ≈ 0.296 of the width).
const TW = 3.38, TB = 1, HALF = TW / 2, BARY = HALF - TB;
function tPoints(r = 0) {
  return [[-HALF + r, HALF - r], [HALF - r, HALF - r], [HALF - r, BARY + r], [TB / 2 - r, BARY + r],
    [TB / 2 - r, -HALF + r], [-TB / 2 + r, -HALF + r], [-TB / 2 + r, BARY + r], [-HALF + r, BARY + r]];
}
function tPath(r = 0, P = THREE.Shape) {
  const s = new P(); tPoints(r).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s;
}
function tGeometry(depth, bevel = 0.04, segs = 4) {
  const g = new THREE.ExtrudeGeometry(tPath(bevel), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs, curveSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function insideT(x, y) { return Math.abs(x) <= HALF && Math.abs(y) <= HALF && (y >= BARY || Math.abs(x) <= TB / 2); }
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function dirLight(scene, color, intensity, from, target, shadow) {
  const l = new THREE.DirectionalLight(color, intensity);
  l.position.copy(from); l.target.position.copy(target);
  scene.add(l, l.target);
  if (shadow) {
    l.castShadow = true;
    l.shadow.mapSize.set(shadow.map || 4096, shadow.map || 4096);
    const c = l.shadow.camera; c.left = -shadow.size; c.right = shadow.size; c.top = shadow.size; c.bottom = -shadow.size;
    c.near = shadow.near || 0.5; c.far = shadow.far || 200;
    l.shadow.bias = shadow.bias ?? -0.0004; l.shadow.normalBias = shadow.normalBias ?? 0.02; l.shadow.radius = shadow.radius ?? 4;
  }
  return l;
}

// ───────────────────────── renderer & post ─────────────────────────
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
// Product-photography environment: near-black room, one tall strip that sweeps, a soft overhead box.
const studioEnv = (() => {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.045, 0.042), side: THREE.BackSide })));
  const strip = (w, h, c, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c * 0.97), side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(0, 0, 0); env.add(m); };
  strip(5, 16, 0.95, new THREE.Vector3(0, 0, 9));
  strip(1.0, 14, 2.2, new THREE.Vector3(-8, 1, -5));
  strip(8, 8, 1.4, new THREE.Vector3(0, 10, 0));
  return pmrem.fromScene(env, 0.02).texture;
})();

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uSeed: { value: 0 }, uVig: { value: 0.3 }, uGrain: { value: 0.04 }, uCA: { value: 0.002 },
    uSat: { value: 1 }, uFade: { value: 0 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uSeed, uVig, uGrain, uCA, uSat, uFade; uniform vec3 uLift, uGain; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      vec2 d = vUv - 0.5; float ca = uCA * dot(d, d) * 4.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv - d * ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + d * ca).b);
      c = c * uGain + uLift * (1.0 - c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
      c *= mix(1.0, smoothstep(0.86, 0.18, length(d * vec2(1.0, 0.8))), uVig);
      vec2 px = vUv * vec2(1920.0, 1080.0);
      float n = hash(px + uSeed * 17.13) + hash(px * 1.37 + uSeed * 3.71) - 1.0;
      c += n * uGrain * (0.35 + 0.65 * (1.0 - abs(l * 2.0 - 1.0)));
      gl_FragColor = vec4(clamp(c * (1.0 - uFade), 0.0, 1.0), 1.0);
    }`,
};
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.5, 0.85);
const grade = new ShaderPass(GradeShader);
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(grade);

// ───────────────────────── global match-cut camera ─────────────────────────
// T height as a fraction of frame height: one continuous, slowly tightening push
// across every cut, then a fast flight into the light in the final shot.
const PORTAL = CUTS[CUTS.length - 1].t;
function tScale(t) {
  if (t < PORTAL) return 0.34 + 0.10 * (t / PORTAL) ** 1.25;
  return 0.44 * Math.exp(2.0 * (t - PORTAL) ** 2);
}
const yawAt = t => 0.055 * Math.sin(TAU * t / 11 + 0.4) * (1 - smooth(6.9, 7.7, t));
const pitchAt = t => 0.016 * Math.sin(TAU * t / 7.3 + 1.1);
function placeCamera(cam, center, Th, t, pitchBase = 0, orbit = [0, 0], pitchScale = 1) {
  const s = tScale(t), d = Th / (2 * s * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
  const yaw = yawAt(t) + orbit[0], pitch = (typeof pitchBase === 'function' ? pitchBase(d) : pitchBase) + pitchAt(t) * pitchScale + orbit[1];
  cam.position.set(center.x + d * Math.sin(yaw) * Math.cos(pitch), center.y + d * Math.sin(pitch), center.z + d * Math.cos(yaw) * Math.cos(pitch));
  cam.lookAt(center);
  return d;
}

// ───────────────────────── shared textures ─────────────────────────
const N1 = makeNoise(11), N2 = makeNoise(29), N3 = makeNoise(53);
const bokehTex = drawTexture(256, 256, (g, w) => {
  const r = w / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,0.45)'); grd.addColorStop(0.78, 'rgba(255,255,255,0.6)');
  grd.addColorStop(0.9, 'rgba(255,255,255,0.85)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fill();
});
const dotTex = drawTexture(64, 64, (g, w) => {
  const r = w / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, w);
});
function particles(count, seed, spawn, { size, color, opacity, tex = dotTex }) {
  const r = rng(seed), base = new Float32Array(count * 3), phase = new Float32Array(count);
  for (let i = 0; i < count; i++) { const p = spawn(r); base.set(p, i * 3); phase[i] = r() * TAU; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
  const mat = new THREE.PointsMaterial({ size, map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const pts = new THREE.Points(geo, mat);
  pts.userData.drift = (t, fn) => {
    const pos = geo.attributes.position.array;
    for (let i = 0; i < count; i++) { const o = fn(t, phase[i], i); pos[i * 3] = base[i * 3] + o[0]; pos[i * 3 + 1] = base[i * 3 + 1] + o[1]; pos[i * 3 + 2] = base[i * 3 + 2] + o[2]; }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// ───────────────────────── scenes ─────────────────────────
const scenes = {};

// 1 · Macro: the red T as five stickers on a cube face, revealed by a gliding key light.
scenes.cube = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0806');
  scene.environment = roomEnv; scene.environmentIntensity = 0.28;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
  const body = new THREE.MeshPhysicalMaterial({ color: '#0c0c0d', roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  const box = new RoundedBoxGeometry(0.97, 0.97, 0.97, 5, 0.1);
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const m = new THREE.Mesh(box, body); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  const plastic = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.18 });
  const red = plastic('#ff1410'), ivory = plastic('#cfc8bb');
  const sticker = new THREE.ExtrudeGeometry(roundRectShape(0.84, 0.84, 0.11), { depth: 0.008, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 10 });
  const isT = (x, y) => y === 1 || x === 0;
  const blue = plastic('#1481ef');
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const m = new THREE.Mesh(sticker, isT(a, b) ? red : ivory); m.position.set(a, b, 1.486); m.castShadow = m.receiveShadow = true; scene.add(m);
    for (const [pos, rot] of [[[1.486, b, -a], [0, Math.PI / 2, 0]], [[-1.486, b, a], [0, -Math.PI / 2, 0]], [[a, 1.486, -b], [-Math.PI / 2, 0, 0]]]) {
      const f = new THREE.Mesh(sticker, blue); f.position.set(...pos); f.rotation.set(...rot); f.castShadow = f.receiveShadow = true; scene.add(f);
    }
  }
  const key = dirLight(scene, '#ffe3c6', 0, new THREE.Vector3(-6, 5, 9), new THREE.Vector3(0, 0, 1.4), { size: 3, near: 1, far: 40 });
  dirLight(scene, '#9db7ff', 2.4, new THREE.Vector3(6, 4, -5), new THREE.Vector3(0, 0, 0));
  dirLight(scene, '#ffcfa0', 1.6, new THREE.Vector3(-6, 5, -4), new THREE.Vector3(0, 0, 0));
  const fill = new THREE.HemisphereLight('#ffe9d6', '#1a120c', 0.0); scene.add(fill);
  // Out-of-focus warm city lights far behind, and dust motes catching the light.
  const r = rng(7), bokeh = [];
  for (let i = 0; i < 30; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bokehTex, color: ['#ffb46e', '#ff7a52', '#ffd9a6', '#ff4a3a'][i % 4], transparent: true, opacity: 0.04 + r() * 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const sz = 0.8 + r() * 2.6; s.scale.set(sz, sz, 1);
    const side = r() < 0.5 ? -1 : 1; s.userData.base = new THREE.Vector3(side * (5 + r() * 14), (r() - 0.5) * 18, -18 - r() * 10); s.userData.k = 0.4 + r();
    bokeh.push(s); scene.add(s);
  }
  const dust = particles(160, 9, rr => [(rr() - 0.5) * 9, (rr() - 0.5) * 5, 2 + rr() * 9], { size: 0.035, color: '#fff1dc', opacity: 0.55 });
  scene.add(dust);
  return {
    scene, cam, Th: 2.84, center: new THREE.Vector3(0, 0, 1.49), exposure: 0.95,
    orbit: tl => { const k = 1 - easeInOutCubic(tl / (CUTS[1].t - 0.12)); return [0.42 * k, 0.3 * k]; },
    post: { bloom: [0.2, 0.5, 0.92], vig: 0.42, grain: 0.05, ca: 0.0025, sat: 1.04, lift: [0.012, 0.008, 0.006], gain: [1.02, 1.0, 0.97] },
    update(tl) {
      const u = easeOutCubic(tl / 0.9);
      key.intensity = 2.1 * u; fill.intensity = 0.2 * u;
      key.position.set(lerp(-11, -5, u), lerp(2, 6, u), 8);
      scene.environmentIntensity = 0.28 * u;
      bokeh.forEach(s => { s.position.copy(s.userData.base); s.position.x += tl * 0.5 * s.userData.k; s.material.opacity = s.material.opacity; });
      dust.userData.drift(tl, (t, p) => [0.12 * Math.sin(t * 0.7 + p), 0.1 * t + 0.05 * Math.sin(t * 1.3 + p * 2), 0]);
      return { fade: 1 - smooth(0, 0.42, tl) };
    },
  };
})();

// 2 · Landscape: a 30-metre stone T in the dunes at first light, a lone walker for scale.
scenes.monolith = (() => {
  const scene = new THREE.Scene();
  const hor = new THREE.Color('#f2c7a6'), mid = new THREE.Color('#e7d3c6'), top = new THREE.Color('#9fb9d3');
  scene.fog = new THREE.Fog(hor, 250, 4200);
  const cam = new THREE.PerspectiveCamera(12, W / H, 1, 9000);
  const sunDir = new THREE.Vector3(-0.86, 0.09, 0.5).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { hor: { value: hor }, mid: { value: mid }, top: { value: top }, sunDir: { value: sunDir }, sunCol: { value: new THREE.Color('#ffd2a0') } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 hor, mid, top, sunDir, sunCol; varying vec3 vDir;
      void main(){ float h = vDir.y; vec3 c = mix(hor, mid, smoothstep(-0.01, 0.06, h)); c = mix(c, top, smoothstep(0.05, 0.32, h));
      float sd = max(dot(normalize(vDir), sunDir), 0.0); c += sunCol * (pow(sd, 5.0) * 0.28 + pow(sd, 60.0) * 0.6);
      gl_FragColor = vec4(c, 1.0); }`,
  }));
  scene.add(sky);
  const ripples = canvasTexture(1024, (u, v) => {
    const w = Math.sin((v * 46 + N1.fbm(u * 8, v * 8, 8, 4) * 6) * TAU) * 0.5 + 0.5;
    const g = 120 + w * 90 + (N2.fbm(u * 64, v * 64, 64, 2) - 0.5) * 60; return [g, g, g];
  }, { color: false, repeat: 1 });
  ripples.repeat.set(220, 220);
  const ground = new THREE.PlaneGeometry(9000, 9000, 420, 420); ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), behind = smooth(120, 900, -z), side = smooth(160, 700, Math.abs(x));
    let h = 14 * Math.sin(0.0031 * x + 0.0017 * z) * Math.sin(0.0023 * z - 0.0011 * x + 1.3) + 7 * Math.sin(0.006 * x - 0.004 * z + 2.1);
    h = Math.max(h, -4) * Math.max(behind, side * 0.5);
    h += 0.5 * Math.sin(0.03 * x + 0.02 * z) * smooth(40, 120, Math.hypot(x, z));
    pos.setY(i, h);
  }
  ground.computeVertexNormals();
  const sand = new THREE.Mesh(ground, new THREE.MeshStandardMaterial({ color: '#e0bb93', roughness: 0.96, bumpMap: ripples, bumpScale: 0.6 }));
  sand.receiveShadow = true; scene.add(sand);
  const T = new THREE.Mesh(tGeometry(1.2, 0.02, 2), new THREE.MeshStandardMaterial({ color: '#d4231b', roughness: 0.78 }));
  T.scale.setScalar(30 / TW); T.position.set(0, 15, 0); T.castShadow = T.receiveShadow = true; scene.add(T);
  const walker = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#2a201b', roughness: 0.9 });
  const bodyM = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 4, 12), dark); bodyM.position.y = 0.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), dark); head.position.y = 1.62;
  walker.add(bodyM, head); walker.traverse(o => { o.castShadow = true; }); walker.position.set(9.5, 0, 6); scene.add(walker);
  const sun = dirLight(scene, '#ffd6ae', 3.4, new THREE.Vector3().copy(sunDir).multiplyScalar(1200).add(new THREE.Vector3(0, 15, 0)), new THREE.Vector3(0, 10, 0), { size: 700, near: 10, far: 2400, bias: -0.0008, normalBias: 0.3, radius: 2 });
  scene.add(new THREE.HemisphereLight('#bcd0e4', '#d9b08a', 0.9));
  return {
    scene, cam, Th: 30, center: new THREE.Vector3(0, 15, 0), exposure: 1.0,
    pitchBase: d => -Math.atan((15 - 2.2) / d), pitchScale: 0.05,
    post: { bloom: [0.25, 0.6, 0.9], vig: 0.3, grain: 0.045, ca: 0.0015, sat: 0.98, lift: [0.02, 0.016, 0.02], gain: [1.0, 0.99, 0.98] },
    update(tl) { sky.position.copy(cam.position); walker.position.x = 9.5 + tl * 0.35; return {}; },
  };
})();

// 3 · Studio: candy-red anodised metal, studio reflections sliding across its faces.
scenes.metal = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050505');
  scene.environment = studioEnv; scene.environmentIntensity = 1.0;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
  const metal = new THREE.MeshPhysicalMaterial({ color: '#ff0c06', metalness: 1, roughness: 0.22, clearcoat: 0.12, clearcoatRoughness: 0.05 });
  const geo = tGeometry(0.9, 0.07, 6);
  const T = new THREE.Mesh(geo, metal); T.position.set(0, HALF + 0.02, 0); scene.add(T);
  const mirrorMat = metal.clone(); mirrorMat.side = THREE.BackSide; mirrorMat.color.set('#5a0503'); mirrorMat.clearcoat = 0;
  const mirror = new THREE.Mesh(geo, mirrorMat); mirror.scale.y = -1; mirror.position.set(0, -HALF - 0.02, 0); scene.add(mirror);
  const floorTex = drawTexture(512, 512, (g, w) => { const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); grd.addColorStop(0, 'rgba(6,6,6,0.86)'); grd.addColorStop(1, 'rgba(5,5,5,1)'); g.fillStyle = grd; g.fillRect(0, 0, w, w); });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ map: floorTex, transparent: true }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.MeshBasicMaterial({ map: drawTexture(512, 512, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w * 0.62, 0, w / 2, w * 0.62, w * 0.55); grd.addColorStop(0, '#4a3f3a'); grd.addColorStop(1, '#060505'); g.fillStyle = grd; g.fillRect(0, 0, w, w);
  }) }));
  backdrop.position.set(0, 3, -10); scene.add(backdrop);
  dirLight(scene, '#ffffff', 1.5, new THREE.Vector3(-4, 9, 6), new THREE.Vector3(0, 1.7, 0));
  return {
    scene, cam, Th: TW, center: new THREE.Vector3(0, HALF + 0.02, 0), exposure: 1.0, pitchBase: 0.06,
    post: { bloom: [0.35, 0.4, 0.88], vig: 0.45, grain: 0.04, ca: 0.0025, sat: 1.04, lift: [0.0, 0.0, 0.004], gain: [1.0, 1.0, 1.0] },
    update(tl) { scene.environmentRotation.set(0.05, -0.75 + (tl / 1.25) * 1.3, 0); return {}; },
  };
})();

// 4 · Night: a neon T stutters on against a raw wall.
scenes.neon = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#030303');
  const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 100);
  const conc = canvasTexture(1024, (u, v) => { const n = N1.fbm(u * 8, v * 8, 8, 6), s = N2.fbm(u * 64, v * 64, 64, 3); const g = 70 + n * 110 + (s - 0.5) * 50 - (N3.noise(u * 32, v * 32, 32) > 0.82 ? 30 : 0); return [g, g * 0.98, g * 0.96]; });
  conc.repeat.set(3, 2);
  const bump = canvasTexture(1024, (u, v) => { const g = N2.fbm(u * 64, v * 64, 64, 4) * 255; return [g, g, g]; }, { color: false }); bump.repeat.set(3, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), new THREE.MeshStandardMaterial({ color: '#6b6560', map: conc, roughness: 0.92, bumpMap: bump, bumpScale: 1.2 }));
  wall.receiveShadow = true; scene.add(wall);
  // Tube path: the T outline inset 0.16, every corner bent with a small radius.
  const pts = tPoints(0.16).map(([x, y]) => new THREE.Vector3(x, y, 0)), rc = 0.13, path = new THREE.CurvePath();
  const n = pts.length, cornerA = [], cornerB = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    cornerA[i] = p.clone().add(a.clone().sub(p).setLength(rc)); cornerB[i] = p.clone().add(b.clone().sub(p).setLength(rc));
  }
  for (let i = 0; i < n; i++) { path.add(new THREE.QuadraticBezierCurve3(cornerA[i], pts[i], cornerB[i])); path.add(new THREE.LineCurve3(cornerB[i], cornerA[(i + 1) % n])); }
  const neonMat = new THREE.MeshStandardMaterial({ color: '#1a0000', emissive: '#ff1d12', emissiveIntensity: 6, roughness: 0.3 });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 900, 0.052, 14, true), neonMat); tube.position.z = 0.26; scene.add(tube);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, roughness: 0.1 });
  const sleeve = new THREE.Mesh(new THREE.TubeGeometry(path, 900, 0.07, 14, true), glassMat); sleeve.position.z = 0.26; scene.add(sleeve);
  const clipMat = new THREE.MeshStandardMaterial({ color: '#777', roughness: 0.4, metalness: 0.8 });
  for (const [x, y] of [[-1.3, 1.53], [1.3, 1.53], [-1.3, 0.85], [1.3, 0.85], [0, -1.2], [-0.34, -0.2], [0.34, -0.2]]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 10), clipMat); c.rotation.x = Math.PI / 2; c.position.set(x, y, 0.13); scene.add(c);
  }
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 8, 8), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.6 }));
  cable.position.set(0.12, -5.5, 0.04); scene.add(cable);
  const glows = [[-1.2, 1.2], [0, 1.2], [1.2, 1.2], [0, 0.1], [0, -1.15]].map(([x, y]) => { const l = new THREE.PointLight('#ff2716', 0, 0, 2); l.position.set(x, y, 0.75); scene.add(l); return l; });
  const amb = new THREE.HemisphereLight('#2a3446', '#100808', 0.4); scene.add(amb);
  const haze = particles(220, 13, r => [(r() - 0.5) * 9, (r() - 0.5) * 6, 0.4 + r() * 4], { size: 0.03, color: '#ff8a6a', opacity: 0.35 });
  scene.add(haze);
  const flick = tl => { const f = Math.floor(tl * FPS); const seq = [0.7, 0.04, 0.0, 1.0, 0.25, 1.1, 0.85]; return f < seq.length ? seq[f] : 1 + 0.025 * Math.sin(tl * 2 * TAU * 7); };
  return {
    scene, cam, Th: TW - 0.2, center: new THREE.Vector3(0, 0, 0.26), exposure: 1.0,
    post: { bloom: [0.95, 0.45, 0.6], vig: 0.5, grain: 0.055, ca: 0.0035, sat: 1.05, lift: [0.01, 0.0, 0.01], gain: [1.0, 0.98, 1.0] },
    update(tl) {
      const k = flick(tl);
      neonMat.emissiveIntensity = 6.5 * k; glows.forEach(l => { l.intensity = 2.6 * k; }); amb.intensity = 0.3 + 0.06 * k;
      haze.material.opacity = 0.32 * Math.min(1, k);
      haze.userData.drift(tl, (t, p) => [0.05 * Math.sin(t + p), 0.08 * t, 0]);
      return {};
    },
  };
})();

// 5 · Micro: seven thousand tiny cubes hold the shape of the T, rim-lit in brand blue.
scenes.swarm = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#03050b'); scene.fog = new THREE.FogExp2('#03050b', 0.03);
  scene.environment = roomEnv; scene.environmentIntensity = 0.35;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 200);
  const r = rng(31), COUNT = 7000, STRAY = 1600;
  const mat = new THREE.MeshStandardMaterial({ color: '#ff1a12', roughness: 0.32, metalness: 0.15 });
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT + STRAY); scene.add(mesh);
  const data = [];
  for (let i = 0; i < COUNT; i++) {
    let x, y; do { x = (r() - 0.5) * TW; y = (r() - 0.5) * TW; } while (!insideT(x, y));
    data.push({ p: new THREE.Vector3(x, y, (r() - 0.5) * 0.7), s: 0.045 + r() * 0.03, ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), a0: r() * TAU, w: (r() - 0.5) * 2, ph: r() * TAU });
  }
  for (let i = 0; i < STRAY; i++) {
    let x, y, z; do { x = (r() - 0.5) * 22; y = (r() - 0.5) * 13; z = -12 + r() * 16; } while (insideT(x, y) && Math.abs(z) < 1);
    data.push({ p: new THREE.Vector3(x, y, z), s: 0.02 + r() * 0.04, ax: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), a0: r() * TAU, w: (r() - 0.5) * 3, ph: r() * TAU, stray: true });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3();
  dirLight(scene, '#fff4ea', 2.6, new THREE.Vector3(4, 6, 8), new THREE.Vector3());
  dirLight(scene, '#2f86ff', 5.5, new THREE.Vector3(-6, 2, -5), new THREE.Vector3());
  dirLight(scene, '#2f86ff', 2.5, new THREE.Vector3(7, -3, -4), new THREE.Vector3());
  return {
    scene, cam, Th: TW, center: new THREE.Vector3(0, 0, 0), exposure: 1.05,
    post: { bloom: [0.4, 0.45, 0.78], vig: 0.45, grain: 0.05, ca: 0.003, sat: 1.06, lift: [0.0, 0.004, 0.012], gain: [1.0, 1.0, 1.02] },
    update(tl, t) {
      data.forEach((d, i) => {
        const amp = d.stray ? 0.25 : 0.03;
        pp.set(d.p.x + amp * Math.sin(t * 1.1 + d.ph), d.p.y + amp * Math.sin(t * 0.9 + d.ph * 1.7) + (d.stray ? t * 0.05 : 0), d.p.z + amp * Math.cos(t * 1.3 + d.ph));
        q.setFromAxisAngle(d.ax, d.a0 + d.w * t); sc.setScalar(d.s);
        mesh.setMatrixAt(i, m4.compose(pp, q, sc));
      });
      mesh.instanceMatrix.needsUpdate = true;
      return {};
    },
  };
})();

// 6 · Craft: letterpress — the T pressed into thick cotton paper under raking light.
scenes.paper = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#d9d0bf');
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
  const fibre = canvasTexture(1024, (u, v) => {
    const n = N1.fbm(u * 16, v * 16, 16, 5), f = N2.fbm(u * 128, v * 32, 128, 3), s = N3.noise(u * 256, v * 256, 256);
    const g = 246 + (n - 0.5) * 12 + (f - 0.5) * 12 + (s > 0.93 ? -10 : 0); return [g, g * 0.985, g * 0.955];
  });
  const fibreBump = canvasTexture(1024, (u, v) => { const g = (N2.fbm(u * 128, v * 32, 128, 3) * 0.6 + N1.fbm(u * 32, v * 32, 32, 4) * 0.4) * 255; return [g, g, g]; }, { color: false });
  fibre.repeat.set(0.22, 0.22); fibreBump.repeat.set(0.22, 0.22);
  const sheet = new THREE.Shape(); sheet.moveTo(-24, -14); sheet.lineTo(24, -14); sheet.lineTo(24, 14); sheet.lineTo(-24, 14); sheet.closePath();
  sheet.holes.push(tPath(0, THREE.Path));
  const depth = 0.07, bev = 0.035;
  const paperGeo = new THREE.ExtrudeGeometry(sheet, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 1 });
  paperGeo.translate(0, 0, -(depth + bev));
  const paperMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: fibre, roughness: 0.92, bumpMap: fibreBump, bumpScale: 1.4 });
  const paper = new THREE.Mesh(paperGeo, paperMat); paper.castShadow = paper.receiveShadow = true; scene.add(paper);
  const ink = canvasTexture(1024, (u, v) => {
    const n = N3.fbm(u * 24, v * 24, 32, 5), f = N2.fbm(u * 128, v * 32, 128, 3); const k = n * 0.7 + f * 0.3;
    const pale = smooth(0.62, 0.8, k) * 0.25; return [lerp(212, 236, pale), lerp(28, 120, pale), lerp(24, 100, pale)];
  });
  ink.repeat.set(0.22, 0.22);
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(tPath(-0.05)), new THREE.MeshStandardMaterial({ color: '#ffffff', map: ink, roughness: 0.62, bumpMap: fibreBump, bumpScale: 0.8 }));
  floor.position.z = -depth - 0.012; floor.receiveShadow = true; scene.add(floor);
  const key = dirLight(scene, '#fff0dc', 3.8, new THREE.Vector3(-14, 7, 5), new THREE.Vector3(0, 0, 0), { size: 3.2, near: 1, far: 40, map: 4096, bias: -0.0002, normalBias: 0.004, radius: 3 });
  scene.add(new THREE.HemisphereLight('#fff8ee', '#c8bba6', 1.25));
  return {
    scene, cam, Th: TW, center: new THREE.Vector3(0, 0, -0.04), exposure: 1.4,
    post: { bloom: [0.15, 0.4, 0.95], vig: 0.38, grain: 0.05, ca: 0.0015, sat: 1.0, lift: [0.015, 0.01, 0.0], gain: [1.02, 1.0, 0.96] },
    update(tl) { key.position.set(-14 + tl * 2.5, 7 - tl * 1.2, 5); return {}; },
  };
})();

// 7 · Gallery: a lacquered T on a travertine plinth, window light falling across the wall.
scenes.lacquer = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#b8b1a7');
  scene.environment = roomEnv; scene.environmentIntensity = 0.22;
  const cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
  const trav = canvasTexture(1024, (u, v) => {
    const band = N1.fbm(u * 2, v * 24 + N2.fbm(u * 4, v * 4, 4, 3) * 3, 32, 5), pit = N3.noise(u * 96, v * 192, 256) > 0.86 ? -26 : 0;
    const g = 178 + (band - 0.5) * 46 + pit; return [g, g * 0.93, g * 0.82];
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.6, 2.6), new THREE.MeshStandardMaterial({ map: trav, roughness: 0.7, bumpMap: trav, bumpScale: 0.6 }));
  plinth.position.set(0, -1.8, 0); plinth.castShadow = plinth.receiveShadow = true; scene.add(plinth);
  const plaster = canvasTexture(512, (u, v) => { const g = 200 + (N2.fbm(u * 8, v * 8, 8, 5) - 0.5) * 18; return [g, g * 0.97, g * 0.93]; });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: '#c9c2b8', map: plaster, roughness: 0.95 }));
  wall.position.set(0, 3, -4.5); wall.receiveShadow = true; scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#8e867b', roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.6; floor.receiveShadow = true; scene.add(floor);
  const lacquer = new THREE.MeshPhysicalMaterial({ color: '#d8100c', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.8 });
  const T = new THREE.Mesh(tGeometry(0.8, 0.05, 5), lacquer); T.position.set(0, HALF, 0); T.castShadow = T.receiveShadow = true; scene.add(T);
  dirLight(scene, '#fff1df', 1.7, new THREE.Vector3(-9, 7, 6), new THREE.Vector3(0, 0.5, 0), { size: 8, near: 1, far: 40, bias: -0.0003, normalBias: 0.02, radius: 6 });
  const gobo = drawTexture(512, 512, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.filter = 'blur(6px)'; g.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(w * (0.14 + i * 0.25), w * (0.18 + j * 0.34), w * 0.21, w * 0.3); });
  const spot = new THREE.SpotLight('#ffe8cc', 420, 0, 0.42, 0.25, 2); spot.position.set(-10, 6, 7); spot.target.position.set(3.5, 2.2, -4.5);
  spot.map = gobo; spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0003; scene.add(spot, spot.target);
  scene.add(new THREE.HemisphereLight('#f4ece2', '#6e665c', 0.6));
  return {
    scene, cam, Th: TW, center: new THREE.Vector3(0, HALF, 0), exposure: 1.0, pitchBase: 0.03,
    post: { bloom: [0.2, 0.4, 0.9], vig: 0.35, grain: 0.045, ca: 0.0015, sat: 1.0, lift: [0.01, 0.008, 0.004], gain: [1.01, 1.0, 0.98] },
    update(tl) { spot.target.position.x = 3.5 + tl * 0.6; return {}; },
  };
})();

// 8 · Architecture: red light pours through a T cut in board-formed concrete; we fly into it.
scenes.portal = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#040303'); scene.fog = new THREE.FogExp2('#050303', 0.018);
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.05, 200);
  const board = canvasTexture(1024, (u, v, x, y) => {
    const planks = 8, pv = v * planks, k = Math.floor(pv), fv = pv - k, seam = fv < 0.012 || fv > 0.988 ? -40 : 0;
    const tone = (N3.noise(k * 7.3, 3.1, 256) - 0.5) * 26, grain = (N1.fbm(u * 6, v * 64, 8, 4) - 0.5) * 34, fine = (N2.fbm(u * 96, v * 96, 128, 2) - 0.5) * 30;
    const hx = (u * 4) % 1, hy = fv; const hole = Math.hypot((hx - 0.5) * 4, (hy - 0.5) * 2.2) < 0.08 ? -60 : 0;
    const g = 128 + tone + grain + fine + seam + hole; return [g, g * 0.985, g * 0.97];
  });
  board.repeat.set(0.25, 0.25);
  const outline = new THREE.Shape(); outline.moveTo(-40, -25); outline.lineTo(40, -25); outline.lineTo(40, 25); outline.lineTo(-40, 25); outline.closePath();
  outline.holes.push(tPath(0, THREE.Path));
  const wallGeo = new THREE.ExtrudeGeometry(outline, { depth: 1.6, bevelEnabled: false, curveSegments: 1 }); wallGeo.translate(0, 0, -0.8);
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ color: '#8c8884', map: board, roughness: 0.93, bumpMap: board, bumpScale: 1.0 }));
  wall.receiveShadow = true; scene.add(wall);
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.12, 0.07), fog: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), glowMat); glow.position.z = -7; scene.add(glow);
  const inner = [new THREE.PointLight('#ff2a14', 40, 0, 2), new THREE.PointLight('#ff3a1e', 18, 0, 2)];
  inner[0].position.set(0, 0.4, -1.9); inner[1].position.set(0, -0.8, -1.2); scene.add(...inner);
  const spill = new THREE.PointLight('#ff2a18', 3, 0, 2); spill.position.set(0, 0.2, 3.2);
  dirLight(scene, '#9aa6c0', 0.9, new THREE.Vector3(-6, 8, 10), new THREE.Vector3()); scene.add(spill);
  scene.add(new THREE.HemisphereLight('#2a3040', '#0a0606', 0.35));
  // Volumetric light shaft: an additive T-prism fading toward the camera.
  const shaftGeo = new THREE.ExtrudeGeometry(tPath(0.01), { depth: 12, bevelEnabled: false, curveSegments: 1 }); shaftGeo.translate(0, 0, 0.8);
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uI: { value: 1 } },
    vertexShader: 'varying float vZ; void main(){ vZ = (position.z - 0.8) / 12.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uI; varying float vZ; void main(){ float a = pow(clamp(1.0 - vZ, 0.0, 1.0), 2.6) * 0.035 * uI; gl_FragColor = vec4(vec3(1.0, 0.16, 0.09) * a * 3.0, 1.0); }',
  });
  scene.add(new THREE.Mesh(shaftGeo, shaftMat));
  const motes = particles(1400, 41, r => { let x, y; do { x = (r() - 0.5) * TW; y = (r() - 0.5) * TW; } while (!insideT(x, y)); return [x * (1 + r() * 0.2), y, 1.6 + r() * 9]; }, { size: 0.025, color: '#ffb08a', opacity: 0.8 });
  scene.add(motes);
  let blow = 0;
  return {
    scene, cam, Th: TW, center: new THREE.Vector3(0, 0, 0), exposure: 1.0,
    post: { bloom: [0.55, 0.5, 0.75], vig: 0.5, grain: 0.055, ca: 0.004, sat: 1.05, lift: [0.008, 0.0, 0.0], gain: [1.0, 0.98, 0.98] },
    update(tl) {
      const end = BLACK - PORTAL; blow = smooth(end - 0.4, end, tl);
      const rise = smooth(0, end, tl); glowMat.color.setRGB(2.6 + 5 * rise + 30 * blow, 0.12 + 0.35 * rise + 4 * blow, 0.07 + 0.2 * rise + 3 * blow);
      shaftMat.uniforms.uI.value = 1 + 2.5 * blow; inner[0].intensity = 40 + 120 * blow;
      motes.userData.drift(tl, (t, p) => [0.03 * Math.sin(t * 1.2 + p), 0.05 * t + 0.02 * Math.sin(t + p), 0]);
      this.exposure = 1 + 1.6 * blow;
      return { bloomBoost: 1 + 1.4 * blow };
    },
  };
})();

// Compile every scene up front so no frame stalls mid-render.
for (const id in scenes) { const s = scenes[id]; placeCamera(s.cam, s.center, s.Th, 0, s.pitchBase); renderer.compile(s.scene, s.cam); }

// ───────────────────────── end card (SVG) ─────────────────────────
const SVGNS = 'http://www.w3.org/2000/svg';
const card = document.getElementById('card');
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const IVORY = '#f3f0e8', RED = '#ff1212', BLUE = '#1481ef';
const TX = [406.87, 512.24, 618.07], TY = [82.7, 188.3, 294.67], TS = 88.71;
const TBOX = { x0: TX[0], x1: TX[2] + TS, y0: TY[0], y1: TY[2] + TS };
const TC = { x: (TBOX.x0 + TBOX.x1) / 2, y: (TBOX.y0 + TBOX.y1) / 2 };
const LOCK = { w: 870.81, y0: 4.82, h: 681.09 };
const KF = 560 / LOCK.h, URL_GAP = 62, BLOCK_H = 560 + URL_GAP + 26;
const OF = { x: W / 2 - KF * LOCK.w / 2, y: (H - BLOCK_H) / 2 - KF * LOCK.y0 };
const CF = { x: OF.x + KF * TC.x, y: OF.y + KF * TC.y };
const K0 = (H * 0.40) / (TBOX.y1 - TBOX.y0);
const parts = {};
async function buildCard() {
  const src = await (await fetch('/core/packages/client/public/icons/CubeRoot-lockup.svg')).text();
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml');
  const inner = doc.querySelector('svg > g > g');
  const defs = el('defs', {}, card);
  el('rect', { width: W, height: H, fill: IVORY }, card);
  const lock = parts.lock = el('g', {}, card);
  // Radical sign, revealed by a left-to-right sweep that follows its stroke.
  const radClip = el('clipPath', { id: 'radClip', clipPathUnits: 'userSpaceOnUse' }, defs);
  parts.radRect = el('rect', { x: 60, y: 0, width: 0, height: 420 }, radClip);
  const rad = el('g', { 'clip-path': 'url(#radClip)' }, lock);
  rad.appendChild(document.importNode(inner.querySelector(':scope > path'), true));
  parts.three = el('g', {}, lock); parts.three.appendChild(document.importNode(inner.querySelector(':scope > g[transform]'), true));
  // Wordmark letters rise individually from behind a baseline mask.
  const wordClip = el('clipPath', { id: 'wordClip', clipPathUnits: 'userSpaceOnUse' }, defs);
  el('rect', { x: -20, y: 395, width: 920, height: 136 }, wordClip);
  const word = el('g', { 'clip-path': 'url(#wordClip)' }, lock);
  parts.letters = [...inner.querySelectorAll(':scope > g:not([transform]) > path')].map(p => { const g = el('g', {}, word); g.appendChild(document.importNode(p, true)); return g; });
  // 魔方根 calligraphy, revealed like a brush stroke.
  const cnClip = el('clipPath', { id: 'cnClip', clipPathUnits: 'userSpaceOnUse' }, defs);
  parts.cnRect = el('rect', { x: 200, y: 540, width: 0, height: 160 }, cnClip);
  const cn = el('g', { 'clip-path': 'url(#cnClip)' }, lock);
  cn.appendChild(document.importNode(doc.querySelector('svg > g > g[transform]'), true));
  parts.cn = cn;
  // Tiles: five red (the T), four bridges that fill the gaps while the T is solid, four blue.
  parts.solid = el('path', { fill: RED, d: `M${TX[0]} ${TY[0]}H${TX[2] + TS}V${TY[0] + TS}H${TX[1] + TS}V${TY[2] + TS}H${TX[1]}V${TY[0] + TS}H${TX[0]}Z` }, lock);
  const tiles = el('g', {}, lock);
  parts.bridges = [[0, 0, 1, 0], [1, 0, 2, 0], [1, 0, 1, 1], [1, 1, 1, 2]].map(() => el('rect', { fill: RED }, tiles));
  parts.bridgeDef = [[0, 0, 1, 0], [1, 0, 2, 0], [1, 0, 1, 1], [1, 1, 1, 2]];
  parts.red = [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]].map(([c, r]) => ({ c, r, e: el('rect', { fill: RED }, tiles) }));
  parts.blue = [[0, 1], [2, 1], [0, 2], [2, 2]].map(([c, r]) => ({ c, r, e: el('rect', { fill: BLUE }, tiles) }));
  parts.url = el('text', { x: W / 2, y: OF.y + KF * (LOCK.y0 + LOCK.h) + URL_GAP + 20, 'text-anchor': 'middle', fill: '#4a4744', 'font-family': 'Inter', 'font-weight': 500, 'font-size': 34 }, card);
  parts.urlChars = [...'cuberoot.me'].map(ch => { const s = el('tspan', {}, parts.url); s.textContent = ch; return s; });
  await document.fonts.load('500 34px Inter');
}
function setRect(e, x, y, w, h, rx) { e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', Math.max(0, w)); e.setAttribute('height', Math.max(0, h)); e.setAttribute('rx', rx); }
function renderCard(t) {
  // Lock-group transform: centre of the T on screen + scale, eased from the drop pose to the lockup.
  const punch = 1 + 0.045 * Math.exp(-(t - LOGO.drop) * 12);
  const drift = 1 + 0.02 * smooth(LOGO.drop, LOGO.assemble, t);
  const a = easeInOutQuart((t - LOGO.assemble) / 1.0);
  const k = Math.exp(lerp(Math.log(K0 * drift), Math.log(KF), a)) * (t < LOGO.split ? punch : 1);
  const cx = lerp(W / 2, CF.x, a), cy = lerp(H / 2, CF.y, a);
  const breathe = 1 + 0.018 * smooth(LOGO.word, DURATION, t);
  const kk = k * breathe, ox = W / 2 + (cx - W / 2) * breathe - kk * TC.x, oy = H / 2 + (cy - H / 2) * breathe - kk * TC.y;
  parts.lock.setAttribute('transform', `translate(${ox} ${oy}) scale(${kk})`);
  // Split: corners round, bridges retract, tiles breathe apart.
  const p = easeOutCubic((t - LOGO.split) / 0.32), rx = 12 * p, pop = 1 - 0.07 * Math.sin(Math.PI * clamp01((t - LOGO.split) / 0.32));
  parts.red.forEach(({ c, r, e }) => { const s = TS * pop, x = TX[c] + (TS - s) / 2, y = TY[r] + (TS - s) / 2; setRect(e, x, y, s, s, rx); });
  parts.bridgeDef.forEach(([c0, r0, c1, r1], i) => {
    const e = parts.bridges[i];
    if (r0 === r1) { const gx = TX[c0] + TS, gw = TX[c1] - gx; const w = gw * (1 - p) ** 2; setRect(e, gx + (gw - w) / 2, TY[r0], w, TS, 0); }
    else { const gy = TY[r0] + TS, gh = TY[r1] - gy; const h = gh * (1 - p) ** 2; setRect(e, TX[c0], gy + (gh - h) / 2, TS, h, 0); }
  });
  parts.blue.forEach(({ c, r, e }, i) => {
    const u = (t - LOGO.blue[i]) / 0.28, s = TS * (u <= 0 ? 0 : easeOutBack(u));
    setRect(e, TX[c] + (TS - s) / 2, TY[r] + (TS - s) / 2, s, s, 12 * Math.min(1, s / TS));
  });
  parts.solid.setAttribute('opacity', t < LOGO.split + 0.02 ? 1 : 0);
  // Radical sweep, the root index "3", wordmark, calligraphy, URL.
  parts.radRect.setAttribute('width', 720 * easeInOutCubic((t - LOGO.assemble - 0.35) / 0.75));
  const u3 = easeOutCubic((t - LOGO.assemble - 0.75) / 0.45);
  parts.three.setAttribute('opacity', u3); parts.three.setAttribute('transform', `translate(0 ${18 * (1 - u3)})`);
  parts.letters.forEach((g, i) => { const u = easeOutCubic((t - LOGO.word - i * 0.045) / 0.5); g.setAttribute('transform', `translate(0 ${120 * (1 - u)})`); });
  parts.cnRect.setAttribute('width', 520 * easeInOutCubic((t - LOGO.word - 0.3) / 0.7));
  const uu = easeOutCubic((t - LOGO.url) / 0.9);
  parts.url.setAttribute('letter-spacing', `${lerp(0.55, 0.16, uu)}em`);
  parts.urlChars.forEach((s, i) => s.setAttribute('opacity', easeOutCubic((t - LOGO.url - i * 0.04) / 0.45)));
}

// Film grain over the flat end card, so it sits in the same world as the 3D shots.
const grainCtx = document.getElementById('grain').getContext('2d');
const grainImg = grainCtx.createImageData(960, 540);
function renderGrain(frame, alpha) {
  const r = rng(1000 + frame), d = grainImg.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() + r() - 1) * 90; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255 * alpha; }
  grainCtx.putImageData(grainImg, 0, 0);
}

// ───────────────────────── frame entry point ─────────────────────────
const gl = document.getElementById('gl'), grainEl = document.getElementById('grain');
function shotAt(t) { let k = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i].t) k = i; return k; }
window.renderAt = function renderAt(t) {
  const frame = Math.round(t * FPS);
  if (t < BLACK) {
    const k = shotAt(t), id = CUTS[k].id, s = scenes[id], tl = t - CUTS[k].t;
    placeCamera(s.cam, s.center, s.Th, t, s.pitchBase, s.orbit ? s.orbit(tl) : undefined, s.pitchScale);
    const fx = s.update(tl, t) || {};
    renderPass.scene = s.scene; renderPass.camera = s.cam;
    renderer.toneMappingExposure = s.exposure;
    const [bs, br, bt] = s.post.bloom, boost = fx.bloomBoost || 1;
    bloom.strength = bs * boost; bloom.radius = br; bloom.threshold = bt / boost;
    const u = grade.uniforms;
    u.uSeed.value = frame % 97; u.uVig.value = s.post.vig; u.uGrain.value = s.post.grain; u.uCA.value = s.post.ca; u.uSat.value = s.post.sat;
    u.uLift.value.set(...s.post.lift); u.uGain.value.set(...s.post.gain); u.uFade.value = fx.fade || 0;
    composer.render();
    gl.style.visibility = 'visible'; card.style.visibility = 'hidden'; grainEl.style.visibility = 'hidden';
  } else if (t < LOGO.drop) {
    gl.style.visibility = 'hidden'; card.style.visibility = 'hidden'; grainEl.style.visibility = 'hidden';
  } else {
    renderCard(t); renderGrain(frame, 0.22);
    gl.style.visibility = 'hidden'; card.style.visibility = 'visible'; grainEl.style.visibility = 'visible';
  }
};

// ───────────────────────── boot ─────────────────────────
const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
window.ready = (async () => {
  await buildCard();
  for (const id in scenes) { const s = scenes[id]; renderPass.scene = s.scene; renderPass.camera = s.cam; composer.render(); }
  return true;
})();
if (!params.has('render')) {
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / W, innerHeight / H)})`; };
  addEventListener('resize', fit); fit();
  await window.ready;
  const hud = document.getElementById('hud'), audio = document.getElementById('score');
  if (params.has('t')) { const t = +params.get('t'); window.renderAt(t); hud.textContent = `t=${t.toFixed(3)}`; }
  else {
    let start = performance.now();
    addEventListener('click', () => { audio.currentTime = 0; audio.play(); start = performance.now(); });
    hud.textContent = '点击画面从头播放（含声音）';
    const tick = now => { const t = ((now - start) / 1000) % DURATION; window.renderAt(t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
}
