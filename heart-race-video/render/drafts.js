// Bản phác đoạn về đích, chỉ để duyệt: hướng 1 (dê quay mặt chào) và hướng 3 (dê nhìn nghiêng nhảy vào cổng)
import { W, H, TAU, clamp, lerp, ease, seg, glow, rgba, mod, vgrad } from './lib.js';
import { goat, goatFront } from './goat.js';
import { set, gate, fireworks, petals, sparks } from './world.js';
import { CUT, VY, NT, lumps, lampImg, FIELD, GOLDCOL, dash, cloudWhip } from './scenes.js';

// Sân khấu trước cổng, nhìn thẳng vào cổng. cam: quãng camera đã tiến; gz0: độ sâu ban đầu của cổng
function stage(c, t, { cam, gz0, G, open, actors, white }) {
  const S = set('night'), gz = Math.max(.45, gz0 - cam), gs = 2 / gz, base = (z) => VY + G / z;
  c.save(); const z0 = 1 + .03 * cam; c.translate(1280, VY); c.scale(z0, z0); c.translate(-1280, -VY);
  c.drawImage(S.sky, 0, 0); c.drawImage(S.wisp, 0, 0); c.drawImage(S.far, -25, -150); c.drawImage(S.s1, 0, 520); c.drawImage(S.s2, 0, 610); c.restore();
  fireworks(c, t + 1, 33, 22); glow(c, 1280, VY + 20, 900, '#ffb04a', .35 + .3 * open);
  c.fillStyle = vgrad(c, VY + 40, H, [rgba(NT.hi, 0), rgba(NT.hi, .1), rgba(NT.hi, .9), NT.hi]); c.fillRect(-60, VY + 40, W + 120, H);
  const items = [];
  for (const f of FIELD) { const z = mod(f.z - cam - t * .12, 8) + .32, a = clamp((z - .32) / .35) * clamp((8.3 - z) / 1.6), s = f.s * 1.15 / z, x = 1280 + f.x * .62 / z; if (Math.abs(f.x) < 700 && z < gz + .6 && z > 1.1) continue; if (x + 380 * s < -60 || x - 380 * s > W + 60) continue; items.push([z, () => { c.globalAlpha = a; c.drawImage(lumps[f.k], x - 380 * s, base(z) - 250 * s + f.dy / z, 760 * s, 420 * s); c.globalAlpha = 1; }]); }
  for (let i = 0; i < 6; i++) { const z = 1.2 + i * .9 - cam; if (z < .3) continue; const s = 1.5 / z; for (const d of [-1, 1]) items.push([z, () => c.drawImage(lampImg, 1280 + d * 1120 / z - 100 * s, VY - 330 / z - 95 * s + 6 * Math.sin(t * 2 + i), 200 * s, 200 * s)]); }
  items.push([gz, () => { gate(c, 1280, base(gz), gs, open, t);
    if (open > 0) { const y0 = base(gz), hw = 250 * gs * open; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, `rgba(255,226,140,${.75 * open})`); g.addColorStop(1, 'rgba(255,190,90,.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(1280 - hw, y0); c.lineTo(1280 + hw, y0); c.lineTo(1280 + hw * 3.4 + 300, H + 40); c.lineTo(1280 - hw * 3.4 - 300, H + 40); c.fill(); c.restore(); } }]);
  actors(items, base, gz);
  items.sort((a, b) => b[0] - a[0]).forEach((i) => i[1]()); petals(c, t * .07, 34, 5, GOLDCOL);
  const wh = ease(seg(t, white, white + 1.4)); if (wh > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 1280, 520, 1800 * wh + 1, '#fff0c0', wh); c.restore(); c.fillStyle = `rgba(255,250,232,${ease(seg(t, white + .5, white + 1.4))})`; c.fillRect(0, 0, W, H); }
}
const burst = (c, x, y, r, a) => { if (a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, '#fff2c0', a); for (let i = 0; i < 14; i++) { const an = i / 14 * TAU; glow(c, x + Math.cos(an) * r * .55, y + Math.sin(an) * r * .55, r * .16, '#ffd25a', a * .8); } c.restore(); };

// HƯỚNG 1: dê chạy nghiêng tới trước cổng, quay mặt chào, cửa mở sau lưng, camera bay qua đầu dê vào cổng
function option1(c, t) {
  if (t < CUT) { dash(c, t); cloudWhip(c, seg(t, CUT - .55, CUT + .55)); return; }
  const u = t - CUT, cam = 2.75 * ease(seg(u, 4.6, 7.0)) ** 1.4, open = ease(seg(u, 2.2, 3.8));
  stage(c, u, { cam, gz0: 3.2, G: lerp(700, 2300, ease(seg(u, 4.7, 6.6)) ** 1.3), open, white: 6.0, actors: (items, base) => {
    const dz = 2.05 - cam, sc = 1.78 / Math.max(.25, dz); if (dz < .2) return;
    const run = 1 - ease(seg(u, .4, 1.4)), turned = u > 1.55, x = lerp(-300, 1280, ease(seg(u, 0, 1.4))), y = base(dz) - 235 * sc;
    items.push([dz, () => {
      if (!turned) { sparks(c, x - 60, y + 210 * sc, u / 6, 60, 6, 700, run); goat(c, x, y, sc * .95, { cyc: u * 1.6 * (.4 + .6 * run), run: Math.max(.05, run), ph: u * .9, tint: NT.tint }); }
      else { const bow = Math.sin(Math.PI * seg(u, 1.9, 3.0)), rear = Math.sin(Math.PI * seg(u, 3.6, 4.9)) ** .8; goatFront(c, x, y - 20 * sc * rear, sc * .95, { bow, rear, smile: seg(u, 2.6, 3.2), ph: u * .9, tint: NT.tint, blink: u > 1.9 && u < 3.1 ? 1 : 0 }); }
      burst(c, x, y + 40 * sc, 420 * sc, Math.sin(Math.PI * seg(u, 1.3, 1.85))); }]);
  } });
  if (u < .55) cloudWhip(c, seg(t, CUT - .55, CUT + .55));
}
// HƯỚNG 3: dê nhìn nghiêng phi tới, nhảy vòng cung vào khe cửa đang mở; camera đuổi theo vào cổng
function option3(c, t) {
  if (t < CUT) { dash(c, t); cloudWhip(c, seg(t, CUT - .55, CUT + .55)); return; }
  const u = t - CUT, cam = 2.75 * ease(seg(u, 3.9, 6.6)) ** 1.4, open = ease(seg(u, 1.0, 2.6));
  stage(c, u, { cam, gz0: 3.2, G: 700, open, white: 5.6, actors: (items, base, gz) => {
    const lp = ease(seg(u, 1.9, 3.6)), dz = lerp(1.9, 3.55, lp) + 3 * seg(u, 3.5, 4.3) - cam, sc = 1.78 / Math.max(.3, dz), x = lerp(lerp(-250, 900, ease(seg(u, 0, 1.9))), 1280, lp), hop = 300 * Math.sin(Math.PI * lp), y = base(dz) - 235 * sc - hop / Math.max(.6, dz), inn = clamp((dz - gz) / .25);
    if (inn >= 1 || dz < .25) return;
    items.push([Math.min(dz, gz - .001), () => { sparks(c, x - 60, y + 210 * sc, u / 6, 70, 6, 700 * sc, 1 - inn); c.globalAlpha = 1 - inn; goat(c, x, y, sc * .95, { cyc: u * 1.9, ph: u * .9, rot: -.35 * Math.sin(Math.PI * lp) + .2 * lp, tint: NT.tint }); c.globalAlpha = 1; }]);
  } });
  if (u < .55) cloudWhip(c, seg(t, CUT - .55, CUT + .55));
}
export const DRAFTS = { 'huong-1': option1, 'huong-3': option3 };
