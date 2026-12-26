import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, LSEED, lessonCourse, lessonCars, lessonEntries } from '../js/data/lessons.js';
import { Race, SETTLE } from '../js/sim/race.js';
import { buildTrack } from '../js/sim/track.js';
test('基本の勉強: 見せる走りは、書いてある説明のとおりの結果になる', () => {
  for (const l of LESSONS) { if (l.drill) continue; const c = lessonCourse(l), r = new Race(buildTrack(c.code, 3), lessonEntries(l), c.laps, LSEED); for (let i = 0; i < SETTLE; i++) r.step(); r.start([0, 0]); while (!r.over) r.step(); const w = r.cars[l.win], x = r.cars[1 - l.win]; assert.ok(w.finished, l.id + ' 勝つほうが走りきらない'); assert.ok(!x.finished || x.finished > w.finished + .4, `${l.id} ${x.finished} ${w.finished}`); if (/^(thrust|brake|damp)$/.test(l.id)) assert.ok(x.dead && x.why !== 'stop', l.id + ' は飛び出すはず'); }
});
test('基本の勉強: 比べる2台は、書いてあるパーツだけが違う', () => { for (const l of LESSONS) { if (l.drill) continue; const [a, b] = lessonCars(l), d = Object.keys(a).filter(k => a[k] !== b[k] && !['c1', 'num'].includes(k)), ok = new Set([...Object.keys(l.a), ...Object.keys(l.b)]); for (const k of d) assert.ok(ok.has(k), l.id + ' ' + k); } });
