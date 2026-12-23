import http from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Game } from './game.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const DATA = process.env.DATA_DIR || join(ROOT, 'data'), UPLOADS = join(DATA, 'uploads'), CONFIG = join(DATA, 'config.json');
mkdirSync(UPLOADS, { recursive: true });

const defaults = { pin: String(randomInt(100000, 1000000)), publicUrl: '', target: 0, perPerson: 150,
  heading: 'YEAR END PARTY', sub: 'Chúc mừng năm mới Đinh Mùi 2027', image: '', logo: '', fit: 'cover' };
let cfg = { ...defaults, ...(existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, 'utf8')) : {}) };
if (process.env.ADMIN_PIN) cfg.pin = process.env.ADMIN_PIN;
const save = () => { writeFileSync(CONFIG + '.tmp', JSON.stringify(cfg, null, 2)); renameSync(CONFIG + '.tmp', CONFIG); };
save();

const lanUrls = () => Object.entries(networkInterfaces()).filter(([n]) => !/^(docker|br-|veth|virbr)/.test(n))
  .flatMap(([, a]) => a).filter((a) => a.family === 'IPv4' && !a.internal).map((a) => `http://${a.address}:${server.address()?.port ?? PORT}`);
let tunnel = ''; // địa chỉ internet tạm, do online.js đặt
export const setTunnel = (url) => { tunnel = url; pushConfig(); };
const baseUrl = () => (tunnel || cfg.publicUrl || process.env.PUBLIC_URL || lanUrls()[0] || `http://localhost:${PORT}`).replace(/\/+$/, '');
const publicCfg = () => ({ t: 'config', url: baseUrl(), heading: cfg.heading, sub: cfg.sub, image: cfg.image, logo: cfg.logo, fit: cfg.fit });
const adminCfg = () => ({ ...publicCfg(), t: 'admin', publicUrl: cfg.publicUrl, target: cfg.target, perPerson: cfg.perPerson, lan: lanUrls() });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
function sendFile(req, res, base, rel, cache = 'no-cache') {
  const file = normalize(join(base, rel));
  if (!file.startsWith(normalize(base + sep)) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('Không tìm thấy'); return; }
  const size = statSync(file).size, head = { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': cache, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const a = m[1] ? +m[1] : Math.max(0, size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a > b) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return; }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }); createReadStream(file, { start: a, end: b }).pipe(res);
  } else { res.writeHead(200, { ...head, 'Content-Length': size }); createReadStream(file).pipe(res); }
}
const pinOk = (pin) => { const a = Buffer.from(String(pin ?? '')), b = Buffer.from(cfg.pin); return a.length === b.length && timingSafeEqual(a, b); };
// Qua đường hầm, mọi kết nối đều đến từ máy này; lấy IP thật để khóa PIN đúng người
const ipOf = (req) => { const ip = req.socket.remoteAddress; return /^(::1|127\.|::ffff:127\.)/.test(ip) ? req.headers['cf-connecting-ip'] || ip : ip; };
const fails = new Map(); // chống dò PIN: tối đa 8 lần sai / phút / IP
const locked = (ip) => { const f = fails.get(ip); if (f && Date.now() - f.at > 60000) { fails.delete(ip); return false; } return !!f && f.n >= 8; };
function auth(ip, pin) { if (locked(ip)) return false; if (pinOk(pin)) { fails.delete(ip); return true; } const f = fails.get(ip) || { n: 0, at: Date.now() }; f.n++; fails.set(ip, f); return false; }
function imageType(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8) return '.jpg';
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return '.png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return '.webp';
}
async function upload(req, res, kind) {
  const json = (code, o) => res.writeHead(code, { 'Content-Type': 'application/json', ...(code >= 400 && { Connection: 'close' }) }).end(JSON.stringify(o));
  if (!auth(ipOf(req), req.headers['x-pin'])) return json(401, { error: 'Sai mã PIN' });
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 25e6) return json(413, { error: 'Ảnh quá lớn (tối đa 25 MB)' }); parts.push(c); }
  const b = Buffer.concat(parts), ext = imageType(b); if (!ext) return json(415, { error: 'Chỉ nhận ảnh JPG, PNG hoặc WebP' });
  const name = `${kind}-${Date.now()}${ext}`, old = cfg[kind]; writeFileSync(join(UPLOADS, name), b); cfg[kind] = `/uploads/${name}`; save();
  if (old) try { unlinkSync(join(UPLOADS, old.split('/').pop())); } catch { /* đã xóa trước đó */ }
  pushConfig(); json(200, { url: cfg[kind] });
}
const PAGES = { '/': 'play.html', '/man-hinh': 'screen.html', '/dieu-khien': 'admin.html' };
export const server = http.createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (req.method === 'POST' && (path === '/upload/image' || path === '/upload/logo')) return await upload(req, res, path.slice(8));
    if (req.method !== 'GET' && req.method !== 'HEAD') return void res.writeHead(405).end();
    if (path === '/qr.svg') return void res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' }).end(await QRCode.toString(baseUrl() + '/', { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#5a0f26', light: '#ffffff' } }));
    if (PAGES[path]) return sendFile(req, res, join(ROOT, 'public'), PAGES[path]);
    if (path.startsWith('/three/')) return sendFile(req, res, join(ROOT, 'node_modules/three'), path.slice(7), 'max-age=86400');
    if (path.startsWith('/uploads/')) return sendFile(req, res, UPLOADS, path.slice(9), 'max-age=31536000');
    const font = /^\/fonts\/(be-vietnam-pro|playfair-display)\/([\w-]+\.woff2)$/.exec(path);
    if (font) return sendFile(req, res, join(ROOT, 'node_modules/@fontsource', font[1], 'files'), font[2], 'max-age=31536000');
    sendFile(req, res, join(ROOT, 'public'), path.slice(1));
  } catch (e) { console.error(e.message); if (!res.headersSent) res.writeHead(400).end(); else res.destroy(); }
});

