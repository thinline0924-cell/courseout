import test from 'node:test';
import assert from 'node:assert/strict';
import { Party, VER } from '../js/net/party.js';
import { COURSES } from '../js/data/courses.js';
import { RIVALS } from '../js/data/rivals.js';
import { DEFAULT, encode, decode, assemble, sanitize, TABLES } from '../js/data/parts.js';
import { buildTrack, inspect } from '../js/sim/track.js';
import { Race } from '../js/sim/race.js';
import * as N from '../js/sim/num.js';

// 通信のかわり。loss の割合だけ知らせが届かない
const world = (loss = 0) => { const all = new Map(), ls = []; return { all, join(id) { const L = { me: id, on: {}, set: p => { const s = { ...(all.get(id) || {}), ...p }; for (const k in s) if (s[k] === null) delete s[k]; all.set(id, JSON.parse(JSON.stringify(s))); for (const q of [...ls]) if (Math.random() >= loss) q.on.change?.(); }, peers: () => [...all].map(([id, st]) => ({ id, st })), leave: () => { all.delete(id); ls.splice(ls.indexOf(L), 1); for (const q of [...ls]) q.on.change?.(); } }; all.set(id, {}); ls.push(L); return L; } }; };
const seat = (w, id, host, c = encode(DEFAULT)) => { const log = [], p = new Party(w.join(id), 'abcde', host, { n: id, c }, { grid: g => log.push(['grid', g]), go: h => log.push(['go', h]), run: r => log.push(['run', r]), end: r => log.push(['end', r]) }, () => w.t || 1); clearInterval(p.timer); return { p, log, last: k => log.filter(q => q[0] === k).at(-1)?.[1] }; };
const go = (w, L) => { for (let i = 0; i < 4; i++) for (const q of L) q.p.look(); };

