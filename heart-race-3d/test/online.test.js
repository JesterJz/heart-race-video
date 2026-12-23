import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { createServer } from 'node:net'; import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
test('chế độ 4G: QR nhận địa chỉ đường hầm; PIN khóa theo IP thật', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yep-')), fake = join(dir, 'cf'); writeFileSync(fake, '#!/bin/sh\n[ "$1" = --version ] && exit 0\necho "POST https://api.trycloudflare.com/tunnel" >&2\necho "|  https://abc-def-1.trycloudflare.com  |" >&2\nexec sleep 30\n'); chmodSync(fake, 0o755);
  const p = spawn(process.execPath, ['online.js'], { env: { ...process.env, PORT: 3966, DATA_DIR: join(dir, 'd'), ADMIN_PIN: '123456', CLOUDFLARED: fake } }); let out = ''; p.stdout.on('data', (d) => { out += d; });
  try { for (let i = 0; i < 100 && !out.includes('4G'); i++) await new Promise((r) => setTimeout(r, 50)); assert.match(out, /https:\/\/abc-def-1\.trycloudflare\.com\//);
    const up = (pin, ip) => fetch('http://127.0.0.1:3966/upload/image', { method: 'POST', headers: { 'x-pin': pin, 'cf-connecting-ip': ip }, body: 'a' }).then((r) => r.status);
    for (let i = 0; i < 9; i++) await up('sai', '1.1.1.1'); assert.equal(await up('123456', '1.1.1.1'), 401); assert.equal(await up('123456', '2.2.2.2'), 415);
  } finally { p.kill('SIGTERM'); await new Promise((r) => p.once('close', r)); rmSync(dir, { recursive: true }); }
});

test('cổng bận: thoát ngay, không mở đường hầm', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yep-')), fake = join(dir, 'cf'), mark = join(dir, 'opened'); writeFileSync(fake, `#!/bin/sh\n[ "$1" = --version ] && exit 0\ntouch ${mark}\n`); chmodSync(fake, 0o755);
  const busy = createServer().listen(3967); await new Promise((r) => busy.once('listening', r));
  try { const p = spawn(process.execPath, ['online.js'], { env: { ...process.env, PORT: 3967, DATA_DIR: join(dir, 'd'), CLOUDFLARED: fake } }); assert.equal(await new Promise((r) => p.once('close', r)), 1); await new Promise((r) => setTimeout(r, 300)); assert.equal(existsSync(mark), false); }
  finally { busy.close(); rmSync(dir, { recursive: true }); }
});
