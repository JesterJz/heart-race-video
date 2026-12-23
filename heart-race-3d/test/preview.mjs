// node test/preview.mjs <thư mục ảnh> [tên:chế_độ:x:đích|jt ...]  : chụp màn hình lớn ở các vị trí chỉ định (soát hình)
import puppeteer from 'puppeteer-core'; import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [out, ...specs] = process.argv.slice(2), PORT = 3993, dir = mkdtempSync(join(tmpdir(), 'yep3d-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, DATA_DIR: dir, ADMIN_PIN: '123456' } }); await new Promise((r) => srv.stdout.once('data', r));
const br = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await br.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.setViewport({ width: +(process.env.W || 1280), height: +(process.env.W || 1280) * 0.4 }); await p.goto(`http://127.0.0.1:${PORT}/man-hinh`); await wait(2500);
  for (const s of specs) {
    const [name, mode, a, b] = s.split(':'), t0 = Date.now();
    await p.evaluate((mode, a, b) => { const w = window.__world; w.S.mode = ''; if (mode === 'journey' || mode === 'finale') { w.setMode('race'); w.S.x = 150; w.setMode(mode, +a * 1000); } else { w.setMode(mode); w.S.x = +a; w.S.target = +(b || a); w.S.v = +(b || a) > +a ? 9 : 0; } document.querySelectorAll('#lobby,#hud,#count,#fin').forEach((e) => { e.hidden = true; }); }, mode, a, b);
    await wait(+(process.env.SETTLE || 700)); await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 }); console.log(name, Date.now() - t0, 'ms', JSON.stringify(await p.evaluate(() => __stats())));
  }
  console.log('lỗi trang:', errs);
} finally { await br.close(); srv.kill(); rmSync(dir, { recursive: true }); }
