import { createCanvas } from '@napi-rs/canvas';
import { TAU, lerp, rgba, vgrad } from './lib.js';

const GW = 1000, GH = 1000, OX = 450, OY = 520;
const buf = createCanvas(GW * 1.25, GH * 1.25);
const INK = '#7c2f22', RED = '#d8362f', GOLD = '#f0ae3a';
// Màu logo TDA
const BLUE = ['#2fb4f4', '#0794e3', '#066fb8'], PURPLE = ['#9a72dc', '#7952bf', '#583896'];

function taper(c, a, ra, b, rb) {
  const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = t + Math.PI / 2;
  c.beginPath();
  c.arc(a[0], a[1], ra, n, n + Math.PI); c.arc(b[0], b[1], rb, n + Math.PI, n + TAU);
  c.closePath(); c.fill();
}
function ik(h, f, l1, l2, bend) {
  let dx = f[0] - h[0], dy = f[1] - h[1], d = Math.hypot(dx, dy);
  const m = (l1 + l2) * 0.995; if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), t = Math.atan2(dy, dx) + a * bend;
  return [[h[0] + Math.cos(t) * l1, h[1] + Math.sin(t) * l1], [h[0] + dx, h[1] + dy]];
}
function leg(c, hip, foot, hind, far) {
  const [k, f] = ik(hip, foot, hind ? 112 : 108, 118, hind ? 1 : -1);
  c.fillStyle = far ? '#cfa588' : '#fbeedb';
  taper(c, hip, hind ? 58 : 44, [lerp(hip[0], k[0], .55), lerp(hip[1], k[1], .55)], hind ? 34 : 28);
  taper(c, [lerp(hip[0], k[0], .5), lerp(hip[1], k[1], .5)], hind ? 36 : 29, k, 17);
  taper(c, k, 17, f, 11);
  // vòng vàng cổ chân + móng đỏ
  const t = Math.atan2(f[1] - k[1], f[0] - k[0]);
  c.save(); c.translate(f[0], f[1]); c.rotate(t);
  c.fillStyle = far ? '#b07a2c' : GOLD; c.beginPath(); c.roundRect(-30, -15, 11, 30, 5); c.fill();
  c.fillStyle = far ? '#7e2018' : '#c62b22';
  c.beginPath(); c.moveTo(-8, -13); c.lineTo(24, -19); c.quadraticCurveTo(30, 0, 24, 17); c.lineTo(-8, 13); c.closePath(); c.fill();
  c.restore();
}
function bodyPath(c) {
  c.beginPath(); c.moveTo(-186, -34);
  c.bezierCurveTo(-150, -98, -30, -66, 62, -84);
  c.bezierCurveTo(120, -104, 158, -160, 184, -222);
  c.lineTo(262, -176);
  c.bezierCurveTo(246, -110, 214, -24, 172, 40);
  c.bezierCurveTo(140, 88, 88, 78, 48, 72);
  c.bezierCurveTo(-20, 62, -70, 48, -108, 78);
  c.bezierCurveTo(-196, 96, -222, 22, -186, -34); c.closePath();
}
function headPath(c) {
  c.beginPath(); c.moveTo(178, -206);
  c.bezierCurveTo(182, -262, 240, -272, 272, -246);
  c.bezierCurveTo(300, -224, 332, -196, 352, -172);
  c.bezierCurveTo(364, -150, 350, -130, 326, -132);
  c.bezierCurveTo(300, -128, 280, -134, 262, -142);
  c.bezierCurveTo(232, -146, 196, -160, 178, -206); c.closePath();
}
function swirl(c, x, y, r, dir, rot, col, lw, turns = 1.7) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= 40; i++) { const u = i / 40, a = rot + dir * u * turns * TAU, q = r * (1 - u * .9);
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.stroke();
}
// Bông hoa 5 cánh của logo TDA: cánh bo tròn, hơi xoáy, lỗ tròn ở giữa
function tda(c, x, y, r, rot, cols, shadow = true) {
  const petals = () => { c.beginPath(); for (let i = 0; i < 5; i++) { // mỗi cánh là một khối bo tròn hai đầu
      const b = rot + i / 5 * TAU, w = r * .245, L = r * .8, nx = -Math.sin(b), ny = Math.cos(b), tx = x + Math.cos(b) * L, ty = y + Math.sin(b) * L;
      c.moveTo(x + nx * w, y + ny * w); c.lineTo(tx + nx * w, ty + ny * w); c.arc(tx, ty, w, b + 1.5708, b - 1.5708, true); c.lineTo(x - nx * w, y - ny * w); c.arc(x, y, w, b - 1.5708, b + 1.5708, true); c.closePath(); } };
  if (shadow) { c.save(); c.translate(r * .07, r * .1); petals(); c.fillStyle = 'rgba(70,60,110,.28)'; c.fill(); c.restore(); }
  petals(); const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, cols[0]); g.addColorStop(.5, cols[1]); g.addColorStop(1, cols[2]); c.fillStyle = g; c.fill();
  c.fillStyle = '#fdf3e4'; c.beginPath(); c.arc(x, y, r * .16, 0, TAU); c.fill();
}
// Vòng 5 bông như logo
function tdaRing(c, x, y, R, r, rot) { [BLUE, PURPLE, BLUE, PURPLE, BLUE].forEach((col, i) => { const a = rot + i / 5 * TAU; tda(c, x + Math.cos(a) * R, y + Math.sin(a) * R, r, a * 1.3, col); }); }
function flower(c, x, y, r, rot = 0) {
  for (let i = 0; i < 6; i++) { const a = rot + i / 6 * TAU;
    c.fillStyle = i % 2 ? RED : '#f0634a'; c.beginPath();
    c.ellipse(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .5, r * .33, a, 0, TAU); c.fill();
    c.strokeStyle = '#ffe3b0'; c.lineWidth = 2; c.stroke(); }
  c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, r * .3, 0, TAU); c.fill();
}
function horn(c, cx, cy, far) {
  const N = 44, P = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = -.12 + u * 1.62 * Math.PI, r = lerp(80, 40, u);
    P.push([cx + Math.cos(a) * r, cy - Math.sin(a) * r, lerp(25, 4, u ** 1.15)]); }
  const cols = far ? ['#9a5a22', '#7d221d'] : ['#e9a437', '#cf3a2c', '#f6d58b', '#1f8783'];
  for (let i = 0; i < N; i++) { c.fillStyle = far ? cols[(i >> 2) % 2] : cols[(i >> 1) % 4]; taper(c, P[i], P[i][2], P[i + 1], P[i + 1][2]); }
  if (!far) { c.strokeStyle = 'rgba(255,248,220,.65)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
    for (let i = 1; i < N - 4; i++) { const p = P[i], a = -.12 + i / N * 1.62 * Math.PI; c.lineTo(p[0] + Math.cos(a) * p[2] * .5, p[1] - Math.sin(a) * p[2] * .5); } c.stroke(); }
}
export function ribbon(ctx, x, y, len, amp, ph, w, cols, rise = 0) {
  const N = 90, up = [], dn = [];
  for (let i = 0; i <= N; i++) { const u = i / N;
    const px = x - u * len, py = y + rise * u + amp * (u ** .8) * Math.sin(TAU * (u * 1.25 - ph)) + amp * .3 * u * Math.sin(TAU * (u * 2.6 - ph * 2) + 1);
    const ww = w * (.35 + .65 * Math.sin(Math.PI * Math.min(1, u * 1.02 + .06)) ** .6) * (.62 + .38 * Math.cos(TAU * (u * 1.9 - ph)));
    up.push([px, py - ww]); dn.push([px + ww * .4, py + ww]); }
  const shape = (a, b) => { ctx.beginPath(); a.forEach((p) => ctx.lineTo(...p)); for (let i = N; i >= 0; i--) ctx.lineTo(...b[i]); ctx.closePath(); };
  const g = ctx.createLinearGradient(x, 0, x - len, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  shape(up, dn); ctx.fillStyle = g; ctx.fill();
  const mid = up.map((p, i) => { const k = .5 + .42 * Math.sin(TAU * (i / N * 1.9 - ph)); return [lerp(p[0], dn[i][0], k), lerp(p[1], dn[i][1], k)]; });
  shape(up, mid); ctx.fillStyle = 'rgba(255,246,214,.30)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,160,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); dn.forEach((p) => ctx.lineTo(...p)); ctx.stroke();
}
// cyc: pha phi nước đại (1 = một nhịp); run: 0 đứng yên .. 1 phi; ph: pha dải lụa; blink 0..1
export function goat(ctx, x, y, s, { cyc = 0, run = 1, ph = 0, rot = 0, breathe = 0, blink = 0, tint = '#ff7a4a' } = {}) {
  const c = buf.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, buf.width, buf.height);
  c.setTransform(1.25, 0, 0, 1.25, OX * 1.25, OY * 1.25);
  const w = TAU * cyc, bob = run * 15 * Math.sin(w + .6), pitch = run * .075 * Math.sin(w - .7) + rot;
  const foot = (hip, off, standX, hind) => {
    const a = w - off * TAU, reach = hind ? 150 : 158;
    const gx = hip[0] + (hind ? -14 : 24) + reach * Math.cos(a), lift = Math.max(0, -Math.sin(a));
    const gy = 188 + 34 * Math.sin(a) - lift * 66 - Math.abs(Math.cos(a)) * 46;
    return [lerp(hip[0] + standX, gx, run), lerp(248 - breathe * 2, gy, run)];
  };
  const hh = [-128, 22], sh = [116, 30], hf = [-108, 18], sf = [134, 26];
  leg(c, hf, foot(hf, .09, 26, true), true, true); leg(c, sf, foot(sf, .57, 26, false), false, true);
  // đuôi
  const tw = Math.sin(w * (run ? 1 : 0) + ph * TAU) * 10;
  c.fillStyle = '#f7d9a8'; c.beginPath(); c.moveTo(-168, -52); c.bezierCurveTo(-196, -96, -244, -104 + tw, -262, -82 + tw);
  c.bezierCurveTo(-240, -72 + tw, -232, -40, -184, -20); c.closePath(); c.fill();
  c.fillStyle = RED; c.beginPath(); c.moveTo(-226, -92 + tw * .8); c.quadraticCurveTo(-250, -104 + tw, -262, -82 + tw); c.quadraticCurveTo(-246, -74 + tw, -230, -66 + tw * .7); c.closePath(); c.fill();
  const hr = run * .07 * Math.sin(w + 1.7) + breathe * .012;
  c.save(); c.translate(190, -170); c.rotate(hr); c.translate(-190, 170); horn(c, 176, -262, true); c.restore();
  // thân
  bodyPath(c); c.fillStyle = vgrad(c, -220, 90, ['#fffaf0', '#fdeed8', '#f3cfa4']); c.fill();
  leg(c, hh, foot(hh, 0, -18, true), true, false); leg(c, sh, foot(sh, .48, 6, false), false, false);
  // hoa văn, chỉ vẽ lên phần thân
  c.save(); bodyPath(c); c.clip();
  tdaRing(c, -108, 6, 62, 32, -1.57);
  tda(c, 6, -22, 30, .5, PURPLE); tda(c, 46, 40, 22, 1.2, BLUE);
  tda(c, 128, 6, 40, .8, BLUE); tda(c, 182, -108, 24, 2.4, PURPLE);
  c.strokeStyle = 'rgba(240,174,58,.9)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-190, 60); c.bezierCurveTo(-120, 30, -80, 86, -10, 50); c.bezierCurveTo(40, 26, 80, 80, 150, 50); c.stroke();
  c.restore();
  // vòng cổ + chuông
  c.lineCap = 'round'; c.strokeStyle = RED; c.lineWidth = 17; c.beginPath(); c.moveTo(126, -128); c.quadraticCurveTo(182, -92, 232, -104); c.stroke();
  c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  c.fillStyle = GOLD; c.beginPath(); c.arc(202, -78, 17, 0, TAU); c.fill(); c.fillStyle = INK; c.fillRect(190, -76, 24, 4);
  // đầu
  c.save(); c.translate(190, -170); c.rotate(hr); c.translate(-190, 170);
  c.fillStyle = '#f2c98e'; const bw = run * -26 + 3 * Math.sin(ph * TAU);
  c.beginPath(); c.moveTo(284, -140); c.bezierCurveTo(286, -100, 284 + bw, -84, 276 + bw, -58); c.bezierCurveTo(300 + bw * .6, -76, 326, -100, 326, -136); c.closePath(); c.fill();
  headPath(c); c.fillStyle = vgrad(c, -270, -125, ['#fffdf6', '#fdeed8', '#f2c8a0']); c.fill();
  c.save(); headPath(c); c.clip(); c.fillStyle = 'rgba(240,120,90,.35)'; c.beginPath(); c.arc(274, -160, 24, 0, TAU); c.fill();
  tda(c, 226, -176, 22, .4, PURPLE, false); c.restore();
  c.fillStyle = RED; c.beginPath(); c.moveTo(268, -246); c.quadraticCurveTo(288, -226, 284, -210); c.quadraticCurveTo(262, -222, 268, -246); c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(346, -146); c.quadraticCurveTo(326, -138, 306, -146); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.ellipse(347, -164, 5, 3.4, .8, 0, TAU); c.fill();
  // mắt
  if (blink > .5) { c.lineWidth = 5; c.beginPath(); c.moveTo(250, -202); c.quadraticCurveTo(262, -194, 275, -202); c.stroke(); }
  else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(262, -204, 15, 13, .2, 0, TAU); c.fill();
    c.fillStyle = '#3a1712'; c.beginPath(); c.arc(266, -203, 9.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(269, -207, 3.4, 0, TAU); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(245, -208); c.quadraticCurveTo(260, -224, 280, -209); c.stroke(); }
  horn(c, 160, -258, false);
  // tai
  c.save(); c.translate(206, -214); c.rotate(run * (.2 + .16 * Math.sin(w)) + .1); c.fillStyle = '#fbe6cb';
  c.beginPath(); c.moveTo(6, -10); c.bezierCurveTo(-30, -26, -72, -10, -86, 14); c.bezierCurveTo(-54, 24, -14, 22, 6, 8); c.closePath(); c.fill();
  c.fillStyle = '#ee9c82'; c.beginPath(); c.moveTo(-6, -2); c.bezierCurveTo(-30, -12, -56, -2, -70, 10); c.bezierCurveTo(-44, 14, -18, 12, -6, 4); c.fill(); c.restore();
  c.restore();
  // ánh sáng: rìa trên sáng, phần dưới hắt màu trời
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, buf.height * .22, 0, buf.height * .8);
  g.addColorStop(0, 'rgba(255,250,225,.28)'); g.addColorStop(.45, rgba(tint, 0)); g.addColorStop(1, rgba(tint, .55));
  c.fillStyle = g; c.fillRect(0, 0, buf.width, buf.height); c.globalCompositeOperation = 'source-over';

  ctx.save(); ctx.translate(x, y + bob * s); ctx.scale(s, s); ctx.rotate(pitch);
  const L = lerp(330, 860, run), A = lerp(26, 80, run), R = lerp(190, -30, run);
  ribbon(ctx, 150, -96, L * .92, A, ph + .45, 24, ['#7952bf', '#b49cf0', '#ffd98a', '#f7a24a'], R * .8 - 40 * run);
  ctx.drawImage(buf, -OX, -OY, GW, GH);
  ribbon(ctx, 146, -108, L, A, ph, 27, ['#0794e3', '#5fd0ff', '#ffe08a', '#ffb0c8'], R);
  ctx.restore();
}
// Dê nhìn từ phía sau, dùng khi lao vào cổng
export function goatBack(ctx, x, y, s, { cyc = 0, ph = 0, tint = '#ff7a4a', roll = 0 } = {}) {
  const c = buf.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, buf.width, buf.height);
  c.setTransform(1.25, 0, 0, 1.25, OX * 1.25, OY * 1.25);
  const w = TAU * cyc, bob = 20 * Math.sin(w + .6);
  // chân: co lên rồi đạp xuống, nhìn từ sau nên chủ yếu đổi chiều cao và độ lớn
  const bleg = (d, off, front) => { const a = w - off * TAU, up = Math.max(0, Math.sin(a)), k = front ? .72 : 1, hx = d * (front ? 48 : 60), fy = 238 - up * (front ? 120 : 96), kick = Math.max(0, Math.cos(a));
    const hip = [hx, 52], knee = [d * (front ? 58 : 84), lerp(52, fy, .54)], f = [d * (front ? 46 : 58) + d * up * 12, fy];
    c.fillStyle = front ? '#cfa588' : vgrad(c, 0, 240, ['#fff4e2', '#f6d6b0']);
    taper(c, hip, 56 * k, [lerp(hip[0], knee[0], .7), lerp(hip[1], knee[1], .7)], 34 * k); taper(c, [lerp(hip[0], knee[0], .6), lerp(hip[1], knee[1], .6)], 37 * k, knee, 21 * k); taper(c, knee, 21 * k, f, 14 * k);
    c.fillStyle = front ? '#b07a2c' : GOLD; c.beginPath(); c.roundRect(f[0] - 18 * k, f[1] - 24, 36 * k, 12, 5); c.fill();
    const q = 1 + kick * .35; c.fillStyle = front ? '#7e2018' : '#c62b22'; c.beginPath(); c.roundRect(f[0] - 20 * k * q, f[1] - 9, 18.5 * k * q, 30 * q * k, [4, 4, 8, 8]); c.roundRect(f[0] + 1.5 * k * q, f[1] - 9, 18.5 * k * q, 30 * q * k, [4, 4, 8, 8]); c.fill(); };
  bleg(-1, .48, true); bleg(1, .57, true);
  // cổ + đầu ở phía trước, nhô lên sau mông
  const hy = 9 * Math.sin(w + 1.9), hx = 7 * Math.sin(w * .5 * 0 + ph * TAU);
  c.save(); c.translate(hx, hy);
  c.fillStyle = vgrad(c, -260, -60, ['#f6dcb8', '#e2b98e']); c.beginPath(); c.moveTo(-46, -230); c.bezierCurveTo(-56, -170, -84, -130, -92, -60); c.lineTo(92, -60); c.bezierCurveTo(84, -130, 56, -170, 46, -230); c.closePath(); c.fill();
  for (const d of [-1, 1]) { // tai
    c.fillStyle = '#fbe6cb'; c.beginPath(); c.moveTo(d * 40, -226); c.bezierCurveTo(d * 70, -240, d * 118, -226, d * 136, -196 + hy * .6); c.bezierCurveTo(d * 104, -186, d * 62, -192, d * 40, -204); c.closePath(); c.fill(); }
  c.fillStyle = vgrad(c, -290, -160, ['#fffaf0', '#f7dcb6']); c.beginPath(); c.ellipse(0, -226, 57, 64, 0, 0, TAU); c.fill();
  const cols = ['#e9a437', '#cf3a2c', '#f6d58b', '#1f8783'], N = 44;
  for (const d of [-1, 1]) { const P = []; for (let i = 0; i <= N; i++) { const u = i / N, a = Math.PI * (1 - u * 1.62), q = lerp(78, 38, u); P.push([d * (100 + Math.cos(a) * q), -262 - Math.sin(a) * q, lerp(25, 4, u ** 1.15)]); }
    for (let i = 0; i < N; i++) { c.fillStyle = cols[(i >> 1) % 4]; taper(c, P[i], P[i][2], P[i + 1], P[i + 1][2]); }
    c.strokeStyle = 'rgba(255,248,220,.6)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (let i = 2; i < N - 6; i++) c.lineTo(P[i][0], P[i][1] - P[i][2] * .45); c.stroke(); }
  c.strokeStyle = RED; c.lineWidth = 18; c.beginPath(); c.moveTo(-62, -140); c.quadraticCurveTo(0, -112, 62, -140); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  c.restore();
  // lưng + mông
  const rump = () => { c.beginPath(); c.moveTo(0, -122); c.bezierCurveTo(74, -122, 118, -66, 122, 4); c.bezierCurveTo(126, 74, 84, 112, 40, 108); c.quadraticCurveTo(0, 96, -40, 108); c.bezierCurveTo(-84, 112, -126, 74, -122, 4); c.bezierCurveTo(-118, -66, -74, -122, 0, -122); c.closePath(); };
  rump(); c.fillStyle = vgrad(c, -122, 110, ['#fffaf0', '#fdeed8', '#efc79a']); c.fill();
  bleg(-1, 0, false); bleg(1, .09, false);
  c.save(); rump(); c.clip(); for (const d of [-1, 1]) { tdaRing(c, d * 66, 14, 44, 24, d * .6); tda(c, d * 26, -84, 20, d, d > 0 ? PURPLE : BLUE); }
  c.strokeStyle = 'rgba(190,120,80,.4)'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(5, 40, 0, 104); c.stroke(); c.restore();
  const tw = Math.sin(w) * 16; c.fillStyle = '#f7d9a8'; c.beginPath(); c.moveTo(-24, -34); c.bezierCurveTo(-34, -80, -20 + tw, -120, tw, -142); c.bezierCurveTo(22 + tw, -118, 34, -80, 24, -34); c.quadraticCurveTo(0, -20, -24, -34); c.fill();
  c.fillStyle = RED; c.beginPath(); c.moveTo(-19 + tw * .75, -108); c.quadraticCurveTo(tw - 10, -128, tw, -142); c.quadraticCurveTo(12 + tw, -128, 20 + tw * .75, -108); c.quadraticCurveTo(tw, -98, -19 + tw * .75, -108); c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, buf.height * .22, 0, buf.height * .8); g.addColorStop(0, 'rgba(255,250,225,.35)'); g.addColorStop(.4, rgba(tint, .05)); g.addColorStop(1, rgba(tint, .5)); c.fillStyle = g; c.fillRect(0, 0, buf.width, buf.height); c.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(x, y + bob * s); ctx.scale(s, s); ctx.rotate(roll + .03 * Math.sin(w)); ctx.drawImage(buf, -OX, -OY, GW, GH);
  // hai dải lụa bay ngược về phía người xem
  for (const d of [1, -1]) { ctx.save(); ctx.scale(d, 1); ctx.translate(-58, -128); ctx.rotate(-.42); ribbon(ctx, 0, 0, 640, 70, ph + (d > 0 ? 0 : .4), 34, d > 0 ? ['#0794e3', '#5fd0ff', '#ffe08a', '#ffb0c8'] : ['#7952bf', '#b49cf0', '#ffd98a', '#f7a24a'], 60); ctx.restore(); }
  ctx.restore();
}
// Dê nhìn chính diện, dùng khi dê quay ra chào khán giả. bow: cúi chào 0..1, rear: chồm lên 0..1
export function goatFront(ctx, x, y, s, { bow = 0, rear = 0, ph = 0, tint = '#ff7a4a', blink = 0, smile = 0 } = {}) {
  const c = buf.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, buf.width, buf.height);
  c.setTransform(1.25, 0, 0, 1.25, OX * 1.25, OY * 1.25);
  const lift = 80 * rear; // thân nâng lên khi chồm
  const leg = (d, back) => { const k = back ? .74 : 1, hip = [d * (back ? 62 : 52), (back ? 40 : 60) - lift * (back ? .4 : 1)], foot = back ? [d * 66, 240] : [d * (56 + 30 * rear), 246 - 170 * rear], knee = back ? [d * 74, lerp(hip[1], 240, .5)] : [d * (66 + 40 * rear), lerp(hip[1], foot[1], .5) + 30 * rear];
    c.fillStyle = back ? '#d6ab8c' : vgrad(c, hip[1], 250, ['#fff4e2', '#f4d2aa']); taper(c, hip, 34 * k, knee, 21 * k); taper(c, knee, 21 * k, foot, 14 * k);
    c.fillStyle = back ? '#b07a2c' : GOLD; c.beginPath(); c.roundRect(foot[0] - 17 * k, foot[1] - 26, 34 * k, 11, 5); c.fill();
    c.fillStyle = back ? '#7e2018' : '#c62b22'; c.beginPath(); c.roundRect(foot[0] - 19 * k, foot[1] - 12, 17.5 * k, 26 * k, [4, 4, 8, 8]); c.roundRect(foot[0] + 1.5 * k, foot[1] - 12, 17.5 * k, 26 * k, [4, 4, 8, 8]); c.fill(); };
  leg(-1, true); leg(1, true);
  // ngực + thân nhìn từ trước
  c.save(); c.translate(0, -lift);
  const chest = () => { c.beginPath(); c.ellipse(0, 20, 108, 122, 0, 0, TAU); };
  chest(); c.fillStyle = vgrad(c, -100, 140, ['#fffaf0', '#fdeed8', '#efc79a']); c.fill();
  c.save(); chest(); c.clip(); tda(c, 0, 34, 46, -1.57, BLUE); tda(c, -78, -26, 26, .4, PURPLE); tda(c, 78, -26, 26, 1.1, PURPLE); tda(c, -62, 96, 20, 1, BLUE); tda(c, 62, 96, 20, 2, BLUE); c.restore();
  c.restore();
  leg(-1, false); leg(1, false);
  c.save(); c.translate(0, -lift);
  // cổ + vòng cổ
  c.fillStyle = vgrad(c, -190, -60, ['#fbe9cf', '#f2d2a8']); c.beginPath(); c.moveTo(-46, -170 + bow * 40); c.lineTo(46, -170 + bow * 40); c.lineTo(70, -70); c.lineTo(-70, -70); c.closePath(); c.fill();
  c.strokeStyle = RED; c.lineWidth = 18; c.beginPath(); c.moveTo(-64, -96); c.quadraticCurveTo(0, -66, 64, -96); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
  c.fillStyle = GOLD; c.beginPath(); c.arc(0, -66, 18, 0, TAU); c.fill(); c.fillStyle = INK; c.fillRect(-12, -64, 24, 4);
  // đầu: cúi chào = hạ xuống và ngắn lại theo phối cảnh
  c.translate(0, bow * 62); c.scale(1, 1 - .2 * bow); c.translate(0, 0);
  for (const d of [-1, 1]) { c.fillStyle = '#fbe6cb'; c.beginPath(); c.moveTo(d * 50, -238); c.bezierCurveTo(d * 84, -252, d * 128, -240, d * 146, -212 - 6 * Math.sin(ph * TAU)); c.bezierCurveTo(d * 112, -200, d * 72, -206, d * 50, -216); c.closePath(); c.fill();
    c.fillStyle = '#ee9c82'; c.beginPath(); c.moveTo(d * 58, -230); c.bezierCurveTo(d * 86, -238, d * 114, -230, d * 128, -214); c.bezierCurveTo(d * 100, -210, d * 74, -214, d * 58, -222); c.fill(); }
  const cols = ['#e9a437', '#cf3a2c', '#f6d58b', '#1f8783'], N = 44;
  for (const d of [-1, 1]) { const P = []; for (let i = 0; i <= N; i++) { const u = i / N, a = Math.PI * (1 - u * 1.62), q = lerp(74, 36, u); P.push([d * (92 + Math.cos(a) * q), -286 - Math.sin(a) * q, lerp(24, 4, u ** 1.15)]); }
    for (let i = 0; i < N; i++) { c.fillStyle = cols[(i >> 1) % 4]; taper(c, P[i], P[i][2], P[i + 1], P[i + 1][2]); } }
  const face = () => { c.beginPath(); c.moveTo(0, -300); c.bezierCurveTo(52, -300, 70, -268, 66, -224); c.bezierCurveTo(62, -184, 42, -152, 34, -132); c.bezierCurveTo(24, -112, -24, -112, -34, -132); c.bezierCurveTo(-42, -152, -62, -184, -66, -224); c.bezierCurveTo(-70, -268, -52, -300, 0, -300); c.closePath(); };
  c.fillStyle = '#f2c98e'; c.beginPath(); c.moveTo(-16, -124); c.quadraticCurveTo(0, -60, 16, -124); c.fill(); // râu
  face(); c.fillStyle = vgrad(c, -300, -112, ['#fffdf6', '#fdeed8', '#f2c8a0']); c.fill();
  c.save(); face(); c.clip(); tda(c, 0, -276, 20, -1.57, PURPLE, false); c.fillStyle = 'rgba(240,120,90,.35)'; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 44, -190, 18, 0, TAU); c.fill(); } c.restore();
  const shut = blink > .5 || bow > .5;
  for (const d of [-1, 1]) { const ex = d * 30, ey = -220; c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round';
    if (shut) { c.beginPath(); c.moveTo(ex - 13, ey); c.quadraticCurveTo(ex, ey + 10, ex + 13, ey); c.stroke(); }
    else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, 14, 15, 0, 0, TAU); c.fill(); c.fillStyle = '#3a1712'; c.beginPath(); c.arc(ex, ey + 2, 9.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 3, ey - 2, 3.4, 0, TAU); c.fill(); }
    c.beginPath(); c.moveTo(ex - d * 16, ey - 20); c.quadraticCurveTo(ex, ey - 30, ex + d * 14, ey - 24); c.stroke(); }
  c.fillStyle = INK; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 11, -146, 5, 3.5, d * .5, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -130); c.quadraticCurveTo(0, -122 + 8 * smile, 14, -130); c.stroke();
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, buf.height * .22, 0, buf.height * .8); g.addColorStop(0, 'rgba(255,250,225,.3)'); g.addColorStop(.45, rgba(tint, 0)); g.addColorStop(1, rgba(tint, .45)); c.fillStyle = g; c.fillRect(0, 0, buf.width, buf.height); c.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const d of [1, -1]) { ctx.save(); ctx.scale(d, 1); ctx.translate(-50, -110 - lift); ctx.rotate(.18 - .25 * rear); ribbon(ctx, 0, 0, 560, 60, ph + (d > 0 ? 0 : .4), 30, d > 0 ? ['#0794e3', '#5fd0ff', '#ffe08a', '#ffb0c8'] : ['#7952bf', '#b49cf0', '#ffd98a', '#f7a24a'], 40); ctx.restore(); }
  ctx.drawImage(buf, -OX, -OY, GW, GH); ctx.restore();
}
