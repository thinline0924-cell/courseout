// 会場・コースの立体・照明
import * as THREE from '../../vendor/three.module.min.js';
import { LANE_W, WALL_H, WALL_T, PITCH, CELL } from '../sim/track.js';

const cols3 = ['#d7261e', '#f6c915', '#f7f7f4', '#1749a0'];
export const LANE_COLORS = ['#d7261e', '#f6c915', '#1749a0'];
const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
};
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const M = (color, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...o });

export const VENUES = {
  shop: { sky: '#e9e2d0', floor: '#b98a5a', hemi: ['#fff6e6', '#7a5a3a', 1.5], sun: ['#fff1d8', 2.2], wall: ['#f2f0ea', '#d7261e', '#1749a0'] },
  stone: { sky: '#ece7df', floor: '#cfc6b8', hemi: ['#ffffff', '#b5a995', 1.6], sun: ['#fffaf0', 2.4] },
  gym: { sky: '#dfe6ea', floor: '#d9a86a', hemi: ['#ffffff', '#a87b45', 1.6], sun: ['#ffffff', 2.3], wall: ['#eceef0', '#1749a0', '#d7261e'] },
  street: { sky: '#cfdfe6', floor: '#c9c4b8', hemi: ['#ffffff', '#99907e', 1.6], sun: ['#fff8ea', 2.4], wall: ['#f3f2ee', '#1c8a4c', '#f6c915'] },
  roof: { sky: '#7fc0e6', floor: '#b9bdb8', hemi: ['#e8f6ff', '#8c8f86', 1.7], sun: ['#fff6df', 3.2], wall: ['#f5f5f2', '#d7261e', '#f6c915'] },
  pool: { sky: '#bfe3ee', floor: '#6fc3d8', hemi: ['#ffffff', '#4a9bb0', 1.7], sun: ['#ffffff', 2.8], wall: ['#ffffff', '#1749a0', '#e8762c'] },
  night: { sky: '#1a2036', floor: '#5a5c66', hemi: ['#ffd9a8', '#2a2c40', 1.5], sun: ['#ffe2b8', 2.4], wall: ['#e9e6df', '#d7261e', '#f6c915'] },
};

function floorTex(v) {
  const rnd = seeded(77);
  if (v === 'shop' || v === 'gym') return canvasTex(512, 512, (g, w, h) => {
    const base = v === 'shop' ? [176, 128, 82] : [221, 172, 108];
    for (let y = 0; y < 8; y++) for (let x = 0, o = (y % 2) * -90; o < w; o += 180, x++) {
      const k = (rnd() - .5) * 22; g.fillStyle = `rgb(${base.map(b => b + k | 0)})`; g.fillRect(o, y * 64, 180, 64);
      g.strokeStyle = 'rgba(90,50,20,.13)'; for (let i = 0; i < 5; i++) { const yy = y * 64 + rnd() * 64; g.beginPath(); g.moveTo(o, yy); g.bezierCurveTo(o + 60, yy + 4, o + 120, yy - 4, o + 180, yy); g.stroke(); }
      g.strokeStyle = 'rgba(60,30,10,.45)'; g.strokeRect(o, y * 64, 180, 64);
    }
  }, 14, 14);
  if (v === 'stone') return canvasTex(1024, 1024, (g, w) => { // 石のタイル
    for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const k = rnd() * 14, X = x * 410 + (y % 2) * 190, Y = y * 256; g.fillStyle = `rgb(${200 + k | 0},${191 + k | 0},${177 + k | 0})`; g.fillRect(X, Y, 408, 254); g.save(); g.beginPath(); g.rect(X, Y, 408, 254); g.clip(); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,250,240' : '150,136,116'},${.05 + rnd() * .09})`; g.beginPath(); g.ellipse(X + rnd() * 408, Y + rnd() * 254, 20 + rnd() * 90, 2 + rnd() * 9, (rnd() - .5) * .3, 0, 7); g.fill(); } for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(120,104,84,.28)'; g.fillRect(X + rnd() * 408, Y + rnd() * 254, 2 + rnd() * 7, 1 + rnd() * 2); } g.restore(); }
    g.strokeStyle = 'rgba(128,116,100,.75)'; g.lineWidth = 3; for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) g.strokeRect(x * 410 + (y % 2) * 190, y * 256, 409, 255);
  }, 14, 14);
  if (v === 'pool') return canvasTex(256, 256, (g, w) => { g.fillStyle = '#e8f7fa'; g.fillRect(0, 0, w, w); for (let i = 0; i < 64; i++) { const k = rnd() * 22; g.fillStyle = `rgb(${96 + k | 0},${186 + k | 0},${210 + k | 0})`; g.fillRect((i % 8) * 32 + 1.5, (i >> 3) * 32 + 1.5, 29, 29); } }, 22, 22);
  if (v === 'street') return canvasTex(256, 256, (g, w) => { for (let i = 0; i < 16; i++) { const a = (i + (i >> 2)) % 2, k = rnd() * 10; g.fillStyle = a ? `rgb(${206 + k | 0},${198 + k | 0},180)` : `rgb(${176 + k | 0},${118 + k | 0},96)`; g.fillRect((i % 4) * 64, (i >> 2) * 64, 63, 63); } }, 16, 16);
  return canvasTex(512, 512, (g, w) => { const n = v === 'night'; g.fillStyle = n ? '#4d5059' : '#b4b8b2'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { const k = rnd() * 40 | 0; g.fillStyle = `rgba(${n ? k + 60 : 120 + k * 2},${n ? k + 60 : 124 + k * 2},${n ? k + 70 : 120 + k * 2},.4)`; g.fillRect(rnd() * w, rnd() * w, 2, 2); } g.strokeStyle = n ? '#3d4048' : '#949a93'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, 9, 9);
}

