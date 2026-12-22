import { W, H, TAU, lerp, rng, rgba, layer, vgrad, hgrad, glow, tile, mod, clamp } from './lib.js';

import { dragonBridge, dragonMouth } from './dragon-bridge.js';
export const MOUTH = dragonMouth(330, 655, 1950);
export const THEMES = {
  danang: { sky: ['#4a0d33', '#a51d3c', '#e8503c', '#ffa457', '#ffe3a3'], sun: [1750, 520, '#fff0b8'], hi: '#fff0dc', mid: '#ff9d86', lo: '#a42f4d', city: ['#8c2442', '#c9493f'], tint: '#ff6a48' },
  hanoi: { sky: ['#0d3450', '#1f7382', '#7fb59a', '#ffcf85', '#fff0c4'], sun: [820, 500, '#fff4c8'], hi: '#fff8e4', mid: '#ffcf9c', lo: '#4c8a8e', city: ['#1f5f6c', '#5c9a8c'], tint: '#e8a05a' },
  japan: { sky: ['#2b1a63', '#6d3c9c', '#dd6fa8', '#ffb3bf', '#ffeadb'], sun: [700, 430, '#ffe9ee'], hi: '#fff5fa', mid: '#fbaecb', lo: '#7d53a6', city: ['#5a3d8e', '#a765ae'], tint: '#f07ab0' },
  night: { sky: ['#12061f', '#3f0a2e', '#97142f', '#e2452f', '#ffb056'], sun: [1280, 560, '#ffd890'], hi: '#ffe2bd', mid: '#f0705a', lo: '#6b1636', city: ['#4a0f2c', '#8c2433'], tint: '#ff5a3a' },
};
export function puff(c, x, y, r, th, a = 1) { // cụm mây viền sắc phía trên, tan dần phía dưới
  const g = c.createLinearGradient(0, y - r, 0, y + r * .9);
  g.addColorStop(0, rgba(th.hi, a)); g.addColorStop(.3, rgba(th.hi, a * .9)); g.addColorStop(.62, rgba(th.mid, a * .7)); g.addColorStop(1, rgba(th.mid, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
// Biển mây: dải lặp liền mạch
function cloudSea(L, h, seed, th, r0, n, dim = 0) {
  return layer(L, h, (c) => {
    const R = rng(seed), ps = [];
    c.fillStyle = vgrad(c, h * .45, h, [rgba(th.mid, 0), rgba(th.mid, .95), th.lo]); c.fillRect(0, h * .45, L, h * .55);
    for (let i = 0; i < n; i++) { const d = R(), x = R() * L;
      const hill = .5 + .28 * Math.sin(x / L * TAU * 2 + seed) + .22 * Math.sin(x / L * TAU * 5 + seed * 2);
      ps.push([x, lerp(h * (.62 - .34 * hill), h * 1.02, d), r0 * (.45 + .75 * R()) * lerp(.7, 1.3, d)]); }
    ps.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of ps) for (const dx of [-L, 0, L]) if (x + dx + r > 0 && x + dx - r < L) puff(c, x + dx, Math.max(y, r + 1), r, th, .9);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = vgrad(c, h * .3, h, [rgba(th.lo, 0), rgba(th.lo, .5)]); c.fillRect(0, 0, L, h);
    if (dim) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(th.sky[2], dim); c.fillRect(0, 0, L, h); }
  });
}
function wisps(L, h, seed, th) {
  return layer(L, h, (c) => { const R = rng(seed);
    for (let k = 0; k < 8; k++) { const x = (k + R() * .7) / 8 * L, y = 90 + R() * (h - 170), w = 70 + R() * 110, sc = .5 + R() * .5, a = .4 + R() * .4;
      const one = layer(700, 260, (o) => { o.translate(350, 170);
        for (let i = 0; i < 13; i++) { const u = i / 6 - 1, r = (26 + 46 * (1 - u * u) * (.6 + .4 * R())) * sc; puff(o, u * w * 1.25, -r * .35, r, th, 1); }
        o.globalCompositeOperation = 'destination-out'; o.fillStyle = vgrad(o, -10, 34, ['rgba(0,0,0,0)', 'rgba(0,0,0,1)']); o.fillRect(-350, -10, 700, 100); });
      c.globalAlpha = a; for (const dx of [-L, 0, L]) c.drawImage(one, x + dx - 350, y - 170); } c.globalAlpha = 1; });
}
function building(c, x, y, w, h, th, R, top = 0) {
  c.fillStyle = vgrad(c, y - h, y, th.city); c.beginPath();
  if (top === 1) { c.moveTo(x, y); c.lineTo(x + w * .08, y - h * .9); c.quadraticCurveTo(x + w / 2, y - h * 1.08, x + w * .92, y - h * .9); c.lineTo(x + w, y); }
  else if (top === 2) { c.moveTo(x, y); c.lineTo(x, y - h * .86); c.lineTo(x + w, y - h); c.lineTo(x + w, y); }
  else c.rect(x, y - h, w, h);
  c.fill();
  c.fillStyle = 'rgba(255,240,200,.16)'; c.fillRect(x + w * .1, y - h * .84, w * .1, h * .84);
  for (let yy = y - h * .82; yy < y - 8; yy += 15) for (let xx = x + 9; xx < x + w - 11; xx += 14) if (R() < .42) { c.fillStyle = `rgba(255,${200 + R() * 45 | 0},130,${.35 + R() * .6})`; c.fillRect(xx, yy, 6, 8); }
}
function skyline(c, x0, x1, base, th, seed, hmax) {
  const R = rng(seed);
  for (let x = x0; x < x1;) { const w = 48 + R() * 70, h = hmax * (.3 + .7 * R() * R()) + 40; building(c, x, base, Math.min(w, x1 - x), h, th, R, R() < .2 ? 1 : R() < .3 ? 2 : 0); x += w + (R() < .3 ? 20 * R() : 2); }
}
export function lantern(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.globalCompositeOperation = 'lighter'; glow(c, 0, 0, 120, '#ff6a2a', .5); c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#8c2a1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -80); c.lineTo(0, -44); c.stroke();
  const g = c.createRadialGradient(-6, 4, 4, 0, 0, 54); g.addColorStop(0, '#fff0b0'); g.addColorStop(.4, '#ff8a3c'); g.addColorStop(1, '#c81e1e');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 50, 42, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,214,120,.65)'; c.lineWidth = 2; for (const k of [.3, .68, 1]) { c.beginPath(); c.ellipse(0, 0, 50 * k, 42, 0, 0, TAU); c.stroke(); }
  c.fillStyle = '#f3b13c'; c.fillRect(-20, -48, 40, 9); c.fillRect(-20, 39, 40, 9); c.fillStyle = '#d8362f'; for (let i = -2; i <= 2; i++) c.fillRect(i * 7 - 1.5, 48, 3, 38 - Math.abs(i) * 4);
  c.restore();
}
function sunWheel(c, x, y, r, th) {
  c.strokeStyle = th.city[0]; c.lineWidth = 9; c.beginPath(); c.moveTo(x - r * .6, y + r * 1.25); c.lineTo(x, y); c.lineTo(x + r * .6, y + r * 1.25); c.stroke();
  c.strokeStyle = '#ffcf7a'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .86, 0, TAU); c.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); c.fillStyle = i % 2 ? '#fff0b8' : '#ff7a4a'; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 7, 0, TAU); c.fill(); }
}
function hills(c, L, base, h, col, seed) {
  c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= L; x += 10) { const a = x / L * TAU; c.lineTo(x, base - h * (.5 + .28 * Math.sin(a * 2 + seed) + .16 * Math.sin(a * 5 + seed * 3) + .06 * Math.sin(a * 13 + seed))); }
  c.lineTo(L, H); c.fill();
}
// ---------- KHUÊ VĂN CÁC ----------
function curvedRoof(c, x, y, w, h, cols) {
  c.fillStyle = vgrad(c, y - h, y + 8, cols); c.beginPath(); c.moveTo(x - w * .27, y - h); c.lineTo(x + w * .27, y - h);
  c.bezierCurveTo(x + w * .34, y - h * .35, x + w * .44, y - h * .1, x + w * .56, y - h * .34); c.quadraticCurveTo(x + w * .53, y + 6, x + w * .46, y + 10);
  c.lineTo(x - w * .46, y + 10); c.quadraticCurveTo(x - w * .53, y + 6, x - w * .56, y - h * .34); c.bezierCurveTo(x - w * .44, y - h * .1, x - w * .34, y - h * .35, x - w * .27, y - h); c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(70,20,16,.35)'; c.lineWidth = 3; for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(x + i * w * .017, y - h); c.quadraticCurveTo(x + i * w * .022, y - h * .3, x + i * w * .033, y + 10); c.stroke(); } c.restore();
  c.strokeStyle = '#ffd27a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - w * .46, y + 10); c.lineTo(x + w * .46, y + 10); c.stroke();
}
function khueVanCac(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < 4; i++) { c.fillStyle = ['#ecd3a8', '#dcbd8c', '#cba878', '#b98f66'][i]; c.fillRect(-250 - i * 26, i * 16, 500 + i * 52, 17); }
  for (const [px, w] of [[-205, 70], [135, 70]]) { c.fillStyle = hgrad(c, px, px + w, ['#fff0d0', '#eec79a', '#a86f56']); c.fillRect(px, -330, w, 330); c.strokeStyle = '#b5654a'; c.lineWidth = 4; c.strokeRect(px + 12, -312, w - 24, 290); c.fillStyle = '#c8452f'; for (let k = 0; k < 5; k++) c.fillRect(px + w / 2 - 8, -290 + k * 54, 16, 28); }
  for (const px of [-112, 74]) { c.fillStyle = hgrad(c, px, px + 38, ['#d9a984', '#8a5548']); c.fillRect(px, -326, 38, 326); }
  c.fillStyle = vgrad(c, -368, -326, ['#fff0cc', '#d79a6a']); c.fillRect(-232, -368, 464, 42);
  c.fillStyle = '#a82a22'; c.fillRect(-206, -392, 412, 26); c.strokeStyle = '#ffcf7a'; c.lineWidth = 3; for (let i = 0; i <= 20; i++) { c.beginPath(); c.moveTo(-206 + i * 20.6, -392); c.lineTo(-206 + i * 20.6, -366); c.stroke(); }
  c.fillStyle = vgrad(c, -590, -390, ['#8c1c1c', '#d23c2c']); c.fillRect(-176, -590, 352, 200);
  c.fillStyle = '#f0b04a'; for (const px of [-180, -118, 104, 166]) c.fillRect(px, -590, 14, 200);
  c.globalCompositeOperation = 'lighter'; glow(c, 0, -490, 190, '#ffb040', .7); c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(0, -490, 76, 0, TAU); c.fill(); c.strokeStyle = '#a8201c'; c.lineWidth = 13; c.stroke(); c.lineWidth = 7;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 24, -490 + Math.sin(a) * 24); c.lineTo(Math.cos(a) * 72, -490 + Math.sin(a) * 72); c.stroke(); } c.beginPath(); c.arc(0, -490, 24, 0, TAU); c.stroke();
  curvedRoof(c, 0, -588, 520, 84, ['#e8764a', '#b83a2a', '#7c231f']);
  c.fillStyle = '#a82a22'; c.fillRect(-128, -712, 256, 46); c.fillStyle = '#ffd27a'; for (let i = 0; i < 9; i++) c.fillRect(-118 + i * 28, -704, 10, 30);
  curvedRoof(c, 0, -710, 400, 96, ['#ee8452', '#c2402c', '#7c231f']);
  c.fillStyle = '#ffd27a'; c.fillRect(-112, -816, 224, 12); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 112, -806); c.quadraticCurveTo(d * 130, -838, d * 96, -850); c.quadraticCurveTo(d * 108, -824, d * 84, -812); c.fill(); } c.beginPath(); c.arc(0, -830, 16, 0, TAU); c.fill();
  c.restore();
}
function thapRua(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  [[190, 96, 5], [140, 78, 3], [84, 60, 1]].reduce((yy, [w, h, n]) => { c.fillStyle = hgrad(c, -w / 2, w / 2, ['#ffeccb', '#d6ab82', '#8c6a62']); c.fillRect(-w / 2, yy - h, w, h); c.fillStyle = '#3c4a4c';
    for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * (w / n); c.beginPath(); c.arc(cx, yy - h * .5, w / n * .3, Math.PI, 0); c.lineTo(cx + w / n * .3, yy - 8); c.lineTo(cx - w / n * .3, yy - 8); c.fill(); }
    c.fillStyle = '#b0835f'; c.fillRect(-w / 2 - 9, yy - h - 9, w + 18, 10); return yy - h - 8; }, 0);
  curvedRoof(c, 0, -254, 104, 40, ['#d8895a', '#8c4a3a']); c.restore();
}
// ---------- NHẬT BẢN ----------
function fuji(c, x, y, w, h) {
  const p = () => { c.beginPath(); c.moveTo(x - w / 2, y); c.bezierCurveTo(x - w * .24, y - h * .3, x - w * .12, y - h * .8, x - w * .055, y - h); c.quadraticCurveTo(x, y - h * .965, x + w * .055, y - h); c.bezierCurveTo(x + w * .12, y - h * .8, x + w * .24, y - h * .3, x + w / 2, y); c.closePath(); };
  p(); c.fillStyle = vgrad(c, y - h, y, ['#5566b4', '#7a64b4', '#c98ac4']); c.fill(); c.save(); p(); c.clip();
  const R = rng(5); c.fillStyle = vgrad(c, y - h, y - h * .45, ['#ffffff', '#ffe9f1', '#f6c4dc']); c.beginPath(); c.moveTo(x - w * .3, y - h * 1.1); 
  for (let i = 0; i <= 26; i++) { const u = i / 26; c.lineTo(x + (u - .5) * w * .42, y - h * (i % 2 ? .66 + R() * .06 : .54 + R() * .08)); } c.lineTo(x + w * .3, y - h * 1.1); c.fill();
  c.fillStyle = hgrad(c, x - w * .1, x + w * .4, ['rgba(60,40,130,0)', 'rgba(60,40,130,.45)']); c.fillRect(x - w * .1, y - h, w * .6, h); c.restore();
}
function pagoda(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (let i = 0; i < 5; i++) { const w = 230 - i * 26, yy = -i * 112; c.fillStyle = hgrad(c, -w / 2, w / 2, ['#ff6a4c', '#d42f2c', '#8c1c34']); c.fillRect(-w / 2, yy - 74, w, 74);
    c.fillStyle = '#fff0dc'; for (let k = 0; k < 4; k++) c.fillRect(-w / 2 + 16 + k * (w - 20) / 4, yy - 58, (w - 60) / 4, 40); c.fillStyle = '#f6b84a'; c.fillRect(-w / 2 - 14, yy - 14, w + 28, 9);
    curvedRoof(c, 0, yy - 78, w * 1.62, 42, ['#5a5a9c', '#3a3674', '#262050']); }
  c.fillStyle = '#ffd06a'; c.fillRect(-4, -700, 8, 134); for (let i = 0; i < 7; i++) c.fillRect(-15 + i, -600 - i * 12, 30 - i * 2, 6); c.restore();
}
export function torii(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const d of [-1, 1]) { c.fillStyle = hgrad(c, d * 230 - 30, d * 230 + 30, ['#ff7a52', '#e23a2a', '#971c26']); c.beginPath(); c.moveTo(d * 218 - 25, -560); c.lineTo(d * 218 + 25, -560); c.lineTo(d * 244 + 30, 0); c.lineTo(d * 244 - 30, 0); c.fill(); c.fillStyle = '#2a1c34'; c.fillRect(d * 244 - 36, -46, 72, 46); }
  c.fillStyle = vgrad(c, -480, -436, ['#ff6a45', '#b8242a']); c.fillRect(-300, -478, 600, 42); c.fillRect(-20, -570, 40, 100);
  c.fillStyle = vgrad(c, -640, -560, ['#ff7a52', '#c42a2a']); c.beginPath(); c.moveTo(-370, -634); c.quadraticCurveTo(0, -586, 370, -634); c.lineTo(352, -566); c.quadraticCurveTo(0, -540, -352, -566); c.fill();
  c.fillStyle = '#2a1c34'; c.beginPath(); c.moveTo(-392, -668); c.quadraticCurveTo(0, -612, 392, -668); c.lineTo(372, -630); c.quadraticCurveTo(0, -582, -372, -630); c.fill(); c.restore();
}
function sakura(c, x, y, r, seed) {
  const R = rng(seed); c.strokeStyle = '#5a2a4a'; c.lineCap = 'round'; c.lineWidth = r * .13; c.beginPath(); c.moveTo(x, y + r * 1.5); c.quadraticCurveTo(x - r * .1, y + r * .5, x + r * .1, y); c.stroke();
  for (let i = 0; i < 170; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, px = x + Math.cos(a) * q * 1.3, py = y + Math.sin(a) * q * .75, z = r * (.09 + R() * .13); c.fillStyle = [ '#ff9cc4', '#ffc4dc', '#ffe3ee', '#f27aae'][R() * 4 | 0]; c.globalAlpha = .85; c.beginPath(); c.arc(px, py, z, 0, TAU); c.fill(); } c.globalAlpha = 1;
}
// ---------- CỔNG ----------
const DW = 250, DH = 610;
const doors = layer(DW * 4, DH * 2, (c) => { c.scale(2, 2);
  c.fillStyle = vgrad(c, 0, DH, ['#d8302a', '#b01c22', '#7c1020']); c.fillRect(0, 0, DW * 2, DH);
  c.fillStyle = '#ffcf62'; for (let r = 0; r < 9; r++) for (let k = 0; k < 8; k++) { const x = 38 + k * 60.5, y = 46 + r * 65; if (Math.hypot(x - DW, y - DH / 2) > 175) { const g = c.createRadialGradient(x - 3, y - 4, 1, x, y, 13); g.addColorStop(0, '#fff6c4'); g.addColorStop(1, '#d08a24'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.fill(); } }
  // mặt trống đồng
  c.save(); c.translate(DW, DH / 2); const g = c.createRadialGradient(0, 0, 10, 0, 0, 160); g.addColorStop(0, '#fff0a8'); g.addColorStop(.6, '#f0b03c'); g.addColorStop(1, '#b86a1c'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 160, 0, TAU); c.fill();
  c.strokeStyle = '#8c3a14'; c.lineWidth = 4; for (const r of [152, 128, 96, 62]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  c.fillStyle = '#a8401a'; for (let i = 0; i < 14; i++) { c.save(); c.rotate(i / 14 * TAU); c.beginPath(); c.moveTo(-8, -18); c.lineTo(0, -58); c.lineTo(8, -18); c.fill(); c.restore(); }
  for (let i = 0; i < 36; i++) { c.save(); c.rotate(i / 36 * TAU); c.beginPath(); c.arc(0, -140, 5, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-6, -102); c.lineTo(0, -122); c.lineTo(6, -102); c.fill(); c.restore(); }
  for (let i = 0; i < 10; i++) { c.save(); c.rotate(i / 10 * TAU); c.beginPath(); c.moveTo(-16, -74); c.quadraticCurveTo(0, -94, 20, -80); c.quadraticCurveTo(4, -80, -4, -68); c.fill(); c.restore(); } c.restore();
  c.strokeStyle = '#ffcf62'; c.lineWidth = 9; c.strokeRect(6, 6, DW - 10, DH - 12); c.strokeRect(DW + 4, 6, DW - 10, DH - 12);
});
const frame = layer(2200, 2000, (c) => { c.scale(2, 2);
  c.translate(550, 960);
  for (const d of [-1, 1]) { const x = d * 300; c.fillStyle = hgrad(c, x - 52, x + 52, ['#ffe39a', '#e29a30', '#9a4a1a']); c.fillRect(x - 48, -650, 96, 650); c.strokeStyle = '#b8301f'; c.lineWidth = 6; c.strokeRect(x - 30, -630, 60, 600);
    c.fillStyle = '#c8302a'; for (let k = 0; k < 6; k++) { c.save(); c.translate(x, -580 + k * 100); c.rotate(Math.PI / 4); c.fillRect(-15, -15, 30, 30); c.restore(); } c.fillStyle = '#ffd77a'; c.fillRect(x - 64, -26, 128, 26); c.fillRect(x - 60, -662, 120, 20); }
  c.fillStyle = vgrad(c, -742, -645, ['#e23a2e', '#97181f']); c.fillRect(-350, -742, 700, 92); c.strokeStyle = '#ffd06a'; c.lineWidth = 7; c.strokeRect(-340, -732, 680, 72);
  c.fillStyle = '#ffd77a'; for (let i = -7; i <= 7; i++) { c.beginPath(); c.arc(i * 44, -696, i % 2 ? 9 : 16, 0, TAU); c.fill(); }
  curvedRoof(c, 0, -744, 900, 100, ['#ffb03c', '#d85a24', '#8c241c']); c.fillStyle = '#b02420'; c.fillRect(-210, -880, 420, 40); 
  curvedRoof(c, 0, -872, 0.1, 1, ['#000000', '#000000']);
  curvedRoof(c, 0, -850, 560, 70, ['#ffc24c', '#e0662a', '#8c241c']);
  c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(0, -936, 18, 0, TAU); c.fill();
});
function doorHalf(c, side, open) { // mở ra bằng phối cảnh từng lát
  const n = 50, a = open * 1.42, wv = DW * Math.cos(a), dep = Math.sin(a) * .26;
  for (let i = 0; i < n; i++) { const u = i / n, u1 = (i + 1) / n, k = 1 + dep * u, sx = side < 0 ? u * DW : DW * 2 - u1 * DW, X = side < 0 ? -DW + u * wv : DW - u1 * wv;
    c.drawImage(doors, sx * 2, 0, DW / n * 2, DH * 2, X - .5, -DH * (1 + dep * u * .5) , wv / n + 1, DH * k); }
  c.fillStyle = `rgba(40,0,16,${.5 * open})`; c.beginPath(); const e = side < 0 ? -DW + wv : DW - wv; c.moveTo(side * DW, -DH); c.lineTo(e, -DH * (1 + dep * .5)); c.lineTo(e, DH * dep * .5); c.lineTo(side * DW, 0); c.fill();
}
export function gate(c, x, y, s, open, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.globalCompositeOperation = 'lighter'; glow(c, 0, -330, 900, '#ffb04a', .35 + .5 * open); c.globalCompositeOperation = 'source-over';
  c.drawImage(frame, -550, -960, 1100, 1000);
  c.save(); c.beginPath(); c.rect(-DW, -DH - 36, DW * 2, DH + 36); c.clip(); const g = c.createRadialGradient(0, -300, 20, 0, -300, 480); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#fff3c0'); g.addColorStop(1, '#ffc050'); c.fillStyle = g; c.fillRect(-DW, -DH - 36, DW * 2, DH + 36); c.restore();
  if (open > 0) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .12, w = .05 + .035 * Math.sin(i * 2.3 + t * 1.3), R = 1500 * open; const rg = c.createRadialGradient(0, -300, 60, 0, -300, R + 61); rg.addColorStop(0, `rgba(255,236,170,${.4 * open})`); rg.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = rg; c.beginPath(); c.moveTo(0, -300); c.lineTo(Math.cos(a - w) * R, -300 + Math.sin(a - w) * R); c.lineTo(Math.cos(a + w) * R, -300 + Math.sin(a + w) * R); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  doorHalf(c, -1, open); doorHalf(c, 1, open); c.restore();
}
// ---------- GHÉP BỐI CẢNH ----------
export const FAR = 5120;
const FARDRAW = {
  danang(c, th, lit = false) { hills(c, FAR, 700, 190, rgba(th.city[1], .55), 1); skyline(c, 2300, 3180, 760, th, 4, 330); skyline(c, 4380, 5080, 760, th, 9, 260); building(c, 2650, 760, 104, 470, th, rng(3), 1); sunWheel(c, 3560, 520, 150, th); dragonBridge(c, 330, 655, 1950, lit); },
  night(c, th) { FARDRAW.danang(c, th, true); },
  hanoi(c, th) { hills(c, FAR, 700, 130, rgba(th.city[1], .5), 2.2); skyline(c, 0, 1000, 760, th, 14, 210); skyline(c, 3000, 5120, 760, th, 17, 230); thapRua(c, 520, 740, 1.15); khueVanCac(c, 1900, 770, .86); thapRua(c, 3300, 740, 1.15); },
  japan(c, th) { hills(c, FAR, 720, 120, rgba(th.city[1], .55), 4); fuji(c, 1750, 770, 1900, 600); skyline(c, 3000, 3700, 770, th, 23, 170); pagoda(c, 2560, 770, .92); for (const [x, r, s] of [[2300, 120, 1], [2840, 140, 2], [560, 130, 3], [780, 100, 4], [3900, 150, 5]]) sakura(c, x, 640, r, s); },
};
const cache = {};
export function set(name) {
  if (cache[name]) return cache[name]; const th = THEMES[name];
  return cache[name] = { th,
    sky: layer(W, H, (c) => { c.fillStyle = vgrad(c, 0, 760, th.sky); c.fillRect(0, 0, W, H); const [sx, sy, sc] = th.sun; c.globalCompositeOperation = 'lighter'; glow(c, sx, sy, 900, th.sky[3], .55); glow(c, sx, sy, 380, sc, .75); c.globalCompositeOperation = 'source-over'; c.fillStyle = sc; c.beginPath(); c.arc(sx, sy, 78, 0, TAU); c.fill();
      if (name === 'night') { const R = rng(8); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,236,200,${R() * .8})`; c.beginPath(); c.arc(R() * W, R() * 380, .8 + R() * 1.7, 0, TAU); c.fill(); } } }),
    wisp: wisps(W, 460, 31, th),
    far: layer(FAR, H, (c) => { FARDRAW[name](c, th); c.globalCompositeOperation = 'source-atop'; c.fillStyle = vgrad(c, 420, 800, [rgba(th.sky[3], 0), rgba(th.sky[3], .6)]); c.fillRect(0, 420, FAR, H - 420); }),
    s1: cloudSea(W, 330, 11, th, 74, 330, .16), s2: cloudSea(W, 330, 12, th, 110, 230), s3: cloudSea(W, 260, 13, th, 150, 130) };
}
// d: { sky, far, a, b, c } độ cuộn (px) của từng lớp
export function background(c, S, d) {
  c.drawImage(S.sky, 0, 0); tile(c, S.wisp, d.sky, 20); tile(c, S.far, d.far, 0); tile(c, S.s1, d.a, 600); tile(c, S.s2, d.b, 730);
}
export function foreground(c, S, d) { tile(c, S.s3, d.c, 850); }
export function petals(c, prog, n, seed, cols, area = W) { // prog tăng 1 = một vòng lặp
  const R = rng(seed); for (let i = 0; i < n; i++) { const k = 1 + (R() * 3 | 0), x0 = R(), y0 = R(), z = 5 + R() * 11, r = R() * TAU, col = cols[R() * cols.length | 0]; const u = mod(x0 - prog * k, 1), v = mod(y0 + prog * (R() < .5 ? 1 : 2), 1);
    c.save(); c.translate(u * (area + 80) - 40, v * (H + 60) - 30 + Math.sin(TAU * (prog * k * 2) + r) * 20); c.rotate(r + TAU * prog * k); c.globalAlpha = .9; c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, z, z * .5, 0, 0, TAU); c.fill(); c.restore(); }
}
export function sparks(c, x, y, prog, n, seed, len, a = 1) { // bụi vàng sau vó
  const R = rng(seed); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const k = 8 + (R() * 10 | 0), u = mod(R() + prog * k, 1), dy = (R() - .4) * 230, s = 5 + R() * 15, y0 = (R() - .5) * 60; const al = a * Math.sin(Math.PI * u) ** .7; glow(c, x - u * len * (.5 + R() * .6), y + y0 + dy * u, s * (1.3 - u * .6), i % 3 ? '#ffc44a' : '#ff7a3a', al); glow(c, x - u * len * .7, y + y0 + dy * u, s * .3, '#ffffff', al * .7); }
  c.restore();
}
export function streaks(c, dist, a, seed = 3) { if (a <= 0) return; const R = rng(seed); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 34; i++) { const L = 260 + R() * 560, y = R() * H, sp = 1.4 + R() * 1.6, x = W + 400 - mod(dist * sp + R() * 4000, W + 1400); const g = c.createLinearGradient(x, 0, x + L, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(.3, `rgba(255,240,200,${a * (.2 + R() * .35)})`); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(x, y, L, 1.5 + R() * 3); } c.restore(); }
export function fireworks(c, t, seed, n, a = 1) { const R = rng(seed); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const t0 = i * .42 + R() * .3, x = R() < .5 ? 100 + R() * 700 : W - 100 - R() * 700, y = 80 + R() * 230, col = ['#ffcf5a', '#ff6a4a', '#ffd9e4', '#6ae0d0'][R() * 4 | 0], u = (t - t0) / 1.7; if (u <= 0 || u >= 1) continue;
    const r = 210 * (1 - (1 - u) ** 3); glow(c, x, y, 160 * (1 - u) + 1, col, .5 * (1 - u)); for (let k = 0; k < 54; k++) { const an = k / 54 * TAU, q = r * (k % 2 ? 1 : .62); glow(c, x + Math.cos(an) * q, y + Math.sin(an) * q + 60 * u * u, 11, col, a * (1 - u) ** .8); } } c.restore(); }
export function fire(c, x, y, t, s, a) { if (a <= 0) return; const R = rng(77); c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const u = mod(R() + t * (1.1 + R() * .7), 1); glow(c, x + u * 420 * s, y + (R() - .5) * 170 * u * s - 50 * u * u * s, (22 + 62 * u) * s, u < .3 ? '#fff0a0' : u < .6 ? '#ff9a2c' : '#ff3c1c', a * (1 - u) * .75); } c.restore(); }
