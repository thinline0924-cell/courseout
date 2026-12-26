import { Car, DT } from './car.js';
import { Pacer } from './pacer.js';
export class Race {
  // entries: [{spec, lane}] , laps: 周回数
  constructor(track, entries, laps, seed = 1, env, max = 180) {
    this.track = track; this.laps = laps; this.t = 0; this.go = false; this.acc = 0;
    this.max = max; this.cars = entries.map((e, i) => e.pace ? new Pacer(e.pace, track, e.lane, e.k) : new Car(e.spec, track, e.lane, seed + i * 31, env));
    this.goal = laps * track.n + this.cars[0].sp;
    this.order = [];
  }
  start(delays = []) { this.go = true; this.t = 0; this.cars.forEach((c, i) => { c.power = true; c.release = delays[i] || 0; }); }
  step() {
    if (this.go) this.t += DT;
    this.cars.forEach((c, i) => {
      if (this.go && c.held && this.t >= c.release) { c.held = false; c.time = 0; c.logT = 0; c.lapT0 = -this.t; c.t0 = this.t; }
      if (c.finished && this.t > c.finished + 2.5) { c.power = false; }
      if (c.parked) return;
      c.step();
      if (this.go && !c.finished && !c.dead && c.dist >= this.goal) { c.finished = this.t; this.order.push(i); }
      if ((c.dead && c.time > (c.outT || 0) + 4) || (c.finished && !c.power && c.speed < 0.05)) c.parked = true;
    });
  }
  advance(dt) { this.acc += dt; let n = 0; while (this.acc >= DT && n++ < 400) { this.step(); this.acc -= DT; } if (n >= 400) this.acc = 0; }
  get over() { return this.go && (this.cars.every(c => c.finished || c.dead) || this.t > this.max); }
  // 完走は時間順、リタイアは進んだ距離順
  ranking() {
    return this.cars.map((c, i) => i).sort((a, b) => {
      const A = this.cars[a], B = this.cars[b];
      if (A.finished && B.finished) return A.finished - B.finished;
      if (A.finished || B.finished) return A.finished ? -1 : 1;
      return B.dist - A.dist;
    });
  }
}
export function solo(track, spec, laps, lane = 1, seed = 1, max = 90, env) {
  const r = new Race(track, [{ spec, lane }], laps, seed, env), c = r.cars[0];
  for (let i = 0; i < 300; i++) r.step();
  r.start();
  while (!c.finished && !c.dead && r.t < max) r.step();
  return { t: c.finished || Infinity, dist: c.dist, frac: Math.min(1, (c.dist - c.sp) / (laps * track.n)), car: c };
}
// 記録会と今日の挑戦の走り。始める前の刻みの数まで決めてあるので、同じ車なら、どの端末でもいつでも同じ記録になる
export const SETTLE = 400;
export function trial(track, entries, laps, seed, env, max = 180) { const r = new Race(track, entries, laps, seed, env, max); for (let i = 0; i < SETTLE; i++) r.step(); r.start(entries.map(e => e.wait || 0)); const c = r.cars[0]; while (!c.finished && !c.dead && r.t <= max) r.step(); return r; }
