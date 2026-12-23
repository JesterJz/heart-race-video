// Thế giới 3D: bầu trời, mây, ánh sáng, địa danh, hiệu ứng, góc máy và chuyển động của dê.
import { THREE, TAU, clamp, lerp, ease, seg, rng, add, glow } from './util.js';
import { createGoat } from './goat.js';
import { dragonBridge, khueVanCac, thapRua, lantern, fuji, torii, pagoda, sakuraGrove, sunWheel, skyline, gate } from './places.js';

export const X0 = 4, SPAN = 172, NIGHT_X = 200;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- màu theo từng địa điểm ----------
const THEMES = {
  danang: { top: '#3a0a2e', mid: '#c83a44', bot: '#ffb070', sun: '#ffd890', sunDir: [0.5, 0.1, -1], fog: '#f2a07c', cloud: '#ffe6da', hs: '#ffd9b8', hg: '#b5506a', key: '#ffd7a8', keyI: 2.6, stars: 0, sunI: 1 },
  hanoi: { top: '#123f5e', mid: '#78b4a2', bot: '#ffe2a4', sun: '#fff4c8', sunDir: [-0.35, 0.2, -1], fog: '#dfe2bc', cloud: '#fff7e6', hs: '#eef6e4', hg: '#7a9a88', key: '#fff2d4', keyI: 2.8, stars: 0, sunI: 1 },
  japan: { top: '#2a1a66', mid: '#c46ab0', bot: '#ffcad2', sun: '#fff0f4', sunDir: [0.15, 0.08, -1], fog: '#f2b6cc', cloud: '#fff1f7', hs: '#ffe2f0', hg: '#8a62a8', key: '#ffe8f0', keyI: 2.6, stars: 0, sunI: 1 },
  night: { top: '#05020f', mid: '#36102e', bot: '#c8482e', sun: '#ff9a60', sunDir: [0, 0.02, -1], fog: '#4a1630', cloud: '#e6aaa4', hs: '#9a6aa8', hg: '#4a1a30', key: '#ffc098', keyI: 1.6, stars: 1, sunI: 0.35 },
};
const COLS = ['top', 'mid', 'bot', 'sun', 'fog', 'cloud', 'hs', 'hg', 'key'];
for (const t of Object.values(THEMES)) for (const k of COLS) t[k] = new THREE.Color(t[k]);
function mix(a, b, k, out = {}) { for (const c of COLS) (out[c] ??= new THREE.Color()).lerpColors(a[c], b[c], k); for (const n of ['keyI', 'stars', 'sunI']) out[n] = lerp(a[n], b[n], k); out.sunDir = a.sunDir.map((v, i) => lerp(v, b.sunDir[i], k)); return out; }

