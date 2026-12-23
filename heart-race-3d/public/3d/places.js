// Các địa danh 3D: Cầu Rồng (Đà Nẵng), Khuê Văn Các + tháp Rùa (Hà Nội), Phú Sĩ + chùa tháp + Torii + hoa anh đào (Nhật Bản), cổng cuối.
import { THREE, TAU, lerp, M, add, canvasTex, taperTube, roof, rng, glow } from './util.js';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- CẦU RỒNG ----------
// Đường viền đầu rồng vẽ theo ảnh chụp (toạ độ pixel, gốc ở chân bó ống (170, 1880), trục y hướng xuống)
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
const HK = 0.0062, toXY = ([x, y]) => [(x - 170) * HK, (1880 - y) * HK];
function plate(pts, depth, mat, z, bevel = 0.05) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...toXY(p))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, z - depth / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
function heartShape(r) { const s = new THREE.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.1, -r * 0.2, -r * 0.9, r * 0.9, -r * 0.38, r * 0.9); s.quadraticCurveTo(-r * 0.08, r * 0.9, 0, r * 0.5); s.quadraticCurveTo(r * 0.08, r * 0.9, r * 0.38, r * 0.9); s.bezierCurveTo(r * 0.9, r * 0.9, r * 1.1, -r * 0.2, 0, -r); return s; }
export function dragonBridge(lit) {
  const G = new THREE.Group(), LEN = 72, DY = 1.6;
  const gold = M('#f2b01f', { metalness: 0.45, roughness: 0.36, emissive: lit ? '#ff7a10' : '#3a1a00', emissiveIntensity: lit ? 0.55 : 0.15 });
  const gold2 = M('#d48a12', { metalness: 0.45, roughness: 0.4, emissive: lit ? '#c05008' : '#000000', emissiveIntensity: 0.4 });
  const gold3 = M('#ffd34a', { metalness: 0.4, roughness: 0.32, emissive: lit ? '#ff9a20' : '#3a2000', emissiveIntensity: lit ? 0.6 : 0.15 });
  // mặt cầu, lan can, trụ
  add(G, new THREE.BoxGeometry(LEN + 24, 0.7, 5.2), M('#7d8784', { roughness: 0.8 }), LEN / 2, DY - 0.35, 0);
  add(G, new THREE.BoxGeometry(LEN + 24, 0.18, 5.4), M('#f1e6d4'), LEN / 2, DY - 0.05, 0);
  for (const z of [-2.55, 2.55]) add(G, new THREE.BoxGeometry(LEN + 24, 0.06, 0.06), M(lit ? '#7ff0dc' : '#4f9a86', { emissive: lit ? '#2aa090' : '#000' }), LEN / 2, DY + 0.55, z);
  for (const f of [0.18, 0.52, 0.86]) add(G, new THREE.BoxGeometry(2.4, 8, 4), M('#d8cfc4', { roughness: 0.9 }), f * LEN, DY - 4.6, 0);
  for (let x = -10; x < LEN + 12; x += 7) for (const z of [-2.5, 2.5]) { add(G, new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), M('#dfe3e0'), x, DY + 1.3, z); const g = glow(lit ? '#fff0b0' : '#fff6d8', lit ? 1.6 : 0.8, lit ? 0.9 : 0.5); g.position.set(x, DY + 2.65, z); G.add(g); }
  // vòm thân rồng: mỗi vòm là bó 3 ống, trên lưng có vảy thép tấm, dưới có dây văng
  const cables = [];
  for (const [a, b, h] of [[0.03, 0.16, 5], [0.2, 0.5, 13], [0.55, 0.82, 9.5]]) {
    const curveAt = (dz) => { const pts = []; for (let i = 0; i <= 40; i++) { const k = -0.05 + 1.1 * i / 40, s = 2 * k - 1; pts.push(v3(lerp(a, b, k) * LEN, DY + h * (1 - Math.abs(s) ** 2.15), dz)); } return new THREE.CatmullRomCurve3(pts); };
    [[-0.42, gold2], [0.42, gold2], [0, gold]].forEach(([dz, m]) => add(G, taperTube(curveAt(dz), 80, 12, () => 0.36), m, 0, 0, 0, true));
    const c = curveAt(0), len = c.getLength(), n = Math.round(len / 1.5), p = v3(), tg = v3();
    for (let i = 1; i < n; i++) {
      const u = 0.06 + 0.88 * i / n; c.getPointAt(u, p); c.getTangentAt(u, tg); const H = 0.9 + 0.8 * Math.sin(Math.PI * u), s = new THREE.Shape([new THREE.Vector2(0.75, 0), new THREE.Vector2(-0.75, 0), new THREE.Vector2(-0.5, H)]);
      const sp = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }), gold3); sp.geometry.translate(0, 0.25, -0.07); sp.position.copy(p); sp.rotation.z = Math.atan2(tg.y, tg.x); G.add(sp);
    }
    for (let i = 3; i < 38; i++) { const k = -0.05 + 1.1 * i / 40, s = 2 * k - 1, y = DY + h * (1 - Math.abs(s) ** 2.15); if (y > DY + 0.8) for (const z of [-0.25, 0.25]) cables.push(lerp(a, b, k) * LEN, y - 0.3, z, lerp(a, b, k + 0.04) * LEN, DY, z * 6); }
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cables, 3)); G.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: lit ? '#ffe9c0' : '#fff2dc', transparent: true, opacity: 0.75 })));
  // đuôi: chùm thép cong vút
  for (const [dz, h, m] of [[-0.3, 3.2, gold2], [0.3, 2.8, gold], [0, 4.4, gold3]]) add(G, taperTube(new THREE.CatmullRomCurve3([v3(0.6, DY, dz), v3(0.1, DY + h * 0.5, dz), v3(-1 + dz, DY + h, dz * 2)]), 20, 8, (u) => lerp(0.3, 0.05, u)), m);
  // đầu rồng
  const H = new THREE.Group(); H.position.set(0.86 * LEN, DY, 0); G.add(H);
  const tube = (x0, x1, y1, x2, y2, z, r, m) => add(H, taperTube(new THREE.CatmullRomCurve3([v3(...toXY([x0, 1890]), z), v3(...toXY([x1, y1]), z), v3(...toXY([x2, y2]), z)]), 30, 12, () => r), m, 0, 0, 0, true);
  tube(232, 262, 1700, 440, 1500, -0.35, 0.24, gold2); tube(300, 340, 1690, 520, 1480, 0.35, 0.24, gold2); tube(48, 90, 1690, 290, 1440, -0.15, 0.26, gold); tube(122, 170, 1700, 380, 1470, 0.2, 0.27, gold);
  H.add(plate(P.beard2, 0.5, gold2, -0.2), plate(P.beard1, 0.7, gold, 0.1), plate(P.mane5, 1.1, gold2, 0), plate(P.mane4, 1.2, gold, 0), plate(P.mane3, 1.0, gold2, 0), plate(P.mane1, 1.0, gold3, 0));
  H.add(plate(P.mouth, 0.9, M('#4a1a04'), 0), plate(P.face, 1.25, gold3, 0), plate(P.jaw, 1.0, gold3, 0));
  for (const [x, y] of [[1082, 884], [990, 832], [898, 782]]) { const d = add(H, new THREE.CylinderGeometry(0.34, 0.34, 0.9, 20), gold3, ...toXY([x, y - 10]), 0); d.rotation.x = Math.PI / 2; }
  for (const [x, y, r] of [[702, 766, 0.42], [796, 820, 0.3], [392, 926, 0.38]]) { const d = add(H, new THREE.CylinderGeometry(r, r, 1.4, 20), gold3, ...toXY([x, y]), 0); d.rotation.x = Math.PI / 2; }
  const studs = [[470, 950], [433, 998], [411, 1055], [402, 1113], [404, 1162], [627, 1078], [665, 1102], [715, 1078], [768, 1055], [815, 1002], [850, 930], [422, 1225], [485, 1282], [547, 1290], [638, 1230], [720, 1143]];
  for (const s of [-1, 1]) {
    for (const p of studs) { const d = add(H, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), gold3, ...toXY(p), s * 0.72); d.rotation.x = Math.PI / 2; }
    const ring = add(H, new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), gold3, ...toXY([512, 1026]), s * 0.68); ring.rotation.x = Math.PI / 2;
    const eye = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape(0.3), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), M('#e0262f', { emissive: '#ff2030', emissiveIntensity: lit ? 1.2 : 0.35, roughness: 0.3 }));
    eye.position.set(...toXY([512, 1026]), s * 0.74 - (s < 0 ? 0.1 : 0)); H.add(eye);
  }
  if (lit) { const g = glow('#ff9a30', 16, 0.5); g.position.set(0.86 * LEN + 3, DY + 6, 0); G.add(g); }
  G.userData.mouth = v3(0.86 * LEN + toXY([1110, 900])[0], DY + toXY([1110, 900])[1], 0);
  return G;
}
// ---------- HÀ NỘI ----------
const sunWin = canvasTex(256, 256, (c) => { c.fillStyle = '#7a1c16'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff1c8'; c.beginPath(); c.arc(128, 128, 124, 0, TAU); c.fill(); c.strokeStyle = '#8c2018'; c.lineWidth = 14; c.stroke(); c.lineWidth = 9; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; c.beginPath(); c.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34); c.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); c.stroke(); } c.beginPath(); c.arc(128, 128, 34, 0, TAU); c.stroke(); });
const brick = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#efd7b4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(150,100,70,.35)'; c.lineWidth = 2; for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 16) % 2 * 16; x < w; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } c.strokeStyle = '#b5654a'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28); });
const TILE = M('#8e3424', { roughness: 0.7, side: THREE.DoubleSide }), WOOD = M('#a3271f', { roughness: 0.6 });
export function khueVanCac() {
  const G = new THREE.Group();
  add(G, new THREE.BoxGeometry(7.4, 0.5, 7.4), M('#cdbb9c'), 0, 0.25, 0);
  const bm = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 });
  for (const x of [-2.3, 2.3]) for (const z of [-2.3, 2.3]) add(G, new THREE.BoxGeometry(1.2, 4.6, 1.2), bm, x, 2.8, z, true);
  add(G, new THREE.BoxGeometry(6.4, 0.4, 6.4), M('#d6c2a0'), 0, 5.3, 0, true);
  for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) { add(G, new THREE.BoxGeometry(0.12, 0.7, 0.12), WOOD, i * 0.5, 5.85, s * 3.1); add(G, new THREE.BoxGeometry(0.12, 0.7, 0.12), WOOD, s * 3.1, 5.85, i * 0.5); }
  for (const s of [-1, 1]) { add(G, new THREE.BoxGeometry(6.4, 0.1, 0.1), WOOD, 0, 6.2, s * 3.1); add(G, new THREE.BoxGeometry(0.1, 0.1, 6.4), WOOD, s * 3.1, 6.2, 0); }
  add(G, new THREE.BoxGeometry(3.8, 2.8, 3.8), WOOD, 0, 6.9, 0, true);
  const wm = new THREE.MeshStandardMaterial({ map: sunWin, roughness: 0.5, emissive: '#ffd080', emissiveIntensity: 0.25, emissiveMap: sunWin });
  for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), wm), a = i * Math.PI / 2; w.position.set(Math.sin(a) * 1.92, 6.95, Math.cos(a) * 1.92); w.rotation.y = a; G.add(w); }
  add(G, roof(6.6, 6.6, 1.5, 0.7), TILE, 0, 8.3, 0, true);
  add(G, new THREE.BoxGeometry(2.6, 1, 2.6), WOOD, 0, 9.5, 0);
  add(G, roof(4.8, 4.8, 1.7, 0.6), TILE, 0, 9.9, 0, true);
  add(G, new THREE.SphereGeometry(0.22, 12, 10), M('#f0b040', { metalness: 0.5, roughness: 0.3 }), 0, 11.7, 0);
  return G;
}
export function thapRua() {
  const G = new THREE.Group(), mat = M('#ead7b8', { roughness: 0.85 }), dark = M('#2f3a3c');
  [[4, 2.4, 3], [3, 1.8, 3], [2, 1.4, 1]].reduce((y, [w, h, n]) => {
    add(G, new THREE.BoxGeometry(w, h, w * 0.9), mat, 0, y + h / 2, 0, true);
    for (let i = 0; i < n; i++) { const a = add(G, new THREE.CircleGeometry(w / n * 0.26, 16, 0, Math.PI), dark, (i - (n - 1) / 2) * (w / n), y + h * 0.45, w * 0.45 + 0.01); add(G, new THREE.PlaneGeometry(w / n * 0.52, h * 0.45), dark, a.position.x, y + h * 0.22, w * 0.45 + 0.01); }
    add(G, new THREE.BoxGeometry(w + 0.4, 0.2, w * 0.9 + 0.4), M('#b88a62'), 0, y + h + 0.1, 0); return y + h + 0.2;
  }, 0);
  add(G, roof(2.4, 2.2, 1.1, 0.35), TILE, 0, 6.2, 0, true);
  return G;
}
export function lantern() {
  const G = new THREE.Group();
  add(G, new THREE.SphereGeometry(0.55, 20, 14), M('#e8352a', { emissive: '#ff5020', emissiveIntensity: 0.9, roughness: 0.5 })).scale.y = 0.85;
  for (const y of [0.48, -0.48]) add(G, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14), M('#f0b040', { metalness: 0.5, roughness: 0.3 }), 0, y, 0);
  add(G, new THREE.CylinderGeometry(0.04, 0.02, 0.5, 6), M('#e8352a'), 0, -0.8, 0);
  add(G, new THREE.CylinderGeometry(0.01, 0.01, 1.6, 4), M('#5a2a10'), 0, 1.3, 0);
  const g = glow('#ff7a30', 3.4, 0.75); G.add(g);
  return G;
}
// ---------- NHẬT BẢN ----------
export function fuji() {
  const g = new THREE.ConeGeometry(78, 50, 96, 12, true), p = g.attributes.position, col = [], R = rng(5), c = new THREE.Color(), lo = new THREE.Color('#5b5fb0'), mid = new THREE.Color('#8a6cc0'), snow = new THREE.Color('#ffffff');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = (y + 25) / 50;
    const r = Math.hypot(x, z), k = 1 - 0.1 * h * h; if (r > 0) { p.setX(i, x * k); p.setZ(i, z * k); }
    const line = 0.62 + 0.07 * Math.sin(a * 7) + 0.05 * Math.sin(a * 13 + 1) + 0.04 * Math.sin(a * 29);
    if (h > line) c.copy(snow); else c.lerpColors(lo, mid, h / line);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, fog: false, emissive: '#3a2a60', emissiveIntensity: 0.4 })); m.position.y = 25 - 6; return m;
}
export function torii() {
  const G = new THREE.Group(), red = M('#e8432c', { roughness: 0.5 }), blk = M('#24182c', { roughness: 0.5 });
  for (const z of [-4.3, 4.3]) { add(G, new THREE.CylinderGeometry(0.36, 0.44, 8, 20), red, 0, 4, z, true); add(G, new THREE.CylinderGeometry(0.55, 0.55, 0.6, 20), blk, 0, 0.3, z); }
  add(G, new THREE.BoxGeometry(0.5, 0.55, 10.6), red, 0, 6.4, 0, true);
  add(G, new THREE.BoxGeometry(0.4, 1.1, 0.5), red, 0, 7.2, 0);
  const top = (y, w, h, m, lift) => { const pts = []; for (let i = 0; i <= 20; i++) { const s = i / 10 - 1; pts.push(v3(0, y + lift * s * s, s * w / 2)); } add(G, taperTube(new THREE.CatmullRomCurve3(pts), 40, 4, () => h), m, 0, 0, 0, true).rotation.x = 0; };
  top(7.95, 12.4, 0.42, red, 0.5); top(8.45, 13.4, 0.36, blk, 0.65);
  return G;
}
export function pagoda() {
  const G = new THREE.Group(), red = M('#c3352c', { roughness: 0.6 }), wall = M('#fbecd6'), r2 = M('#3c3a6e', { roughness: 0.6, side: THREE.DoubleSide });
  add(G, new THREE.BoxGeometry(6, 0.6, 6), M('#d8cfc4'), 0, 0.3, 0);
  for (let i = 0; i < 5; i++) { const w = 4.4 - i * 0.55, y = 0.6 + i * 2.3; add(G, new THREE.BoxGeometry(w, 1.5, w), red, 0, y + 0.75, 0, true); add(G, new THREE.BoxGeometry(w * 0.6, 0.8, w + 0.02), wall, 0, y + 0.85, 0); add(G, new THREE.BoxGeometry(w + 0.02, 0.8, w * 0.6), wall, 0, y + 0.85, 0); add(G, roof(w * 1.75, w * 1.75, 0.9, 0.45, 0.25), r2, 0, y + 1.5, 0, true); }
  add(G, new THREE.CylinderGeometry(0.1, 0.16, 3.4, 10), M('#f0b040', { metalness: 0.6, roughness: 0.3 }), 0, 13.6, 0);
  for (let i = 0; i < 6; i++) add(G, new THREE.TorusGeometry(0.28 - i * 0.025, 0.05, 6, 16), M('#f0b040', { metalness: 0.6, roughness: 0.3 }), 0, 12.4 + i * 0.4, 0).rotation.x = Math.PI / 2;
  return G;
}
// Cây hoa anh đào: tán là nhiều cụm cầu hồng (vẽ chung một lần cho mọi cây)
export function sakuraGrove(spots) {
  const G = new THREE.Group(), R = rng(11), blobs = [], trunk = M('#5a2f3a', { roughness: 0.9 });
  for (const [x, z, s] of spots) {
    add(G, taperTube(new THREE.CatmullRomCurve3([v3(x, -0.5, z), v3(x + 0.3 * s, 2 * s, z), v3(x - 0.2 * s, 3.4 * s, z)]), 10, 8, (u) => lerp(0.35, 0.15, u) * s), trunk);
    for (let i = 0; i < 16; i++) { const a = R() * TAU, q = R() * 2.4 * s; blobs.push([x + Math.cos(a) * q, 3.6 * s + (R() - 0.3) * 1.6 * s, z + Math.sin(a) * q * 0.8, (0.9 + R() * 0.8) * s]); }
  }
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: '#ff9cc4', emissiveIntensity: 0.22 }), blobs.length), mtx = new THREE.Matrix4(), cols = ['#ffb7d2', '#ff9cc4', '#ffd6e6', '#f78ab8'].map((c) => new THREE.Color(c));
  blobs.forEach(([x, y, z, r], i) => { mtx.makeScale(r, r * 0.85, r).setPosition(x, y, z); im.setMatrixAt(i, mtx); im.setColorAt(i, cols[i % 4]); });
  G.add(im); return G;
}
// ---------- CÔNG TRÌNH PHỤ ----------
export function sunWheel() {
  const G = new THREE.Group(), wheel = new THREE.Group(), w = M('#f4d9c4', { metalness: 0.3, roughness: 0.4, emissive: '#ff9a60', emissiveIntensity: 0.25 });
  for (const s of [-1, 1]) { add(G, new THREE.CylinderGeometry(0.25, 0.35, 16, 8), w, s * 4, 7.6, 0).rotation.z = s * 0.26; }
  add(wheel, new THREE.TorusGeometry(10, 0.18, 8, 64), w); add(wheel, new THREE.TorusGeometry(9.2, 0.08, 6, 64), w);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, sp = add(wheel, new THREE.CylinderGeometry(0.05, 0.05, 10, 4), w, Math.cos(a) * 5, Math.sin(a) * 5, 0); sp.rotation.z = a - Math.PI / 2; add(wheel, new THREE.SphereGeometry(0.42, 10, 8), M(i % 2 ? '#ff7a4a' : '#ffe0a0', { emissive: i % 2 ? '#ff5020' : '#ffb040', emissiveIntensity: 0.5 }), Math.cos(a) * 10, Math.sin(a) * 10, 0); }
  wheel.position.y = 15; G.add(wheel); G.userData.wheel = wheel; return G;
}
const winTex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const R = rng(3); for (let y = 6; y < h; y += 10) for (let x = 5; x < w; x += 9) if (R() < 0.55) { c.fillStyle = `rgba(255,${200 + R() * 50 | 0},140,${0.5 + R() * 0.5})`; c.fillRect(x, y, 5, 6); } }, [1, 1]);
export function skyline(x0, x1, z0, z1, seed, cols, night) {
  const R = rng(seed), list = []; for (let x = x0; x < x1; x += 4 + R() * 6) list.push([x, z0 + R() * (z1 - z0), 3 + R() * 4, 5 + R() * R() * 15, 3 + R() * 4]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: '#ffffff', emissiveMap: winTex, emissiveIntensity: night ? 1.1 : 0.35 }), list.length), mtx = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([x, z, w, h, d], i) => { mtx.makeScale(w, h, d).setPosition(x, h / 2 - 2, z); im.setMatrixAt(i, mtx); im.setColorAt(i, c.set(cols[i % cols.length])); });
  return im;
}
// ---------- CỔNG CUỐI ----------
const doorTex = canvasTex(1024, 1440, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d8302a'); g.addColorStop(1, '#8c1420'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let r = 0; r < 10; r++) for (let k = 0; k < 14; k++) { const x = 46 + k * 71, y = 70 + r * 140; if (Math.hypot(x - w / 2, y - h / 2) < 330) continue; const s = c.createRadialGradient(x - 6, y - 8, 2, x, y, 22); s.addColorStop(0, '#fff6c4'); s.addColorStop(1, '#c8801e'); c.fillStyle = s; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill(); }
  c.save(); c.translate(w / 2, h / 2); const d = c.createRadialGradient(0, 0, 20, 0, 0, 310); d.addColorStop(0, '#fff0a8'); d.addColorStop(0.6, '#f0b03c'); d.addColorStop(1, '#b06a1c'); c.fillStyle = d; c.beginPath(); c.arc(0, 0, 310, 0, TAU); c.fill();
  c.strokeStyle = '#8c3a14'; c.lineWidth = 8; for (const r of [300, 250, 190, 120]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  c.fillStyle = '#a8401a'; for (let i = 0; i < 14; i++) { c.save(); c.rotate(i / 14 * TAU); c.beginPath(); c.moveTo(-16, -36); c.lineTo(0, -112); c.lineTo(16, -36); c.fill(); c.restore(); }
  for (let i = 0; i < 40; i++) { c.save(); c.rotate(i / 40 * TAU); c.beginPath(); c.arc(0, -275, 9, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-10, -200); c.lineTo(0, -236); c.lineTo(10, -200); c.fill(); c.restore(); }
  c.restore(); c.strokeStyle = '#ffcf62'; c.lineWidth = 18; c.strokeRect(12, 12, w / 2 - 20, h - 24); c.strokeRect(w / 2 + 8, 12, w / 2 - 20, h - 24);
});
export function gate() {
  const G = new THREE.Group(), DW = 2.7, DH = 7.6, goldM = M('#f2b33a', { metalness: 0.55, roughness: 0.32, emissive: '#8a4a00', emissiveIntensity: 0.25 }), redM = M('#b81c22', { roughness: 0.5 });
  for (const s of [-1, 1]) {
    add(G, new THREE.BoxGeometry(1.4, 9.4, 1.4), goldM, s * (DW + 0.75), 4.7, 0, true);
    for (let k = 0; k < 6; k++) { const d = add(G, new THREE.BoxGeometry(0.42, 0.42, 0.1), M('#d8302a', { emissive: '#ff2020', emissiveIntensity: 0.5 }), s * (DW + 0.75), 1.4 + k * 1.4, 0.72); d.rotation.z = Math.PI / 4; }
    add(G, new THREE.BoxGeometry(1.9, 0.6, 1.9), goldM, s * (DW + 0.75), 0.3, 0);
  }
  add(G, new THREE.BoxGeometry(DW * 2 + 3.4, 1.5, 1.6), redM, 0, 10, 0, true);
  for (let i = -7; i <= 7; i++) add(G, new THREE.SphereGeometry(i % 2 ? 0.14 : 0.24, 12, 8), goldM, i * 0.56, 10, 0.82);
  add(G, roof(12.4, 3.6, 2.1, 1.0, 0.2), M('#e07a2a', { roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide, emissive: '#8a3000', emissiveIntensity: 0.25 }), 0, 10.75, 0, true);
  add(G, new THREE.BoxGeometry(5, 0.9, 1.4), redM, 0, 12.7, 0);
  add(G, roof(7.4, 2.6, 1.4, 0.6, 0.2), M('#f0a030', { roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide, emissive: '#8a3000', emissiveIntensity: 0.25 }), 0, 13.1, 0, true);
  add(G, new THREE.SphereGeometry(0.35, 14, 10), goldM, 0, 14.8, 0);
  // ánh sáng phía sau cửa
  const light = add(G, new THREE.PlaneGeometry(DW * 2, DH), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.8), fog: false }), 0, DH / 2, -0.6);
  // hai cánh cửa mở vào trong
  const doors = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(s * DW, 0, 0); G.add(pivot);
    const g = new THREE.PlaneGeometry(DW, DH), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, s < 0 ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);
    const mat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
    add(pivot, g, mat, -s * DW / 2, DH / 2, 0.02, true);
    add(pivot, new THREE.BoxGeometry(DW, DH, 0.2), M('#7a1018'), -s * DW / 2, DH / 2, -0.1);
    return { pivot, s };
  });
  // tia sáng toả ra khi cửa mở
  const rays = new THREE.Group(); G.add(rays); const rayMat = new THREE.MeshBasicMaterial({ map: glowTex2(), color: '#ffd890', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 40), rayMat); p.geometry.translate(0, 20, 0); p.position.set(0, DH * 0.55, 0.4); p.rotation.z = (i / 14 - 0.5) * 2.6 + (i % 2) * 0.1; p.rotation.x = 0.35; rays.add(p); }
  const halo = glow('#ffcf80', 24, 0); halo.position.set(0, DH * 0.55, 1); G.add(halo);
  const pl = new THREE.PointLight('#ffc070', 0, 40, 1.4); pl.position.set(0, 4, 4); G.add(pl);
  G.userData.setOpen = (k, t) => {
    doors.forEach(({ pivot, s }) => { pivot.rotation.y = -s * k * 1.75; });
    rayMat.opacity = 0.32 * k; rays.rotation.z = Math.sin(t * 0.3) * 0.05; halo.material.opacity = 0.9 * k; pl.intensity = 120 * k; light.visible = k > 0.001;
  };
  G.userData.setOpen(0, 0); return G;
}
function glowTex2() { return canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = v; c.fillRect(0, 0, w, h); }); }
