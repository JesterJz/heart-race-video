// Cầu Rồng Đà Nẵng, dựng theo ảnh chụp thật: các vòm thép vàng tách rời trên mặt cầu phẳng,
// đầu rồng ghép từ nhiều lớp thép tấm, mắt hình trái tim.
import { TAU, lerp, vgrad, hgrad, glow } from './lib.js';

const ARCHES = [[.05, .16, 62], [.205, .495, 196], [.56, .805, 142]]; // [đầu, cuối, độ cao]
const PIERS = [.185, .525, .845], HEAD_AT = .862, HK = .335, HR = .2;   // HK: tỉ lệ đầu, HR: góc xoay
const camber = (u) => -16 * Math.sin(Math.PI * u);
const tone = { back: ['#c9780f', '#8f4a08'], mid: ['#eda51c', '#c27410'], face: ['#ffd23a', '#e9a015'], hi: ['#ffe268', '#f2b01f'] };

// --- đầu rồng, tọa độ theo ảnh chụp gần ---
const P = {
  beard2: [[640, 1200], [1050, 950], [1150, 990], [1205, 1026], [1120, 1052], [1182, 1122], [1112, 1142], [1132, 1185], [1064, 1282], [1078, 1212], [1022, 1252], [1010, 1310], [948, 1392], [940, 1312], [905, 1428], [888, 1384], [830, 1482], [770, 1520], [710, 1612], [700, 1520], [652, 1604], [640, 1556], [540, 1674], [562, 1566], [468, 1668], [492, 1560], [470, 1480]],
  beard1: [[600, 1150], [980, 915], [1055, 952], [1012, 1018], [1034, 1050], [1000, 1085], [1002, 1150], [930, 1232], [940, 1168], [900, 1200], [868, 1290], [800, 1340], [806, 1290], [770, 1342], [752, 1310], [712, 1400], [640, 1462], [560, 1500], [480, 1590], [462, 1500], [392, 1552], [288, 1648], [340, 1530], [400, 1420]],
  mane5: [[172, 1504], [250, 1425], [330, 1398], [352, 1330], [540, 1330], [560, 1420], [390, 1426], [300, 1512]],
  mane4: [[168, 1428], [232, 1366], [345, 1246], [470, 1270], [382, 1352], [272, 1424]],
  mane3: [[128, 1396], [180, 1308], [290, 1238], [420, 1180], [400, 1240], [334, 1262], [270, 1332], [200, 1366]],
  mane1: [[180, 1142], [206, 1034], [312, 984], [470, 900], [470, 1000], [400, 1080], [280, 1130], [214, 1142], [262, 1090]],
  face: [[650, 1056], [760, 1012], [806, 960], [812, 900], [880, 878], [985, 920], [905, 970], [944, 1024], [868, 1052], [832, 1138], [802, 1110], [722, 1276], [694, 1236], [628, 1370], [590, 1300], [512, 1444], [490, 1350], [437, 1414], [424, 1310], [338, 1328], [386, 1214], [256, 1252], [292, 1158], [376, 1112], [392, 1130], [398, 1050], [424, 980], [470, 915], [560, 890], [625, 950]],
  mouth: [[650, 1054], [690, 930], [760, 868], [850, 775], [1112, 880], [1108, 950], [1020, 930], [880, 880], [812, 900], [806, 960], [760, 1012]],
  jaw: [[588, 912], [640, 760], [690, 692], [800, 676], [848, 720], [846, 790], [780, 865], [700, 905], [668, 990], [640, 1050], [625, 950]],
};
function poly(c, pts, cols, edge = 'rgba(120,62,4,.75)', shadow = true) {
  const p = () => { c.beginPath(); pts.forEach((q) => c.lineTo(q[0], q[1])); c.closePath(); }; const ys = pts.map((q) => q[1]);
  if (shadow) { c.save(); c.translate(-10, 16); p(); c.fillStyle = 'rgba(80,34,0,.38)'; c.fill(); c.restore(); }
  p(); c.fillStyle = vgrad(c, Math.min(...ys), Math.max(...ys), cols); c.fill(); c.strokeStyle = edge; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  c.save(); c.clip(); c.translate(5, 7); p(); c.strokeStyle = 'rgba(255,240,170,.5)'; c.lineWidth = 7; c.stroke(); c.restore();
}
function disc(c, x, y, r, cols, edge = 'rgba(120,62,4,.8)') { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = vgrad(c, y - r, y + r, cols); c.fill(); c.strokeStyle = edge; c.lineWidth = 5; c.stroke(); }
function head(c) { // gốc tọa độ: chân bó ống (170, 1880)
  // bó ống thép đỡ đầu
  const tube = (x0, y0, x1, y1, x2, y2, w, dark) => { for (const [k, col] of dark ? [[1, '#7d4206'], [.8, '#b56d0e'], [.3, '#d99322']] : [[1, '#a86208'], [.82, '#efa91e'], [.3, '#ffe06a']]) { c.strokeStyle = col; c.lineWidth = w * k; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0 - (1 - k) * w * .22, y0); c.quadraticCurveTo(x1 - (1 - k) * w * .22, y1, x2 - (1 - k) * w * .22, y2); c.stroke(); } };
  tube(232, 1890, 262, 1700, 440, 1500, 74, true); tube(300, 1890, 340, 1690, 520, 1480, 74, true);
  tube(48, 1890, 90, 1690, 290, 1440, 78); tube(122, 1900, 170, 1700, 380, 1470, 82);
  c.fillStyle = '#7d4a08'; for (const [x, y] of [[178, 1590], [262, 1610]]) { c.save(); c.translate(x, y); c.rotate(-.95); c.fillRect(-12, -46, 24, 92); c.restore(); }
  poly(c, P.beard2, tone.back); poly(c, P.beard1, tone.mid);
  poly(c, P.mane5, tone.mid); poly(c, P.mane4, tone.face); poly(c, P.mane3, tone.mid);
  // sừng cuộn phía sau
  c.beginPath(); c.moveTo(440, 1010); c.bezierCurveTo(330, 1080, 280, 1130, 236, 1186); c.bezierCurveTo(206, 1232, 172, 1236, 152, 1222); c.bezierCurveTo(150, 1190, 74, 1180, 72, 1262); c.bezierCurveTo(74, 1330, 120, 1350, 160, 1340); c.bezierCurveTo(230, 1310, 270, 1250, 440, 1150); c.closePath(); c.fillStyle = vgrad(c, 1010, 1345, tone.face); c.fill(); c.strokeStyle = 'rgba(120,62,4,.75)'; c.lineWidth = 6; c.stroke();
  poly(c, P.mane1, tone.face); disc(c, 392, 926, 62, tone.hi);
  // hàm trên: các mấu tròn chạy ra mũi
  c.beginPath(); P.mouth.forEach((q) => c.lineTo(...q)); c.closePath(); c.fillStyle = '#4a1a04'; c.fill();
  for (const [x, y] of [[1082, 884], [990, 832], [898, 782]]) { c.beginPath(); c.moveTo(x - 66, y - 18); c.bezierCurveTo(x - 50, y - 72, x + 34, y - 74, x + 36, y - 6); c.lineTo(x + 28, y + 62); c.lineTo(x + 6, y + 34); c.lineTo(x - 14, y + 40); c.lineTo(x - 34, y + 12); c.closePath(); c.fillStyle = vgrad(c, y - 66, y + 60, ['#ffe268', '#f0a81a', '#c9780f']); c.fill(); c.strokeStyle = 'rgba(120,62,4,.8)'; c.lineWidth = 6; c.stroke(); }
  c.fillStyle = '#fff2c4'; for (const [x, y] of [[862, 868], [905, 876], [950, 890]]) { c.beginPath(); c.moveTo(x - 14, y + 16); c.lineTo(x + 2, y - 22); c.lineTo(x + 16, y + 20); c.fill(); }
  poly(c, P.face, tone.face); poly(c, P.jaw, tone.hi, undefined, false);
  disc(c, 702, 766, 70, tone.hi); disc(c, 796, 820, 48, tone.hi);
  // mày cong
  c.beginPath(); c.moveTo(455, 880); c.bezierCurveTo(560, 880, 630, 940, 638, 1062); c.lineTo(608, 1056); c.bezierCurveTo(596, 990, 560, 940, 490, 934); c.closePath(); c.fillStyle = vgrad(c, 880, 1060, tone.hi); c.fill(); c.strokeStyle = 'rgba(120,62,4,.8)'; c.lineWidth = 5; c.stroke();
  // mắt hình trái tim
  disc(c, 512, 1026, 64, ['#ffe680', '#d88f12']); c.save(); c.translate(512, 1028); c.scale(.92, 1.02); c.beginPath(); c.moveTo(0, 48); c.bezierCurveTo(-52, 10, -44, -42, -18, -42); c.quadraticCurveTo(-4, -42, 0, -24); c.quadraticCurveTo(4, -42, 18, -42); c.bezierCurveTo(44, -42, 52, 10, 0, 48); c.fillStyle = '#e0262f'; c.fill(); c.strokeStyle = '#7a3a04'; c.lineWidth = 6; c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(-15, -20, 8, 0, TAU); c.fill(); c.restore();
  for (const [x, y, r = 17] of [[470, 950], [433, 998], [411, 1055], [402, 1113], [404, 1162], [627, 1078], [665, 1102], [715, 1078], [768, 1055], [815, 1002, 22], [850, 930, 25]]) disc(c, x, y, r, tone.hi);
  for (const [x, y] of [[422, 1225], [485, 1282], [547, 1290], [638, 1230], [720, 1143], [818, 1058]]) disc(c, x, y, 20, ['#a86208', '#d99018']);
}
const place = (x, y, len) => ({ X: x + HEAD_AT * len, Y: y + camber(HEAD_AT) });
export function dragonMouth(x, y, len) { const { X, Y } = place(x, y, len), a = (1030 - 170) * HK, b = (930 - 1880) * HK; return [X + a * Math.cos(HR) - b * Math.sin(HR), Y + a * Math.sin(HR) + b * Math.cos(HR)]; }