// ---------- hạt: bụi vàng, pháo hoa, cánh hoa ----------
class Particles {
  constructor(max, additive) {
    this.max = max; this.n = 0; this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.s = new Float32Array(max); this.a = new Float32Array(max); this.d = [];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(this.a, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { scale: { value: 500 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec3 aColor; attribute float aSize; attribute float aAlpha; uniform float scale; varying vec3 vC; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * scale / -mv.z; gl_Position = projectionMatrix * mv; vC = aColor; vA = aAlpha; }',
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float k = ${additive ? 'pow(max(0.0, 1.0 - d * 2.0), 1.8)' : 'smoothstep(0.5, 0.38, d)'}; gl_FragColor = vec4(vC, vA * k);\n#include <colorspace_fragment>\n}` });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.g = g;
  }
  spawn(x, y, z, vx, vy, vz, col, size, life, grav = 0, drag = 0, sway = 0) {
    if (this.n >= this.max) return; const i = this.n++; this.p.set([x, y, z], i * 3); this.c.set([col.r, col.g, col.b], i * 3); this.s[i] = size; this.d[i] = { vx, vy, vz, life, max: life, grav, drag, sway, ph: Math.random() * TAU };
  }
  update(dt, t) {
    for (let i = 0; i < this.n; i++) {
      const q = this.d[i]; q.life -= dt;
      if (q.life <= 0) { const j = --this.n; if (i !== j) { this.p.copyWithin(i * 3, j * 3, j * 3 + 3); this.c.copyWithin(i * 3, j * 3, j * 3 + 3); this.s[i] = this.s[j]; this.d[i] = this.d[j]; } i--; continue; }
      const k = Math.exp(-q.drag * dt); q.vx *= k; q.vy = q.vy * k - q.grav * dt; q.vz *= k;
      this.p[i * 3] += (q.vx + q.sway * Math.sin(t * 2 + q.ph)) * dt; this.p[i * 3 + 1] += q.vy * dt; this.p[i * 3 + 2] += (q.vz + q.sway * Math.cos(t * 1.7 + q.ph)) * dt;
      const u = q.life / q.max; this.a[i] = Math.min(1, u * 3) * Math.min(1, (1 - u) * 8 + 0.2);
    }
    for (const n of ['position', 'aColor', 'aSize', 'aAlpha']) this.g.attributes[n].needsUpdate = true; this.g.setDrawRange(0, this.n);
  }
}

// ---------- biển mây: nhiều khối cầu, chia khúc để bỏ qua phần ngoài khung hình ----------
function clouds(scene) {
  const R = rng(21), near = [], far = [];
  const band = (list, x0, x1, z0, z1, r0, r1, sink, dx) => { for (let x = x0; x < x1; x += dx * (0.7 + R() * 0.6)) for (let z = z0; z < z1; z += dx * (0.7 + R() * 0.6)) { const r = lerp(r0, r1, R()); list.push([x + R() * dx, -r * sink + (R() - 0.5) * 0.3, z, r]); } };
  band(near, -45, 335, -4.8, 4.8, 1.2, 2.6, 0.82, 1.9);           // lối dê chạy
  band(near, -45, 335, 5, 8.5, 1.5, 2.5, 1.05, 2.3);              // mây sát ống kính
  band(far, -60, 340, -32, -5, 2, 4, 0.82, 3.2);
  band(far, -80, 360, -100, -32, 4, 8.5, 0.9, 7);
  band(far, 175, 350, 8.5, 45, 2.2, 4.5, 0.85, 3.4);              // khu Đà Nẵng ban đêm: nhìn từ sau lưng dê
  band(far, 175, 350, -45, -32, 2.2, 4.5, 0.85, 3.4);
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000' }), out = [], m = new THREE.Matrix4(), tint = new THREE.Color();
  for (const [list, geo] of [[near, new THREE.IcosahedronGeometry(1, 2)], [far, new THREE.IcosahedronGeometry(1, 1)]]) {
    const chunks = new Map(); for (const c of list) { const k = Math.floor(c[0] / 40); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(c); }
    for (const cs of chunks.values()) { const im = new THREE.InstancedMesh(geo, mat, cs.length); cs.forEach(([x, y, z, r], i) => { m.makeScale(r * 1.25, r, r).setPosition(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, tint.setScalar(0.74 + R() * 0.26)); }); im.computeBoundingSphere(); im.receiveShadow = true; scene.add(im); out.push(im); }
  }
  return mat;
}

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 2.5, 0.1, 1600);
  scene.fog = new THREE.FogExp2('#f2a07c', 0.0062);