test('5人で並び、反応がそろうと全員に同じ条件が届く。6人目は入れない', () => {
  const w = world(), A = seat(w, 'oya', true), L = [A, ...['b', 'c', 'd', 'e'].map(i => seat(w, i, false))], F = seat(w, 'f', false); go(w, [...L, F]);
  assert.equal(F.p.view().full, true); assert.equal(L[4].p.view().list.length, 5); A.p.rule({ c: COURSES[0], cpu: false }); for (const q of L.slice(1)) q.p.ready(true); assert.ok(A.p.start(() => [])); go(w, L);
  for (const q of L) { assert.equal(q.last('grid').grid.length, 5); q.p.loaded(); } assert.equal(F.last('grid'), undefined); go(w, L); L.forEach((q, i) => { assert.ok(q.last('go') > 2); q.p.react(.1 + i / 10); }); go(w, L);
  for (const q of L) assert.deepEqual(q.last('run'), A.last('run')); assert.equal(new Set(A.last('run')).size, 5);
  for (const q of L) q.p.done([0, 1, 2, 3, 4], [1, 2, 3, 4, 5]); assert.equal(L[2].p.same(), true); assert.equal(A.p.view().list[0].pt, 5); A.p.back(); go(w, L); assert.equal(L[1].p.view().me.ok, false);
});
test('途中で抜けた人・黙ったままの人がいても、レースは始まる', () => {
  const w = world(), A = seat(w, 'oya', true), B = seat(w, 'b', false), C = seat(w, 'c', false); w.t = 1000; A.p.rule({ c: COURSES[0], cpu: false }); B.p.ready(true); C.p.ready(true); go(w, [A, B, C]); assert.ok(A.p.start(() => [])); go(w, [A, B, C]); A.p.loaded(); B.p.loaded(); B.p.close(); go(w, [A, C]); assert.equal(A.last('go'), undefined);
  w.t = 40000; go(w, [A, C]); A.p.react(.2); w.t = 60000; go(w, [A, C]); assert.equal(A.last('run').length, 3); assert.ok(C.last('run'));
});
test('親が抜けると、残った人に知らせる', () => { const w = world(), A = seat(w, 'oya', true), B = seat(w, 'b', false); w.t = 1; go(w, [A, B]); A.p.close(); w.t = 5000; B.p.look(); w.t = 12000; B.p.look(); assert.equal(B.last('end'), 'host'); });
test('こわれた状態やいたずらを受け取っても落ちない', () => {
  const w = world(), A = seat(w, 'oya', true), B = seat(w, 'b', false); for (const bad of [{ v: VER, n: { a: 1 }, c: 5, t: 'x' }, { v: VER, n: '\u202e<b>', c: 'zzz', ok: 1, rt: 'x', up: {} }, { v: VER, h: null }]) { w.all.set('x', bad); go(w, [A, B]); A.p.view(); B.p.view(); }
  const h = w.all.get('oya').h; for (const bad of [{ ...h, c: { code: 'S' + 's'.repeat(400) } }, { ...h, who: 7, pt: [] }, { ...h, ph: 'grid', no: 9, grid: [{ i: 'b', c: 'x' }], course: null }, { ...h, ph: 'run', no: 10, rt: 3, grid: [{ i: 'b', c: encode(DEFAULT), l: 99 }] }]) { w.all.get('oya').h = bad; B.p.look(); B.p.view(); } assert.equal(B.last('grid'), undefined);
});
test('オープンクラスのモーターを禁じると、その車は並べない', () => {
  const k = TABLES.motor.findIndex(m => m.ban), bad = sanitize({ ...DEFAULT, motor: k }), w = world(), A = seat(w, 'oya', true), B = seat(w, 'b', false, encode(bad)); assert.equal(bad.motor, k); go(w, [A, B]); B.p.ready(true); A.p.rule({ c: COURSES[0], reg: 'std', cpu: false }); assert.equal(A.p.view().ready, 1); assert.equal(A.p.start(() => []), false); A.p.rule({ reg: 'open' }); assert.equal(A.p.start(() => []), true);
});
test('届いたレギュレーションは決まった値だけに直す。レギュレーションに合わない車は並べない', () => {
  const w = world(), A = seat(w, 'oya', true), B = seat(w, 'b', false, encode({ ...DEFAULT, motor: 5 })); go(w, [A, B]); B.p.ready(true); A.p.rule({ c: COURSES[0], cpu: false, reg: { id: 'own', yen: 3500, mot: 1, rol: 7, x: 1, name: '<b>' } }); go(w, [A, B]);
  const v = B.p.view(); assert.deepEqual([v.reg.yen, v.reg.mot, v.reg.rol, v.reg.x, v.reg.name], [3500, 1, 0, undefined, 'カスタムレギュレーション']); assert.equal(v.me.bad[0][0], 'motor'); assert.equal(A.p.start(() => []), false); B.p.car(encode({ ...DEFAULT, motor: 1 })); B.p.ready(true); assert.equal(A.p.start(() => []), true);
  let ask; A.p.rule({ ph: 'lobby', cpu: true, reg: 'm0' }); B.p.ready(true); A.p.start((n, r) => { ask = [n, r.id]; return []; }); assert.deepEqual(ask, [4, 'm0']);
});
test('5レーンでも、全コースがぶつからずにつながり、5周で全員が全レーンを走る', () => { for (const c of COURSES) { assert.ok(inspect(c.code, 5).ok, c.name); const t = buildTrack(c.code, 5); assert.ok(t.lcs % 5, c.name); let a = 0; const seen = new Set(); for (let i = 0; i < 5; i++) { seen.add(a); a = t.slots[a]; } assert.equal(seen.size, 5); } });
test('作り直した計算が、もとの計算と合う', () => { for (let i = 0; i < 4000; i++) { const x = (i - 2000) / 90, y = Math.sin(i) * 9; for (const [a, b] of [[N.sin(x), Math.sin(x)], [N.cos(x), Math.cos(x)], [N.exp(x / 4), Math.exp(x / 4)], [N.atan2(y, x), Math.atan2(y, x)]]) assert.ok(Math.abs(a - b) <= 1e-14 * Math.max(1, Math.abs(b)), `${x} ${a} ${b}`); } });
test('同じ条件なら、進める刻みがちがっても同じ結果になる', () => {
  const t = buildTrack(COURSES[0].code, 5), run = k => { const r = new Race(t, [0, 1, 2, 3, 4].map(l => ({ spec: assemble(decode(RIVALS[l][0][1])), lane: l })), 2, 77); for (let i = 0; i < 400; i++) r.step(); r.start([.2, .3, .1, .25, .4]); let n = 0; while (!r.over) r.advance(k[n++ % k.length]); return r.cars.map(c => [c.finished, c.outAt]).join('|'); };
  assert.equal(run([1 / 60]), run([.011, .031, .017]));
});
test('レースの計算に、端末によって答えの変わる関数を使わない', async () => { const { readFile } = await import('node:fs/promises'); for (const f of ['sim/car.js', 'sim/track.js', 'sim/race.js', 'data/parts.js']) { const s = (await readFile(new URL('../js/' + f, import.meta.url), 'utf8')).replace(/\/\/.*$/gm, ''); assert.doesNotMatch(s, /Math\.(sin|cos|tan|atan2?|asin|acos|exp|log|pow|hypot|cbrt)\(|\*\*/, f); } });
