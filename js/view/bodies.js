// ボディ。前後のフェンダー・翼・窓まで、ひと続きの皮として作る(実物と同じ一体成形)。
// 形を距離の関数で書き、部分どうしを丸くつないでから、まとめて1枚の面にする。寸法 mm、前が +x、車軸の高さ 13
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS, PATTERNS } from '../data/parts.js';

const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : Math.min(a, b); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---- 部品になる形。どれも f(x, y, |z|) → 表面までのおよその距離 ----
// 断面 [x, 半幅, 下y, 上y, 角ばり(2=楕円), 上すぼみ] をなめらかにつないだ船形。z0 は中心のずれ
function L(secs, z0 = 0) {
  const s = [...secs].sort((a, b) => a[0] - b[0]), x0 = s[0][0], x1 = s.at(-1)[0], n = Math.ceil((x1 - x0) * 2) + 1, T = new Float32Array(n * 5); let hm = 0, lo = 1e9, hi = -1e9;
  const at = (i, c) => s[clamp(i, 0, s.length - 1)][c] ?? (c === 4 ? 3 : .15);
  for (let j = 0, i = 0; j < n; j++) {
    const x = x0 + j / 2; while (i < s.length - 2 && x > s[i + 1][0]) i++;
    const h = s[i + 1][0] - s[i][0], t = clamp((x - s[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    for (let c = 1; c < 6; c++) { const b = at(i, c), d = at(i + 1, c), q = (k, e, f) => { const g = (e - at(k - 1, c)) / Math.max(1, at(k, 0) - at(k - 1, 0) || 1), r = (f - e) / Math.max(1, at(k + 1, 0) - at(k, 0) || 1); return k <= 0 || k >= s.length - 1 ? (k <= 0 ? r : g) : g * r <= 0 ? 0 : 2 * g * r / (g + r); }; T[j * 5 + c - 1] = c > 3 ? b + (d - b) * t : (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * h * q(i, b, at(i + 1, c)) + (3 * t2 - 2 * t3) * d + (t3 - t2) * h * q(i + 1, d, at(i + 2, c)); }
    hm = Math.max(hm, T[j * 5]); lo = Math.min(lo, T[j * 5 + 1]); hi = Math.max(hi, T[j * 5 + 2]);
  }
  return (x, y, z, lim = 9) => {
    const ex = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, bz = Math.abs(z - z0) - hm, by = y < lo ? lo - y : y - hi; if (ex > lim || bz > lim || by > lim) return Math.hypot(ex, Math.max(0, bz), Math.max(0, by)) + .5;
    const p = clamp((x - x0) * 2, 0, n - 1.001), j = p | 0, t = p - j, o = j * 5, g = c => T[o + c] + (T[o + 5 + c] - T[o + c]) * t;
    const y0 = g(1), y1 = g(2), e = g(3), hh = Math.max(.4, (y1 - y0) / 2), v = (y - (y0 + y1) / 2) / hh, hw = Math.max(.4, g(0) * (1 - g(4) * (clamp(v, -1, 1) * .5 + .5))), u = Math.abs(z - z0) / hw, av = Math.abs(v);
    const m = Math.max(u, av); const cap = Math.max(x0 - x, x - x1); if (m < .05) return Math.max(-Math.min(hw, hh) * .95, cap);
    const k = m * Math.pow(Math.pow(u / m, e) + Math.pow(av / m, e), 1 / e), d = (k - 1) / Math.hypot(Math.pow(u / k, e - 1) / hw, Math.pow(av / k, e - 1) / hh);
    return cap > -2 ? (d > 0 && cap > 0 ? Math.hypot(d, cap) : Math.max(d, cap)) : d;
  };
}
// 角の丸い箱。rz はピッチ、ry は上から見た振り
const B = (x0, y0, z0, w, h, d, r = 1, rz = 0, ry = 0) => { const c = Math.cos(rz), s = Math.sin(rz), C = Math.cos(ry), S = Math.sin(ry); return (x, y, z) => { let a = x - x0, b = y - y0, e = z - z0; const a1 = a * C - e * S; e = a * S + e * C; a = a1 * c + b * s; b = -a1 * s + b * c; const q = Math.abs(a) - w / 2 + r, u = Math.abs(b) - h / 2 + r, v = Math.abs(e) - d / 2 + r; return Math.hypot(Math.max(q, 0), Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(q, u, v)) - r; }; };
// 翼: 前が厚く後ろが薄い板。後ろ上がり
const W = (x0, y0, span, ch, tilt = .2, th = 2.8) => { const c = Math.cos(-tilt), s = Math.sin(-tilt); return (x, y, z) => { const a = (x - x0) * c + (y - y0) * s, b = -(x - x0) * s + (y - y0) * c, t = clamp(a / ch + .5, 0, 1), h = th * (.36 + .28 * Math.sin(Math.min(1, (1 - t) * 1.6 + .25) * Math.PI)), q = Math.abs(a) - ch / 2 + h, u = Math.abs(b) - .01, v = z - span / 2 + h; return Math.hypot(Math.max(q, 0), Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(q, u, v)) - h; }; };
// 横から見た多角形の板(翼端板・尾びれ)
const P = (pts, z0, th = 2.4) => (x, y, z) => { let d = 1e9, ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey), 0, 1); d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t)); if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ins = !ins; } if (ins) d = -d; const q = d + .8, u = Math.abs(z - z0) - th / 2 + .8; return Math.hypot(Math.max(q, 0), Math.max(u, 0)) + Math.min(0, Math.max(q, u)) - .8; };
// 先細りの管(角)。pts = [x, y, z, 半径]
const H = pts => (x, y, z) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, az, ar] = pts[i], [bx, by, bz, br] = pts[i + 1], ex = bx - ax, ey = by - ay, ez = bz - az, t = clamp(((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez), 0, 1); d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t, z - az - ez * t) - ar - (br - ar) * t); } return d; };
const S = (x0, y0, z0, r, sx = 1) => (x, y, z) => Math.hypot((x - x0) * sx, y - y0, z - z0) - r;
// 車輪を覆う涙形のこぶ。c=車軸x, f/b=前後の張り出し, z=中心, w=半幅, t=頂上
const pod = (c, f, b, z, w, t, low = 13, e = 2.6) => L([[c + f, w * .3, low + 5, low + 10, 2.2], [c + f * .72, w * .74, low + 1, t - 9, e], [c + f * .2, w, low, t, e], [c - b * .35, w, low, t - 1.5, e], [c - b * .75, w * .72, low + 1, t - 9, e], [c - b, w * .2, low + 7, low + 13, 2.2]], z);
// 前後の車輪の上をまたぐ橋。胴とこぶを一枚につなぐ
const deck = (x0, x1, hw, y, th = 5) => L([[x0, hw * .7, y - th, y - 1, 3], [x0 + (x1 - x0) * .25, hw, y - th, y, 3], [x0 + (x1 - x0) * .75, hw, y - th, y, 3], [x1, hw * .7, y - th, y - 1, 3]]);

