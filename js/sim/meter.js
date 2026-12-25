// 速度計。車輪を台のローラーに押し付けて、その場で全開にする。風の抵抗はないので、コースより速い数字が出る
import { exp } from './num.js';
export function meter(S, sec = 7) {
  const DT = .0005, G = 9.81, N = S.mass * G + 2.2, L = []; let om = 0, used = 0, amp = 0, half = 0, top = 0;
  for (let i = 0; i * DT < sec; i++) {
    const V = S.V0 + S.Vp * exp(-used / 25) - S.Vd * used / 1400, Rt = S.Rm + S.Ri; amp = Math.max(0, (V - S.Ke * om * S.gear) / Rt); used += amp * DT;
    const t0 = S.Kt * V / Rt * S.gear * S.eta, cm = S.Kt * S.Ke * S.gear * S.gear * S.eta / Rt, loss = S.tl * S.gear * om / (Math.abs(om) + 8) + (S.crr + .008) * N * S.r * om / (Math.abs(om) + 4), J = S.J + 4e-6;
    om = (J * om + DT * (t0 - loss)) / (J + DT * cm); const v = om * S.r * 3.6; if (v > top) top = v; if (i % 40 === 0) L.push([i * DT, v, om * 60 / (2 * Math.PI), amp]);
  }
  const at = L.find(l => l[1] >= top * .95); half = at ? at[0] : 0; return { L, top, t95: half, rpm: Math.max(...L.map(l => l[2])), amp: L.at(-1)[3], peak: Math.max(...L.map(l => l[3])), used };
}
