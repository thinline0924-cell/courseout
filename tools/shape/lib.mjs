// ボディの立体を作る道具。折れ線の断面を前後につないだ立体どうしを、厳密に合体させて1つの殻にする(実物の一体成形と同じ)。
// 寸法 mm、前が +x、上が +y、路面が y=0、車軸は x=±40 y=13。遊ぶ端末では計算せず、結果だけを js/shape/ に書き出す
import Module from 'manifold-3d';
const wasm = await Module(); wasm.setup(); const { Manifold, Mesh } = wasm;
export const TAG = { body: 0, win: 1, acc: 2, dark: 3, lamp: 4, sub: 5, metal: 6, white: 7, black: 8, tan: 9, red: 10, line: 3, skin: 9 };

const solid = (P, I) => { const m = new Mesh({ numProp: 3, vertProperties: Float32Array.from(P.flat()), triVerts: Uint32Array.from(I) }); m.merge(); let s = new Manifold(m); if (s.volume() < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; const q = new Mesh({ numProp: 3, vertProperties: Float32Array.from(P.flat()), triVerts: Uint32Array.from(I) }); q.merge(); s = new Manifold(q); } return s; };
// 角を小さく丸める。成形品らしい縁の光が出る
const round = (p, r) => p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], q = (u) => { const dx = u[0] - b[0], dy = u[1] - b[1], l = Math.hypot(dx, dy) || 1, k = Math.min(r / l, .33); return [b[0] + dx * k, b[1] + dy * k]; }, s = q(a), e = q(c); return [s, [(s[0] + e[0]) / 4 + b[0] / 2, (s[1] + e[1]) / 4 + b[1] / 2], e]; });
// 断面の並び S = [[x, [[z,y],...]], ...] を、なめらかに(lin なら折れたまま)つなぐ
function loft(S, { lin, step = 5, r = .9 } = {}) {
  S = [...S].sort((a, b) => a[0] - b[0]); const n = S[0][1].length, xs = []; for (const s of S) if (s[1].length !== n) throw new Error('断面の点数が違う x=' + s[0]);
  S.slice(0, -1).forEach((s, i) => { const k = lin ? 1 : Math.max(1, Math.round((S[i + 1][0] - s[0]) / step)); for (let j = 0; j < k; j++) xs.push([i, j / k]); }); xs.push([S.length - 2, 1]);
  const v = (i, k, c) => S[Math.max(0, Math.min(S.length - 1, i))][1][k][c], X = i => S[Math.max(0, Math.min(S.length - 1, i))][0], sl = (i, k, c) => { if (i <= 0) return (v(1, k, c) - v(0, k, c)) / (X(1) - X(0)); if (i >= S.length - 1) return (v(i, k, c) - v(i - 1, k, c)) / (X(i) - X(i - 1)); const a = (v(i, k, c) - v(i - 1, k, c)) / (X(i) - X(i - 1)), b = (v(i + 1, k, c) - v(i, k, c)) / (X(i + 1) - X(i)); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const P = [], I = [], rings = xs.map(([i, t]) => { const h = X(i + 1) - X(i), x = X(i) + h * t, t2 = t * t, t3 = t2 * t; const ring = S[0][1].map((_, k) => [0, 1].map(c => lin ? v(i, k, c) * (1 - t) + v(i + 1, k, c) * t : (2 * t3 - 3 * t2 + 1) * v(i, k, c) + (t3 - 2 * t2 + t) * h * sl(i, k, c) + (3 * t2 - 2 * t3) * v(i + 1, k, c) + (t3 - t2) * h * sl(i + 1, k, c))); return [x, round(ring, r)]; });
  const m = rings[0][1].length; for (const [x, q] of rings) for (const [z, y] of q) P.push([x, y, z]);
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
  for (const e of [0, rings.length - 1]) { const q = rings[e][1], c = P.length; P.push([rings[e][0], q.reduce((s, u) => s + u[1], 0) / m, q.reduce((s, u) => s + u[0], 0) / m]); for (let k = 0; k < m; k++) e ? I.push(e * m + k, e * m + (k + 1) % m, c) : I.push(k, c, (k + 1) % m); }
  return solid(P, I);
}
const pair = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
export class Body {
  constructor(o = {}) { this.ops = []; this.marks = []; this.o = o; }
  put(m, tag = 'body', both = false) { this.ops.push([m, tag]); if (both) this.ops.push([m.mirror([0, 0, 1]), tag]); return this; }
  // 中央の胴。1行 = [x, z,y, z,y, ...] 外側の下から頂上へ。左右対称
  hull(R, o = {}) { return this.put(loft(R.map(([x, ...a]) => { const h = pair(a), m = h.at(-1)[0] < .01 ? h.slice(0, -1) : h; return [x, [...h, ...m.reverse().map(([z, y]) => [-z, y])]]; }), o), o.tag); }
  // 片側の立体(左右に複製)。1行 = [x, z,y, ...] を一周
  side(R, o = {}) { return this.put(loft(R.map(([x, ...a]) => [x, pair(a)]), o), o.tag, true); }
  // 車輪を覆うフェンダー。1行 = [x, 頂上y, 内z, 外z, 下y]
  fender(R, o = {}) { const { sh = 4, cr = .5 } = o; return this.side(R.map(([x, t, a, b, d]) => { const s = Math.min(sh, (t - d) * .6), m = Math.min(s, (b - a) * .4); return [x, a, d, b, d, b + cr, t - s, b - m, t - .4, a + (b - a) * .3, t, a, t - s * .7]; }), o); }
  // 横から見た板。z>0 なら左右
  plate(p, z, th = 1.8, o = {}) { if (p.reduce((s, q, i) => { const e = p[(i + 1) % p.length]; return s + q[0] * e[1] - e[0] * q[1]; }, 0) < 0) p = [...p].reverse(); const S = [[-th / 2, 0], [-th / 2 + .35, .35], [th / 2 - .35, .35], [th / 2, 0]], { lean = 0, y0 = 30 } = o, c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]), P = [], I = [], n = p.length; for (const [dz, g] of S) for (const [x, y] of p) { const l = Math.hypot(x - c[0], y - c[1]) || 1, k = g ? g / l : 0; const X = x + (g ? 0 : (c[0] - x) * .35 / l), Y = y + (g ? 0 : (c[1] - y) * .35 / l); P.push([X, Y, z + dz + (y - y0) * lean]); }
    for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; I.push(a, a + n, b, b, a + n, b + n); } const T = wasm.triangulate([p.map(q => [q[0], q[1]])]); for (const [a, b, d] of T) { I.push(a, b, d); I.push(3 * n + a, 3 * n + d, 3 * n + b); }
    return this.put(solid(P, I), o.tag, z > 0); }
  // 翼。sweep: 端が後ろへ下がる量, up: 端の上がり, tip: 端の弦の割合
  wing(x, y, span, ch, o = {}) { const { tilt = .2, th = 2.2, sweep = 0, up = 0, tip = 1, n = 5, z0 = 0, bow = 0 } = o, ri = [], pr = [[.5, 0], [.44, .34], [.2, .5], [-.2, .36], [-.5, .1], [-.5, -.1], [-.2, -.28], [.2, -.42], [.44, -.3]]; const st = z0 ? 0 : -n; for (let i = st; i <= n; i++) { const t = i / n, a = Math.abs(t), z = z0 + t * (span / 2 - z0), c = ch * (1 + (tip - 1) * a), X = x - sweep * a, Y = y + up * a + bow * (1 - a * a), cs = Math.cos(-tilt), sn = Math.sin(-tilt); ri.push(pr.map(([u, w]) => [X + u * c * cs - w * th * sn, Y + u * c * sn + w * th * cs, z])); }
    const P = ri.flat(), I = [], m = pr.length; for (let i = 0; i < ri.length - 1; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } for (const e of [0, ri.length - 1]) for (let k = 1; k < m - 1; k++) e ? I.push(e * m, e * m + k, e * m + k + 1) : I.push(0, k + 1, k); return this.put(solid(P, I), o.tag, z0 > 0); }
  raw(l, h, w, r) { const c = Math.min(r, l / 2.1, h / 2.1, w / 2.1), p = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) p.push([a * (l / 2 - (x ? 0 : c)), b * (h / 2 - (y ? 0 : c)), d * (w / 2 - (z ? 0 : c))]); return Manifold.hull(p); }
  box(x, y, z, l, h, w, o = {}) { const { r = .6, rz = 0, ry = 0, rx = 0 } = o, d = 180 / Math.PI, m = this.raw(l, h, w, r).rotate([rx * d, ry * d, rz * d]).translate([x, y, z]); return o.cut ? this.cut(m, o.tag || 'dark', z > 0) : this.put(m, o.tag, z > 0); }
  // 8点の角ばった塊: 下面4点 + 上面4点 など、任意の点の凸包
  block(p, o = {}) { const m = Manifold.hull(p), b = p.every(q => q[2] >= -.01) && o.both !== false; return o.cut ? this.cut(m, o.tag || 'dark', b) : this.put(m, o.tag, b); }
  tube(p, o = {}) { const n = o.n || 12, L = []; for (let i = 0; i < p.length - 1; i++) { const s = p.slice(i, i + 2).flatMap(([x, y, z, r]) => { const q = []; for (let a = 0; a < n; a++) for (const b of [-.6, 0, .6]) { const c = Math.cos(b * Math.PI / 2) * r; q.push([x + Math.sin(b * Math.PI / 2) * r, y + Math.cos(a / n * 6.2832) * c, z + Math.sin(a / n * 6.2832) * c]); } q.push([x + r, y, z], [x - r, y, z]); return q; }); L.push(Manifold.hull(s)); } return this.put(Manifold.union(L), o.tag, p.some(q => q[2] > .3)); }
  ball(x, y, z, rx, ry = rx, rz = rx, o = {}) { const { rot = [0, 0, 0], n = 28 } = o, m = Manifold.sphere(1, n).scale([rx, ry, rz]).rotate(rot).translate([x, y, z]); return o.cut ? this.cut(m, o.tag || 'dark', z > .2) : this.put(m, o.tag, z > .2); }
  // 円柱。axis x|y|z
  disc(x, y, z, r, len, o = {}) { const { axis = 'x', r2 = r, n = 28, tilt = 0 } = o; let m = Manifold.cylinder(len, r, r2, n, true); m = axis === 'x' ? m.rotate([0, 90, 0]) : axis === 'y' ? m.rotate([-90, 0, 0]) : m; if (tilt) m = m.rotate([0, 0, tilt]); m = m.translate([x, y, z]); return o.cut ? this.cut(m, o.tag || 'dark', z > .2) : this.put(m, o.tag, z > .2); }
  cut(m, tag = 'dark', both = false) { this.ops.push([m, tag, 1]); if (both) this.ops.push([m.mirror([0, 0, 1]), tag, 1]); return this; }
  // 色の塗り分け。面 v: 'y' 上から(x,z) / 'z' 横から(x,y) / 'x' 前から(z,y)。min は面の向きの下限、only は元の色
  mark(tag, v, p, o = {}) { this.marks.push({ tag: TAG[tag], v, p, min: o.min ?? .25, only: o.only === undefined ? null : [].concat(o.only).map(t => TAG[t]), lo: o.lo ?? -1e9, hi: o.hi ?? 1e9 }); return this; }
  // 細い筋彫り
  line(v, p, w = .42, o = {}) { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, ex = (b[0] - a[0]) / l * w * .3, ey = (b[1] - a[1]) / l * w * .3; this.mark('line', v, [[a[0] + nx - ex, a[1] + ny - ey], [b[0] + nx + ex, b[1] + ny + ey], [b[0] - nx + ex, b[1] - ny + ey], [a[0] - nx - ex, a[1] - ny - ey]], { only: ['body', 'sub', 'acc'], ...o }); } return this; }

  build() {
    const { well = 17.2, wz = 21 } = this.o, T = new Map(), reg = (m, t) => { const q = m.asOriginal(); T.set(q.originalID(), TAG[t]); return q; };
    // 書いた順に足し引きする。重なりは、あとに足したものの色が勝つ
    let s = null; for (const [m, t, c] of this.ops) { const q = reg(m, t); s = s ? c ? s.subtract(q) : s.add(q) : q; }
    if (well) for (const x of [40, -40]) for (const z of [1, -1]) s = s.subtract(reg(Manifold.cylinder(60, well, well, 40, true).translate([x, 13, z * (wz + 30)]).add(Manifold.cube([well * 2, 26, 60], true).translate([x, 0, z * (wz + 30)])), 'dark'));
    // 床を平らに落とす
    s = s.subtract(reg(Manifold.cube([300, 40, 200], true).translate([0, -20 + (this.o.floor ?? 10), 0]), 'dark'));
    const parts = s.decompose().sort((a, b) => b.volume() - a.volume()), lost = parts.slice(1).reduce((a, q) => a + q.volume(), 0) / parts[0].volume(); s = parts[0];
    s = s.simplify(.06); const g = s.getMesh(), P = [], F = []; for (let i = 0; i < g.vertProperties.length; i += g.numProp) P.push([g.vertProperties[i], g.vertProperties[i + 1], g.vertProperties[i + 2]]);
    for (let r = 0; r < g.runOriginalID.length; r++) for (let i = g.runIndex[r]; i < g.runIndex[r + 1]; i += 3) F.push([g.triVerts[i], g.triVerts[i + 1], g.triVerts[i + 2], T.get(g.runOriginalID[r]) ?? 0]);
    return finish(P, F, this.marks, { lost, open: s.status() });
  }
}
// 塗り分けの境で面を割り、陰を計算し、角の立つ所だけ向きを分ける
function finish(P, F, marks, info) {
  const key = new Map(), V = [], id = p => { const k = p.map(q => Math.round(q * 2000)).join(); let i = key.get(k); if (i === undefined) { i = V.length; V.push(p); key.set(k, i); } return i; };
  F = F.map(f => [id(P[f[0]]), id(P[f[1]]), id(P[f[2]]), f[3]]).filter(f => f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]);
  const nrm = f => { const [a, b, c] = [V[f[0]], V[f[1]], V[f[2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); return l ? [n[0] / l, n[1] / l, n[2] / l, l / 2] : [0, 1, 0, 0]; };
  let N = F.map(nrm);
  const ax = { y: [0, 2, 1], z: [0, 1, 2], x: [2, 1, 0] };
  for (const m of marks) {
    const [A, B, C] = ax[m.v], q = m.p, x0 = Math.min(...q.map(e => e[0])), x1 = Math.max(...q.map(e => e[0])), y0 = Math.min(...q.map(e => e[1])), y1 = Math.max(...q.map(e => e[1]));
    const ok = i => { const n = N[i][C]; return (m.v === 'z' ? Math.abs(n) : n * (m.min < 0 ? -1 : 1)) >= Math.abs(m.min) && (!m.only || m.only.includes(F[i][3])); };
    // 上から見る塗り分けは左右対称に扱う
    const U = p => [m.v === 'x' ? Math.abs(p[A]) : p[A], m.v === 'y' ? Math.abs(p[B]) : p[B]];
    const inside = (x, y) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) r = !r; return r; };
    for (let e = 0; e < q.length; e++) { const a = q[e], b = q[(e + 1) % q.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey); if (L < 1e-6) continue; const nf = [], nn = [], mid = new Map();
      const D = v => { const u = U(V[v]); return ((u[0] - a[0]) * ey - (u[1] - a[1]) * ex) / L; }, along = v => { const u = U(V[v]); return ((u[0] - a[0]) * ex + (u[1] - a[1]) * ey) / L; };
      // 割るかどうかは辺ごとに決める。となりの面と必ず同じ点で割れる
      const cutAt = (i, j) => { const k = i < j ? i + ',' + j : j + ',' + i; if (mid.has(k)) return mid.get(k); let r = -1; const di = D(i), dj = D(j); if (di * dj < 0 && Math.abs(di) > .02 && Math.abs(dj) > .02) { const [s, t] = i < j ? [i, j] : [j, i], ds = D(s), dt = D(t), w = ds / (ds - dt), p = V[s].map((c, h) => c + (V[t][h] - c) * w); const u = U(p); const al = ((u[0] - a[0]) * ex + (u[1] - a[1]) * ey) / L; if (al > -1 && al < L + 1 && p[C] * (m.v === 'z' ? 1 : 1) > -1e8) r = id(p); } mid.set(k, r); return r; };
      const near = f => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let k = 0; k < 3; k++) { const u = U(V[f[k]]); a0 = Math.min(a0, u[0]); a1 = Math.max(a1, u[0]); b0 = Math.min(b0, u[1]); b1 = Math.max(b1, u[1]); } return a1 > x0 - 2 && a0 < x1 + 2 && b1 > y0 - 2 && b0 < y1 + 2; };
      F.forEach((f, i) => { if (!near(f)) { nf.push(f); nn.push(N[i]); return; } const c = [cutAt(f[0], f[1]), cutAt(f[1], f[2]), cutAt(f[2], f[0])], n = c.filter(k => k >= 0).length; const put = (a, b, d) => { nf.push([a, b, d, f[3]]); nn.push(N[i]); }; if (!n) return put(f[0], f[1], f[2]);
        for (let k = 0; k < 3; k++) { const [p, r, t] = [f[k], f[(k + 1) % 3], f[(k + 2) % 3]], [u, v, w] = [c[k], c[(k + 1) % 3], c[(k + 2) % 3]]; if (n === 1 && u >= 0) { put(p, u, t); put(u, r, t); return; } if (n === 2 && u >= 0 && w >= 0) { put(p, u, w); put(u, r, t); put(u, t, w); return; } if (n === 3) { put(f[0], c[0], c[2]); put(c[0], f[1], c[1]); put(c[2], c[1], f[2]); put(c[0], c[1], c[2]); return; } } });
      F = nf; N = nn; }
    F.forEach((f, i) => { if (!ok(i)) return; const c = [0, 1, 2].map(h => (V[f[0]][h] + V[f[1]][h] + V[f[2]][h]) / 3), u = U(c); if (inside(u[0], u[1]) && Math.abs(c[C]) >= m.lo && Math.abs(c[C]) <= m.hi) f[3] = m.tag; });
  }
  const area = N.map(n => n[3]); F = F.filter((f, i) => area[i] > 1e-7); N = F.map((f, i) => nrm(f)).map((n, i) => n);
  // 陰: 半球に光線を飛ばして、まわりにどれだけふさがれているか
  const cell = 6, grid = new Map(), gk = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791; F.forEach((f, i) => { const lo = [0, 1, 2].map(h => Math.floor(Math.min(V[f[0]][h], V[f[1]][h], V[f[2]][h]) / cell)), hi = [0, 1, 2].map(h => Math.floor(Math.max(V[f[0]][h], V[f[1]][h], V[f[2]][h]) / cell)); for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const k = gk(a, b, c); (grid.get(k) || grid.set(k, []).get(k)).push(i); } });
  const hit = (o, d, max) => { let best = max; const seen = new Set(); for (let t = 0; t < best + cell; t += cell * .5) { const k = gk(...[0, 1, 2].map(h => Math.floor((o[h] + d[h] * t) / cell))), l = grid.get(k); if (!l || seen.has(k)) continue; seen.add(k); for (const i of l) { const f = F[i], a = V[f[0]], b = V[f[1]], c = V[f[2]], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-9) continue; const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) continue; const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < 0 || u + v > 1) continue; const w = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (w > .05 && w < best) best = w; } } return best; };
  const dirs = []; for (let i = 0; i < 40; i++) { const y = 1 - (i + .5) / 40 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  // 同じ点に集まる面のうち、折れが浅いものどうしで向きをならす
  const at = V.map(() => []); F.forEach((f, i) => { for (let k = 0; k < 3; k++) at[f[k]].push(i); }); const cs = Math.cos(34 * Math.PI / 180), out = [], idx = [], ok = new Map(), aoC = new Map();
  F.forEach((f, i) => { for (let k = 0; k < 3; k++) { const v = f[k]; let n = [0, 0, 0]; for (const j of at[v]) { const c = N[i][0] * N[j][0] + N[i][1] * N[j][1] + N[i][2] * N[j][2]; if (c > cs) { const [a, b, d] = [0, 1, 2].map(h => V[F[j][h]]), w = N[j][3] + 1e-4; for (let h = 0; h < 3; h++) n[h] += N[j][h] * w; } } const l = Math.hypot(...n) || 1; n = n.map(q => Math.round(q / l * 127)); const kk = [v, f[3], ...n].join(); let q = ok.get(kk);
    if (q === undefined) { q = out.length; ok.set(kk, q); const ak = v + ',' + n.map(e => Math.round(e / 32)); let ao = aoC.get(ak); if (ao === undefined) { const m = n.map(e => e / 127), o = V[v].map((e, h) => e + m[h] * .25); let s = 0, w = 0; for (const d of dirs) { const c = d[0] * m[0] + d[1] * m[1] + d[2] * m[2]; if (c <= .05) continue; w += c; const t = hit(o, d, 26); s += c * (t >= 26 ? 1 : (t / 26) ** .7) * (d[1] < -.2 ? .55 : 1); } ao = w ? s / w : 1; aoC.set(ak, ao); } out.push([...V[v], ...n, f[3], ao]); } idx.push(q); } });
  // 腹の下の天井の高さ。シャーシの陰に使う(4mm 格子、x -80〜80、|z| 0〜48)
  const H = []; for (let z = 0; z <= 12; z++) for (let x = 0; x <= 40; x++) { const t = hit([x * 4 - 80 + .01, .1, z * 4 + .01], [0, 1, 0], 90); H.push(t >= 90 ? 255 : Math.min(254, Math.round(t * 3))); }
  return { out, idx, H, info };
}
// 詰め方: 位置 int16(1/200mm) / 向き int8 / 色 uint8 / 陰 uint8 / 番号 uint16
export function pack({ out, idx, H }) {
  const n = out.length, b = Buffer.alloc(8 + n * 6 + n * 3 + n * 2 + H.length + (n + H.length) % 2 + idx.length * 2); let o = 0; b.writeUInt32LE(n, 0); b.writeUInt32LE(idx.length, 4); o = 8;
  for (const v of out) for (let k = 0; k < 3; k++, o += 2) b.writeInt16LE(Math.round(v[k] * 200), o); for (const v of out) for (let k = 3; k < 6; k++) b.writeInt8(v[k], o++); for (const v of out) b.writeUInt8(v[6], o++); for (const v of out) b.writeUInt8(Math.round(Math.max(0, Math.min(1, v[7])) * 255), o++); for (const h of H) b.writeUInt8(h, o++); if (o % 2) o++; for (const i of idx) { b.writeUInt16LE(i, o); o += 2; } return b.subarray(0, o).toString('base64');
}
