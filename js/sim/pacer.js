// ミニ四駆ではない相手。力学は解かず、決まった走り方でレーンの上を進む。車と同じ名前の値を持つので、画面と音はそのまま使える
import { DT } from './car.js';
import { exp, sin } from './num.js';
export const PACERS = {
  train: { name: '模型電車', note: '遅いが、一度も速さを変えない', lift: 0, a: .8, v: () => 3.5 },
  drone: { name: '小型ドローン', note: '壁も坂も関係なく、浮いて飛ぶ', lift: .13, a: 1.6, v: (c, turn) => turn ? 4.1 : 5.4 },
  beetle: { name: 'ぜんまいカブト', note: '出だしは速い。ぜんまいがほどけるまで', lift: 0, a: 9, v: c => 1.9 + 5.2 * exp(-c.go * .035) },
  truck: { name: '大きなラジコン', note: '直線は速い。コーナーは苦手', lift: 0, a: 3.2, v: (c, turn) => turn ? 2.5 : 8.2 },
  cat: { name: '店のねこ', note: 'とても速い。気が向けば', lift: 0, a: 11, v: c => c.go % 34 > 31 && c.nap < 2.6 ? 0 : 6.6 },
};
export class Pacer {
  constructor(kind, track, lane, k = 1) {
    const n = track.n, i0 = Math.min(34, n - 1); Object.assign(this, { kind, pace: PACERS[kind], k, tr: track, lane, spec: { vmax: 6, r: .013, gear: 3.5, J: 1, pace: kind }, x: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0], q: [0, 0, 0, 1], R: new Float64Array(9), pts: [], damp: [], events: [], log: [], lapTimes: [], lapT0: 0, om: 0, amp: 0, used: 0, volt: 0, power: false, held: true, out: false, dead: false, finished: 0, lap: 0, maxV: 0, airT: 0, air: false, hit: 0, scrape: 0, rub: 0, speed: 0, time: 0, logT: 0, still: 0, nap: 0, go: 0, sp: i0, startA: lane * n + i0, ci: lane * n + i0, laneNow: lane, dist: i0, f: 0, h: 0, lat: 0, load: 0, slip: 0 }); this.place();
  }
  place() {
    const { P, T, L, U, next } = this.tr, a = this.ci, b = next[a], f = this.f, e = 1 - f, R = this.R, lift = this.pace.lift ? this.pace.lift + sin(this.time * 5) * .006 : 0, m = (A, k) => A[a * 3 + k] * e + A[b * 3 + k] * f;
    for (let k = 0; k < 3; k++) { const t = m(T, k), u = m(U, k), p = m(P, k) + u * lift; this.x[k] = p; this.v[k] = t * this.speed; R[k * 3] = t; R[k * 3 + 1] = u; R[k * 3 + 2] = -m(L, k); }
    const w = Math.sqrt(Math.max(1e-6, 1 + R[0] + R[4] + R[8])) / 2; this.q[3] = w; this.q[0] = (R[7] - R[5]) / (4 * w); this.q[1] = (R[2] - R[6]) / (4 * w); this.q[2] = (R[3] - R[1]) / (4 * w); if (w < .05) { this.q[0] = 0; this.q[1] = 1; this.q[2] = 0; } this.h = lift;
  }
  step() {
    const tr = this.tr; this.time += DT; if (!this.power || this.held) return; const p = tr.pieces[tr.pid[this.ci]], want = this.pace.v(this, 'LRlr'.includes(p.k)) * this.k, d = want - this.speed, A = this.pace.a * DT; if (want === 0) { this.nap += DT; } else if (this.go % 34 < 30) this.nap = 0;
    this.speed += d > A ? A : d < -A * 3 ? -A * 3 : d; const s = this.speed * DT; this.go += s; this.f += s * 100; this.om = this.speed / .013;
    while (this.f >= 1) { const b = tr.next[this.ci], n = tr.n; this.f--; if (b % n < this.ci % n) { this.lap++; } this.ci = b; this.laneNow = b / n | 0; this.dist = this.lap * n + b % n; if (this.lap > this.lapTimes.length && b % n >= this.sp) { this.lapTimes.push(this.time - this.lapT0); this.lapT0 = this.time; } }
    if (!this.finished && this.speed > this.maxV) this.maxV = this.speed; if (this.time >= this.logT) { this.logT += .02; this.log.push([this.time, this.dist, this.speed, 0, 0]); } this.place();
  }
}
