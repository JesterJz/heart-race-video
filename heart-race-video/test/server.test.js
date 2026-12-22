import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import http from 'node:http';
import WebSocket from 'ws';
const PORT = 3977, B = `http://127.0.0.1:${PORT}`, dir = mkdtempSync(join(tmpdir(), 'yep-')); let srv;
const raw = (path) => new Promise((r) => http.get({ port: PORT, host: '127.0.0.1', path }, (x) => { x.resume(); r(x.statusCode); }));
const ws = (hello) => new Promise((r) => { const s = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), o = { s, log: [], last: null, tx: (m) => s.send(JSON.stringify(m)) }; s.on('open', () => { o.tx(hello); r(o); }); s.on('message', (d) => { const m = JSON.parse(d); o.log.push(m); if (m.t === 'state') o.last = m; }); });
const until = async (f, ms = 9000) => { const e = Date.now() + ms; while (!f()) { if (Date.now() > e) throw new Error('hết giờ chờ: ' + f); await new Promise((r) => setTimeout(r, 25)); } };
test.before(async () => { srv = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT, DATA_DIR: dir, ADMIN_PIN: '123456' } }); await new Promise((r) => srv.stdout.once('data', r)); });
test.after(() => { srv.kill(); rmSync(dir, { recursive: true }); });
test('trang, video tua được, không lộ file ngoài', async () => {
  for (const p of ['/', '/man-hinh', '/dieu-khien', '/qr.svg', '/fonts/be-vietnam-pro/be-vietnam-pro-vietnamese-800-normal.woff2']) assert.equal(await raw(p), 200, p);
  for (const p of ['/../server.js', '/%2e%2e/data/config.json', '/uploads/..%2fconfig.json', '/media/../../data/config.json', '/data/config.json']) assert.equal(await raw(p), 404, p);
  assert.equal(await raw('/%zz'), 400);
  const r = await fetch(B + '/common.css', { headers: { range: 'bytes=0-9' } }); assert.equal(r.status, 206); assert.equal((await r.text()).length, 10);
});
test('tải ảnh: cần PIN và đúng định dạng', async () => {
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(50)]), up = (pin, body) => fetch(B + '/upload/image', { method: 'POST', headers: { 'x-pin': pin }, body });
  assert.equal((await up('0', png)).status, 401); assert.equal((await up('123456', '<svg onload=alert(1)>')).status, 415);
  const r = await up('123456', png); assert.equal(r.status, 200); const { url } = await r.json(); assert.equal((await fetch(B + url)).status, 200);
});
test('15 người chơi trọn một ván', async () => {
  const admin = await ws({ t: 'hello', role: 'admin', pin: '123456' }), scr = await ws({ t: 'hello', role: 'screen' }), ps = await Promise.all(Array.from({ length: 15 }, () => ws({ t: 'hello', role: 'play' })));
  await until(() => admin.last?.players === 15); ps[0].tx({ t: 'cmd', cmd: 'start' }); await new Promise((r) => setTimeout(r, 200)); assert.equal(admin.last.phase, 'lobby', 'người chơi không được điều khiển');
  admin.tx({ t: 'cmd', cmd: 'save', heading: 'Thử', sub: '', perPerson: 20, target: 0, fit: 'cover', publicUrl: '' }); admin.tx({ t: 'cmd', cmd: 'start' }); await until(() => admin.last.phase === 'race'); assert.equal(admin.last.target, 300);
  ps[14].s.close(); const iv = setInterval(() => ps.slice(0, 14).forEach((p) => p.tx({ t: 'tap', n: 1 })), 125);
  await until(() => admin.last.speed > .5); await until(() => scr.last.phase === 'journey'); clearInterval(iv); assert.equal(scr.last.total, 300);
  assert.equal(scr.log.filter((m) => m.t === 'hearts').reduce((s, m) => s + m.n, 0), 300);
  await new Promise((r) => setTimeout(r, 3100)); scr.tx({ t: 'arrived' }); await until(() => ps[0].last.phase === 'finale'); admin.tx({ t: 'cmd', cmd: 'reset' }); await until(() => ps[0].last.phase === 'lobby'); [admin, scr, ...ps].forEach((p) => p.s.close());
});
test('chặn dò PIN', async () => { for (let i = 0; i < 9; i++) await fetch(B + '/upload/image', { method: 'POST', headers: { 'x-pin': 'x' + i }, body: 'a' }); assert.equal((await fetch(B + '/upload/image', { method: 'POST', headers: { 'x-pin': '123456' }, body: 'a' })).status, 401); });
