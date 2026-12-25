// 会場・コースの立体・照明
import * as THREE from '../../vendor/three.module.min.js';
import { LANE_W, WALL_H, WALL_T, PITCH, CELL } from '../sim/track.js';
import { VENUES } from '../data/venues.js';

export const LANE_COLORS = ['#d7261e', '#f6c915', '#1749a0', '#138a4b', '#e2679b'];
export const LANE_INK = ['#fff', '#17181c', '#fff', '#fff', '#17181c']; // 色の上に書く数字の色
const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
};
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const M = (color, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...o });

export { VENUES } from '../data/venues.js';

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
const plasticGrain = () => grain ??= (() => { const rnd = seeded(31), t = canvasTex(128, 128, (g, w) => { const d = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const v = 118 + rnd() * 20; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }); t.colorSpace = THREE.NoColorSpace; t.repeat.set(8, 1.6); t.userData.keep = 1; return t; })();

// 使い込まれた跡。色(掛け算)とつや。横 = 進む向き 0.8m、縦 = 0.03〜0.65 が路面の幅、0.7〜0.98 が壁の高さ
let worn; const wear = () => worn ??= (() => {
  const W = 2048, H = 512, R = seeded(4242), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, g = mk(), q = mk(), Y = v => (1 - v) * H, mid = Y(.34), px = LANE_W / .62 / H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); q.fillStyle = 'rgb(0,88,0)'; q.fillRect(0, 0, W, H);
  const streak = (c, x, y, l, w, col) => { c.fillStyle = col; for (const o of [0, -W]) c.fillRect(x + o, y, l, w); };
  // タイヤの通り道(中心から32mm)と、ローラーの当たる高さ
  for (const s of [1, -1]) { const y0 = mid + s * .032 / px; for (let i = 0; i < 520; i++) { const d = (R() + R() + R() - 1.5) * .02 / px; streak(g, R() * W, y0 + d, 120 + R() * 900, 1 + R() * 1.6, `rgba(24,24,30,${.012 + R() * .035})`); } for (let i = 0; i < 200; i++) streak(q, R() * W, y0 + (R() - .5) * .03 / px, 60 + R() * 500, 1 + R() * 2, `rgba(0,${R() > .5 ? 150 : 50},0,.3)`); }
  for (let i = 0; i < 260; i++) streak(g, R() * W, Y(.7 + .28 * .26) + (R() + R() - 1) * 14, 60 + R() * 700, 1, `rgba(30,30,38,${.02 + R() * .06})`); for (let i = 0; i < 700; i++) streak(q, R() * W, R() * H, 10 + R() * 220, .8 + R(), `rgba(0,${R() > .4 ? 170 : 40},0,.35)`);
  // 細かな傷、ほこり、指の跡
  for (let i = 0; i < 150; i++) { const x = R() * W, y = R() * H, l = 6 + R() * 70, a = (R() - .5) * .9; for (const [c, col] of [[g, `rgba(${R() > .5 ? '255,255,255' : '40,40,48'},.16)`], [q, 'rgba(0,190,0,.6)']]) { c.strokeStyle = col; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .4); c.stroke(); } } for (let i = 0; i < 46; i++) { const x = 100 + R() * (W - 200), y = 40 + R() * (H - 80), r = 20 + R() * 70, z = q.createRadialGradient(x, y, 0, x, y, r); z.addColorStop(0, `rgba(0,${R() > .5 ? 150 : 60},0,.4)`); z.addColorStop(1, 'rgba(0,88,0,0)'); q.fillStyle = z; q.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return [g, q].map((c, i) => { const t = new THREE.CanvasTexture(c.canvas); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.keep = 1; return t; });
})();
export function trackMesh(t, venue, lite) {
  const G = new THREE.Group(), pos = [], nor = [], col = [], uv = [], idx = [], STEP = 3, HW = LANE_W / 2, W = WALL_T;
  const cols = pieceColors(t.seq).map(c => new THREE.Color(c)), turf = new THREE.Color('#2f7a30'), c = new THREE.Color();
  // 断面の帯: [横0, 高さ0, 陰0, 横1, 高さ1, 陰1, 法線(横, 上)]。陰は隅にたまる影
  const e = HW * .7, H = WALL_H, ch = .0009, strips = [
    [-HW, 0, .5, -e, 0, .96, 0, 1], [-e, 0, .96, e, 0, .96, 0, 1], [e, 0, .96, HW, 0, .5, 0, 1],
    [HW, 0, .5, HW, H * .4, .9, -1, 0], [HW, H * .4, .9, HW, H - ch, 1, -1, 0], [HW, H - ch, 1, HW + ch, H, 1, -.7, .7], [HW + ch, H, 1, HW + W - ch, H, 1, 0, 1], [HW + W - ch, H, 1, HW + W, H - ch, 1, .7, .7], [HW + W, H - ch, 1, HW + W, -.006, .6, 1, 0],
    [-HW, H - ch, 1, -HW, H * .4, .9, 1, 0], [-HW, H * .4, .9, -HW, 0, .5, 1, 0], [-HW - ch, H, 1, -HW, H - ch, 1, .7, .7], [-HW - W + ch, H, 1, -HW - ch, H, 1, 0, 1], [-HW - W, H - ch, 1, -HW - W + ch, H, 1, -.7, .7], [-HW - W, -.006, .6, -HW - W, H - ch, 1, -1, 0], [HW + W, -.006, .5, -HW - W, -.006, .5, 0, -1]];
  const at = (a, l, h) => { const i = a * 3; return [t.P[i] + t.L[i] * l + t.U[i] * h, t.P[i + 1] + t.L[i + 1] * l + t.U[i + 1] * h, t.P[i + 2] + t.L[i + 2] * l + t.U[i + 2] * h]; };
  const nrm = (a, nl, nu) => { const i = a * 3, g = nu ? t.g[a] : 0, k = nu / Math.hypot(1, g); return [0, 1, 2].map(j => t.L[i + j] * nl + (t.U[i + j] - t.T[i + j] * g) * k); };
  for (let q = 0; q < t.lanes; q++) for (const pc of t.pieces) for (let f = 0; f < pc.n; f += STEP) {
    const i = pc.i0 + f, a = q * t.n + i, pid = t.pid[a], j = Math.min(i + STEP, pc.i0 + pc.n), b = j < t.n ? q * t.n + j : t.closed ? t.next[q * t.n + t.n - 1] : q * t.n + t.n - 1, green = t.seq[pid] === 'G';
    strips.forEach(([l0, h0, s0, l1, h1, s1, nl, nu], k) => {
      const o = pos.length / 3, na = nrm(a, nl, nu), nb = nrm(b, nl, nu); pos.push(...at(a, l0, h0), ...at(a, l1, h1), ...at(b, l0, h0), ...at(b, l1, h1)); nor.push(...na, ...na, ...nb, ...nb); (h1 - h0) * nl - (l1 - l0) * nu > 0 ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
      const u0 = t.s[a] * 1.25, u1 = u0 + (j - i) * .0125, V = (l, h) => h0 === 0 && h1 === 0 ? .34 + l / LANE_W * .62 : .7 + Math.max(0, h) / WALL_H * .28; uv.push(u0, V(l0, h0), u0, V(l1, h1), u1, V(l0, h0), u1, V(l1, h1));
      c.copy(green && k < 3 ? turf : cols[pid]); const jt = f < STEP ? .7 : 1; for (const s of [s0 * jt, s1 * jt, s0, s1]) col.push(c.r * s, c.g * s, c.b * s);
    });
  }
  const g = new THREE.BufferGeometry(); for (const [n, v, k] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, k)); g.setIndex(idx);
  const m = new THREE.Mesh(g, lite ? new THREE.MeshStandardMaterial({ vertexColors: true, map: wear()[0], roughness: .28, envMapIntensity: 1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }) : new THREE.MeshPhysicalMaterial({ vertexColors: true, map: wear()[0], roughnessMap: wear()[1], roughness: .95, clearcoat: .55, clearcoatRoughness: .16, bumpMap: plasticGrain(), bumpScale: .3, envMapIntensity: 1.1, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; G.add(m);
  // 壁や床に沿うシール
  const decal = (q, i0, len, l0, h0, l1, h1, tex, nl, nu, rep = 1) => {
    const p = [], n = [], u = [], x = []; const w = nl ? STEP : 1, N = Math.round(len / w); len = N * w; let k = 0; // 壁のシールは壁と同じ刻みで折る
    for (let z = 0; z <= N; z++) { const i = i0 + Math.round(len * z / N); if (i >= t.n) break; const a = q * t.n + i; p.push(...at(a, l0, h0), ...at(a, l1, h1)); const v = nrm(a, nl, nu); n.push(...v, ...v); u.push(z / N * rep, 0, z / N * rep, 1); if (k++) { const o = (k - 2) * 2; (h1 - h0) * nl - (l1 - l0) * nu > 0 ? x.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : x.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); d.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); d.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); d.setIndex(x);
    const o = new THREE.Mesh(d, new THREE.MeshStandardMaterial({ map: tex, roughness: .3, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: nl ? 0 : -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; G.add(o);
  };
  const hz = hazard(), ar = arrow(), clips = [];
  t.pieces.forEach((p, i) => {
    const nx = t.pieces[i + 1], pv = t.pieces[i - 1];
    if ('LRlr'.includes(p.k) && !(pv && pv.k === p.k)) { const left = 'Ll'.includes(p.k); decal(left ? t.lanes - 1 : 0, p.i0 + STEP * Math.round(30 / STEP), 34, left ? -HW + .0004 : HW - .0004, .014, left ? -HW + .0004 : HW - .0004, .04, hz, left ? 1 : -1, 0); }
    if ('sJKUW'.includes(p.k) && i % 2) for (let q = 0; q < t.lanes; q++) decal(q, p.i0 + 10, 9, -.02, .0006, .02, .0006, ar, 0, 1);
    for (const [q, s] of [[0, 1], [t.lanes - 1, -1]]) for (const a of [p.i0 + 2, p.i0 + p.n - 3]) clips.push([q * t.n + a, s * (HW + W + .002)]);
  });
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .02, .004), new THREE.MeshStandardMaterial({ roughness: .45 }), clips.length), o = new THREE.Object3D(), mt = new THREE.Matrix4(); clips.forEach(([a, l], i) => { const k = a * 3, v = z => new THREE.Vector3(z[k], z[k + 1], z[k + 2]), T = v(t.T), U = v(t.U), R = v(t.L).negate(); mt.makeBasis(T, U, R); mt.setPosition(...at(a, l, .006)); im.setMatrixAt(i, mt); im.setColorAt(i, cols[t.pid[a]]); }); im.castShadow = true; G.add(im); }
  // 外側の壁の補強リブ
  { const L = []; for (const [q, s] of [[0, 1], [t.lanes - 1, -1]]) for (let i = 2; i < t.n; i += 4) { const p = t.pieces[t.pid[i]]; if (i - p.i0 < 5 || p.i0 + p.n - i < 6) continue; L.push([q * t.n + i, s * (HW + W + .0009)]); } const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.0022, WALL_H - .006, .002), new THREE.MeshStandardMaterial({ roughness: .4 }), L.length), mt = new THREE.Matrix4(), v = (z, k) => new THREE.Vector3(z[k], z[k + 1], z[k + 2]); L.forEach(([a, l], i) => { const k = a * 3; mt.makeBasis(v(t.T, k), v(t.U, k), v(t.L, k).negate()); mt.setPosition(...at(a, l, WALL_H / 2 - .003)); im.setMatrixAt(i, mt); im.setColorAt(i, cols[t.pid[a]]); }); im.receiveShadow = true; G.add(im);
    const J = t.pieces.flatMap(p => t.laneLen.map((_, q) => q * t.n + p.i0)), sm = new THREE.InstancedMesh(new THREE.PlaneGeometry(.0011, LANE_W).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#15161a', transparent: true, opacity: .6, polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false }), J.length); J.forEach((a, i) => { const k = a * 3; mt.makeBasis(v(t.T, k), v(t.U, k), v(t.L, k).negate()); mt.setPosition(...at(a, 0, .0004)); sm.setMatrixAt(i, mt); }); G.add(sm); }
  // 芝の毛
  const turfs = []; for (let a = 0; a < t.N; a++) if (t.surf[a]) turfs.push(a);
  if (turfs.length) { const n = turfs.length * 5, im = new THREE.InstancedMesh(new THREE.ConeGeometry(.0014, .007, 3), M('#58a848', .9), n), o = new THREE.Object3D(), rnd = seeded(5); for (let i = 0; i < n; i++) { const a = turfs[i % turfs.length], [x, y, z] = at(a, (rnd() - .5) * LANE_W * .97, .003); o.position.set(x + rnd() * .01, y, z + rnd() * .01); o.rotation.set((rnd() - .5) * .7, 0, (rnd() - .5) * .7); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } G.add(im); }
  // 高い所の支柱
  const posts = []; for (let i = 0; i < t.n; i += 45) { const u = t.cen[i]; if (u.loop) continue; for (let s = 0; s < t.lanes; s++) { const i3 = (s * t.n + i) * 3, y = t.P[i3 + 1]; if (y > .05) posts.push([t.P[i3], y, t.P[i3 + 2]]); } }
  const clear = posts.filter(p => { for (let a = 0; a < t.N; a += 4) { const dy = p[1] - t.P[a * 3 + 1]; if (dy > .1 && Math.hypot(p[0] - t.P[a * 3], p[2] - t.P[a * 3 + 2]) < .085) return false; } return true; });
  if (clear.length) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.018, 1, .018), new THREE.MeshStandardMaterial({ color: '#c6cad0', roughness: .32, metalness: .85 }), clear.length), o = new THREE.Object3D(); clear.forEach((p, i) => { o.position.set(p[0], p[1] / 2 - .004, p[2]); o.scale.y = p[1] - .01; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; G.add(im); }
  // ループの支え
  t.pieces.forEach(p => { if (!'oO'.includes(p.k)) return; const cs = []; for (let i = p.i0; i < p.i0 + p.n; i++) if (t.cen[i].loop) cs.push(t.cen[i]); const top = cs[cs.length >> 1], f = cs[0]; const dx = Math.sign(Math.round((cs[8].x - f.x) * 1000) / 1000) || 0, dz = Math.abs(dx) > .5 ? 0 : 1; for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.022, top.y + .06, .022), M('#d7261e', .5)); b.position.set(top.x + (dz ? s * (t.half + .053) : 0), (top.y + .06) / 2, top.z + (dz ? 0 : s * (t.half + .053))); b.castShadow = true; G.add(b); } const b = new THREE.Mesh(new THREE.BoxGeometry(dz ? t.half * 2 + .126 : .022, .022, dz ? .022 : t.half * 2 + .126), M('#d7261e', .5)); b.position.set(top.x, top.y + .06, top.z); G.add(b); });
  // スタート線とゲート
  const s0 = t.pieces[0]; if (s0) {
    const chk = canvasTex(96, 32, (x) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); } });
    for (let q = 0; q < t.lanes; q++) { const z = -((t.lanes - 1) / 2 - q) * PITCH; const p = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W, .04), new THREE.MeshStandardMaterial({ map: chk, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); p.rotation.set(-Math.PI / 2, 0, Math.PI / 2); p.position.set(.44, .0008, z); G.add(p); const n = new THREE.Mesh(new THREE.PlaneGeometry(.09, .09), new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, x => { x.fillStyle = LANE_COLORS[q]; x.fillRect(0, 0, 64, 64); x.fillStyle = LANE_INK[q]; x.font = '700 50px "BIZ UDPGothic",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q + 1, 32, 35); }), polygonOffset: true, polygonOffsetFactor: -2 })); n.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); n.position.set(.12, .0008, z); G.add(n); }
  }
  return G;
}
export function startGate(title, half = .177) {
  const G = new THREE.Group(), steel = M('#23252c', .36, { metalness: .65 }), W = half * 2 + .26, X = .5, H = .44, bars = [], o = new THREE.Object3D(), bar = (a, b, r = .0042) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); o.scale.set(r, L, r); o.updateMatrix(); bars.push(o.matrix.clone()); };
  // 組み立て式のトラス
  const q = .017; for (const s of [1, -1]) { const z = s * W / 2; for (const a of [q, -q]) for (const b of [q, -q]) bar([X + a, 0, z + b], [X + a, H, z + b]); for (let i = 0; i < 9; i++) { const y = i * H / 9, e = i % 2 ? 1 : -1; for (const b of [q, -q]) bar([X - q * e, y, z + b], [X + q * e, y + H / 9, z + b], .0026); for (const a of [q, -q]) bar([X + a, y, z - q * e], [X + a, y + H / 9, z + q * e], .0026); } const f = new THREE.Mesh(new THREE.BoxGeometry(.11, .012, .11), M('#17181c', .5)); f.position.set(X, .001, z); f.castShadow = true; G.add(f); }
  for (const a of [q, -q]) for (const b of [0, .034]) bar([X + a, H - b, -W / 2 - .03], [X + a, H - b, W / 2 + .03]); for (let i = 0; i < 16; i++) { const z = (i / 16 - .5) * W, e = i % 2; for (const a of [q, -q]) bar([X + a, H - (e ? 0 : .034), z], [X + a, H - (e ? .034 : 0), z + W / 16], .0026); }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7), steel, bars.length); bars.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; G.add(im);
  const tex = canvasTex(1024, 220, g => { g.fillStyle = '#d7261e'; g.fillRect(0, 0, 1024, 220); g.fillStyle = '#b01a14'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(i * 90 - 40, 220); g.lineTo(i * 90 + 4, 220); g.lineTo(i * 90 + 84, 0); g.lineTo(i * 90 + 40, 0); g.fill(); } for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i * 16, 188 + j * 16, 16, 16); } let fs = 128; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `${fs}px "Reggae One",sans-serif`; fs -= 4; } while (g.measureText(title).width > 930); g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#17181c'; g.strokeText(title, 512, 98); g.fillStyle = '#fff'; g.fillText(title, 512, 98); });
  for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W + .04, .105), new THREE.MeshStandardMaterial({ map: tex, roughness: .55 })); m.position.set(X + s * .024, H + .022, 0); m.rotation.y = s * Math.PI / 2; G.add(m); } const bx = new THREE.Mesh(new THREE.BoxGeometry(.044, .105, W + .04), M('#8c1511', .6)); bx.position.set(X, H + .022, 0); bx.castShadow = true; G.add(bx);
  // 信号。前からも後ろからも見える
  const lamps = [], glowT = canvasTex(64, 64, g => { const z = g.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, 'rgba(255,255,255,1)'); z.addColorStop(.25, 'rgba(255,255,255,.45)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = z; g.fillRect(0, 0, 64, 64); }), bk = new THREE.Mesh(new THREE.BoxGeometry(.03, .066, .262), M('#121317', .5)); bk.position.set(X, H - .085, 0); bk.castShadow = true; G.add(bk);
  for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: '#241c1c', emissive: '#000', roughness: .25 }), z = (i - 1.5) * .061, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); sp.scale.setScalar(.17); sp.position.set(X - .03, H - .085, z); G.add(sp); for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(.0225, 20, 12).scale(.45, 1, 1), m), rim = new THREE.Mesh(new THREE.TorusGeometry(.0245, .0026, 8, 24).rotateY(Math.PI / 2), M('#33353c', .4)); l.position.set(X + s * .015, H - .085, z); rim.position.copy(l.position); G.add(l, rim); } lamps.push([m, sp]); }
  G.userData.set = n => lamps.forEach(([m, sp], i) => { const on = n === 4 ? i === 3 : i < n && i < 3, c = i === 3 ? '#1fe04a' : '#ff2414'; m.emissive.set(on ? c : '#000'); m.emissiveIntensity = 3; m.color.set(on ? c : i === 3 ? '#1c241d' : '#2a1c1c'); sp.material.color.set(c); sp.material.opacity = on ? .85 : 0; });
  return G;
}

export function lights(v, box, small) {
  const V = v ? VENUES[v] : { hemi: ['#ffffff', '#4a7a68', 1.5], sun: ['#fff6e6', 2.8] }, G = new THREE.Group();
  G.add(new THREE.HemisphereLight(V.hemi[0], V.hemi[1], V.hemi[2] * .5)); const s = new THREE.DirectionalLight(V.sun[0], V.sun[1] * .82), cx = box ? (box.x0 + box.x1) / 2 : 0, cz = box ? (box.z0 + box.z1) / 2 : 0, R = box ? Math.max(box.x1 - box.x0, box.z1 - box.z0) / 2 + .7 : .22;
  s.position.set(cx + R * .7, R * 2.2, cz + R * .9); s.target.position.set(cx, 0, cz); s.castShadow = true; const c = s.shadow.camera; c.left = c.bottom = -R * 1.05; c.right = c.top = R * 1.05; c.near = .01; c.far = R * 5; s.shadow.mapSize.setScalar(small ? (box ? 2048 : 1024) : box ? 3072 : 2048); s.shadow.bias = -.0004; s.shadow.normalBias = box ? .012 : .0006; G.add(s, s.target); return G;
}