export function envMap(renderer, v) {
  if (v === 'studio') { // 撮影台: 白い天幕と、輪郭を出す黒い板
    const s = new THREE.Scene(); s.background = new THREE.Color('#b9bcc0'); const p = (w, h, x, y, z, c, k = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    p(9, 9, 0, 6, 0, '#fff', 2.6); p(3, 8, 7, 2, 4, '#fff', 3.2); p(3, 8, -7, 2, 3, '#fff', 1.6); p(1.6, 9, 4.5, 1, 7, '#101114'); p(1.6, 9, -4.5, 1, 7, '#101114'); p(14, 2, 0, -3, 7, '#2b2d31'); p(20, 20, 0, -8, 0, '#8b8e92'); const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .02).texture; g.dispose(); return t;
  }
  const V = VENUES[v], s = new THREE.Scene(); s.background = new THREE.Color(V.sky).multiplyScalar(v === 'night' ? .5 : .75);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: V.floor })); f.rotation.x = -Math.PI / 2; f.position.y = -2; s.add(f);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(v === 'night' ? '#ffcf90' : '#ffffff').multiplyScalar(4), side: THREE.DoubleSide })); p.position.set(i * 3.4 - 5, 5, 0); p.rotation.x = Math.PI / 2; s.add(p); }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .03).texture; g.dispose(); return t;
}

