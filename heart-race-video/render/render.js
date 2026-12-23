// npm run render [clip...]  -> media/<clip>.mp4 (2560x1024, 60fps)
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { createCanvas } from '@napi-rs/canvas';
import { W, H } from './lib.js';
import { CLIPS } from './scenes.js';
const FPS = 60, SEG = 120, self = fileURLToPath(import.meta.url), media = fileURLToPath(new URL('../media/', import.meta.url)), tmp = media + '.tmp/';
const seg = (n, i) => `${tmp}${n}-${String(i).padStart(3, '0')}.mp4`;
if (process.argv[2] === '--worker') {
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  process.on('message', async ([name, i]) => {
    const total = CLIPS[name].len * FPS, end = Math.min(total, (i + 1) * SEG);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', FPS, '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-maxrate', '28M', '-bufsize', '28M', '-bf', '0', '-g', '60', '-threads', '1', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', seg(name, i)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = once(ff, 'close');
    for (let f = i * SEG; f < end; f++) { CLIPS[name].draw(ctx, f / FPS); if (!ff.stdin.write(Buffer.from(c.data()))) await once(ff.stdin, 'drain'); }
    ff.stdin.end(); const [code] = await done; if (code) process.exit(1); process.send('ok');
  });
  process.send('ok');
} else {
  mkdirSync(tmp, { recursive: true });
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CLIPS), jobs = [], t0 = Date.now();
  for (const n of names) { if (n === 'poster') { const c = createCanvas(W, H); CLIPS.poster.draw(c.getContext('2d')); writeFileSync(tmp + 'poster.jpg', c.toBuffer('image/jpeg', 93)); renameSync(tmp + 'poster.jpg', media + 'poster.jpg'); continue; } for (let i = 0; i * SEG < CLIPS[n].len * FPS; i++) jobs.push([n, i]); }
  const total = jobs.length; let fin = 0;
  await Promise.all(Array.from({ length: Math.min(total, Math.max(1, availableParallelism() - 1)) }, () => new Promise((res, rej) => {
    const w = spawn(process.execPath, [self, '--worker'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); let first = true;
    w.on('message', () => { if (!first) console.log(`${++fin}/${total}  ${((Date.now() - t0) / 1000) | 0}s`); first = false; const j = jobs.shift(); if (j) w.send(j); else { w.disconnect(); res(); } });
    w.on('exit', (code) => code && rej(new Error('worker lỗi')));
  })));
  for (const n of names) { if (n === 'poster') continue; const k = Math.ceil(CLIPS[n].len * FPS / SEG); writeFileSync(tmp + n + '.txt', Array.from({ length: k }, (_, i) => `file '${seg(n, i)}'`).join('\n'));
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', tmp + n + '.txt', '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', `${tmp}${n}.mp4`], { stdio: 'inherit' }); if (r.status) process.exit(1);
    renameSync(`${tmp}${n}.mp4`, `${media}${n}.mp4`); } // thay một lần, trang đang mở không đọc phải file dở
  rmSync(tmp, { recursive: true }); console.log('Xong', ((Date.now() - t0) / 1000) | 0, 's');
}