// h: [形, つなぎの丸み]。cut: 彫る形。win: 窓の形(胴との境目で自動的に切れる)。pil: 窓の柱のx。acc 差し色 / drk 黒 / lmp 灯火
const HORN = [[48, 31, 8, 4.6], [47, 38, 12, 4.3], [50, 44.5, 17, 3.7], [57, 50, 21, 3], [66, 53.5, 23.5, 2.2], [74, 55, 24.5, 1.5]];
const SHAPES = {
  raigo: () => ({
    h: [[L([[79, 5, 13, 16, 2.4], [70, 11, 12, 20], [54, 15, 12, 26], [30, 17, 13, 31], [4, 20, 13, 34], [-26, 21, 13, 36], [-54, 17, 15, 37], [-78, 9, 24, 35]])], [pod(40, 32, 34, 31.5, 10.5, 37.5), 5], [pod(-40, 30, 36, 32.5, 11.5, 39.5), 6], [deck(20, 58, 30, 34), 6], [deck(-62, -18, 32, 35), 6], [L([[26, 24, 14, 19, 4], [0, 34, 14, 22, 4], [-22, 33, 14, 24, 4]]), 5],
      [P([[-50, 32], [-70, 33], [-86, 50], [-68, 50]], 17, 3), 4], [W(-75, 49.5, 66, 19, .16), 3]],
    win: L([[36, 5, 24, 29, 2.3], [20, 11, 26, 42, 2.4, .4], [0, 12.5, 26, 47.5, 2.4, .42], [-22, 10, 28, 44, 2.4, .4], [-46, 3, 30, 37, 2.2]]), pil: [-14], cut: [B(-8, 26, 34, 16, 6, 8, 2, .1)],
    acc: [P([[-50, 32], [-70, 33], [-90, 52], [-66, 52]], 17, 5), W(-75, 49.5, 70, 22, .16, 4)], drk: [B(-8, 26, 34, 17, 7, 7.4, 2, .1), B(70, 19, 0, 8, 4, 10, 1.5, -.35)], lmp: [L([[67, 1.5, 21, 24, 2.4], [60, 3.4, 23, 29, 2.4], [55, 1.5, 29, 32, 2.4]], 34.5)],
  }),
  kabuto: () => ({
    h: [[L([[78, 13, 12, 19, 4], [68, 19, 12, 25, 4.4], [46, 21, 12, 31, 4.6], [18, 22, 13, 35, 4.6], [-20, 24, 13, 39, 4.6], [-54, 22, 15, 42, 4.6], [-78, 16, 22, 40, 4.4]])], [pod(40, 33, 32, 32, 12, 38.5, 12, 4), 4], [pod(-40, 31, 36, 32, 13.5, 41.5, 12, 4), 4], [deck(18, 60, 34, 35.5), 4], [deck(-64, -16, 35, 38), 4], [L([[30, 28, 13, 21, 5], [0, 36, 13, 25, 5], [-24, 36, 13, 26, 5]]), 3],
      [H(HORN), 5], [P([[-56, 38], [-74, 38], [-84, 55], [-64, 55]], 27, 3.4), 4], [W(-74, 54.5, 72, 19, .2, 3.2), 3]],
    win: L([[30, 9, 28, 33, 3.6], [16, 14, 28, 47, 3.6, .38], [-6, 15, 30, 53, 3.6, .38], [-28, 12, 33, 47, 3.6, .34], [-42, 8, 35, 41, 3.4]]), pil: [-10], cut: [B(62, 27, 0, 14, 5, 15, 1.5, -.35), B(-4, 27, 36, 26, 6, 8, 1.5)],
    acc: [H(HORN.slice(1).map(([x, y, z, r]) => [x, y, z, r + 1.5])), P([[-60, 42], [-74, 42], [-86, 57], [-62, 57]], 27, 6), W(-74, 54.5, 76, 22, .2, 5)], drk: [B(62, 26.6, 0, 13, 5, 14, 1.5, -.35), B(-4, 27, 36, 27, 7, 7.4, 1.5)], lmp: [B(66, 24, 33, 9, 5, 9, 1.5, -.7)],
  }),
  suzume: () => ({
    h: [[L([[88, 1.5, 15, 17.5, 2.2], [72, 6, 13, 21, 2.3], [50, 12, 12, 27, 2.5], [26, 14, 13, 31, 2.6], [0, 10, 15, 31, 2.5], [-26, 14, 14, 35, 2.5], [-50, 13, 16, 35, 2.4], [-88, 1.5, 28, 32, 2.2]])], [pod(40, 27, 26, 31, 8.5, 36, 14, 2.3), 6], [pod(-40, 27, 32, 31.5, 9, 37.5, 14, 2.3), 6], [deck(26, 54, 28, 33.5, 4.5), 5], [deck(-56, -24, 29, 35, 4.5), 5], [L([[20, 9, 16, 21, 3], [2, 30, 16, 20, 3], [-16, 28, 16, 22, 3], [-26, 14, 16, 24, 3]]), 5],
      [P([[2, 29], [-28, 34], [-66, 48], [-52, 35], [-22, 29]], 15, 2.6), 3], [P([[-52, 32], [-74, 30], [-92, 45], [-84, 45]], 0, 2.8), 3]],
    win: L([[42, 5, 24, 28, 2.2], [28, 10, 25, 39, 2.2, .3], [14, 10, 25, 41, 2.2, .3], [-2, 5, 26, 33, 2.2]]), pil: [21], cut: [], acc: [P([[2, 29], [-28, 34], [-68, 50], [-54, 34], [-22, 29]], 15, 5), P([[-56, 34], [-74, 33], [-94, 47], [-84, 47]], 0, 5), B(-34, 35, 0, 4, 9, 40, 1), B(-46, 35, 0, 4, 9, 36, 1), B(-58, 33, 0, 4, 9, 24, 1)], drk: [B(4, 20, 27, 16, 2, 7, .8)], lmp: [S(60, 28, 32, 5, .6)],
  }),
  kujira: () => ({
    h: [[L([[80, 22, 17, 24, 3, .08], [72, 31, 13, 30, 3.4, .08], [50, 40, 12, 37, 3.6, .1], [16, 41, 12, 41, 3.8, .12], [-36, 41, 12, 43, 3.8, .12], [-68, 36, 14, 41, 3.6, .1], [-80, 27, 20, 37, 3, .08]])], [pod(40, 27, 27, 34, 10, 38, 12, 3), 6], [pod(-40, 27, 27, 34, 10.5, 41, 12, 3), 6], [P([[-60, 42], [-78, 40], [-95, 54], [-82, 53]], 0, 4), 6], [L([[14, 16, 53, 56.5, 5], [-4, 20, 52, 58.5, 5], [-52, 20, 51, 58, 5], [-66, 15, 50, 54, 5]]), 3]],
    win: L([[40, 23, 33, 38, 3.6], [22, 27, 34, 52, 3.8, .24], [-8, 28, 35, 56.5, 3.8, .22], [-56, 27, 35, 55.5, 3.8, .22], [-76, 21, 34, 45, 3.6, .2]]), pil: [6, -22, -50], rim: 1.6, cut: [B(78, 21, 0, 8, 4, 30, 1.5)], acc: [B(0, 30.5, 42, 150, 2.4, 12, .8), P([[-70, 47], [-88, 47], [-100, 60], [-82, 60]], 0, 9)], drk: [B(79, 21, 0, 9, 4, 29, 1.5), L([[12, 13, 54, 64, 5], [-4, 15, 55, 64, 5], [-52, 15, 54, 64, 5], [-60, 12, 52, 64, 5]])], lmp: [S(76, 27, 23, 5.2)],
  }),
  gokusai: () => ({
    h: [[L([[84, 3, 12, 15.5, 2.6], [66, 8, 12, 20, 2.8], [44, 12, 12, 28], [18, 15, 13, 33, 3.4], [-8, 18, 13, 36, 3.6], [-36, 17, 14, 40, 3.2], [-68, 9, 20, 37]])], [L([[24, 13, 14, 21, 4], [10, 27, 13, 27, 4], [-14, 26, 13, 28, 4], [-26, 12, 15, 25, 4]]), 5], [pod(40, 14, 24, 31, 7.5, 36, 26, 2.6), 5], [deck(28, 46, 28, 33.5, 4), 4], [pod(-40, 18, 28, 31.5, 8, 38, 24, 2.6), 5], [deck(-54, -28, 29, 35.5, 4.5), 5], [L([[-10, 5, 36, 47, 3.6], [-24, 6, 36, 51, 3.6], [-46, 3, 36, 45, 3.4]]), 3],
      [P([[-54, 34], [-66, 34], [-84, 56], [-66, 56]], 10, 3), 4], [P([[-60, 44], [-92, 47], [-94, 63], [-68, 61]], 35.5, 2.6), 1.5], [W(-78, 55, 70, 25, .2, 3.2), 2.5], [W(70, 14, 58, 17, .1, 2.8), 4], [P([[80, 11], [58, 11], [60, 21], [74, 19]], 29.5, 2.4), 2]],
    win: L([[28, 5, 26, 30, 2.4], [12, 9.5, 28, 43.5, 2.4, .36], [-6, 10, 30, 47, 2.4, .36], [-22, 6, 33, 42, 2.4]]), pil: [], cut: [B(12, 21, 21, 12, 7, 8, 1.6), B(-10, 45, 0, 8, 6, 7, 1.6)],
    acc: [P([[-56, 42], [-94, 45], [-96, 65], [-66, 63]], 35.5, 5), W(-78, 55, 66, 28, .2, 5), W(72, 14, 64, 22, .1, 5)], drk: [B(12, 21, 21, 12, 7, 8, 1.6), L([[-7, 4.5, 38, 46, 3.4], [-11, 4.5, 38, 46, 3.4]])], lmp: [],
  }),
  keitora: () => ({
    h: [[L([[76, 27, 14, 27, 7, .03], [73, 31, 12, 36, 7, .03], [58, 33, 12, 41, 7, .05], [20, 34, 12, 41, 7, .05], [16, 32, 13, 40, 7, .05]])], [L([[62, 26, 34, 42, 7, .04], [52, 28, 34, 58, 7, .08], [18, 28.5, 34, 60, 7, .08], [15, 27, 34, 59, 7, .08]]), 1.5], [pod(40, 24, 24, 33, 9, 37, 12, 5), 2], [L([[17, 24, 20, 30, 8, .02], [-10, 28, 22, 32, 8, .02], [-76, 28, 22, 32, 8, .02]]), 2], [pod(-40, 23, 23, 32.5, 8, 35.5, 20, 5), 2],
      [B(-31, 36, 31.5, 92, 13, 2.8, .7), 1.5], [B(-76, 36, 0, 2.8, 13, 64, .7), 1.5], [B(14.5, 36, 0, 3, 13, 64, .7), 1.5], [B(-15, 38, 11, 26, 15, 21, 1.4), 1], [B(-46, 36, 0, 22, 11, 30, 1.4), 1]],
    win: L([[59, 25, 41, 45, 7, .04], [51, 26.5, 41, 55.5, 7, .08], [20, 27, 41, 55.5, 7, .08], [17, 24, 42, 54, 7, .08]]), over: 3.2, wx: 19, pil: [24, 47], cut: [B(76.5, 22, 0, 5, 6, 30, 1)], acc: [B(-31, 41, 33, 92, 2.6, 6, .5), B(-78, 41, 0, 6, 2.6, 66, .5), B(-15, 39, 11, 27, 16, 22, 1.4)], drk: [B(76.5, 22, 0, 6, 6, 30, 1), B(-46, 37, 0, 23, 12, 31, 1.4)], lmp: [S(75, 29, 24, 4.8)],
  }),
  tsurugi: () => ({
    h: [[L([[88, 1.6, 13, 16, 2.4], [66, 6, 12, 21, 2.6], [40, 10, 12, 28, 2.8], [12, 13, 12, 33, 3], [-16, 14, 13, 35, 3], [-46, 11, 15, 33, 2.8], [-80, 3, 23, 29, 2.4]])], [L([[26, 10, 13, 19, 4], [12, 25, 12, 24, 4], [-12, 25, 12, 25, 4], [-28, 11, 14, 22, 4]]), 4], [L([[-10, 3.5, 32, 44, 2.6], [-22, 5, 32, 50, 2.6], [-54, 2, 28, 38, 2.4]]), 5], [P([[-58, 28], [-72, 27], [-86, 47], [-68, 47]], 7, 2.8), 4], [P([[-60, 38], [-88, 40], [-90, 54], [-68, 53]], 28, 2.6), 1.5], [W(-77, 46.5, 58, 18, .22), 2.5], [W(72, 14, 62, 16, .12, 2.6), 4], [P([[84, 10], [60, 10], [62, 21], [78, 18]], 31, 2.4), 2], [pod(-40, 13, 22, 30, 6.5, 36, 28, 2.4), 5], [deck(-50, -32, 27, 34.5, 4), 4]],
    win: L([[20, 5, 28, 32, 2.2], [6, 8, 29, 42.5, 2.2, .3], [-8, 7.5, 30, 43.5, 2.2, .3], [-18, 5, 32, 39, 2.2]]), pil: [], cut: [B(13, 18.5, 20, 10, 6, 8, 1.6)], acc: [P([[-56, 36], [-90, 38], [-92, 56], [-66, 55]], 28, 5), W(-77, 46.5, 54, 22, .22, 5), W(74, 14, 68, 21, .12, 5)], drk: [B(13, 18.5, 20, 10, 6, 8, 1.6), L([[-8, 3, 36, 47, 2.6], [-13, 3, 36, 47, 2.6]])], lmp: [],
  }),
  hitodama: () => ({
    h: [[L([[66, 3, 16, 20, 2.2], [56, 13, 12, 27, 2.2], [36, 19, 12, 33, 2.2], [10, 19, 12, 34, 2.2], [-18, 13, 14, 31, 2.2], [-48, 7, 18, 29, 2.2], [-88, 1.4, 34, 38, 2.2]])], [pod(40, 24, 30, 30.5, 8, 34.5, 14, 2.2), 7], [deck(24, 54, 27, 32.5, 4.5), 6], [L([[14, 3, 18, 23, 2.2], [-8, 7, 14, 26, 2.2], [-28, 8, 15, 33, 2.2], [-42, 8, 24, 37, 2.2], [-62, 5, 27, 36, 2.2], [-84, 1.4, 34, 38, 2.2]], 29), 6], [deck(-54, -20, 27, 32, 4.5), 7]],
    win: L([[44, 6, 25, 30, 2.1], [28, 12.5, 26, 39, 2.1, .25], [8, 12, 26, 40.5, 2.1, .25], [-14, 5, 26, 33, 2.1]]), pil: [18], cut: [], acc: [L([[2, 5, 24, 32, 2.2], [-28, 6, 32, 40, 2.2], [-62, 4, 32, 42, 2.2], [-86, 2, 32, 42, 2.2]], 29), L([[-60, 3, 24, 36, 2.2], [-90, 3, 30, 42, 2.2]])], drk: [], lmp: [L([[60, 2, 21, 25, 2.2], [50, 4, 26, 32, 2.2]], 14)],
  }),
  daruma: () => ({
    h: [[L([[74, 22, 17, 25, 2.8, .1], [64, 32, 12, 33, 2.9, .1], [44, 39, 11, 38, 3, .12], [10, 39, 11, 41, 3.1, .12], [-32, 39, 11, 41, 3.1, .12], [-58, 34, 13, 38, 3, .1], [-72, 23, 18, 31, 2.8, .1]])], [pod(40, 25, 26, 34, 10.5, 37, 11, 2.4), 6], [pod(-40, 25, 26, 34, 10.5, 38, 11, 2.4), 6], [L([[12, 15, 55, 58.5, 3], [-6, 20, 54, 62.5, 3], [-34, 17, 52, 58.5, 3]]), 3], [S(63, 30, 20.5, 7), 3], [B(75, 17.5, 0, 5, 4, 56, 2), 2]],
    win: L([[36, 21, 33, 38, 2.8], [18, 26, 35, 54.5, 2.9, .25], [-8, 27, 36, 60, 2.9, .22], [-38, 25, 35, 54.5, 2.9, .25], [-56, 19, 32, 39, 2.8]]), pil: [4, -26], rim: 1.6, cut: [], acc: [B(76, 17.5, 0, 7, 5, 58, 2), B(-2, 24, 41, 90, 2, 12, .6)], drk: [B(74, 23.5, 0, 9, 4, 18, 1.5)], lmp: [S(68, 30.5, 20.5, 5.3)],
  }),
  hayate: () => ({
    h: [[L([[84, 25, 10, 14, 4, .04], [70, 35, 10, 22, 3.8, .08], [44, 40, 11, 30, 3.6, .12], [14, 36, 12, 28, 3.6, .12], [-14, 36, 12, 29, 3.6, .12], [-44, 40, 12, 32, 3.6, .12], [-72, 36, 16, 31, 3.6, .1], [-90, 28, 21, 28, 4, .04]])], [pod(40, 36, 34, 31, 10.5, 35.5, 12, 2.6), 6], [pod(-40, 34, 44, 31, 11, 37.5, 13, 2.6), 6], [L([[40, 13, 22, 29, 2.8], [0, 18, 22, 32, 2.8], [-50, 13, 22, 34, 2.8], [-80, 5, 24, 31, 2.6]]), 6], [P([[-24, 34], [-78, 28], [-90, 48], [-74, 47]], 0, 2.8), 3], [P([[-68, 30], [-86, 27], [-93, 52], [-76, 50]], 32, 2.8), 2], [W(-83, 47.5, 66, 17, .14, 3), 2.5]],
    win: L([[38, 9, 25, 29.5, 2.4], [18, 14.5, 26, 43.5, 2.6, .35], [-2, 15, 26, 46.5, 2.6, .35], [-22, 11, 27, 42, 2.6, .3], [-50, 3, 29, 35, 2.4]]), pil: [-8], cut: [L([[72, 7, 18, 24, 4], [60, 9, 23, 27, 4], [52, 4, 28, 31, 4]], 13), B(-6, 24, 37, 22, 7, 7, 1.6, .08)],
    acc: [P([[-30, 37], [-78, 33], [-92, 50], [-74, 49]], 0, 6), P([[-68, 34], [-86, 33], [-95, 54], [-74, 52]], 32, 6), W(-83, 47.5, 72, 21, .14, 5)], drk: [L([[73, 8, 16.5, 26, 4], [60, 10, 21.5, 29, 4], [51, 5, 26.5, 33, 4]], 13), B(-6, 24, 37, 23, 8, 6.4, 1.6, .08)], lmp: [L([[69, 3, 19, 24, 3], [59, 5, 25, 32, 3], [54, 2, 30, 34, 3]], 32)],
  }),
};

