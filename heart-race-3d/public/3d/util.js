import * as THREE from 'three';
export { THREE };
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mats = new Map();
// Vật liệu dùng chung (cùng màu, cùng tham số thì dùng lại)
export function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...o }));
  return mats.get(k);
}
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = false) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (shadow) m.castShadow = true; parent.add(m); return m;
}
// Ống thuôn theo đường cong: r(u) với u từ 0 (đầu) đến 1 (cuối)
export function taperTube(curve, segs, radial, r) {
  const fr = curve.computeFrenetFrames(segs, false), pos = [], nor = [], uv = [], idx = [], p = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs; curve.getPointAt(u, p); const N = fr.normals[i], B = fr.binormals[i], R = r(u);
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * TAU, cx = Math.cos(a), sy = Math.sin(a);
      const nx = cx * N.x + sy * B.x, ny = cx * N.y + sy * B.y, nz = cx * N.z + sy * B.z;
      pos.push(p.x + R * nx, p.y + R * ny, p.z + R * nz); nor.push(nx, ny, nz); uv.push(u, j / radial);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// Mái cong kiểu Á Đông: 4 mái, góc đao vểnh lên, mặt mái võng xuống
export function roof(w, d, h, lift = 0.5, sag = 0.18) {
  const rw = Math.max(0, w - d) / 2, A = [-w / 2, d / 2], B = [w / 2, d / 2], C = [w / 2, -d / 2], D = [-w / 2, -d / 2], R1 = [-rw, 0], R2 = [rw, 0];
  const faces = [[A, B, R1, R2], [B, C, R2, R2], [C, D, R2, R1], [D, A, R1, R1]], S = 18, T = 8, pos = [], idx = [];
  for (const [e0, e1, r0, r1] of faces) {
    const base = pos.length / 3;
    for (let i = 0; i <= S; i++) for (let j = 0; j <= T; j++) {
      const s = i / S, t = j / T, c = Math.abs(2 * s - 1) ** 3, out = 1 + 0.1 * c;
      const ex = lerp(e0[0], e1[0], s) * out, ez = lerp(e0[1], e1[1], s) * out, ey = lift * c;
      const rx = lerp(r0[0], r1[0], s), rz = lerp(r0[1], r1[1], s);
      pos.push(lerp(ex, rx, t), lerp(ey, h, t) - sag * h * Math.sin(Math.PI * t) * (1 - c * 0.5), lerp(ez, rz, t));
    }
    for (let i = 0; i < S; i++) for (let j = 0; j < T; j++) { const a = base + i * (T + 1) + j, b = a + T + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// Ảnh phát sáng mờ dùng cho đèn, mặt trời, ánh cổng
export const glowTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); return s;
}
// Bông hoa 5 cánh của logo TDA (vẽ 2D lên texture)
export const BLUE = ['#2fb4f4', '#0794e3', '#066fb8'], PURPLE = ['#9a72dc', '#7952bf', '#583896'];
export function tda(c, x, y, r, rot, cols, shadow = true) {
  const petals = () => { c.beginPath(); for (let i = 0; i < 5; i++) {
    const b = rot + i / 5 * TAU, w = r * 0.245, L = r * 0.8, nx = -Math.sin(b), ny = Math.cos(b), tx = x + Math.cos(b) * L, ty = y + Math.sin(b) * L;
    c.moveTo(x + nx * w, y + ny * w); c.lineTo(tx + nx * w, ty + ny * w); c.arc(tx, ty, w, b + 1.5708, b - 1.5708, true); c.lineTo(x - nx * w, y - ny * w); c.arc(x, y, w, b - 1.5708, b + 1.5708, true); c.closePath(); } };
  if (shadow) { c.save(); c.translate(r * 0.07, r * 0.1); petals(); c.fillStyle = 'rgba(70,60,110,.25)'; c.fill(); c.restore(); }
  petals(); const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]); c.fillStyle = g; c.fill();
  c.fillStyle = '#fdf3e4'; c.beginPath(); c.arc(x, y, r * 0.16, 0, TAU); c.fill();
}
