// マシンの立体。寸法はすべて mm、前が +x。最後に 1/1000 に縮めて使う
import * as THREE from '../../vendor/three.module.min.js';
import { TABLES, PAINTS, PATTERNS } from '../data/parts.js';

const mat = (color, rough = 0.35, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const LINE = '"Reggae One","Hiragino Kaku Gothic StdN","Yu Gothic",sans-serif';

// 断面 [x, 半幅, 下y, 上y, 丸み(2=楕円, 大きいほど角ばる), 上すぼみ] をつなぐ
function loft(secs, seg = 22, z0 = 0) {
  const pos = [], idx = [], n = secs.length;
  for (const [x, hw, y0, y1, e = 3, tap = 0.15] of secs) {
    const cy = (y0 + y1) / 2, hh = (y1 - y0) / 2;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2 + Math.PI / seg, c = Math.cos(a), s = Math.sin(a);
      const u = Math.sign(c) * Math.abs(c) ** (2 / e), v = Math.sign(s) * Math.abs(s) ** (2 / e);
      pos.push(x, cy + hh * v, z0 + hw * u * (1 - tap * (v * 0.5 + 0.5)));
    }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c);
  }
  const cap = (j, f) => { const o = pos.length / 3; for (let i = 0; i < seg; i++) pos.push(...pos.slice((j * seg + i) * 3, (j * seg + i) * 3 + 3)); for (let i = 1; i < seg - 1; i++) f ? idx.push(o, o + i, o + i + 1) : idx.push(o, o + i + 1, o + i); };
  cap(0, secs[0][0] > secs[n - 1][0]); cap(n - 1, secs[0][0] < secs[n - 1][0]);
  if (secs[0][0] < secs[n - 1][0]) for (let i = 0; i < (n - 1) * seg * 6; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  return geo(pos, idx);
}
function geo(pos, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return topUV(g);
}
// 真上から塗装を投影する
function topUV(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 85) / 170; uv[i * 2 + 1] = 0.5 - p.getZ(i) / 90; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// 補間して断面を増やす(なめらかな外形に)
function smoothSecs(k, per = 5) {
  const out = [], n = k.length, at = (i, c) => k[Math.max(0, Math.min(n - 1, i))][c] ?? [0, 0, 0, 0, 3, 0.15][c];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < per; j++) {
    const t = j / per, r = [];
    for (let c = 0; c < 6; c++) { const a = at(i - 1, c), b = at(i, c), d = at(i + 1, c), e = at(i + 2, c); r.push(c === 0 || c > 3 ? b + (d - b) * t : b + (d - b) * (t * t * (3 - 2 * t)) * 0.5 + 0.5 * (0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t) - b)); }
    out.push(r);
  }
  out.push([0, 1, 2, 3, 4, 5].map(c => at(n - 1, c))); return out;
}
// 車輪の上のフェンダー
function arch(x0, z0, R, w, a0, a1, th = 2.2) {
  const pos = [], idx = [], N = 14, prof = [[-w / 2, 0], [-w / 2, th * 0.6], [-w / 2 + 2, th], [w / 2 - 2, th], [w / 2, th * 0.6], [w / 2, 0]], m = prof.length;
  for (let i = 0; i <= N; i++) { const a = (a0 + (a1 - a0) * i / N) * Math.PI / 180; for (const [z, r] of prof) pos.push(x0 + Math.cos(a) * (R + r), R * 0 + Math.sin(a) * (R + r), z0 + z); }
  for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  return geo(pos, idx);
}
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return topUV(g); };
const cylZ = (r, h, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const cylY = (r, h, x, y, z, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.translate(x, y, z); return g; };
// 翼断面の板
const wing = (x, y, span, chord, tilt = 0.16, z = 0) => { const g = loft([[-chord / 2, span / 2, -0.4, 0.6, 8, 0], [-chord * 0.1, span / 2, -1.1, 1.5, 8, 0], [chord / 2 - 1, span / 2, -1, 1, 8, 0], [chord / 2, span / 2, -0.5, 0.5, 8, 0]], 16, z); g.rotateZ(-tilt); g.translate(x, y, 0); return topUV(g); };
const plate = (pts, th, z, ry = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.translate(0, 0, z - th / 2); return topUV(g); };

// 各車の外形。h = 塗装面, k = 窓, a = 差し色, d = 黒い部分。r はタイヤ半径
const SHAPES = {
  raigo(o, r) {
    o.h(loft(smoothSecs([[72, 9, 14, 17], [58, 16, 13, 23], [34, 17, 14, 30], [8, 19, 14, 33], [-24, 20, 14, 36], [-52, 17, 16, 38], [-76, 11, 26, 38]])));
    o.k(loft(smoothSecs([[34, 6, 26, 28, 2.2], [18, 11, 27, 41, 2.4, .4], [0, 12, 28, 47, 2.4, .4], [-22, 9, 30, 43, 2.4, .4], [-44, 3, 34, 38, 2.2]])));
    for (const s of [1, -1]) { o.h(arch(40, s * 32, r + 3, 15, 18, 168), 0, r); o.h(arch(-40, s * 33, r + 3, 17, 10, 165), 0, r); o.a(plate([[-48, 34], [-80, 36], [-86, 49], [-70, 48]], 2, s * 18)); o.a(box(34, 5, 4, -8, 24, s * 24)); }
    o.a(wing(-76, 47, 62, 17, .14)); o.d(box(9, 4, 9, 60, 20.5, 0, 0, 0, -.35));
  },
  kabuto(o, r) {
    o.h(loft(smoothSecs([[70, 15, 12, 20, 5], [56, 20, 12, 28, 5], [30, 21, 13, 33, 5], [0, 22, 13, 37, 5], [-34, 23, 13, 41, 5], [-66, 20, 18, 42, 5], [-78, 15, 24, 38, 5]])));
    o.k(loft(smoothSecs([[26, 10, 30, 33, 4], [14, 14, 30, 46, 4, .35], [-6, 14, 32, 52, 4, .35], [-26, 11, 36, 46, 4, .3]])));
    for (const s of [1, -1]) {
      o.h(arch(40, s * 32, r + 3, 18, 0, 175, 3.5), 0, r); o.h(arch(-40, s * 33, r + 3, 20, 5, 180, 3.5), 0, r);
      const c = new THREE.CatmullRomCurve3([[52, 28, 8], [46, 40, 15], [54, 52, 22], [70, 59, 24]].map(([x, y, z]) => new THREE.Vector3(x, y, z * s)));
      const g = new THREE.TubeGeometry(c, 16, 3, 8), p = g.attributes.position; // 角: 先細り
      for (let i = 0; i <= 16; i++) { const q = c.getPointAt(i / 16), f = 1.15 - i / 16; for (let j = 0; j <= 8; j++) { const n = i * 9 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * f, q.y + (p.getY(n) - q.y) * f, q.z + (p.getZ(n) - q.z) * f); } }
      g.computeVertexNormals(); o.a(topUV(g)); o.d(box(26, 9, 5, -6, 22, s * 25)); o.a(plate([[-60, 38], [-78, 38], [-82, 54], [-66, 54]], 3, s * 28));
    }
    o.a(wing(-74, 54, 66, 18, .2)); o.a(box(10, 5, 14, 62, 26, 0, 0, 0, -.5));
  },
  suzume(o, r) {
    o.h(loft(smoothSecs([[78, 2, 15, 17, 2.2], [60, 9, 12, 22, 2.4], [36, 15, 12, 30, 2.6], [12, 11, 14, 30, 2.6], [-8, 9, 16, 30, 2.4], [-32, 15, 14, 36, 2.4], [-58, 12, 18, 34, 2.4], [-86, 1.5, 29, 32, 2.2]])));
    o.k(loft(smoothSecs([[40, 5, 27, 29, 2.2], [28, 10, 26, 38, 2.2, .3], [14, 10, 26, 40, 2.2, .3], [0, 5, 27, 33, 2.2]])));
    for (const s of [1, -1]) {
      o.a(plate([[4, 28], [-30, 34], [-66, 46], [-52, 34], [-20, 28]], 1.6, s * 16)); o.h(arch(40, s * 32, r + 3, 12, 40, 150), 0, r); o.h(arch(-40, s * 32, r + 3, 13, 30, 150), 0, r);
      for (let i = 0; i < 3; i++) o.a(box(5, 1.2, 22 - i * 5, -30 - i * 11, 36.2 - i * .7, 0));
    }
  },
  kujira(o, r) {
    o.h(loft(smoothSecs([[74, 20, 17, 26, 3, .1], [64, 30, 15, 32, 3.4, .1], [44, 35, 2 * r - 5, 37, 4, .1], [20, 34, 2 * r - 6, 42, 4, .12], [-40, 35, 2 * r - 5, 43, 4, .12], [-68, 31, 20, 42, 4, .12], [-80, 24, 24, 38, 3.4, .1]])));
    o.k(loft(smoothSecs([[34, 22, 36, 39, 4], [18, 25, 36, 52, 4, .25], [-10, 26, 38, 56, 4, .22], [-56, 25, 38, 55, 4, .22], [-72, 21, 36, 46, 4, .2]])));
    o.h(loft(smoothSecs([[12, 17, 54, 56, 5], [-6, 19, 54, 58.5, 5], [-52, 19, 53, 58, 5], [-64, 16, 52, 54.5, 5]])));
    for (const s of [1, -1]) { o.a(box(120, 1.6, 1.6, 0, 33, s * 34.6)); o.w(cylZ(4, 2, 0, 0, 0).rotateY(Math.PI / 2).translate(68.5, 26, s * 20)); }
    o.a(plate([[-66, 42], [-82, 40], [-94, 52], [-82, 50]], 3, 0)); o.d(box(3, 4, 26, 74, 20, 0));
  },
  gokusai(o, r) {
    o.h(loft(smoothSecs([[74, 5, 12, 16, 3], [54, 10, 12, 24, 3], [30, 13, 13, 32, 3.4], [4, 16, 13, 35, 3.6], [-20, 19, 13, 38, 3.6], [-46, 14, 16, 42, 3], [-68, 8, 22, 36, 3]])));
    o.k(loft(smoothSecs([[26, 5, 29, 31, 2.4], [12, 9, 30, 43, 2.4, .35], [-6, 9, 32, 46, 2.4, .35], [-20, 6, 35, 42, 2.4]])));
    o.d(loft(smoothSecs([[-14, 5, 38, 47, 4], [-26, 6, 38, 50, 4], [-46, 3, 38, 44, 4]])));
    for (const s of [1, -1]) { o.a(plate([[-52, 32], [-66, 30], [-90, 56], [-58, 56]], 2, s * 34)); o.h(loft(smoothSecs([[16, 5, 14, 24, 4], [0, 8, 13, 28, 4], [-26, 6, 14, 26, 4]]), 18, s * 21)); o.h(arch(40, s * 32, r + 4, 13, 60, 150), 0, r); }
    o.a(wing(-76, 55, 70, 24, .22)); o.a(wing(-58, 48, 66, 10, .3)); o.a(wing(66, 13, 52, 15, .1));
  },
  keitora(o, r) {
    o.h(loft([[70, 26, 14, 26, 9, .04], [68, 29, 13, 34, 9, .04], [56, 30, 13, 40, 9, .05], [20, 30, 2 * r - 4, 40, 9, .05], [16, 29, 2 * r - 4, 40, 9, .05]]));
    o.k(loft([[58, 27, 39, 40, 9], [44, 25, 39, 57, 9, .08], [18, 25, 39, 57, 9, .08], [16, 25, 39, 56, 9, .08]])); o.h(box(28, 2.6, 46, 31, 58, 0));
    o.h(box(88, 2.5, 60, -31, 2 * r + 5, 0)); for (const s of [1, -1]) { o.h(box(88, 10, 2, -31, 2 * r + 10, s * 30)); o.w(cylZ(4.4, 2, 0, 0, 0).rotateY(Math.PI / 2).translate(69.5, 27, s * 20)); o.a(box(88, 2, 2.4, -31, 2 * r + 15, s * 30)); }
    o.h(box(2, 10, 60, -75, 2 * r + 10, 0)); o.d(box(2, 5, 28, 69.6, 21, 0));
    o.a(box(26, 13, 22, -14, 2 * r + 12, -12)); o.d(box(20, 9, 18, -44, 2 * r + 10, 10)); // 荷台の荷物
  },
  tsurugi(o, r) {
    o.h(loft(smoothSecs([[82, 1.5, 13, 16, 2.4], [58, 6, 12, 22, 2.6], [30, 10, 12, 31, 2.8], [4, 13, 12, 35, 3], [-24, 13, 13, 36, 3], [-54, 9, 16, 33, 2.6], [-80, 3, 24, 29, 2.4]])));
    o.k(loft(smoothSecs([[16, 5, 31, 33, 2.2], [4, 7.5, 32, 42, 2.2, .3], [-8, 7, 33, 43, 2.2, .3], [-16, 5, 34, 39, 2.2]])));
    o.h(loft(smoothSecs([[-12, 3.5, 34, 44, 2.6], [-24, 4.5, 34, 49, 2.6], [-52, 1.5, 30, 38, 2.4]])));
    for (const s of [1, -1]) { o.h(loft(smoothSecs([[20, 4, 13, 21, 4], [6, 7, 12, 25, 4], [-24, 6, 12, 23, 4], [-34, 3, 13, 18, 4]]), 18, s * 19)); o.a(plate([[-62, 28], [-84, 28], [-86, 48], [-68, 48]], 1.8, s * 27)); o.a(plate([[78, 9], [58, 9], [60, 18], [74, 17]], 1.6, s * 29)); }
    o.a(wing(-76, 45, 54, 15, .24)); o.a(wing(68, 13, 58, 14, .12));
  },
  hitodama(o, r) {
    o.h(loft(smoothSecs([[56, 3, 17, 20, 2.2], [48, 13, 13, 28, 2.2], [28, 19, 12, 34, 2.2], [4, 18, 12, 34, 2.2], [-22, 12, 14, 30, 2.2], [-50, 6, 18, 28, 2.2], [-82, 1, 32, 35, 2.2]])));
    o.k(loft(smoothSecs([[38, 6, 28, 31, 2.1], [24, 12, 28, 39, 2.1, .25], [6, 11, 28, 40, 2.1, .25], [-14, 5, 28, 33, 2.1]])));
    for (const s of [1, -1]) o.a(loft(smoothSecs([[8, 2, 17, 22, 2.2], [-14, 5, 15, 25, 2.2], [-38, 4, 18, 27, 2.2], [-66, .8, 28, 31, 2.2]]), 16, s * 19));
  },
  daruma(o, r) {
    o.h(loft(smoothSecs([[66, 22, 18, 26, 2.8, .1], [58, 30, 14, 34, 3, .1], [40, 34, 2 * r - 5, 39, 3.2, .12], [10, 34, 2 * r - 7, 41, 3.2, .12], [-30, 34, 2 * r - 6, 41, 3.2, .12], [-56, 31, 16, 38, 3, .1], [-68, 23, 20, 32, 2.8, .1]])));
    o.k(loft(smoothSecs([[30, 20, 36, 39, 3], [16, 24, 37, 54, 3, .25], [-8, 25, 38, 59, 3, .22], [-34, 23, 37, 54, 3, .25], [-50, 18, 34, 39, 3]])));
    o.h(loft(smoothSecs([[10, 14, 56, 57.5, 3], [-6, 18, 56, 62, 3], [-28, 15, 54, 58, 3]])));
    for (const s of [1, -1]) { o.w(new THREE.SphereGeometry(6.4, 18, 12).translate(59, 29, s * 20)); o.a(cylZ(7.6, 2.4, 0, 0, 0).rotateY(Math.PI / 2).translate(58, 29, s * 20)); o.a(box(6, 2, 20, 68, 17, s * 14)); }
    o.d(box(2, 3, 18, 66, 24, 0));
  },
  hayate(o, r) {
    o.h(loft(smoothSecs([[76, 24, 11, 15, 4, .05], [62, 33, 11, 24, 3.6, .1], [40, 36, 2 * r - 7, 2 * r + 4, 3.4, .12], [14, 33, 13, 30, 3.6, .15], [-12, 33, 13, 30, 3.6, .15], [-40, 36, 2 * r - 7, 2 * r + 5, 3.4, .12], [-66, 33, 18, 31, 3.6, .1], [-86, 27, 22, 28, 4, .05]])));
    o.k(loft(smoothSecs([[32, 9, 28, 30, 2.4], [16, 14, 28, 43, 2.6, .35], [-2, 14, 28, 46, 2.6, .35], [-20, 10, 28, 41, 2.6, .3], [-44, 3, 28, 34, 2.4]])));
    o.a(plate([[-30, 30], [-84, 28], [-88, 45], [-74, 45]], 2, 0)); o.a(wing(-82, 46, 68, 15, .12));
    for (const s of [1, -1]) { o.a(plate([[-68, 28], [-88, 26], [-90, 46], [-74, 46]], 1.6, s * 32)); o.w(loft([[70, 5, 17, 19, 4], [62, 6, 20, 25, 4], [56, 5, 24, 27, 4]], 14, s * 23)); }
  },
};