// ---- 面を張る。左右対称なので右半分だけ計算して写す ----
function* skin(id, r, hw, res) {
  const D = SHAPES[id](), R = r + 2.7, hs = D.h, over = D.over ?? 0, W0 = D.win;
  const base = (x, y, z) => { let d = hs[0][0](x, y, z); for (let i = 1; i < hs.length; i++) d = smin(d, hs[i][0](x, y, z, Math.max(0, Math.min(9, d + hs[i][1]))), hs[i][1]); return d; };
  const well = (x, y, z) => { const a = Math.hypot(Math.abs(x) - hw, y - 13) - R, b = Math.max(13 - y, 0) ? Math.max(Math.abs(Math.abs(x) - hw) - R, y - 13) : 1e3, q = Math.min(a, b); return Math.max(q, 21.5 - z); };
  const f = (x, y, z) => { z = Math.abs(z); let d = base(x, y, z); d = smin(d, W0(x, y, z, Math.max(0, Math.min(9, d + 1.6))), 1.6); if (d > 6) return d; for (const c of D.cut) { const q = -c(x, y, z) - 1.6; if (q > d - 3) d = -smin(-d, -q, 1.2); } return -smin(-d, well(x, y, z), 1.2); };
  const x0 = -100, y0 = 7, nx = Math.ceil(196 / res), ny = Math.ceil(62 / res), nz = Math.ceil(47 / res), sx = nx + 1, sy = ny + 1, V = new Float32Array(sx * sy * (nz + 1)).fill(NaN), at = (i, j, k) => (k * sy + j) * sx + i, BL = 6, live = [];
  for (let c = 0; c < nz; c += BL) for (let b = 0; b < ny; b += BL) { yield; for (let a = 0; a < nx; a += BL) {
    const h = BL / 2 * res, d = f(x0 + a * res + h, y0 + b * res + h, c * res + h); if (Math.abs(d) > h * 3) { live.push(null); continue; }
    const A = Math.min(nx, a + BL), Bb = Math.min(ny, b + BL), C = Math.min(nz, c + BL); live.push([a, b, c, A, Bb, C]); for (let k = c; k <= C; k++) for (let j = b; j <= Bb; j++) for (let i = a; i <= A; i++) { const q = at(i, j, k); if (V[q] !== V[q]) V[q] = f(x0 + i * res, y0 + j * res, k * res); }
  } }
  const id3 = new Int32Array(V.length).fill(-1), pos = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8), cells = [];
  for (const B0 of live) if (B0) for (let k = B0[2]; k < B0[5]; k++) for (let j = B0[1]; j < B0[4]; j++) for (let i = B0[0]; i < B0[3]; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m++; } if (!m || m === 8) continue;
    let n = 0, X = 0, Y = 0, Z = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    id3[at(i, j, k)] = pos.length / 3; cells.push([i, j, k]); pos.push(x0 + (i + X / n) * res, y0 + (j + Y / n) * res, (k + Z / n) * res);
  }
  // 頂点を面へ寄せ、向き・色分け・隅の陰を求める
  const n = pos.length / 3, P2 = new Float32Array(n * 6), N = new Float32Array(n * 6), F = new Float32Array(n * 8), O = new Float32Array(n * 2), mn = (l, x, y, z) => { let d = 9; for (const q of l) d = Math.min(d, q(x, y, z)); return d; }, e = .3;
  for (let i = 0; i < n; i++) {
    if (!(i % 400)) yield; let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const p = f(x + e, y + e, z + e), q = f(x + e, y - e, z - e), s = f(x - e, y + e, z - e), t = f(x - e, y - e, z + e); let a = p + q - s - t, b = p - q + s - t, c = p - q - s + t; const l = Math.hypot(a, b, c) || 1, d = clamp((p + q + s + t) * e / l, -res * .7, res * .7); a /= l; b /= l; c = z < .01 ? 0 : c / l; x -= a * d; y -= b * d; z = Math.max(0, z - c * d);
    let oc = 0; for (const [h, w] of [[2.5, .44], [7, .3], [16, .22]]) oc += Math.max(0, h - f(x + a * h, y + b * h, z + c * h)) / h * w;
    const o = clamp(1 - oc * .95, .08, 1) * (b < -.3 ? .6 : 1) * clamp((y - 6) / 12, .35, 1), wl = well(x, y, z), under = Math.min(wl - .5, y - 12.5);
    let win = Math.max(W0(x, y, z) - base(x, y, z) + (D.rim ?? .9) + over * 0, y - (D.h.length, 200)); if (over) win = W0(x, y, z) - over; for (const p of D.pil) win = Math.max(win, 1.1 - Math.abs(x - p + (y - 45) * .25)); if (D.wx) win = Math.max(win, D.wx - x); if (D.rim || over) win = Math.max(win, 1.4 - Math.abs(Math.abs(b) - .78) * 9);
    const v4 = [win, mn(D.acc, x, y, z), Math.min(mn(D.drk, x, y, z), under), mn(D.lmp, x, y, z)];
    for (const [m, s] of [[i, 1], [n + i, -1]]) { P2.set([x, y, z * s], m * 3); N.set([a, b, c * s], m * 3); F.set(v4, m * 4); O[m] = o; }
  }
  const I = [], vid = (i, j, k) => { if (k >= 0) return id3[at(i, j, k)]; const q = id3[at(i, j, -1 - k)]; return q < 0 ? -1 : q + n; }, quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const push = (a, b, c, d, fl) => !fl ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); push(a, b, c, d, fl); };
  const m2 = q => q >= n ? q - n : q + n, both = (a, b, c, d, fl, self) => { quad(a, b, c, d, fl); if (!self) quad(m2(a), m2(b), m2(c), m2(d), !fl); };
  for (const [i, j, k] of cells) {
    const s = V[at(i, j, k)] < 0; if (j && k >= 0 && s !== V[at(i + 1, j, k)] < 0) both(vid(i, j - 1, k - 1), vid(i, j, k - 1), vid(i, j, k), vid(i, j - 1, k), s, !k);
    if (i && s !== V[at(i, j + 1, k)] < 0) both(vid(i - 1, j, k - 1), vid(i - 1, j, k), vid(i, j, k), vid(i, j, k - 1), s, !k);
    if (i && j && s !== V[at(i, j, k + 1)] < 0) both(vid(i - 1, j - 1, k), vid(i, j - 1, k), vid(i, j, k), vid(i - 1, j, k), s);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P2, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('aF', new THREE.BufferAttribute(F, 4)); G.setAttribute('aO', new THREE.BufferAttribute(O, 1)); // つながっていない切れ端は捨てる。残るのは必ず1つながりの皮
  const root = new Int32Array(n * 2).map((_, i) => i), find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; }, cnt = new Map(); for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); root[find(I[i + 1])] = a; root[find(I[i + 2])] = a; }
  for (const q of I) { const a = find(q); cnt.set(a, (cnt.get(a) || 0) + 1); } const big = [...cnt].reduce((a, b) => b[1] > a[1] ? b : a)[0]; G.setIndex(I.filter(q => find(q) === big));
  const uv = new Float32Array(n * 4); for (let i = 0; i < n * 2; i++) { uv[i * 2] = (P2[i * 3] + 100) / 200; uv[i * 2 + 1] = .5 - P2[i * 3 + 2] / 90; } G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.userData.f = f; return G;
}
const skins = new Map(), jobs = new Map(), KEY = (id, r, hw, fine) => [id, r, hw, fine ? 1 : 0].join();
const put = (key, g) => { g.userData.keep = 1; skins.set(key, g); if (skins.size > 30) { const [k, o] = skins.entries().next().value; o.dispose(); skins.delete(k); } return g; };
export function bodySkin(id, r, hw, fine) { const key = KEY(id, r, hw, fine); let g = skins.get(key); if (g) { skins.delete(key); skins.set(key, g); return g; } const it = skin(id, r, hw, fine ? 1 : 1.6); let v; do v = it.next(); while (!v.done); return put(key, v.value); }
// 細かい面は重いので、まず粗い面を渡しておき、描画の合間に少しずつ仕上げて差し替える
function later(q, id, r, hw) { const key = KEY(id, r, hw, 1); if (skins.has(key)) return void (q.geometry = bodySkin(id, r, hw, 1)); for (const [k, j] of jobs) if (j.want.every(w => !w.parent)) jobs.delete(k); const j = jobs.get(key) || { it: skin(id, r, hw, 1), want: [] }; j.want.push(q); jobs.set(key, j); }
export function polish(ms = 5) { const t = performance.now(); for (const [key, j] of jobs) { while (performance.now() - t < ms) { const v = j.it.next(); if (v.done) { const g = put(key, v.value); j.want.forEach(q => { q.geometry = g; }); jobs.delete(key); break; } } return; } }

