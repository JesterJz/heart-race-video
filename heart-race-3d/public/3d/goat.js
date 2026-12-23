// Con dê 3D dựng từ khối cơ bản. Mặt trước hướng +X, chân chạm đất ở y = 0.
import { THREE, TAU, lerp, clamp, M, canvasTex, add, taperTube, rng, tda, BLUE, PURPLE } from './util.js';

const bodyTex = canvasTex(1024, 512, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f3d6b4'); g.addColorStop(0.5, '#fff8ee'); g.addColorStop(1, '#f3d6b4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const R = rng(7), pts = [];
  for (let k = 0; k < 400 && pts.length < 30; k++) { const x = R() * w, y = 50 + R() * (h - 100), r = 26 + R() * 30; if (pts.every(([a, b, q]) => Math.min(Math.abs(a - x), w - Math.abs(a - x)) ** 2 + (b - y) ** 2 > (r + q + 8) ** 2)) pts.push([x, y, r]); }
  pts.forEach(([x, y, r], i) => { for (const dx of [-w, 0, w]) tda(c, x + dx, y, r, i * 0.7, i % 2 ? PURPLE : BLUE); });
  c.strokeStyle = 'rgba(240,174,58,.85)'; c.lineWidth = 5; for (const y0 of [h * 0.5]) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y0 + 12 * Math.sin(x / w * TAU * 4)); c.stroke(); }
});
const hornTex = canvasTex(256, 32, (c, w, h) => { ['#e9a437', '#cf3a2c', '#f6d58b', '#1f8783'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w / 4, 0, w / 4 + 1, h); }); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 0, w, 6); }, [5, 1]);

const CREAM = M('#fff4e6', { roughness: 0.7 }), CREAM2 = M('#f6dcbc', { roughness: 0.75 }), RED = M('#d0302a', { roughness: 0.5 }), GOLD = M('#f0b040', { metalness: 0.55, roughness: 0.32 }), DARK = M('#2b1210', { roughness: 0.3 });
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function aim(obj, dir) { obj.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize()); }

function leg(parent, x, y, z, hind) {
  const hip = new THREE.Group(); hip.position.set(x, y, z); parent.add(hip);
  const up = new THREE.CylinderGeometry(hind ? 0.15 : 0.12, 0.07, 0.48, 14); up.translate(0, -0.24, 0); add(hip, up, CREAM, 0, 0, 0, true);
  const knee = new THREE.Group(); knee.position.y = -0.46; hip.add(knee);
  const lo = new THREE.CylinderGeometry(0.065, 0.052, 0.44, 12); lo.translate(0, -0.22, 0); add(knee, lo, CREAM2, 0, 0, 0, true);
  const ank = add(knee, new THREE.TorusGeometry(0.062, 0.022, 8, 18), GOLD, 0, -0.35, 0); ank.rotation.x = Math.PI / 2;
  add(knee, new THREE.CylinderGeometry(0.068, 0.082, 0.11, 14), RED, 0.01, -0.45, 0, true);
  return { hip, knee, hind };
}
function ribbon(cols) {
  const N = 36, g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 6), col = new Float32Array((N + 1) * 6), idx = [];
  const C = cols.map((c) => new THREE.Color(c)), t = new THREE.Color();
  for (let i = 0; i <= N; i++) { const u = i / N * (C.length - 1), k = Math.min(C.length - 2, Math.floor(u)); t.lerpColors(C[k], C[k + 1], u - k); col.set([t.r, t.g, t.b, t.r, t.g, t.b], i * 6); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.4, emissive: '#3a2a50', emissiveIntensity: 0.25 })); m.frustumCulled = false; m.castShadow = true;
  return { m, N, pos };
}

