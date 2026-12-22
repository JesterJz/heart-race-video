import { createCanvas } from '@napi-rs/canvas';
export const W = 2560, H = 1024, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const mod = (a, n) => ((a % n) + n) % n;
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function rgba(hex, a = 1) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function layer(w, h, draw) { const c = createCanvas(w, h); draw(c.getContext('2d')); return c; }
export function vgrad(ctx, y0, y1, cols) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g;
}
export function hgrad(ctx, x0, x1, cols) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g;
}
export function glow(ctx, x, y, r, hex, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a)); g.addColorStop(0.35, rgba(hex, a * 0.42));
  g.addColorStop(0.7, rgba(hex, a * 0.1)); g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// Vẽ dải hình lặp vô hạn theo chiều ngang
export function tile(ctx, img, off, y) {
  for (let x = -mod(off, img.width); x < W; x += img.width) if (x + img.width > 0) ctx.drawImage(img, x, y);
}
