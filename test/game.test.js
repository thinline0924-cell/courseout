import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, inspect, autoClose } from '../js/sim/track.js';
import { Car, DT } from '../js/sim/car.js';
import { solo } from '../js/sim/race.js';
import { assemble, encode, decode, sanitize, DEFAULT, TABLES } from '../js/data/parts.js';
import { COURSES } from '../js/data/courses.js';
import { RIVALS } from '../js/data/rivals.js';

test('全コースが一周つながり、ぶつからず、レーンが公平', () => {
  for (const c of COURSES) { assert.ok(inspect(c.code).ok, c.name); assert.ok(buildTrack(c.code).lcs % 3, c.name + ' レーンチェンジ'); assert.equal(c.laps % 3, 0); }
});
test('自動でつなぐ', () => { const t = autoClose('SsUsLsLC'); assert.ok(t); assert.ok(inspect('SsUsLsLC' + t).ok); });
test('セッティングコードは往復で同じ、書き間違いは弾く', () => {
  const m = sanitize({ ...DEFAULT, body: 9, motor: 7, fr: 7, rw: 98, num: 99, c3: 11, gap: 6, dpos: 2 });
  const r = decode(encode(m)); for (const k in m) if (k !== 'name') assert.equal(r[k], m[k], k);
  const s = encode(m); let miss = 0; for (let i = 0; i < 16; i++) { const a = [...s.replace(/-/g, '')]; a[i] = a[i] === '2' ? '3' : '2'; if (a.join('') !== s.replace(/-/g, '') && decode(a.join(''))) miss++; } assert.equal(miss, 0); assert.equal(decode('abc'), null);
});
test('宙に浮いた車は重力どおりに落ちる', () => {
  const c = new Car(assemble(DEFAULT), buildTrack(COURSES[0].code), 1); c.held = false; c.x[1] += 0.3; const y = c.x[1]; const n = 200; for (let i = 0; i < n; i++) c.step();
  const t = n * DT; assert.ok(Math.abs(y - c.x[1] - 9.81 * t * t / 2) < 0.001);
});
test('置いた車は自重で静止する', () => { const s = assemble(DEFAULT), c = new Car(s, buildTrack(COURSES[0].code), 1); for (let i = 0; i < 3000; i++) c.step(); assert.ok(Math.abs(c.load - s.mass * 9.81) < 0.05, String(c.load)); assert.ok(c.speed < 0.01); });
test('長い直線では計算上の最高速に近い(満充電直後の電圧ぶんだけ上回る)', () => {
  const s = assemble(sanitize({ ...DEFAULT, motor: 1, bat: 2 })), r = solo(buildTrack('S' + 's'.repeat(68)), s, 1, 1, 1, 7), v = r.car.maxV; assert.ok(v > s.vmax * .85 && v < s.vmax * 1.07, `${v} / ${s.vmax}`);
});
test('ブレーキは坂のあるコースでだけ効く', () => {
  const run = (code, rb) => { const c = solo(buildTrack(code), assemble(sanitize({ ...DEFAULT, motor: 1, bat: 2, rb, gap: 1 })), 3).t; return c; };
  assert.ok(Math.abs(run('SsLLssLL', 3) - run('SsLLssLL', 0)) < 0.12); assert.ok(run(COURSES.find(c => c.id === 'c4').code, 3) > run(COURSES.find(c => c.id === 'c4').code, 0) + 0.1);
});
test('ライバルは全員、自分のコースを完走できる', () => {
  COURSES.forEach((c, i) => { for (const [who, code] of RIVALS[i]) { const s = assemble(decode(code)), t = buildTrack(c.code); assert.ok([[0, 5], [1, 9], [2, 14]].filter(([l, sd]) => solo(t, s, c.laps, l, sd, 60).t < 1e6).length >= 2, c.name + who); } });
});