const game = new Game(cfg), clients = new Map(); let seq = 0;
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('error', () => {}); // lỗi cổng do server.on('error') báo
const send = (ws, o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
const toAll = (o, f = () => true) => { const s = JSON.stringify(o); for (const [ws, c] of clients) if (ws.readyState === 1 && f(c)) ws.send(s); };
const pushState = () => toAll(game.state(Date.now()));
const pushConfig = () => { toAll(publicCfg()); toAll(adminCfg(), (c) => c.role === 'admin'); };

const commands = {
  start: () => game.start(Date.now()),
  boost: () => game.boost(Date.now()),
  finish: () => game.finish(Date.now()),
  reset: () => { game.reset(); return true; },
  save: (m) => {
    const str = (v, n) => String(v ?? '').trim().slice(0, n), num = (v, a, b, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
    const url = str(m.publicUrl, 300); if (url && !/^https?:\/\/[^\s]+$/.test(url)) return 'Địa chỉ web phải bắt đầu bằng http:// hoặc https://';
    Object.assign(cfg, { publicUrl: url, heading: str(m.heading, 80), sub: str(m.sub, 160), fit: m.fit === 'contain' ? 'contain' : 'cover', target: num(m.target, 0, 1e6, 0), perPerson: num(m.perPerson, 10, 5000, 150) });
    save(); pushConfig(); return true;
  },
};
wss.on('connection', (ws, req) => {
  const c = { id: ++seq, role: '', alive: true }, ip = ipOf(req); clients.set(ws, c);
  ws.on('error', () => {}); ws.on('pong', () => { c.alive = true; });
  ws.on('close', () => { clients.delete(ws); if (c.role === 'play') { game.leave(c.id); pushState(); } });
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && !c.role) {
      if (m.role === 'admin') { if (!auth(ip, m.pin)) return send(ws, { t: 'denied', locked: locked(ip) }); c.role = 'admin'; send(ws, adminCfg()); }
      else if (m.role === 'play') { c.role = 'play'; game.join(c.id, Date.now()); send(ws, publicCfg()); pushState(); return; }
      else if (m.role === 'screen') { c.role = 'screen'; send(ws, publicCfg()); }
      return send(ws, game.state(Date.now()));
    }
    if (m.t === 'tap' && c.role === 'play') { const n = game.tap(c.id, m.n, Date.now()); if (n) { toAll({ t: 'hearts', n }, (x) => x.role === 'screen'); if (game.phase === 'journey') pushState(); } }
    else if (m.t === 'arrived' && c.role === 'screen') { if (Date.now() - game.since > 3000 && game.finish(Date.now())) pushState(); }
    else if (m.t === 'cmd' && c.role === 'admin' && Object.hasOwn(commands, m.cmd)) { const r = commands[m.cmd](m); send(ws, { t: 'done', cmd: m.cmd, ok: r === true, error: typeof r === 'string' ? r : undefined }); pushState(); }
  });
});
setInterval(() => { const now = Date.now(); if (game.tick(now) || game.phase === 'race') pushState(); }, 125);
setInterval(() => { for (const [ws, c] of clients) { if (!c.alive) { ws.terminate(); continue; } c.alive = false; ws.ping(); } }, 10000);

server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang được dùng. Chạy lại với: PORT=3002 npm start` : e.message); process.exit(1); });
server.listen(PORT, () => {
  const local = `http://localhost:${server.address().port}`;
  console.log(`\n  Màn hình lớn : ${local}/man-hinh\n  Điều khiển   : ${local}/dieu-khien   (PIN: ${cfg.pin})\n  Điện thoại   : ${baseUrl()}/\n`);
});
