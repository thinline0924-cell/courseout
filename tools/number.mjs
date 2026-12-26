// 車ごとに、ゼッケンを貼る場所を探して js/data/zekken.js に書く: node tools/number.mjs
// 上と横から見た高さの地図を作り、途中で切れず、ほかの部品に隠れず、ほぼ平らな丸を、いちばん大きく取れる所を選ぶ
import { writeFileSync } from 'node:fs';
import { BODIES } from '../js/data/parts.js';
import { loadBody } from '../js/view/bodies.js';
const S = 2, OK = new Set([0, 2, 5, 6, 7]); // 1mm を S 升に。塗った所と、差し色・銀・白の所にだけ貼る
function field(g, U, V, D) { // U,V 平面の座標、D 手前の向き [軸, 符号]
  const P = g.attributes.position.array, T = g.attributes.aT.array, I = g.index.array, W = 240 * S, H = 160 * S, h = new Float32Array(W * H).fill(-999), t = new Uint8Array(W * H).fill(99), n = new Float32Array(W * H);
  for (let i = 0; i < I.length; i += 3) {
    const L = [I[i], I[i + 1], I[i + 2]].map(k => [(P[k * 3 + U] + 120) * S, (P[k * 3 + V] + 60) * S, P[k * 3 + D[0]] * D[1], T[k], P[k * 3 + U], P[k * 3 + V]]), [a, b, c] = L, d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-6) continue;
    const e1 = [b[4] - a[4], b[5] - a[5], b[2] - a[2]], e2 = [c[4] - a[4], c[5] - a[5], c[2] - a[2]], nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0], q = Math.abs(nz) / Math.hypot(nx, ny, nz);
    for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], c[0])); x++) for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d, w = 1 - u - v; if (u < -.01 || v < -.01 || w < -.01) continue; const z = u * a[2] + v * b[2] + w * c[2], k = y * W + x; if (z > h[k]) { h[k] = z; t[k] = a[3]; n[k] = q; } }
  }
  return { W, H, h, t, n };
}
// (u, v) を中心にした丸 r が貼れるか。面の傾きは平面で合わせ、そこからの外れを見る
function fits(F, u, v, r) {
  const { W, H, h, t, n } = F, X = (u + 120) * S, Y = (v + 60) * S, R = (r + .6) * S; let N = 0, bad = 0, s = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0, xz = 0, yz = 0; const L = [];
  for (let y = Math.ceil(Y - R); y <= Y + R; y += 1) for (let x = Math.ceil(X - R); x <= X + R; x += 1) { const a = x - X, b = y - Y; if (a * a + b * b > R * R) continue; N++; if (x < 0 || y < 0 || x >= W || y >= H) return 0; const k = y * W + x; if (h[k] < -900 || !OK.has(t[k]) || n[k] < .62) { if (++bad > R * R * 3.14 * .05) return 0; continue; } L.push([a, b, h[k]]); s += h[k]; sx += a; sy += b; xx += a * a; yy += b * b; xy += a * b; xz += a * h[k]; yz += b * h[k]; }
  const m = s / L.length, gx = xz / xx, gy = yz / yy; let e = 0; for (const [a, b, z] of L) e = Math.max(e, Math.abs(z - m - gx * a - gy * b)); const slope = Math.hypot(gx, gy) * S; if (e > r * .34 || slope > 1.1) return 0; return { m, back: gx * S, q: 1 / Math.hypot(1, slope), e: e / r };
}
// 自動だと小さくなる車だけ、手で決めた場所を使う
const HAND = { raigo: { t: [36, 0, 23.5, 9] } };
const out = {}; for (const b of BODIES) { if (HAND[b.id]) { out[b.id] = HAND[b.id]; continue; }
  const g = await loadBody(b.id), top = field(g, 0, 2, [1, 1]), side = field(g, 0, 1, [2, 1]), o = {}, best = (F, cs, cap) => { let B = null; for (const [u, v, plus] of cs) for (let r = cap; r >= 4; r -= .5) { const f = fits(F, u, v, r); if (!f) continue; const s = r * f.q + plus - f.e * 1.5 - (F === top ? Math.max(0, f.back) * 9 : 0); if (!B || s > B.s) B = { s, u, v, r, m: f.m }; break; } return B; };
  const c1 = []; for (let x = -80; x <= 80; x += 1) { c1.push([x, 0, 2.2 + (x > 15 ? 3 : 0)]); for (let z = 6; z < 44; z += 1) c1.push([x, z, x > 20 ? 3 : 0]); } const A = best(top, c1.filter(c => c[1] === 0 || c[1] > 4), 9.5);
  const c2 = []; for (let x = -76; x <= 76; x += 1) for (let y = 6; y < 60; y += 1) c2.push([x, y, 0]); const B = best(side, c2, 9.5), f = v => +v.toFixed(1);
  if (A && !(A.v && A.v < A.r + .8)) o.t = [f(A.u), A.v, f(A.m), A.r]; else if (A) { const Z = best(top, c1.filter(c => !c[1] || c[1] > 10.5), 9.5); if (Z) o.t = [f(Z.u), Z.v, f(Z.m), Z.r]; } if (B && B.r >= 5) o.s = [f(B.u), f(B.v), f(B.m), B.r]; out[b.id] = o; console.log(b.id, b.name, JSON.stringify(o));
}
writeFileSync(new URL('../js/data/zekken.js', import.meta.url), '// tools/number.mjs が書き出す。t 上に貼る [x, 左右へ離す幅(0 = 真ん中に1枚), 高さ, 半径]、s 両横に貼る [x, 高さ, 外への出, 半径]。mm\nexport const ZEKKEN = ' + JSON.stringify(out).replace(/\},/g, '},\n  ').replace('{', '{\n  ') + ';\n');