const texCache = new Map();
function paintTexture(m, bodyName) {
  const key = [m.c1, m.c2, m.pat, m.num, m.body].join(); if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = 512; c.height = 272; const g = c.getContext('2d'), A = PAINTS[m.c1][0], B = PAINTS[m.c2][0], W = 512, H = 272;
  g.fillStyle = A; g.fillRect(0, 0, W, H); g.fillStyle = B; const p = PATTERNS[m.pat];
  if (p === '一本線') g.fillRect(0, H / 2 - 17, W, 34);
  if (p === '二本線') { g.fillRect(0, H / 2 - 26, W, 16); g.fillRect(0, H / 2 + 10, W, 16); }
  if (p === '稲妻') for (const s of [1, -1]) { g.beginPath();[[60, 14], [250, 54], [222, 74], [420, 100], [500, 92], [330, 62], [356, 44], [150, 6]].forEach(([x, y]) => g.lineTo(x, H / 2 + s * y)); g.fill(); }
  if (p === '炎') for (let i = 0; i < 7; i++) { const y = i * 44 - 4; g.beginPath(); g.moveTo(512, y - 6); g.bezierCurveTo(400, y - 14, 330, y + 4, 210 - (i % 2) * 70, y + 16); g.bezierCurveTo(330, y + 24, 390, y + 20, 512, y + 46); g.fill(); }
  if (p === '市松') for (let x = 0; x < 8; x++) for (let y = 0; y < 9; y++) if ((x + y) % 2) g.fillRect(x * 30, y * 30, 30, 30);
  if (p === '斜め割り') { g.beginPath();[[0, 0], [270, 0], [170, H], [0, H]].forEach(q => g.lineTo(...q)); g.fill(); g.beginPath();[[290, 0], [312, 0], [212, H], [190, H]].forEach(q => g.lineTo(...q)); g.fill(); }
  // ゼッケンは前から、車名は後ろから読める向き
  g.save(); g.translate(395, H / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 27, 27, 0, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke();
  g.fillStyle = '#111'; g.font = '700 34px "BIZ UDPGothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.num, 0, 2); g.restore();
  g.save(); g.translate(62, H / 2); g.rotate(Math.PI / 2); g.font = `30px ${LINE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.strokeText(bodyName, 0, 0); g.fillStyle = '#fff'; g.fillText(bodyName, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); return t;
}
export function flushPaint() { for (const t of texCache.values()) t.dispose(); texCache.clear(); }

export function buildCar(spec) {
  const m = spec.cfg, P = spec.parts, d = spec.dim, root = new THREE.Group(), g = new THREE.Group();
  g.scale.setScalar(0.001); g.position.set(-spec.cg[0] * .001, -spec.cg[1] * .001, 0); root.add(g);
  const paint = mat('#ffffff', .22, 0, { map: paintTexture(m, P.body.name) }), glass = mat('#14171c', .08, .1), acc = mat(PAINTS[m.c3][0], .28), dark = mat('#1b1c1f', .5), white = mat('#fbfbf0', .15);
  const steel = mat('#c9ccd1', .28, .85), carbon = mat('#25272b', .45), frame = mat(m.chassis === 2 ? '#3a3c41' : m.chassis === 5 ? '#d9d9d3' : '#2a2b2f', .5);
  const put = (geo, mt, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mt); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  // ---- シャーシ ----
  const r = d.r, hw = d.hw;
  put(loft([[hw + 26, 13, r - 8, r - 1, 8, 0], [hw + 6, 17, r - 9, r + 3, 8, 0], [hw - 14, 23, r - 9, r + 4, 8, 0], [-hw + 14, 23, r - 9, r + 4, 8, 0], [-hw - 6, 17, r - 9, r + 5, 8, 0], [-hw - 24, 13, r - 8, r + 1, 8, 0]]), frame);
  put(box(44, 1, 40, 0, r + 4.5, 0), dark);
  for (const s of [1, -1]) { const [a, b] = P.bat.col, z = P.chassis.pos === 'mid' ? 21 : 9; put(cylZ(7, 36, 0, 0, 0).rotateY(Math.PI / 2).translate(-3, r + 1, s * z), mat(a, .3)); put(cylZ(7.05, 11, 0, 0, 0).rotateY(Math.PI / 2).translate(19, r + 1, s * z), mat(b, .3)); }
  const mx = { rear: -hw - 13, mid: 0, front: hw + 13 }[P.chassis.pos];
  put(P.chassis.pos === 'mid' ? cylZ(8, 28, 0, 0, 0).rotateY(Math.PI / 2).translate(-24, r + 3, 0) : cylZ(8, 26, mx, r + 2, 0), mat(P.motor.col, .3, .5));
  put(cylZ(1, 2 * d.tz, hw, r, 0, 8), steel); put(cylZ(1, 2 * d.tz, -hw, r, 0, 8), steel);
  // ---- ステーとローラー ----
  put(box(9, 2, 2 * d.frz + 6, d.fx - 1, 9.5, 0), carbon); put(box(22, 2, 26, d.fx - 13, 9.5, 0), carbon); put(box(9, 2, 2 * d.rrz + 6, d.rx + 1, 9.5, 0), carbon); put(box(24, 2, 26, d.rx + 13, 9.5, 0), carbon);
  const rollers = [], rol = (x, y, z, q, th) => {
    const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.z = -th * Math.PI / 180; const w = new THREE.Group(); h.add(w); g.add(h); rollers.push(w);
    const rub = q.id[0] === 'r' || q.id === 'a19', al = q.id[0] === 'a' || q.id === 'r13';
    const a = new THREE.Mesh(new THREE.CylinderGeometry(q.d / 2, q.d / 2, rub ? 3.4 : 2.6, 24), rub ? dark : al ? mat(q.col, .25, .75) : mat(q.col, .35)); a.castShadow = true; w.add(a);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(q.d * .3, q.d * .3, 3.8, 6), al ? steel : mat('#e8e6df', .4)); w.add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 9, 8), steel); h.add(c);
  };
  for (const s of [1, -1]) { rol(d.fx, d.fy, s * d.frz, P.fr, m.fth); rol(d.rx, d.ry, s * d.rrz, P.rr, 0); if (m.rh) { rol(d.rx, 37, s * d.rrz, P.rr, 0); put(cylY(1.3, 30, d.rx, 25, s * d.rrz, 8), steel); } }
  if (P.fb.mu) put(box(8, 5, 52, d.fx - 14, m.gap + 2.5, 0), mat(P.fb.col, .95)); if (P.rb.mu) put(box(8, 5, 52, d.rx + 10, m.gap + 2.5, 0), mat(P.rb.col, .95));
  // ---- マスダンパー ----
  const weights = [];
  if (P.damp.g) { const y = r + 12, R = 4 + P.damp.g * .16, at = m.dpos === 0 ? [[d.rx + 4, y + 6, 0]] : m.dpos === 1 ? [[0, y - 4, 46], [0, y - 4, -46]] : [[d.fx - 10, y, 0]];
    if (m.dpos === 1) put(box(8, 1.6, 100, 0, y - 13, 0), carbon);
    for (const [x, yy, z] of at) { put(cylY(1.1, 34, x, yy + 2, z, 8), steel); weights.push(put(cylY(R, m.dpos === 1 ? 7 : 11, 0, 0, 0), steel, x, yy, z)); weights.at(-1).userData.y = yy; } }
  // ---- 車輪 ----
  const wheels = [], T = P.tire, tireM = mat(P.comp.col, .85), rim = mat(PAINTS[m.c3][0], .3), wd = T.w;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const w = new THREE.Group(); w.position.set(sx * hw, r, sz * d.tz); g.add(w); wheels.push(w);
    const rr = r, ri = Math.max(7.5, r - 4), pts = [[ri, -wd / 2], [rr - .8, -wd / 2], [rr, -wd / 2 + 1], [rr, wd / 2 - 1], [rr - .8, wd / 2], [ri, wd / 2]].map(p => new THREE.Vector2(...p));
    const tg = new THREE.LatheGeometry(pts, 32); tg.rotateX(Math.PI / 2); const tm = new THREE.Mesh(tg, tireM); tm.castShadow = true; w.add(tm);
    const rg = new THREE.CylinderGeometry(ri, ri, wd * .9, 28, 1, true); rg.rotateX(Math.PI / 2); w.add(new THREE.Mesh(rg, mat(PAINTS[m.c3][0], .3, 0, { side: THREE.DoubleSide })));
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(ri, 3, 1.6), rim); const a = i / 5 * Math.PI * 2; s.position.set(Math.cos(a) * ri / 2, Math.sin(a) * ri / 2, sz * wd * .28); s.rotation.z = a; w.add(s); }
    const hub = new THREE.Mesh(cylZ(2.6, 3, 0, 0, sz * wd * .3, 6), steel); w.add(hub);
  }
  // ---- ボディ ----
  const lift = r - 13, body = new THREE.Group(); body.position.y = Math.max(0, lift); g.add(body);
  const add = mt => (geo, x = 0, y = 0) => { const q = new THREE.Mesh(geo, mt); q.position.set(x, y ? y - body.position.y : 0, 0); q.castShadow = true; body.add(q); };
  SHAPES[P.body.id]({ h: add(paint), k: add(glass), a: add(acc), d: add(dark), w: add(white) }, r);
  body.traverse(q => { if (q.isMesh) q.material.side = THREE.DoubleSide; });
  root.userData = { wheels, rollers, weights, spec, g };
  root.traverse(q => { if (q.isMesh) { q.geometry.userData.own = 1; } });
  return root;
}
export function disposeCar(c) { c.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); c.removeFromParent(); }