// ---- コース ----
// 部品の色: 実物と同じく、直線は白、コーナーは赤と青の一体成形。続くコーナーは同じ色
export function pieceColors(seq) {
  const out = []; let run = -1, prev = false;
  for (const k of seq) { const turn = 'LRlroO'.includes(k); if (turn && !prev) run++; prev = turn; out.push(turn ? (run % 2 ? '#d01119' : '#0b57b0') : '#eef0ef'); }
  return out;
}
const hazard = () => canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0301e'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } });
const arrow = () => canvasTex(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#d01119'; for (const x of [14, 50]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 26, 8); g.lineTo(x + 54, 32); g.lineTo(x + 26, 56); g.lineTo(x, 56); g.lineTo(x + 28, 32); g.fill(); } });
let grain; // 成形プラスチックの細かなシボ
const plasticGrain = () => grain ??= (() => { const rnd = seeded(31), t = canvasTex(128, 128, (g, w) => { const d = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = 118 + rnd() * 20; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }); t.colorSpace = THREE.NoColorSpace; t.userData.keep = 1; return t; })();

export function trackMesh(t, venue) {
  const G = new THREE.Group(), pos = [], nor = [], col = [], uv = [], idx = [], STEP = 3, HW = LANE_W / 2, W = WALL_T;
  const cols = pieceColors(t.seq).map(c => new THREE.Color(c)), turf = new THREE.Color('#2f7a30'), c = new THREE.Color();
  // 断面の帯: [横0, 高さ0, 陰0, 横1, 高さ1, 陰1, 法線(横, 上)]。陰は隅にたまる影
  const e = HW * .7, H = WALL_H, strips = [
    [-HW, 0, .5, -e, 0, .96, 0, 1], [-e, 0, .96, e, 0, .96, 0, 1], [e, 0, .96, HW, 0, .5, 0, 1],
    [HW, 0, .5, HW, H * .4, .9, -1, 0], [HW, H * .4, .9, HW, H, 1, -1, 0], [HW, H, 1.04, HW + W, H, 1.04, 0, 1], [HW + W, H, 1, HW + W, -.006, .72, 1, 0],
    [-HW, H, 1, -HW, H * .4, .9, 1, 0], [-HW, H * .4, .9, -HW, 0, .5, 1, 0], [-HW - W, H, 1.04, -HW, H, 1.04, 0, 1], [-HW - W, -.006, .72, -HW - W, H, 1, -1, 0], [HW + W, -.006, .5, -HW - W, -.006, .5, 0, -1]];
  const at = (a, l, h) => { const i = a * 3; return [t.P[i] + t.L[i] * l + t.U[i] * h, t.P[i + 1] + t.L[i + 1] * l + t.U[i + 1] * h, t.P[i + 2] + t.L[i + 2] * l + t.U[i + 2] * h]; };
  const nrm = (a, nl, nu) => { const i = a * 3, g = nu ? t.g[a] : 0, k = nu / Math.hypot(1, g); return [0, 1, 2].map(j => t.L[i + j] * nl + (t.U[i + j] - t.T[i + j] * g) * k); };
  for (let q = 0; q < 3; q++) for (const pc of t.pieces) for (let f = 0; f < pc.n; f += STEP) {
    const i = pc.i0 + f, a = q * t.n + i, pid = t.pid[a], j = Math.min(i + STEP, pc.i0 + pc.n), b = j < t.n ? q * t.n + j : t.closed ? t.next[q * t.n + t.n - 1] : q * t.n + t.n - 1, green = t.seq[pid] === 'G';
    strips.forEach(([l0, h0, s0, l1, h1, s1, nl, nu], k) => {
      const o = pos.length / 3, na = nrm(a, nl, nu), nb = nrm(b, nl, nu); pos.push(...at(a, l0, h0), ...at(a, l1, h1), ...at(b, l0, h0), ...at(b, l1, h1)); nor.push(...na, ...na, ...nb, ...nb); (h1 - h0) * nl - (l1 - l0) * nu > 0 ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      const u0 = (t.s[a]) * 14, u1 = u0 + (j - i) * .14; uv.push(u0, l0 * 14 + h0 * 14, u0, l1 * 14 + h1 * 14, u1, l0 * 14 + h0 * 14, u1, l1 * 14 + h1 * 14);
      c.copy(green && k < 3 ? turf : cols[pid]); const jt = f < STEP ? .7 : 1; for (const s of [s0 * jt, s1 * jt, s0, s1]) col.push(c.r * s, c.g * s, c.b * s);
    });
  }
  const g = new THREE.BufferGeometry(); for (const [n, v, k] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .35, clearcoatRoughness: .22, bumpMap: plasticGrain(), bumpScale: .25, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; G.add(m);
  // 壁や床に沿うシール
  const decal = (q, i0, len, l0, h0, l1, h1, tex, nl, nu, rep = 1) => {
    const p = [], n = [], u = [], x = []; const N = Math.max(2, Math.round(len / 4)); let k = 0;
    for (let z = 0; z <= N; z++) { const i = i0 + Math.round(len * z / N); if (i >= t.n) break; const a = q * t.n + i; p.push(...at(a, l0, h0), ...at(a, l1, h1)); const v = nrm(a, nl, nu); n.push(...v, ...v); u.push(z / N * rep, 0, z / N * rep, 1); if (k++) { const o = (k - 2) * 2; (h1 - h0) * nl - (l1 - l0) * nu > 0 ? x.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : x.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); d.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); d.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); d.setIndex(x);
    const o = new THREE.Mesh(d, new THREE.MeshStandardMaterial({ map: tex, roughness: .3, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; G.add(o);
  };
  const hz = hazard(), ar = arrow(), clips = [];
  t.pieces.forEach((p, i) => {
    const nx = t.pieces[i + 1], pv = t.pieces[i - 1];
    if ('LRlr'.includes(p.k) && !(pv && pv.k === p.k)) { const left = 'Ll'.includes(p.k); decal(left ? 2 : 0, p.i0 + 30, 34, left ? -HW - W - .0005 : HW + W + .0005, .008, left ? -HW - W - .0005 : HW + W + .0005, .042, hz, left ? -1 : 1, 0); }
    if ('sJKUW'.includes(p.k) && i % 2) for (let q = 0; q < 3; q++) decal(q, p.i0 + 10, 9, -.02, .0006, .02, .0006, ar, 0, 1);
    for (const [q, s] of [[0, 1], [2, -1]]) for (const a of [p.i0 + 2, p.i0 + p.n - 3]) clips.push([q * t.n + a, s * (HW + W + .002)]);
  });
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .02, .004), new THREE.MeshStandardMaterial({ roughness: .45 }), clips.length), o = new THREE.Object3D(), mt = new THREE.Matrix4(); clips.forEach(([a, l], i) => { const k = a * 3, v = z => new THREE.Vector3(z[k], z[k + 1], z[k + 2]), T = v(t.T), U = v(t.U), R = v(t.L).negate(); mt.makeBasis(T, U, R); mt.setPosition(...at(a, l, .006)); im.setMatrixAt(i, mt); im.setColorAt(i, cols[t.pid[a]]); }); im.castShadow = true; G.add(im); }
  // 芝の毛
  const turfs = []; for (let a = 0; a < t.N; a++) if (t.surf[a]) turfs.push(a);
  if (turfs.length) { const n = turfs.length * 5, im = new THREE.InstancedMesh(new THREE.ConeGeometry(.0014, .007, 3), M('#58a848', .9), n), o = new THREE.Object3D(), rnd = seeded(5); for (let i = 0; i < n; i++) { const a = turfs[i % turfs.length], [x, y, z] = at(a, (rnd() - .5) * LANE_W * .97, .003); o.position.set(x + rnd() * .01, y, z + rnd() * .01); o.rotation.set((rnd() - .5) * .7, 0, (rnd() - .5) * .7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } G.add(im); }
  // 高い所の支柱
  const posts = []; for (let i = 0; i < t.n; i += 45) { const u = t.cen[i]; if (u.loop) continue; for (const s of [0, 1, 2]) { const i3 = (s * t.n + i) * 3, y = t.P[i3 + 1]; if (y > .05) posts.push([t.P[i3], y, t.P[i3 + 2]]); } }
  const clear = posts.filter(p => { for (let a = 0; a < t.N; a += 4) { const dy = p[1] - t.P[a * 3 + 1]; if (dy > .1 && Math.hypot(p[0] - t.P[a * 3], p[2] - t.P[a * 3 + 2]) < .085) return false; } return true; });
  if (clear.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, 1, .018), new THREE.MeshStandardMaterial({ color: '#c6cad0', roughness: .32, metalness: .85 }), clear.length), o = new THREE.Object3D(); clear.forEach((p, i) => { o.position.set(p[0], p[1] / 2 - .004, p[2]); o.scale.y = p[1] - .01; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; G.add(im); }
  // ループの支え
  t.pieces.forEach(p => { if (!'oO'.includes(p.k)) return; const cs = []; for (let i = p.i0; i < p.i0 + p.n; i++) if (t.cen[i].loop) cs.push(t.cen[i]); const top = cs[cs.length >> 1], f = cs[0]; const dx = Math.sign(Math.round((cs[8].x - f.x) * 1000) / 1000) || 0, dz = Math.abs(dx) > .5 ? 0 : 1; for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.022, top.y + .06, .022), M('#d7261e', .5)); b.position.set(top.x + (dz ? s * .23 : 0), (top.y + .06) / 2, top.z + (dz ? 0 : s * .23)); b.castShadow = true; G.add(b); } const b = new THREE.Mesh(new THREE.BoxGeometry(dz ? .48 : .022, .022, dz ? .022 : .48), M('#d7261e', .5)); b.position.set(top.x, top.y + .06, top.z); G.add(b); });
  // スタート線とゲート
  const s0 = t.pieces[0]; if (s0) {
    const chk = canvasTex(96, 32, (x) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); } });
    for (let q = 0; q < 3; q++) { const z = -(PITCH - q * PITCH); const p = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, .04), new THREE.MeshStandardMaterial({ map: chk, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); p.rotation.set(-Math.PI / 2, 0, Math.PI / 2); p.position.set(.44, .0008, z); G.add(p); const n = new THREE.Mesh(new THREE.PlaneGeometry(.09, .09), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, x => { x.fillStyle = LANE_COLORS[q]; x.fillRect(0, 0, 64, 64); x.fillStyle = q === 1 ? '#111' : '#fff'; x.font = '700 50px "BIZ UDPGothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q + 1, 32, 35); }), polygonOffset: true, polygonOffsetFactor: -2 })); n.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); n.position.set(.12, .0008, z); G.add(n); }
  }
  return G;
}
export function startGate(title) {
  const G = new THREE.Group(), red = M('#d7261e', .4), W = .56;
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.03, .34, .03), red); p.position.set(.46, .17, s * W / 2); p.castShadow = true; G.add(p); }
  const tex = canvasTex(1024, 160, g => { g.fillStyle = '#f6c915'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#d7261e'; g.fillRect(0, 128, 1024, 32); g.fillStyle = '#111'; let fs = 92; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `${fs}px "Reggae One",sans-serif`; fs -= 4; } while (g.measureText(title).width > 960); g.fillText(title, 512, 68); });
  const b = new THREE.Mesh(new THREE.BoxGeometry(.02, .095, W + .05), [0, 0, red, red, red, red].map((m, i) => i < 2 ? new THREE.MeshStandardMaterial({ map: tex, roughness: .5 }) : m)); b.position.set(.46, .33, 0); b.castShadow = true; G.add(b);
  const lamps = []; for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.013, 14, 10), new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#000' })); l.position.set(.445, .262, (i - 1.5) * .045); G.add(l); lamps.push(l); }
  const bk = new THREE.Mesh(new THREE.BoxGeometry(.014, .036, .2), M('#16171a', .6)); bk.position.set(.456, .262, 0); G.add(bk);
  G.userData.set = n => lamps.forEach((l, i) => { const on = n === 4 ? i === 3 : i < n; const c = i === 3 ? '#27d04a' : '#ff2a1c'; l.material.emissive.set(on ? c : '#000'); l.material.emissiveIntensity = 2.4; l.material.color.set(on ? c : '#2a2a2a'); });
  return G;
}

