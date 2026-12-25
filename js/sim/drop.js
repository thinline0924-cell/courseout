// 落として、跳ね返りを見る。レースと同じ計算で、水平な床に落とす。重りの上下も、同じ式で動く
import { Car, DT } from './car.js';
import { buildTrack } from './track.js';
import { sin, cos } from './num.js';
export const TILT = [['水平', 0, 0], ['前から', -9, 0], ['後ろから', 9, 0], ['横から', 0, 11]], HIGH = [30, 60, 100];
let flat = null;
// 台はコースの床より硬いので、タイヤの跳ね返りは強めに出る。手を離した勢いで、重りは支柱の少し上から落ちる
const HARD = .25, LAG = .007;
// spec: 車、mm: 床から車輪までの高さ、k: 落とし方。コマは 1/125 秒ごと
export function drop(spec, mm = 60, k = 0, max = 2.4) {
  flat ??= buildTrack('SSLLSSLL', 1); const c = new Car({ ...spec, zt: spec.zt * HARD }, flat, 0, 1), [, p, r] = TILT[k], rad = Math.PI / 360, a = p * rad, b = r * rad; c.held = false; c.power = false; for (const d of c.damp) d.z = Math.min(d.st, LAG);
  // 向きは、進む向きをまっすぐにそろえてから傾ける
  const q0 = [0, c.q[1], 0, c.q[3]], qz = [0, 0, sin(a), cos(a)], qx = [sin(b), 0, 0, cos(b)], mul = (A, B) => [A[3] * B[0] + A[0] * B[3] + A[1] * B[2] - A[2] * B[1], A[3] * B[1] - A[0] * B[2] + A[1] * B[3] + A[2] * B[0], A[3] * B[2] + A[0] * B[1] - A[1] * B[0] + A[2] * B[3], A[3] * B[3] - A[0] * B[0] - A[1] * B[1] - A[2] * B[2]];
  c.q = mul(q0, mul(qz, qx)); c.rot(); const x0 = c.x[0], z0 = c.x[2], fl = c.x[1] - spec.cg[1] * 1e-3, low = () => Math.min(...spec.wheels.map(w => c.x[1] + c.R[3] * w[0] + c.R[4] * w[1] + c.R[5] * w[2] - spec.r)) - fl;
  c.x[1] += mm * 1e-3 - low(); const y0 = c.x[1], F = [], every = Math.round(.008 / DT); let hit = 0, top = 0, last = 0, n = 0, air = false, peak = 0, first = 0, deep = 1;
  for (let i = 0; i * DT < max; i++) {
    const v = c.v[1]; c.step(); const h = low(), t = i * DT; if (c.load > 0) { if (!hit) { hit = t; first = -v; } peak = Math.max(peak, c.load); if (air) { n++; air = false; } } else if (hit && h > 3e-4) air = true;
    if (hit) { const g = c.x[1] - fl - spec.cg[1] * 1e-3; if (g < deep) { deep = g; top = 0; } else if (g > top * 1e-3 && t < hit + .5) top = g * 1e3; if (h > 2.5e-4 || Math.abs(c.v[1]) > .02) last = t; }
    if (i % every === 0) F.push([t, c.x[0] - x0, c.x[1] - fl, c.x[2] - z0, ...mul([0, -q0[1], 0, q0[3]], c.q), Math.max(0, h * 1e3), ...c.damp.map(d => d.z)]);
  }
  return { F, hit, top, settle: Math.max(0, last - hit), n, first, peak, ratio: top / mm, y0 };
}
