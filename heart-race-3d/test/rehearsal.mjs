// node test/rehearsal.mjs <thư mục ảnh>  : diễn thử trọn ván với 15 máy ảo, chụp màn hình và đo khung hình rớt
import puppeteer from 'puppeteer-core'; import WebSocket from 'ws'; import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const out = process.argv[2], PORT = 3988, B = `http://127.0.0.1:${PORT}`, dir = mkdtempSync(join(tmpdir(), 'yep-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, DATA_DIR: dir, ADMIN_PIN: '123456' } }); await new Promise((r) => srv.stdout.once('data', r));
const br2 = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true });
const br = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const errs = [], page = async (path, vp) => { const p = await (await (path === '/man-hinh' ? br : br2).createBrowserContext()).newPage(); p.on('pageerror', (e) => errs.push(path + ' ' + e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(path + ' ' + m.text() + ' ' + (m.location().url || ''))); await p.setViewport(vp); await p.goto(B + path); return p; };
  const scr = await page('/man-hinh', { width: 1280, height: 512 }), ph = await page('/', { width: 390, height: 844, isMobile: true, hasTouch: true }), ad = await page('/dieu-khien', { width: 900, height: 1300 });
  await ad.type('#pin', '123456'); await ad.click('#login button'); await wait(400);
  const bots = Array.from({ length: 14 }, () => { const s = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); s.on('open', () => s.send('{"t":"hello","role":"play"}')); return s; });
  const shot = (p, n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 85 }), stat = async (n) => console.log(n, JSON.stringify(await scr.evaluate(() => __stats())));
  await ad.evaluate(() => { document.getElementById('perPerson').value = 400; document.querySelector('#f button').click(); }); if (process.argv[3]) await (await ad.$('#fi')).uploadFile(process.argv[3]); await wait(2000); await shot(scr, '1-lobby'); await shot(ad, 'admin'); await shot(ph, 'phone-lobby');
  await ad.click('#go'); await wait(1300); await shot(scr, '2-count'); await wait(2700);
  let iv = setInterval(() => bots.forEach((b) => b.send('{"t":"tap","n":1}')), 160), h = await ph.$('#heart'); let tap = setInterval(() => h.tap().catch(() => {}), 200);
  await wait(2500); await shot(scr, '3-danang'); await shot(ph, 'phone-race');
  for (const [i, n] of [[1, '4-hanoi'], [2, '5-japan']]) { for (let k = 0; k < 40 && (await scr.evaluate(() => __stats())).place !== i; k++) { await wait(1000); if (k % 5 === 4) console.log('chờ', i, JSON.stringify(await scr.evaluate(() => ({ ...__stats(), fps: __fps })))); } await wait(1300); await stat(n); await shot(scr, n);
    if (i === 1) { clearInterval(iv); clearInterval(tap); const a = await scr.evaluate(() => __stats()); let b = a, minX = a.x; for (let k = 0, same = 0; k < 90 && same < 4; k++) { await wait(500); const n = await scr.evaluate(() => __stats()); if (n.x < minX) throw new Error('dê lùi lại'); same = n.x === minX ? same + 1 : 0; minX = n.x; b = n; } await wait(3000); const c = await scr.evaluate(() => __stats()); await shot(scr, '4-hanoi-ngung');
      console.log('ngừng bấm: x', a.x, '->', b.x, '->', c.x, 'tốc độ', a.v, '->', c.v); if (b.x < a.x || Math.abs(c.x - b.x) > 0.05 || c.phase !== 'race') throw new Error('ngừng bấm: dê không đứng yên tại chỗ');
      iv = setInterval(() => bots.forEach((b) => b.send('{"t":"tap","n":1}')), 160); tap = setInterval(() => h.tap().catch(() => {}), 200); } }
  await scr.waitForFunction(() => __stats().phase === 'journey', { timeout: 120000 }); clearInterval(iv); clearInterval(tap); const t0 = Date.now(); await wait(1500); await shot(scr, '6-danang'); await wait(4000); await shot(scr, '7-cong');
  await scr.waitForFunction(() => __stats().phase === 'finale', { timeout: 60000 }); console.log('hành trình (giây)', (Date.now() - t0) / 1000); await stat('finale'); await wait(2300); await shot(scr, '8-finale'); await shot(ph, 'phone-finale');
  await ad.evaluate(() => document.querySelector('[data-c=reset]').click()); await wait(800); await stat('reset'); console.log('lỗi trang:', errs); bots.forEach((b) => b.close());
} finally { await br.close(); await br2.close(); srv.kill(); rmSync(dir, { recursive: true }); }