export function dragonBridge(c, x, y, len, lit = false) {
  const X = (u) => x + u * len, Y = (u) => y + camber(Math.min(1, Math.max(0, u)));
  // mố trụ bê tông
  for (const u of PIERS) { const px = X(u); c.fillStyle = hgrad(c, px - 80, px + 80, ['#e8ded2', '#bfb3aa', '#83797c']); c.beginPath(); c.moveTo(px - 82, Y(u) + 26); c.lineTo(px + 82, Y(u) + 26); c.lineTo(px + 62, Y(u) + 250); c.lineTo(px - 62, Y(u) + 250); c.fill(); }
  const curve = (a, b, h, o) => { const pts = []; for (let i = 0; i <= 90; i++) { const k = -.045 + 1.09 * i / 90, s = 2 * k - 1, yy = h * 1.0 * (1 - Math.abs(s) ** 2.15), u = lerp(a, b, k); const e = 1 / 200, s2 = 2 * (k + e) - 1, dy = -h * (1 - Math.abs(s2) ** 2.15) + yy, dx = (b - a) * len * e, n = Math.hypot(dx, dy); pts.push([X(u) + dy / n * o, Y(u) - yy - dx / n * o, dx / n, dy / n]); } return pts; };
  const stroke = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p) => c.lineTo(p[0], p[1])); c.stroke(); };
  for (const [a, b, h] of ARCHES) {
    const w = 12 + h * .036; if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; curve(a, b, h, 0).forEach((p, i) => i % 6 === 0 && p[1] < Y(a) && glow(c, p[0], p[1], 90 + h * .25, '#ff8a1c', .16)); c.restore(); }
    // dây văng mảnh, xiên nhẹ
    const mid = curve(a, b, h, -w); c.lineWidth = 2; for (let i = 14; i <= 76; i += 4) for (const d of [-5, 5]) { const p = mid[i], q = X(lerp(a, b, (-.045 + 1.09 * (i + d * .5) / 90))); c.strokeStyle = 'rgba(255,244,220,.72)'; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q, Y(a) + 2); c.stroke(); }
    // bó ống: hai ống sau tối hơn, ba ống trước sáng
    for (const [o, k, cols] of [[w * 1.15, .9, ['#8a4c06', '#c27a12', '#e09a26']], [-w * 1.1, .95, ['#8a4c06', '#cf8614', '#eeb038']], [0, 1.1, ['#a05c08', '#f0a81c', '#ffe36e']]]) { stroke(curve(a, b, h, o), w * k, cols[0]); stroke(curve(a, b, h, o + w * .08), w * k * .78, cols[1]); stroke(curve(a, b, h, o + w * .24), w * k * .26, cols[2]); }
    // đai nối ống + vảy lưng thép tấm
    const top = curve(a, b, h, w * 1.6), n = Math.round(5 + h / 17), at = (k) => top[Math.round(k * 90)];
    for (let i = 0; i <= n; i++) { const p = at(.05 + .9 * i / n); c.strokeStyle = '#9a5a0a'; c.lineWidth = 4; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - p[3] * w * 3.2 , p[1] + p[2] * w * 3.2); c.stroke(); }
    for (let i = 0; i < n; i++) { const p = at(.06 + .88 * i / n), q = at(.06 + .88 * (i + 1.05) / n), H = w * (.62 + .42 * Math.sin(Math.PI * (i + .5) / n)), tx = p[0] + p[3] * H - p[2] * w * .9, ty = p[1] - p[2] * H - p[3] * w * .9;
      c.beginPath(); c.moveTo(p[0], p[1] + 2); c.lineTo(tx, ty); c.lineTo(q[0], q[1] + 2); c.closePath(); c.fillStyle = vgrad(c, Math.min(ty, q[1]) - 1, Math.max(p[1], q[1]) + 3, ['#ffe672', '#f0a81c']); c.fill(); c.strokeStyle = 'rgba(130,70,4,.8)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(q[0], q[1] + 2); c.lineTo(lerp(p[0], q[0], .45), lerp(p[1], q[1], .45) + 3); c.closePath(); c.fillStyle = 'rgba(150,84,6,.42)'; c.fill(); }
  }
  // đuôi: chùm thép cong vút lên
  { const tx = X(.012), ty = Y(0) + 6; for (const [d, h, col] of [[-34, 74, '#c9780f'], [16, 66, '#eda51c'], [-8, 104, '#ffcf3a']]) { c.fillStyle = col; c.strokeStyle = 'rgba(120,62,4,.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(tx - 15, ty); c.bezierCurveTo(tx - 24, ty - h * .5, tx + d - 14, ty - h * .6, tx + d, ty - h); c.bezierCurveTo(tx + d + 6, ty - h * .5, tx + 26, ty - h * .5, tx + 20, ty); c.closePath(); c.fill(); c.stroke(); } }
  // đầu rồng
  { const { X: hx, Y: hy } = place(x, y, len); if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, hx + 190, hy - 230, 360, '#ff8a1c', .5); c.restore(); }
    c.save(); c.translate(hx, hy + 14); c.rotate(HR); c.scale(HK, HK); c.translate(-170, -1880); head(c); c.restore(); }
  // mặt cầu, lan can, cột đèn (vẽ trước chân vòm như nhìn từ bờ sông)
  const x0 = x - 330, x1 = x + len + 460, dy = (px) => Y((px - x) / len) + .0011 * Math.max(0, px - x - len - 40) ** 2 + .0011 * Math.max(0, x - 20 - px) ** 2;
  const band = (o0, o1, fill) => { c.fillStyle = fill; c.beginPath(); for (let px = x0; px <= x1; px += 20) c.lineTo(px, dy(px) + o0); for (let px = x1; px >= x0; px -= 20) c.lineTo(px, dy(px) + o1); c.fill(); };
  band(0, 32, vgrad(c, y - 16, y + 34, ['#8e9a92', '#4c5a58', '#2b3638'])); band(-1, 4, '#f3ead8'); band(28, 34, 'rgba(20,14,24,.55)');
  c.strokeStyle = lit ? '#6fd0c0' : '#4f9a86'; c.lineWidth = 2; for (const o of [-9, -16]) { c.beginPath(); for (let px = x0; px <= x1; px += 20) c.lineTo(px, dy(px) + o); c.stroke(); } for (let px = x0; px <= x1; px += 15) { c.beginPath(); c.moveTo(px, dy(px)); c.lineTo(px, dy(px) - 17); c.stroke(); }
  for (let px = x0 + 60; px < x1; px += 172) { const b = dy(px); c.strokeStyle = '#dfe3e0'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(px, b); c.lineTo(px, b - 92); c.quadraticCurveTo(px + 4, b - 104, px + 34, b - 104); c.stroke(); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, px + 32, b - 100, lit ? 40 : 22, '#fff0b0', lit ? .95 : .6); c.restore(); }
  if (lit) for (let px = x0; px < x1; px += 46) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, px, dy(px) + 30, 30, '#4a7dff', .55); c.restore(); }
}
