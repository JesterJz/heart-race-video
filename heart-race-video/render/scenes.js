import { W, H, TAU, clamp, lerp, ease, seg, glow, rgba, rng, mod, layer, vgrad } from './lib.js';
import { goat, goatBack } from './goat.js';
import { FAR, THEMES, set, puff, background, foreground, petals, sparks, streaks, gate, fireworks, fire, MOUTH, lantern, torii } from './world.js';
export const GOLDCOL = ['#ffd25a', '#ff8a4a', '#fff0b0'], PINK = ['#ffc4dc', '#ff9cc4', '#fff0f6'];
const RUN = 12, BEAT = 6, IDLE = 8;
// idleFar: vị trí nền khi dê đứng; far0: nền lúc t=0, chọn sao cho biểu tượng đi vào khung hình ngay sau khi đổi cảnh
const PLACES = { danang: { far0: 0, idleFar: 0 }, hanoi: { far0: -1350, idleFar: -60 }, japan: { far0: -1250, idleFar: 300 } };

// ---------- VŨ ĐẠO CỦA DÊ: giống hệt nhau ở mọi địa điểm để đổi cảnh không bị lệch hình ----------
const KEYS = [[0, 0], [1.8, 3.36], [2.9, 3.64], [4.4, 6.36], [5.15, 6.64], [6, 8]];
function cycRaw(t) { const n = Math.floor(t / BEAT), u = t - n * BEAT; let i = 0; while (i < KEYS.length - 2 && u > KEYS[i + 1][0]) i++; const [a, b] = [KEYS[i], KEYS[i + 1]]; return n * 8 + lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])); }
const cycOf = (t) => { let s = 0; for (let i = -4; i <= 4; i++) s += cycRaw(t + i * .022); return s / 9; };
const LEAPS = [[1.8, 2.9, 185], [4.4, 5.15, 105]];
function dance(t) {
  const u = mod(t, BEAT), a = u / BEAT * TAU; let up = 0, rot = 0;
  for (const [t0, t1, h] of LEAPS) { const k = seg(u, t0, t1); if (k > 0 && k < 1) { up += h * Math.sin(Math.PI * k); rot -= .0013 * h * Math.sin(TAU * k); } }
  const lane = Math.sin(a + 2.4); // gần / xa người xem
  const surge = 330 * (Math.sin(a - 2.46) - Math.sin(-2.46)) + 80 * (Math.sin(2 * a + 1) - Math.sin(1)), sx = 70 * Math.sin(a - 2.46) + 25 * Math.sin(2 * a + 1);
  return { surge: surge - sx, x: 1110 + sx, y: 588 + 34 * lane - up, s: .93 + .085 * lane, up, rot, cyc: cycOf(t), ph: t / BEAT * 5 };
}
function camera(c, d, f) { // góc máy bám theo dê
  const z = 1.085 + .03 * Math.sin((d.x - 1110) / 330), dx = clamp((d.x - 1110) * .11, -60, 60), dy = clamp(d.up * .2, 0, 38);
  c.save(); c.translate(W / 2 - dx, H / 2 + dy); c.scale(z, z); c.translate(-W / 2, -H / 2); f(); c.restore();
}
function landing(c, t, d) { const u = mod(t, BEAT); for (const [, t1, h] of LEAPS) { const k = (u - t1) / .55; if (k <= 0 || k >= 1) continue; const R = rng(t1 * 100); for (let i = 0; i < 16; i++) { const a = Math.PI * (1 + R()), q = (60 + 250 * (1 - (1 - k) ** 2)) * (.5 + R() * .6); glow(c, d.x + Math.cos(a) * q * 1.4, d.y + 225 * d.s + Math.sin(a) * q * .45, 46 * (h / 150) * (1 - k * .4), '#fff2d8', .5 * (1 - k)); } } }
function dress(c, name, t, k = 0) { // vật trang trí lướt qua
  const p = t / RUN;
  if (name === 'hanoi') for (let i = 0; i < 12; i++) { const x = mod(i * 853 + 300 - p * 10240 - k * .8, 10240) - 300, a = clamp((x - 640) / 240); if (a <= 0 || x > W + 200) continue; c.save(); c.globalAlpha = a; lantern(c, x, 160 + (i % 3) * 58 + 9 * Math.sin(TAU * p * 3 + i), 1 + (i % 2) * .3); c.restore(); }
  if (name === 'japan') { const x = mod(4300 - p * 10240 - k + 700, 10240) - 700; if (x < W + 700) torii(c, x, 880, 1.2); }
}
const run = (name) => (c, t) => {
  const S = set(name), p = t / RUN, d = dance(t), k = d.surge, o = { sky: p * W + k * .1, far: PLACES[name].far0 + p * FAR + k * .35, a: p * 3 * W + k * .7, b: p * 6 * W + k * .9, c: p * 9 * W + k * 1.1 };
  camera(c, d, () => {
    background(c, S, o); dress(c, name, t, k); petals(c, p * 2, name === 'japan' ? 80 : 32, 5, name === 'japan' ? PINK : GOLDCOL);
    streaks(c, 0, 0); sparks(c, d.x - 60, d.y + 215 * d.s, p * 2, 80, 6, 900, .9); landing(c, t, d);
    goat(c, d.x, d.y, d.s, { cyc: d.cyc, ph: d.ph, rot: d.rot, tint: S.th.tint }); foreground(c, S, o);
  });
};
const idle = (name) => (c, t) => {
  const S = set(name), p = t / IDLE, d = dance(0), o = { sky: 0, far: PLACES[name].idleFar, a: 0, b: 0, c: 0 };
  camera(c, d, () => {
    background(c, S, o); petals(c, p, name === 'japan' ? 60 : 26, 5, name === 'japan' ? PINK : GOLDCOL);
    goat(c, d.x, d.y + 14, d.s, { run: 0, ph: p * 3, breathe: Math.sin(TAU * p * 3), blink: [2.2, 5.6, 5.9].some((b) => t > b && t < b + .14) ? 1 : 0, tint: S.th.tint }); foreground(c, S, o);
  });
};
// ---------- VỀ ĐÍCH ----------
export const CUT = 2.5, LEN = 9.6, VY = 490;
export const NT = THEMES.night;
export const lumps = Array.from({ length: 6 }, (_, k) => layer(760, 420, (c) => { const R = rng(40 + k), ps = []; for (let i = 0; i < 34; i++) { const u = R() * 2 - 1; ps.push([380 + u * 270, 400 - R() * 190 * (1 - u * u) - 60, (46 + R() * 58) * (1 - .45 * u * u)]); } ps.sort((a, b) => a[1] - b[1]); for (const [x, y, r] of ps) puff(c, x, y, r, NT, .95);
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = vgrad(c, 130, 400, [rgba(NT.lo, 0), rgba(NT.lo, .42)]); c.fillRect(0, 0, 760, 420); c.globalCompositeOperation = 'destination-out'; c.fillStyle = vgrad(c, 300, 420, ['rgba(0,0,0,0)', 'rgba(0,0,0,1)']); c.fillRect(0, 300, 760, 120); }));
export const lampImg = layer(400, 400, (c) => { c.translate(200, 190); lantern(c, 0, 0, 1.5); });
export function cloudWhip(c, k) { // mây ập qua ống kính để đổi góc máy
  if (k <= 0 || k >= 1) return; const R = rng(9), b = Math.sin(Math.PI * k);
  c.fillStyle = rgba(NT.hi, clamp(b * 1.9 - .8)); c.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) { const s = 1.5 + R() * 1.8, x = lerp(W + 200 + R() * 2600, -1400 - (1 - R()) * 2600, k), y = R() * (H + 300) - 260; c.globalAlpha = clamp(b * 2.4); c.drawImage(lumps[i % 6], x, y, 760 * s, 420 * s); } c.globalAlpha = 1;
}
export function dash(c, t) { // chạy nhanh ngang Cầu Rồng ban đêm
  const S = set('night'), q = 1.9 * t, o = { sky: q * 213, far: -200 + q * 300, a: q * 700, b: q * 1300, c: q * 1950 }, k = ease(seg(t, 1.5, 2.6)), up = 250 * Math.sin(Math.PI / 2 * k);
  const d = { x: lerp(820, 1060, ease(seg(t, 0, 1.5))) + 900 * k * k, up, y: 590 - up, s: .95 + .1 * k };
  camera(c, { x: Math.min(d.x, 1500), up }, () => {
    background(c, S, o); fireworks(c, t + .9, 21, 14); fire(c, MOUTH[0] - o.far, MOUTH[1], t, 1, ease(seg(t, .1, .6)) * (1 - ease(seg(t, 1.5, 1.9)))); petals(c, t * .1, 34, 5, GOLDCOL); streaks(c, q * 900, .95);
    sparks(c, d.x - 60, d.y + 205, t / 6, 120, 6, 1200, 1 - k); goat(c, d.x, d.y, d.s, { cyc: k > 0 ? 2.05 * 1.5 + .28 + .12 * k : t * 2.27, ph: t * 1.3, rot: -.3 * k, tint: S.th.tint }); foreground(c, S, o);
  });
}
export const FIELD = (() => { const R = rng(71); return Array.from({ length: 300 }, (_, i) => { const side = i % 2 ? 1 : -1; return { x: side * (120 + R() ** .9 * 5600), z: R() * 8, s: .8 + R() * .9, k: i % 6, dy: R() * 60 }; }); })();
function corridor(c, t) { // t tính từ lúc đổi góc máy; mọi vật có độ sâu z, kích thước = 1/z
  const S = set('night'), V = 1.06, trav = V * t, gz = Math.max(.5, 8 - trav), gs = 2 / gz, G = lerp(700, 590, ease(seg(t, 4.8, 7))), open = ease(seg(t, 2.6, 4.7));
  const roll = .012 * Math.sin(t * 1.7) * (1 - seg(t, 4, 5.5)); c.save(); c.translate(1280, VY); c.rotate(roll); c.scale(1.03, 1.03); c.translate(-1280, -VY);
  const z0 = 1 + .022 * t; c.save(); c.translate(1280, VY); c.scale(z0, z0); c.translate(-1280, -VY); c.drawImage(S.sky, 0, 0); c.drawImage(S.wisp, 0, 0); c.drawImage(S.far, -25, -150); c.drawImage(S.s1, 0, 520); c.drawImage(S.s2, 0, 610); c.restore();
  fireworks(c, t + 1, 33, 22); glow(c, 1280, VY + 20, 900, '#ffb04a', .35 + .3 * open);
  c.fillStyle = vgrad(c, VY + 40, H, [rgba(NT.hi, 0), rgba(NT.hi, .1), rgba(NT.hi, .9), NT.hi]); c.fillRect(-60, VY + 40, W + 120, H);
  // danh sách vật thể sắp từ xa đến gần
  const items = [], base = (z) => VY + G / z;
  for (const f of FIELD) { const z = mod(f.z - trav, 8) + .32, a = clamp((z - .32) / .35) * clamp((8.3 - z) / 1.6), s = f.s * 1.15 / z, x = 1280 + f.x * .62 / z; if (x + 380 * s < -60 || x - 380 * s > W + 60) continue; items.push([z, () => { c.globalAlpha = a; c.drawImage(lumps[f.k], x - 380 * s, base(z) - 250 * s + f.dy / z, 760 * s, 420 * s); c.globalAlpha = 1; }]); }
  for (let i = 0; i < 8; i++) { const z = mod(i - trav, 8) + .3; if (z > gz + .2 && gz < 7.5) continue; const a = clamp((z - .3) / .3) * clamp((8.2 - z) / 1.2), s = 1.5 / z; for (const d of [-1, 1]) items.push([z, () => { c.globalAlpha = a; c.drawImage(lampImg, 1280 + d * 1120 / z - 100 * s, VY - 330 / z - 95 * s + 6 * Math.sin(t * 2 + i), 200 * s, 200 * s); c.globalAlpha = 1; }]); }
  items.push([gz, () => { gate(c, 1280, base(gz), gs, open, t);
    if (open > 0) { const y0 = base(gz), hw = 250 * gs * open; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, `rgba(255,226,140,${.75 * open})`); g.addColorStop(1, 'rgba(255,190,90,.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(1280 - hw, y0); c.lineTo(1280 + hw, y0); c.lineTo(1280 + hw * 3.4 + 300, H + 40); c.lineTo(1280 - hw * 3.4 - 300, H + 40); c.fill(); c.restore(); } }]);
  // dê: lượn hai bên, sau đó nhảy xuyên qua cổng
  const lp = seg(t, 4.35, 5.7), dz = lerp(1.75, 2.35, ease(seg(t, 0, 4.4))) + 2.1 * lp ** 1.5, inn = clamp((dz - gz) / 1.3), gsz = 1.78 / dz, sway = (1 - ease(seg(t, 3.2, 4.5)));
  const hop = 90 * Math.max(0, Math.sin(Math.PI * seg(t, 1.35, 2.15))) + 190 * Math.sin(Math.PI * lp), gx = 1280 + 330 * Math.sin(t * 1.75 + .4) * sway / dz * 1.6, gy = base(dz) - 235 * gsz - hop / dz;
  if (inn < 1) items.push([Math.min(dz, gz - .001), () => { sparks(c, gx + 60, gy + 220 * gsz, t / 8, 34, 9, 120, .8 * (1 - inn)); c.globalAlpha = 1 - inn; goatBack(c, gx, gy, gsz, { cyc: t * 1.75, ph: t * .9, roll: .12 * Math.cos(t * 1.75 + .4) * sway, tint: NT.tint }); if (inn > 0) { c.globalAlpha = 1; } c.globalAlpha = 1; }]);
  items.sort((a, b) => b[0] - a[0]).forEach((i) => i[1]()); petals(c, t * .07, 34, 5, GOLDCOL); c.restore();
  const wh = ease(seg(t, 5.5, 7)); if (wh > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 1280, 520, 1800 * wh + 1, '#fff0c0', wh); c.restore(); c.fillStyle = `rgba(255,250,232,${ease(seg(t, 6, 6.95))})`; c.fillRect(0, 0, W, H); }
}
function home(c, t) { if (t < CUT) dash(c, t); else corridor(c, t - CUT); cloudWhip(c, seg(t, CUT - .55, CUT + .55)); }
function poster(c) { const S = set('night'), d = { sky: 0, far: 200, a: 300, b: 900, c: 500 }; background(c, S, d); fireworks(c, 5.4, 21, 26); glow(c, 1280, 420, 1100, '#ffb04a', .45); foreground(c, S, d); petals(c, .3, 60, 5, GOLDCOL); }

export const CLIPS = { 've-dich': { len: LEN, draw: home }, poster: { len: 0, draw: poster } };
for (const n of Object.keys(PLACES)) { CLIPS['run-' + n] = { len: RUN, draw: run(n) }; CLIPS['idle-' + n] = { len: IDLE, draw: idle(n) }; }