  // bầu trời
  const skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, sunDir: { value: v3(0, 0.1, -1) }, sunI: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, bot, sunCol, sunDir; uniform float sunI; varying vec3 vD; void main(){ float h = vD.y; vec3 c = h > 0.1 ? mix(mid, top, smoothstep(0.1, 0.55, h)) : mix(bot, mid, smoothstep(-0.02, 0.1, h)); float s = max(dot(normalize(vD), normalize(sunDir)), 0.0); c += sunCol * sunI * (pow(s, 900.0) * 3.0 + pow(s, 18.0) * 0.45 + pow(s, 3.0) * 0.12); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder = -1; scene.add(sky);
  const starG = new THREE.BufferGeometry(), sp = [], R = rng(9); for (let i = 0; i < 900; i++) { const a = R() * TAU, y = 0.08 + R() * 0.9, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: '#fff2dc', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);

  // ánh sáng
  const hemi = new THREE.HemisphereLight('#ffffff', '#884466', 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffffff', 2.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 1, far: 40 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffe0c0', 1.1); rim.position.set(-6, 5, -8); scene.add(rim);
  const cloudMat = clouds(scene);

  // ---- địa danh ----
  const bridge = dragonBridge(false); bridge.position.set(-30, 0, -44); scene.add(bridge);
  const wheel = sunWheel(); wheel.position.set(22, -2, -95); wheel.scale.setScalar(1.3); scene.add(wheel);
  scene.add(skyline(-60, 85, -105, -135, 4, ['#9a5a64', '#b0706a', '#8a4a5c']));
  const kvc = khueVanCac(); kvc.position.set(88, 0, -17); kvc.rotation.y = 0.35; kvc.scale.setScalar(1.15); scene.add(kvc);
  const tr = thapRua(); tr.position.set(106, 0, -40); tr.rotation.y = -0.3; tr.scale.setScalar(1.3); scene.add(tr);
  scene.add(skyline(66, 125, -100, -130, 8, ['#6a8c88', '#7a9a90', '#5c7c7c']));
  const lanterns = []; for (let i = 0; i < 16; i++) { const l = lantern(), Rr = rng(30 + i); l.position.set(62 + i * 3.6, 3.6 + Rr() * 3, -3 - Rr() * 12); l.userData.y = l.position.y; scene.add(l); lanterns.push(l); }
  const fj = fuji(); fj.position.set(150, 0, -200); fj.material.transparent = true; scene.add(fj);
  const ti = torii(); ti.position.set(132, 0, 0); scene.add(ti);
  const pg = pagoda(); pg.position.set(160, 0, -24); pg.rotation.y = 0.5; scene.add(pg);
  const spots = [], Rs = rng(17); for (let i = 0; i < 22; i++) { const x = 121 + Rs() * 62, z = -15 - Rs() * 32; if (Math.hypot(x - 160, z + 24) > 6) spots.push([x, z, 0.8 + Rs() * 0.6]); }
  scene.add(sakuraGrove(spots));
  // Đà Nẵng ban đêm: Cầu Rồng thắp sáng phía sau cổng
  const nb = dragonBridge(true); nb.rotation.y = Math.PI / 2; nb.scale.setScalar(1.15); scene.add(nb);
  scene.add(skyline(175, 330, -90, -120, 12, ['#5a1a3a', '#6c2244', '#3c1030'], true));
  const ng = new THREE.Group(); ng.add(skyline(-35, 35, 0, 25, 13, ['#4a1430', '#5c1a3a'], true)); ng.rotation.y = Math.PI / 2; scene.add(ng);
  const nightLan = []; for (let i = 0; i < 18; i++) { const l = lantern(); l.position.set(NIGHT_X + 2 + i * 3.4, 6.6 + (i % 2) * 0.5, i % 2 ? 6.5 : -6.5); l.userData.y = l.position.y; scene.add(l); nightLan.push(l); }
  const gt = gate(); gt.rotation.y = -Math.PI / 2; gt.scale.setScalar(1.05); scene.add(gt);

  // ---- dê ----
  const goat = createGoat(); scene.add(goat.root); goat.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const dust = new Particles(900, true), fireworks = new Particles(3000, true), petals = new Particles(500, false); scene.add(dust.points, fireworks.points, petals.points);
  const C = (h) => new THREE.Color(h), GOLDS = ['#ffd25a', '#ffb040', '#fff0b0'].map(C), FW = ['#ffcf5a', '#ff6a4a', '#ffd9e4', '#6ae0d0', '#b49cf0', '#5fd0ff'].map(C), PINKS = ['#ffb7d2', '#ff9cc4', '#fff0f6'].map(C);

  // ---- hành trình về đích: vận tốc theo thời gian, tính trước quãng đường ----
  const TELE = 0.55, vJ = (t) => t < 2.4 ? 15 : t < 4.4 ? lerp(15, 4, ease(seg(t, 2.4, 4.4))) : t < 5.6 ? 4 : lerp(4, 12, ease(seg(t, 5.6, 7)));
  const XJ = [NIGHT_X]; for (let i = 1; i <= 12 * 120; i++) XJ[i] = XJ[i - 1] + vJ(TELE + i / 120) / 120;
  const xJ = (t) => { const f = clamp((t - TELE) * 120, 0, XJ.length - 2), i = f | 0; return lerp(XJ[i], XJ[i + 1], f - i); };
  const GX = xJ(7.0); gt.position.set(GX, 0, 0); nb.position.set(GX + 34, 0, 36);
  ng.position.set(GX + 70, 0, 0);

  // ---- trạng thái ----
  const S = { mode: 'lobby', x: X0, v: 0, target: X0, vmax: 0, jt: 0, xStart: X0, hopT: -1, nextHop: 3, place: 0, onPlace: null, quality: 1 };
  let time = 0, theme = mix(THEMES.danang, THEMES.danang, 0), lastFw = 0, petalAcc = 0;
  const camPos = v3(), camLook = v3(), tmp = v3();

  function placeOf(x) { return x >= NIGHT_X - 10 ? 3 : x >= 120 ? 2 : x >= 60 ? 1 : 0; }
  function applyTheme(x) {
    if (x >= NIGHT_X - 10) theme = mix(THEMES.night, THEMES.night, 0, theme);
    else { const a = mix(THEMES.danang, THEMES.hanoi, ease(seg(x, 52, 68)), {}); theme = mix(a, THEMES.japan, ease(seg(x, 112, 128)), theme); }
    skyU.top.value.copy(theme.top); skyU.mid.value.copy(theme.mid); skyU.bot.value.copy(theme.bot); skyU.sunCol.value.copy(theme.sun); skyU.sunDir.value.set(...theme.sunDir); skyU.sunI.value = theme.sunI;
    scene.fog.color.copy(theme.fog); scene.fog.density = lerp(0.0062, 0.0075, theme.stars); cloudMat.color.copy(theme.cloud); cloudMat.emissive.copy(theme.cloud).multiplyScalar(0.06);
    hemi.color.copy(theme.hs); hemi.groundColor.copy(theme.hg); key.color.copy(theme.key); key.intensity = theme.keyI; stars.material.opacity = theme.stars; renderer.toneMappingExposure = lerp(0.95, 1.1, theme.stars);
  }
  function setMode(mode, el = 0) {
    if (mode === S.mode) return; const prev = S.mode; S.mode = mode;
    if (mode === 'lobby' || mode === 'countdown') { S.x = X0; S.v = 0; S.target = X0; S.place = -1; dust.n = 0; }
    if (mode === 'journey') { S.j0 = performance.now() - el; S.jt = el / 1000; S.xStart = S.x; S.vStart = Math.max(S.v, 6); if (prev !== 'race') S.xStart = 150; }
    if (mode === 'finale') { S.jt = 99; }
  }
  // gọi mỗi khung hình. race: progress 0..1, speed 0..1 (từ máy chủ), tapping: còn người bấm
  function update(dt, race = {}) {
    time += dt; const t = time; let run = 0, hopU = -1, look = null;
    if (S.mode === 'race' || S.mode === 'lobby' || S.mode === 'countdown') {
      if (S.mode === 'race') {
        S.target = Math.max(S.target, X0 + clamp(race.progress ?? 0) * SPAN);
        S.vmax = lerp(S.vmax, race.tapping ? 3 + 13 * (race.speed ?? 0) : 2.2, dt * 2);
        const gap = S.target - S.x, want = Math.min(S.vmax + Math.min(14, Math.max(0, gap - 6) * 2.5), Math.max(0, gap * 1.6)); // tụt xa thì chạy nhanh để đuổi kịp số tim
        S.v += (want - S.v) * Math.min(1, dt * (want > S.v ? 3 : 1.8)); if (S.target - S.x < 0.02 && S.v < 0.3) S.v = Math.max(0, S.v - dt * 2);
        S.x = Math.min(S.target + 0.4, S.x + S.v * dt); // không bao giờ lùi
        // nhảy vui khi chạy nhanh
        if (S.hopT >= 0) { S.hopT += dt; hopU = S.hopT / 0.62; if (hopU >= 1) { S.hopT = -1; hopU = -1; S.nextHop = t + 2.2 + Math.random() * 2.5; } }
        else if (S.v > 7 && t > S.nextHop) S.hopT = 0;
      }
      run = clamp(S.v / 3); goat.root.position.set(S.x, hopU >= 0 ? 1.4 * Math.sin(Math.PI * hopU) : 0, 0.35 * Math.sin(S.x * 0.09) * run);
      const lead = 1.6 + Math.min(S.v, 16) * 0.16; camPos.set(S.x + lead + 0.4 * Math.sin(t * 0.25) * (1 - run), 1.9 + 0.12 * Math.sin(t * 0.4), 12.5 + S.v * 0.12); camLook.set(S.x + lead, 2.45, 0);
    } else {
      const jt = S.mode === 'finale' ? 9.5 : (S.jt = (performance.now() - S.j0) / 1000); // theo đồng hồ thật
      let x; if (jt < TELE) { x = S.xStart + S.vStart * jt + 9 * jt * jt; run = 1; } else { x = xJ(jt); run = clamp(vJ(jt) / 3); }
      if (jt >= 6.1 && jt < 7.4) hopU = (jt - 6.1) / 1.3;
      S.x = x; S.v = jt < TELE ? 16 : vJ(jt);
      goat.root.position.set(x, hopU >= 0 ? 1.9 * Math.sin(Math.PI * hopU) : 0, 0); goat.root.visible = jt < 7.6;
      // góc máy: bên hông -> vòng ra sau lưng -> tiến vào cổng
      const sw = ease(seg(jt, 2.6, 4.6)), th = lerp(Math.PI / 2, Math.PI, sw), Rr = lerp(12.5, 10, sw), lead = lerp(2.5, 0, sw);
      const gx = Math.min(x, GX - 1);
      camPos.set(gx + lead + Math.cos(th) * Rr, lerp(1.9, 2.9, sw), Math.sin(th) * Rr);
      if (jt > 6.4) camPos.x = Math.min(camPos.x, lerp(GX - 8.5, GX - 2.5, ease(seg(jt, 7.0, 8.6))));
      camLook.lerpVectors(tmp.set(gx + lead, 2.45, 0), v3(GX, 5.2, 0), sw);
      if (S.mode === 'finale') { camPos.set(GX - 24 + Math.sin(t * 0.2) * 1.2, 4.2, Math.sin(t * 0.15) * 2); camLook.set(GX, 5.4, 0); }
      gt.userData.setOpen(S.mode === 'finale' ? 1 : ease(seg(jt, 4.2, 6.2)), t);
    }
    if (S.mode !== 'journey' && S.mode !== 'finale') gt.userData.setOpen(0, t);
    goat.update(dt, t, S.v, run, hopU);

    const place = placeOf(S.x); if (place !== S.place) { const first = S.place === -1; S.place = place; if (!first || S.mode === 'race') S.onPlace?.(place); }
    applyTheme(S.x);
    // hiệu ứng
    if (run > 0.3 && goat.root.visible) for (let i = 0; i < 3; i++) { const c = GOLDS[(Math.random() * 3) | 0]; dust.spawn(S.x - 0.5 + Math.random() * 0.4, 0.15 + Math.random() * 0.3, (Math.random() - 0.5) * 0.6, -1.5 - S.v * 0.25 - Math.random() * 2, 0.6 + Math.random() * 1.2, (Math.random() - 0.5) * 0.8, c, 0.18 + Math.random() * 0.22, 0.5 + Math.random() * 0.5, 1.5, 1.2); }
    if (S.x >= NIGHT_X - 10 && t - lastFw > 0.45) { lastFw = t; const f = tmp.subVectors(camLook, camPos).setY(0).normalize(), side = v3(-f.z, 0, f.x), d = 70 + Math.random() * 40, c = FW[(Math.random() * FW.length) | 0], o = v3().copy(camPos).addScaledVector(f, d).addScaledVector(side, (Math.random() - 0.5) * d * 1.1); o.y = 14 + Math.random() * 16;
      for (let i = 0; i < 80; i++) { const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), sp = 8 + Math.random() * 4; fireworks.spawn(o.x, o.y, o.z, Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp, c, 1.6, 1.4 + Math.random() * 0.6, 4, 1.4); } }
    if (place === 2) { petalAcc += dt * 70; while (petalAcc > 1) { petalAcc--; petals.spawn(camLook.x - 18 + Math.random() * 44, 9 + Math.random() * 4, -14 + Math.random() * 22, -1.2, -1.3, 0, PINKS[(Math.random() * 3) | 0], 0.16, 7, 0, 0, 0.8); } }
    dust.update(dt, t); fireworks.update(dt, t); petals.update(dt, t);
    for (const l of lanterns) l.position.y = l.userData.y + 0.25 * Math.sin(t * 1.4 + l.position.x);
    for (const l of nightLan) l.position.y = l.userData.y + 0.2 * Math.sin(t * 1.6 + l.position.x);
    wheel.userData.wheel.rotation.z = t * 0.05;
    fj.material.opacity = ease(seg(S.x, 100, 118)) * (1 - ease(seg(S.x, 182, 190))); fj.visible = fj.material.opacity > 0.01; // Phú Sĩ chỉ hiện ở Nhật Bản
    // máy quay + ánh sáng bám theo dê
    camera.position.copy(camPos); camera.lookAt(camLook); sky.position.copy(camera.position); stars.position.copy(camera.position);
    key.position.set(S.x + 5, 12, 9); key.target.position.set(S.x, 1, 0);
    renderer.render(scene, camera);
  }
  function resize(w, h, scale = 1) {
    const base = Math.min(window.devicePixelRatio || 1, 2560 / w); renderer.setPixelRatio(base * scale); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    for (const p of [dust, fireworks, petals]) p.mat.uniforms.scale.value = s;
  }
  return { S, update, setMode, resize, renderer, GX, PLACES: ['ĐÀ NẴNG', 'HÀ NỘI', 'NHẬT BẢN', 'ĐÀ NẴNG'] };
}