// ---- 会場 ----
export function buildVenue(v, box) {
  const G = new THREE.Group(), V = VENUES[v], cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2, hx = (box.x1 - box.x0) / 2 + 1.5, hz = (box.z1 - box.z0) / 2 + 1.5, rnd = seeded(1234);
  G.position.set(cx, 0, cz);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: floorTex(v), roughness: { gym: .28, shop: .42, stone: .3, pool: .25 }[v] ?? .8 })); f.rotation.x = -Math.PI / 2; f.position.y = -.0065; f.receiveShadow = true; G.add(f);
  const add = (geo, mt, x, y, z, ry = 0, sh = true) => { const m = new THREE.Mesh(geo, mt); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = sh; m.receiveShadow = true; G.add(m); return m; };
  const wall = (col, h, band) => { for (const [x, z, w, r] of [[0, -hz - 1.2, hx * 2 + 2.4, 0], [0, hz + 1.2, hx * 2 + 2.4, Math.PI], [-hx - 1.2, 0, hz * 2 + 2.4, Math.PI / 2], [hx + 1.2, 0, hz * 2 + 2.4, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M(col, .9)); m.position.set(x, h / 2, z); m.rotation.y = r; G.add(m); if (band) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, .5), M(band, .8)); b.position.set(x * .999, .25, z * .999); b.rotation.y = r; G.add(b); } } };
  const boxes = (n, place, cols) => { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M('#fff', .5), n), o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < n; i++) { place(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(cols[(rnd() * cols.length) | 0])); } im.castShadow = true; G.add(im); };
  const kit = ['#d7261e', '#1749a0', '#f6c915', '#f7f7f4', '#17181c', '#1c8a4c', '#e8762c', '#49b3d6'];
  const table = (x, z, r) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = r; G.add(t); const p = (g, m, a, b, c) => { const q = new THREE.Mesh(g, m); q.position.set(a, b, c); q.castShadow = true; t.add(q); }; p(new THREE.BoxGeometry(1.5, .03, .5), M('#e9e4d6', .5), 0, .7, 0); for (const a of [-.68, .68]) for (const c of [-.2, .2]) p(new THREE.BoxGeometry(.03, .7, .03), M('#8d9196', .4), a, .35, c); p(new THREE.BoxGeometry(.34, .16, .2), M('#d7261e', .4), -.4, .8, 0); p(new THREE.BoxGeometry(.3, .012, .22), M('#1f6b52', .8), .1, .722, 0); p(new THREE.BoxGeometry(.3, .1, .2), M('#1749a0', .4), .5, .77, .04); };
  // 高さ 45cm の板フェンス
  const fence = (col, c2) => { const n = []; const L = .9; for (let x = -hx; x < hx - .1; x += L) n.push([x + L / 2, -hz, 0], [x + L / 2, hz, 0]); for (let z = -hz; z < hz - .1; z += L) n.push([-hx, z + L / 2, 1], [hx, z + L / 2, 1]); n.forEach(([x, z, r], i) => add(new THREE.BoxGeometry(L - .02, .3, .02), M(i % 3 ? col : c2, .6), x, .15, z, r * Math.PI / 2)); };
  if (v === 'shop' || v === 'stone') {
    wall('#efe6d2', 2.6, v === 'stone' ? '#8d8272' : '#8a5a34'); const N = 26;
    for (const [z, s] of [[-hz - .85, 1], [hz + .85, -1]]) for (let y = 0; y < 4; y++) add(new THREE.BoxGeometry(hx * 2, .03, .4), M('#d9cdb4', .7), 0, .35 + y * .45, z, 0, false);
    for (const s of [1, -1]) { boxes(N * 4, (o, i) => { const y = i % 4, k = i >> 2; o.position.set(-hx + (k + .5) * (hx * 2 / N) + (rnd() - .5) * .03, .37 + y * .45 + .11, s * (hz + .8)); o.scale.set(hx * 2 / N * .86, .16 + rnd() * .12, .26); }, kit); G.children.at(-1).userData.at = [0, s * (hz + .8)]; }
    add(new THREE.BoxGeometry(.5, .9, 1.8), M('#7c5230', .6), hx + .7, .45, 0); table(-hx - .5, 0, Math.PI / 2);
  } else if (v === 'gym') {
    wall('#f0ede4', 4, '#7a5530');
    const line = (x, z, w, d, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(c, .5)); m.rotation.x = -Math.PI / 2; m.position.set(x, -.0045, z); m.receiveShadow = true; G.add(m); };
    for (const s of [1, -1]) { line(0, s * (hz - .1), hx * 2.2, .05, '#f7f7f4'); line(s * (hx - .1), 0, .05, hz * 2.2, '#1749a0'); } line(0, 0, .05, hz * 2, '#d7261e');
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.78, 1.83, 48), M('#d7261e', .5)); ring.rotation.x = -Math.PI / 2; ring.position.y = -.0044; ring.receiveShadow = true; G.add(ring);
    add(new THREE.BoxGeometry(hx * 1.7, .8, .6), M('#a8733c', .6), 0, .4, -hz - .95); for (let i = 0; i < 24; i++) add(new THREE.CylinderGeometry(.09, .09, 2.4, 10), M('#8f1f2a', .9), -hx * .8 + i * hx * 1.6 / 23, 2, -hz - 1.05, 0, false);
    for (let i = 0; i < 9; i++) add(new THREE.PlaneGeometry(.7, .9), M('#bfe0ee', .2, { emissive: '#9fc8da', emissiveIntensity: .5 }), -hx + (i + .5) * hx * 2 / 9, 2.6, hz + 1.18, Math.PI, false);
    table(-hx - .5, -1, Math.PI / 2); table(hx + .5, .8, Math.PI / 2);
  } else if (v === 'street') {
    fence('#f3f2ee', '#1c8a4c'); const cols = ['#d7261e', '#1749a0', '#1c8a4c', '#e8762c', '#f6c915', '#6a3a96'];
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const w = hx * 2.3 / 6, x = -hx * 1.15 + (i + .5) * w, z = s * (hz + 1.5); add(new THREE.BoxGeometry(w - .04, 2.8, .8), M(['#e5dccb', '#d5ddd8', '#e7e2da'][i % 3], .9), x, 1.4, z); add(new THREE.BoxGeometry(w * .8, 1.3, .02), M('#5c6a70', .25), x, .75, z - s * .41); add(new THREE.BoxGeometry(w * .9, .05, .6), M(cols[(i + (s > 0 ? 2 : 0)) % 6], .7), x, 1.6, z - s * .62).rotation.x = s * .4; add(new THREE.BoxGeometry(w * .7, .3, .04), M(cols[(i + 3) % 6], .5), x, 2.1, z - s * .42); }
  } else if (v === 'roof') {
    fence('#f5f5f2', '#d7261e'); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, R = 13 + rnd() * 2; add(new THREE.BoxGeometry(1.2 + rnd() * 1.4, 2 + rnd() * 5, 1.4), M(['#a9bcc8', '#b9c7ce', '#9db2c0'][i % 3], .9), Math.cos(a) * R, -1.2, Math.sin(a) * R, -a, false); }
    add(new THREE.CylinderGeometry(.7, .7, 1, 20), M('#e8e6de', .6), -hx - .9, 1.3, -hz - .9); add(new THREE.BoxGeometry(1.1, .8, 1.1), M('#8d9196', .7), -hx - .9, .4, -hz - .9); table(hx + .6, 0, Math.PI / 2);
    for (let i = 0; i < 26; i++) { const u = i / 25, s = new THREE.Shape([new THREE.Vector2(-.09, 0), new THREE.Vector2(.09, 0), new THREE.Vector2(0, -.2)]); add(new THREE.ShapeGeometry(s), M(cols3[i % 4], .8, { side: THREE.DoubleSide }), -hx + u * hx * 2, 1.7 - Math.sin(u * Math.PI) * .4, -hz, 0, false); }
    for (const x of [-hx, hx]) add(new THREE.CylinderGeometry(.02, .02, 1.75, 8), M('#8d9196', .4), x, .87, -hz);
  } else if (v === 'pool') {
    for (const [x, z, w, d] of [[0, -hz - .6, hx * 2 + 2.4, 1.2], [0, hz + .6, hx * 2 + 2.4, 1.2], [-hx - .6, 0, 1.2, hz * 2], [hx + .6, 0, 1.2, hz * 2]]) { add(new THREE.BoxGeometry(w, .7, d), M('#dfe8e6', .7), x, .34, z); }
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { add(new THREE.BoxGeometry(.34, .3, .4), M('#f6f6f2', .5), s * (hx + .3), .84, (i - 1) * 1.3); add(new THREE.BoxGeometry(.36, .02, .42), M('#1749a0', .6), s * (hx + .3), 1, (i - 1) * 1.3); }
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(hx * 1.9, .12), M('#1749a0', .4)); m.rotation.x = -Math.PI / 2; m.position.set(0, -.004, (i - 1) * hz * .62); m.receiveShadow = true; G.add(m); }
  } else {
    fence('#2f3340', '#d7261e'); for (const z of [-hz - .1, hz + .1]) for (let i = 0; i < 14; i++) { const u = i / 13, m = add(new THREE.SphereGeometry(.1, 14, 10), M('#ff7a3a', .6, { emissive: '#ff6a28', emissiveIntensity: 1.1 }), -hx + u * hx * 2, 1.45 - Math.sin(u * Math.PI * 2) ** 2 * .16, z, 0, false); m.scale.y = 1.25; }
    for (const x of [-hx, 0, hx]) for (const z of [-hz - .1, hz + .1]) add(new THREE.CylinderGeometry(.025, .025, 1.6, 8), M('#6b6e78', .5), x, .8, z);
    for (let i = 0; i < 5; i++) { const z = -hz - 1.6, x = -hx + (i + .5) * hx * 2 / 5; add(new THREE.BoxGeometry(1.1, .8, .7), M('#caa77a', .7), x, .4, z); for (let k = 0; k < 6; k++) add(new THREE.BoxGeometry(1.2 / 6, .03, .9), M(k % 2 ? '#f7f7f4' : cols3[i % 4], .7, { emissive: k % 2 ? '#7a6a50' : '#000' }), x - .5 + k * .2, 1.4, z + .1); }
  }
  return G;
}