export function createGoat() {
  const root = new THREE.Group(), torso = new THREE.Group(); torso.position.y = 1.15; root.add(torso);
  // thân
  const body = new THREE.CapsuleGeometry(0.42, 0.82, 10, 24); body.rotateZ(Math.PI / 2);
  const bm = add(torso, body, new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.68 }), 0, 0, 0, true); bm.scale.set(1, 0.93, 0.82);
  // cổ
  const neck = new THREE.CatmullRomCurve3([v3(0.42, 0.12, 0), v3(0.64, 0.42, 0), v3(0.82, 0.72, 0)]);
  add(torso, taperTube(neck, 12, 16, (u) => lerp(0.24, 0.14, u)), CREAM, 0, 0, 0, true);
  // vòng cổ + chuông
  const col = add(torso, new THREE.TorusGeometry(0.2, 0.04, 10, 28), RED, 0.58, 0.36, 0); aim(col, v3(0.5, 0.86, 0)); col.rotateX(Math.PI / 2);
  add(torso, new THREE.SphereGeometry(0.06, 14, 10), GOLD, 0.69, 0.22, 0);
  // đầu
  const head = new THREE.Group(); head.position.set(0.86, 0.8, 0); head.rotation.z = -0.22; head.scale.setScalar(1.28); torso.add(head);
  add(head, new THREE.SphereGeometry(0.21, 24, 18), CREAM, 0, 0, 0, true).scale.set(1.15, 1, 0.88);
  add(head, new THREE.SphereGeometry(0.15, 20, 14), CREAM, 0.21, -0.07, 0, true).scale.set(1.35, 0.85, 0.82);
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.018, 8, 6), DARK, 0.4, -0.05, s * 0.045);
    const eye = new THREE.Group(); eye.position.set(0.08, 0.05, s * 0.155); head.add(eye);
    add(eye, new THREE.SphereGeometry(0.056, 14, 10), M('#ffffff', { roughness: 0.3 })).scale.set(1, 1, 0.55);
    add(eye, new THREE.SphereGeometry(0.036, 12, 10), DARK, 0.018, 0, s * 0.022);
    add(eye, new THREE.SphereGeometry(0.012, 8, 6), M('#ffffff', { emissive: '#ffffff' }), 0.03, 0.02, s * 0.05);
    add(head, new THREE.SphereGeometry(0.05, 12, 8), M('#f5a3a0', { roughness: 0.8 }), 0.12, -0.08, s * 0.155).scale.set(1, 0.7, 0.3);
    const ear = add(head, new THREE.ConeGeometry(0.075, 0.28, 12), CREAM2, -0.06, 0.05, s * 0.2, true); ear.scale.z = 0.45; aim(ear, v3(-0.55, -0.15, s * 0.8)); ear.translateY(0.12);
    head.userData['ear' + s] = ear;
    // sừng xoắn nhiều màu
    const pts = [], a0 = 0.45 * Math.PI, r0 = 0.25, cx = -0.03 - r0 * Math.cos(a0), cy = 0.16 - r0 * Math.sin(a0);
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = lerp(a0, 2.15 * Math.PI, t), r = r0 * (1 - 0.5 * t); pts.push(v3(cx + r * Math.cos(a), cy + r * Math.sin(a), s * (0.1 + 0.24 * t))); }
    add(head, taperTube(new THREE.CatmullRomCurve3(pts), 40, 14, (u) => lerp(0.095, 0.025, u)), new THREE.MeshStandardMaterial({ map: hornTex, roughness: 0.45, emissive: '#ffffff', emissiveMap: hornTex, emissiveIntensity: 0.12 }), 0, 0, 0, true);
  }
  const beard = add(head, new THREE.ConeGeometry(0.05, 0.2, 10), M('#f2c98e'), 0.22, -0.24, 0); beard.rotation.z = Math.PI;
  // đuôi
  const tail = new THREE.Group(); tail.position.set(-0.8, 0.2, 0); torso.add(tail);
  const tc = add(tail, new THREE.ConeGeometry(0.07, 0.24, 10), CREAM2, -0.04, 0.1, 0, true); tc.rotation.z = 0.6;
  add(tail, new THREE.SphereGeometry(0.045, 10, 8), RED, -0.1, 0.2, 0);
  // chân
  const legs = [leg(torso, 0.48, -0.12, 0.17, false), leg(torso, 0.48, -0.12, -0.17, false), leg(torso, -0.5, -0.08, 0.17, true), leg(torso, -0.5, -0.08, -0.17, true)];
  const OFF = [0.5, 0.58, 0, 0.08];
  // dải lụa màu logo
  const rb = [ribbon(['#0794e3', '#5fd0ff', '#ffe08a', '#ffb0c8']), ribbon(['#7952bf', '#b49cf0', '#ffd98a', '#f7a24a'])]; rb.forEach((r) => torso.add(r.m));

  let phase = 0, blink = 0;
  const st = { run: 0, hop: 0 };
  // v: tốc độ (đơn vị/giây), run: 0 đứng .. 1 phi, t: thời gian
  function update(dt, t, v, run, hopU = -1) {
    const hop = hopU >= 0 ? Math.sin(Math.PI * clamp(hopU)) : 0;
    st.run = run; phase += dt * Math.max(v, run * 2.5) / 2.1;
    const w = phase * TAU, tuck = clamp(hop * 1.6);
    torso.position.y = 1.15 + run * 0.09 * Math.abs(Math.sin(w + 0.3)) + (1 - run) * 0.012 * Math.sin(t * 2.2);
    torso.rotation.z = run * 0.07 * Math.sin(w - 0.7) + (hopU >= 0 ? 0.28 * Math.cos(Math.PI * clamp(hopU)) * hop : 0);
    bm.scale.y = 0.93 + (1 - run) * 0.012 * Math.sin(t * 2.2);
    legs.forEach((l, i) => {
      const th = w + OFF[i] * TAU, A = l.hind ? 0.62 : 0.72, sw = Math.sin(th), up = Math.max(0, Math.cos(th));
      l.hip.rotation.z = lerp(run * A * sw, l.hind ? -0.9 : 0.9, tuck * 0.6);
      l.knee.rotation.z = lerp(l.hind ? run * 1.1 * up : -run * 1.25 * up, l.hind ? 1.5 : -1.7, tuck * 0.7);
    });
    head.rotation.z = -0.22 + run * 0.08 * Math.sin(w + 1.7) + (1 - run) * 0.03 * Math.sin(t * 1.1);
    tail.rotation.z = 0.25 * Math.sin(t * (run ? 9 : 3)) * (0.4 + run * 0.6);
    for (const s of [-1, 1]) head.userData['ear' + s].rotation.x = s * (0.08 * Math.sin(t * 1.7 + s) + run * 0.15);
    blink = (t % 3.7 < 0.12 || (t + 1.3) % 6.1 < 0.12) ? 1 : 0;
    head.children.filter((c) => c.isGroup).forEach((e) => { e.scale.y = blink ? 0.12 : 1; });
    // dải lụa: dài và bay mạnh khi phi, rủ xuống khi đứng
    rb.forEach((r, k) => {
      const side = k ? -1 : 1, L = lerp(0.9, 3.4, run), amp = lerp(0.05, 0.3, run), f = lerp(0.35, 1.7, run), ax = 0.34, ay = 0.36, az = side * 0.2;
      for (let i = 0; i <= r.N; i++) {
        const u = i / r.N, x = ax - u * L, wv = Math.sin(TAU * (u * 1.2 - t * f) + k), y = ay + amp * u * wv + lerp(-0.95, 0.25, run) * u * u, z = az + side * u * lerp(0.12, 0.55, run) + amp * 0.6 * u * Math.cos(TAU * (u * 0.9 - t * f) + side);
        const tw = u * 2.2 + t * f * 1.3 + k * 1.5, wd = 0.13 * (1 - u * 0.35), oy = Math.cos(tw) * wd, oz = Math.sin(tw) * wd;
        r.pos.set([x, y + oy, z + oz, x, y - oy, z - oz], i * 6);
      }
      r.m.geometry.attributes.position.needsUpdate = true; r.m.geometry.computeVertexNormals();
    });
  }
  return { root, torso, update, st };
}
