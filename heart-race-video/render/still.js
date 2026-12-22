// node render/still.js <clip> <t1,t2,...> <out.jpg>  : xem nhanh vài khung hình
import { writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { W, H } from './lib.js';
import { CLIPS } from './scenes.js';
const [, , clip, ts, out, sc = '.5'] = process.argv; const T = ts.split(',').map(Number), k = +sc;
const f = createCanvas(W, H), fx = f.getContext('2d'), s = createCanvas(W * k, H * k * T.length), sx = s.getContext('2d');
T.forEach((t, i) => { const a = Date.now(); CLIPS[clip].draw(fx, t); f.data(); console.log(t, Date.now() - a, 'ms'); sx.drawImage(f, 0, i * H * k, W * k, H * k); });
writeFileSync(out, s.toBuffer('image/jpeg', 88));