// 作業台(カッティングマット)
export function workbench() {
  const G = new THREE.Group();
  const tex = canvasTex(1024, 1024, g => { g.fillStyle = '#1f6b52'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i <= 40; i++) { const p = i * 25.6; g.strokeStyle = i % 5 ? 'rgba(214,232,150,.22)' : 'rgba(226,240,160,.62)'; g.lineWidth = i % 5 ? 1 : 2.4; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 1024); g.moveTo(0, p); g.lineTo(1024, p); g.stroke(); } g.strokeStyle = 'rgba(226,240,160,.5)'; g.lineWidth = 2; for (const a of [30, 45, 60]) { g.beginPath(); g.moveTo(0, 1024); g.lineTo(1024 * Math.cos(a * Math.PI / 180) * 1.4, 1024 - 1024 * Math.sin(a * Math.PI / 180) * 1.4); g.stroke(); } g.fillStyle = 'rgba(236,246,180,.85)'; g.font = '700 20px "BIZ UDPGothic",sans-serif'; for (let i = 1; i < 8; i++) g.fillText(i * 5, i * 128 + 4, 1018); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.4, .4), new THREE.MeshStandardMaterial({ map: tex, roughness: .85 })); tex.repeat.set(4, 4); m.scale.setScalar(4); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; G.add(m); return G;
}
export function lights(v, box, small) {
  const V = v ? VENUES[v] : { hemi: ['#ffffff', '#4a7a68', 1.5], sun: ['#fff6e6', 2.8] }, G = new THREE.Group();
  G.add(new THREE.HemisphereLight(V.hemi[0], V.hemi[1], V.hemi[2] * .5)); const s = new THREE.DirectionalLight(V.sun[0], V.sun[1] * .82), cx = box ? (box.x0 + box.x1) / 2 : 0, cz = box ? (box.z0 + box.z1) / 2 : 0, R = box ? Math.max(box.x1 - box.x0, box.z1 - box.z0) / 2 + .7 : .22;
  s.position.set(cx + R * .7, R * 2.2, cz + R * .9); s.target.position.set(cx, 0, cz); s.castShadow = true; const c = s.shadow.camera; c.left = c.bottom = -R * 1.05; c.right = c.top = R * 1.05; c.near = .01; c.far = R * 5; s.shadow.mapSize.setScalar(small ? 1024 : box ? 3072 : 2048); s.shadow.bias = -.0004; s.shadow.normalBias = box ? .012 : .0006; G.add(s, s.target); return G;
}
