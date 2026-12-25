import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES, DEFAULT, assemble, sanitize } from '../js/data/parts.js';
import { LIFE, addCell, drainCell, cellHas, cellLeft, aged, firstCells } from '../js/data/cells.js';
import { CAPS, COLL, SURE, draw } from '../js/data/prize.js';
import { has } from '../js/data/shop.js';
import { drop, TILT } from '../js/sim/drop.js';
import { meter } from '../js/sim/meter.js';
import { buildTrack } from '../js/sim/track.js';
import { solo } from '../js/sim/race.js';
import { COURSES } from '../js/data/courses.js';
const car = o => assemble(sanitize({ ...DEFAULT, ...o }));
test('電池: マンガンは減らない。ほかは減って次の組へ替わり、尽きたら手元からなくなる', () => {
  const st = { got: {} }; assert.equal(LIFE.length, TABLES.bat.length); assert.equal(LIFE[0], Infinity); assert.ok(has(st.got, 'bat', 0)); assert.ok(cellHas(st, 0)); assert.equal(drainCell(st, 0, 500), null);
  addCell(st, 1, 2); assert.ok(has(st.got, 'bat', 1)); let q = drainCell(st, 1, LIFE[1] / 2); assert.ok(Math.abs(q.left - .5) < 1e-9 && !q.changed); q = drainCell(st, 1, LIFE[1]); assert.ok(q.changed && !q.gone && q.left === 1 && q.n === 1); q = drainCell(st, 1, LIFE[1]); assert.ok(q.gone); assert.ok(!has(st.got, 'bat', 1)); assert.equal(cellLeft(st, 1), 0); assert.equal(drainCell(st, 1, 5), null);
  addCell(st, 2); q = drainCell(st, 2, LIFE[2] * .4, .5); assert.ok(Math.abs(q.left - .8) < 1e-9); });
test('電池: 古い保存データで開けてあった物は、組の数へ移る', () => { const st = { got: { 'bat:4': 1, 'bat:13': 1 }, cars: [{ bat: 6 }, null] }; firstCells(st); assert.equal(st.cells[4].n, 2); assert.equal(st.cells[13].n, 1); assert.equal(st.cells[6].n, 2); firstCells(st); assert.equal(st.cells[4].n, 2); const n = { got: {}, cars: [{ bat: 0 }] }; firstCells(n); assert.equal(n.cells[1].n, 2); });
test('電池: 弱るほど遅い。新品はそのまま。いちばん強い電池はカプセルからだけ出る', () => {
  const s = car({ bat: 1 }), t = buildTrack(COURSES[0].code, 3); assert.equal(aged(s, 1), s); const T = [1, .5, .05].map(l => solo(t, aged(s, l), 2).t); assert.ok(T[0] < T[1] && T[1] < T[2], T); assert.ok(T[2] < T[0] * 1.25, T);
  const top = TABLES.bat.map((b, i) => [solo(t, car({ bat: i }), 2).t, i]).sort((a, b) => a[0] - b[0])[0][1]; assert.ok(TABLES.bat[top].rare, String(top)); });
test('カプセル: 集め終わったあとも、何度でも出る物が出続け、集める数には入らない', () => { const got = Object.fromEntries(COLL.map(c => [c.key, 1])); let sd = 5; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) assert.equal(!!draw(got, i % SURE, R).again, true); assert.ok(CAPS.length > COLL.length); assert.ok(COLL.length > 100); let n = 0; for (let i = 0; i < 4000; i++) if (draw({}, 0, R).again) n++; assert.ok(n > 1200 && n < 2800, String(n)); });
test('落下試験: 答えはいつも同じ。重りを付けると跳ね返りが下がる', () => {
  const a = drop(car(), 60, 0), b = drop(car(), 60, 0); assert.deepEqual(a, b); assert.ok(a.top > 8 && a.top < 45, String(a.top)); assert.ok(Math.abs(a.first - Math.sqrt(2 * 9.81 * .06)) < .05); for (const d of [2, 3, 15]) assert.ok(drop(car({ damp: d }), 60, 0).top < a.top * .85, String(d));
  for (let k = 0; k < TILT.length; k++) for (const o of [{}, { damp: 18 }, { flap: 1 }, { body: 30, tire: 7 }]) { const d = drop(car(o), 100, k); assert.ok(isFinite(d.top) && d.F.every(f => f.every(isFinite)) && d.settle < 1.5, `${k} ${d.settle}`); const f = d.F.at(-1); assert.ok(f[8] < 2, `${k} ${f[8]}`); } });
test('速度計: 強いモーターと電池ほど速い数字が出る', () => { const a = meter(car({ motor: 0 })), b = meter(car({ motor: 5 })); assert.ok(b.top > a.top + 3); assert.ok(a.t95 > 0 && a.t95 < 4); const s = car(); assert.ok(meter(s).top > s.vmax * 3.6 * .9); });
