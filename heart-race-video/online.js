// npm run online : chạy máy chủ và mở địa chỉ internet tạm (Cloudflare Quick Tunnel) để điện thoại dùng 4G
import { spawn, spawnSync } from 'node:child_process';
import { server, setTunnel } from './server.js';
const PORT = process.env.PORT ?? 3000, args = ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PORT}`];
const has = (c) => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0;
const bin = process.env.CLOUDFLARED || 'cloudflared', NAME = `yep-tunnel-${process.pid}`;
const cmd = has(bin) ? [bin, args] : has('docker') ? ['docker', ['run', '--rm', '--name', NAME, '--network', 'host', 'cloudflare/cloudflared:latest', ...args]] : null;
if (!cmd) { console.error('Cần cài cloudflared hoặc Docker để dùng chế độ 4G.'); process.exit(1); }
let child, quit = false;
function open() {
  let found = false; child = spawn(cmd[0], cmd[1], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const read = (d) => { const m = !found && /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/.exec(d); if (m) { found = true; setTunnel(m[0]); console.log(`  Địa chỉ 4G   : ${m[0]}/\n`); } };
  child.stdout.on('data', read); child.stderr.on('data', read); child.on('error', (e) => console.error(e.message));
  child.on('close', () => { if (quit) return; setTunnel(''); console.error('  Đường hầm bị ngắt, đang mở lại. Địa chỉ và mã QR sẽ đổi.'); setTimeout(open, 3000); });
}
const stop = () => { if (quit) return; quit = true; if (cmd[0] === 'docker') spawnSync('docker', ['stop', '-t', '1', NAME], { stdio: 'ignore' }); child?.kill(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop); process.on('SIGHUP', stop);
if (server.listening) open(); else server.once('listening', open); // cổng bận thì không mở đường hầm