// ---- 塗装。真上から柄を、横からシールを投影する ----
// ゼッケンの場所 [x, 半径] mm
const ROUND = { raigo: [46, 6.6], suzume: [67, 5.2], hitodama: [51, 6.6], tsurugi: [40, 6.6], gokusai: [50, 6.8], kabuto: [36, 6.4], hayate: [49, 7.6], keitora: [30, 9] };
const LINE = '"Reggae One","Hiragino Kaku Gothic StdN","Yu Gothic",sans-serif', texCache = new Map();
const T = (key, w, h, draw) => { if (texCache.has(key)) return texCache.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = 1; texCache.set(key, t); return t; };
export function paintTop(m, name, plain) {
  return T(['t', m.c1, m.c2, m.pat, m.num, m.body, plain ? 1 : 0].join(), 2048, 928, g => {
    g.scale(4, 4); const A = PAINTS[m.c1][0], B2 = PAINTS[m.c2][0], W2 = 512, H = 232, M2 = H / 2, p = plain ? '無地' : PATTERNS[m.pat]; g.fillStyle = A; g.fillRect(0, 0, W2, H); g.fillStyle = B2;
    const thin = (d, w) => { for (const s of [1, -1]) g.fillRect(0, M2 + s * d - w / 2, W2, w); };
    if (p === '一本線') { g.fillRect(0, M2 - 14, W2, 28); thin(18, 2); }
    if (p === '二本線') { for (const s of [1, -1]) g.fillRect(0, M2 + s * 15 - 7, W2, 14); thin(26, 1.6); }
    if (p === '稲妻') for (const s of [1, -1]) { g.beginPath(); [[40, 12], [246, 46], [220, 62], [410, 84], [500, 78], [330, 52], [354, 37], [150, 6]].forEach(([x, y]) => g.lineTo(x, M2 + s * y)); g.fill(); g.strokeStyle = B2; g.lineWidth = 1.4; g.beginPath(); [[40, 20], [236, 53], [212, 68], [410, 91], [500, 84]].forEach(([x, y]) => g.lineTo(x, M2 + s * y)); g.stroke(); }
    if (p === '炎') for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = q => M2 + s * q, o = 8 + i * 29, tip = 190 - (i % 2) * 74; g.beginPath(); g.moveTo(512, y(o - 9)); g.bezierCurveTo(420, y(o - 15), 380, y(o + 8), 330, y(o - 4)); g.bezierCurveTo(290, y(o - 10), 260, y(o + 6), tip, y(o + 7)); g.bezierCurveTo(260, y(o + 15), 290, y(o + 3), 336, y(o + 9)); g.bezierCurveTo(390, y(o + 18), 420, y(o + 6), 512, y(o + 16)); g.fill(); }
    if (p === '市松') for (let x = 0; x < 11; x++) for (let y = 0; y < 5; y++) for (const s of [1, -1]) if ((x + y + (s > 0 ? 0 : 1)) % 2) g.fillRect(x * 23.3, M2 + (s > 0 ? y : -y - 1) * 23.3, 23.3, 23.3);
    if (p === '斜め割り') { g.beginPath(); [[0, 0], [280, 0], [190, H], [0, H]].forEach(q => g.lineTo(...q)); g.fill(); for (const o of [16, 36]) { g.beginPath(); [[280 + o, 0], [290 + o + (o < 20 ? 6 : 0), 0], [200 + o + (o < 20 ? 6 : 0), H], [190 + o, H]].forEach(q => g.lineTo(...q)); g.fill(); } }
    // 筋彫り。溝の影と、角に乗る光
    const cut = pts => { for (const [o, col, w] of [[.7, 'rgba(255,255,255,.4)', .7], [0, 'rgba(8,8,12,.75)', .85]]) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + o, y + o) : g.moveTo(x + o, y + o)); g.stroke(); } };
    for (const s of [1, -1]) { const y = q => M2 + s * q; cut([[352, y(0)], [352, y(26)], [366, y(34)], [428, y(26)], [440, y(0)]]); cut([[150, y(0)], [150, y(32)], [128, y(42)], [70, y(36)], [60, y(0)]]); cut([[206, y(52)], [206, y(116)]]); cut([[316, y(50)], [312, y(116)]]); cut([[352, y(26)], [316, y(50)], [206, y(52)], [150, y(32)]]); cut([[176, y(60)], [176, y(100)], [100, y(100)]]); cut([[336, y(60)], [336, y(98)], [420, y(98)]]);
      for (const [x, q] of [[358, 24], [430, 20], [142, 28], [76, 30], [212, 58], [308, 56], [342, 64], [342, 94], [170, 64], [170, 94]]) { g.fillStyle = 'rgba(8,8,12,.6)'; g.beginPath(); g.arc(x, y(q), 1.3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x + .3, y(q) + .3, .5, 0, 7); g.fill(); }
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(8,8,12,.72)'; g.fillRect(100 + i * 6, y(18) - 5, 2.6, 10); } }
    if (plain) return;
    const [nx, nr] = ROUND[Object.keys(SHAPES)[m.body]] || [53, 7.8]; g.save(); g.translate((nx + 100) * 2.56, M2); g.rotate(-Math.PI / 2); g.scale(nr / 7.8, nr / 7.8); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = '700 26px "BIZ UDPGothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.num, 0, 1.5); g.restore();
    g.save(); g.translate(({ kujira: -76, keitora: -67 }[Object.keys(SHAPES)[m.body]] ?? -59) * 2.56 + 256, M2); g.rotate(Math.PI / 2); g.font = `22px ${LINE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.strokeText(name, 0, 0); g.fillStyle = '#fff'; g.fillText(name, 0, 0); g.restore();
  });
}
// 横のシール。x -100〜100mm, y 8〜68mm
const sideTex = (m, name) => T(['s', m.num, m.body, m.c3].join(), 1600, 480, g => {
  g.clearRect(0, 0, 1600, 480); const X = x => (x + 100) * 8, Y = y => (68 - y) * 8; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tag = (t, x, y, w, h, bg, fg, sk = -.18) => { g.save(); g.translate(X(x), Y(y)); g.transform(1, 0, sk, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(-w * 4 - 4, -h * 4 - 4, w * 8 + 8, h * 8 + 8); g.fillStyle = bg; g.fillRect(-w * 4, -h * 4, w * 8, h * 8); g.fillStyle = fg; g.font = `${h * 6}px ${LINE}`; g.fillText(t, 0, h * .3, w * 7.4); g.restore(); };
  const low = { hayate: 1, gokusai: 1, tsurugi: 1 }[Object.keys(SHAPES)[m.body]]; tag('ツルヤ模型', -2, low ? 16.5 : 17.5, 19, 4.4, '#d7261e', '#fff'); tag('雷電池', 63, 18, 11, 3.6, '#17181c', '#f6c915', 0); tag('鉄輪ギヤ', -64, 19, 13, 3.6, '#f6c915', '#17181c', 0); tag(name, -40, 36, 15, 0, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 0);
});
export function flushPaint() { for (const t of texCache.values()) t.dispose(); texCache.clear(); }

// 仕上げ: 0 つや / 1 メタリック / 2 メッキ / 3 クリヤー
export function paintShell(m, name, plain = false) {
  const fin = plain ? 0 : m.fin | 0, mt = new THREE.MeshPhysicalMaterial({ map: paintTop(m, name, plain), color: '#fff', roughness: [.3, .34, .07, .12][fin], metalness: [0, .55, 1, 0][fin], clearcoat: fin === 2 ? .3 : plain ? .55 : 1, clearcoatRoughness: plain ? .16 : .035, envMapIntensity: fin === 2 ? 2 : 1.15, side: fin === 3 ? THREE.DoubleSide : THREE.FrontSide, ...(fin === 3 ? { transparent: true, opacity: .5 } : {}) });
  const U = { uAcc: { value: new THREE.Color(plain ? PAINTS[m.c1][0] : PAINTS[m.c3][0]) }, uSide: { value: sideTex(m, name) }, uFin: { value: fin }, uPl: { value: plain ? 1 : 0 } };
  mt.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const v = 'attribute vec4 aF; attribute float aO; varying vec4 vF; varying float vO; varying vec3 vOP, vON;\n', f = 'varying vec4 vF; varying float vO; varying vec3 vOP, vON; uniform vec3 uAcc; uniform sampler2D uSide; uniform float uFin, uPl; float gW, gD; float cov(float d) { float w = max(fwidth(d), .02); return clamp(.5 - d / w, 0., 1.); } float hs(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n';
    s.vertexShader = v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF; vO = aO; vOP = position; vON = normal;');
    s.fragmentShader = f + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 bN = normalize(vON); gW = cov(vF.x) * (1. - uPl); gD = cov(vF.z) * (1. - gW); float gA = cov(vF.y + .3) * (1. - gW);
      if (uPl < .5) { vec4 sd = texture2D(uSide, vec2(bN.z > 0. ? (vOP.x + 100.) / 200. : (100. - vOP.x) / 200., (vOP.y - 8.) / 60.)); diffuseColor.rgb = mix(diffuseColor.rgb, sd.rgb / max(sd.a, .01), sd.a * smoothstep(.72, .8, abs(bN.z)) * (1. - gW)); }
      diffuseColor.rgb = mix(diffuseColor.rgb, uAcc, gA);
      float gL = cov(vF.w) * (1. - uPl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .013, .016), gD); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .93, .82), gL);
      float rim = (cov(abs(vF.x) - .28) + cov(abs(vF.w) - .3)) * step(.5, 1. - uPl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.01), clamp(rim, 0., 1.) * .85);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006, .008, .012), gW); if (uFin > 2.5) diffuseColor.a = mix(diffuseColor.a, .92, max(max(gW * .7, gA), gL));
      diffuseColor.rgb *= mix(.16, 1., vO);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .72, gD); roughnessFactor = mix(roughnessFactor, .06, gW);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= (1. - gD) * (1. - gW);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uFin > .5 && uFin < 1.5) { vec3 cl = floor(vOP * 3.2); float fd = clamp(1.2 - fwidth(vOP.x + vOP.y) * 3., 0., 1.); normal = normalize(normal + (vec3(hs(cl), hs(cl + 7.), hs(cl + 13.)) - .5) * .5 * fd * (1. - gW)); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= vO * (1. - gD * .85); material.specularF90 *= vO;');
  };
  mt.customProgramCacheKey = () => 'shell'; return mt;
}
// 1枚もののボディ。shell(車の設定, タイヤ半径, 軸間の半分, fine: true=あとで仕上げる 'now'=すぐ細かく false=粗いまま, 無塗装か)
export function shell(m, id, name, r = 13, hw = 40, fine = true, plain = false) { const q = new THREE.Mesh(bodySkin(id, r, hw, fine === 'now'), paintShell(m, name, plain)); q.castShadow = q.receiveShadow = true; if (fine === true) later(q, id, r, hw); return q; }
