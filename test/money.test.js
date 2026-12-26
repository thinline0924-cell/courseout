import test from 'node:test';
import assert from 'node:assert/strict';
import { CAPS, COLL, draw } from '../js/data/prize.js';
import { assemble, DEFAULT, sanitize } from '../js/data/parts.js';
import { GP, GPT, CARE, ROOMS, gain, gpAdd, gpRank, gpOpen, deals, freeSlot, roomOf, tended, spendCare, addCare } from '../js/data/money.js';
import { COURSES } from '../js/data/courses.js';
import { BONUS, bonusDay, bonusTake } from '../js/data/bonus.js';
import { dayKey } from '../js/data/daily.js';
import { openCloud } from '../js/net/cloud.js';
import { toCode, fromCode } from '../js/store.js';

const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, fresh = () => ({ yen: 1000, tix: 0, fuda: 0, got: {}, care: {}, careUse: {}, cells: {}, cars: [{}], room: 0 });
test('カプセルは全部そろえたあとも空にならず、何度でも出る物が必ず役に立つ', () => {
  const got = Object.fromEntries(COLL.map(c => [c.key, 1])), R = rng(99); for (let i = 0; i < 500; i++) { const c = draw(got, i % 10, R); assert.ok(c?.again && c.give); const st = fresh(), a = JSON.stringify(st); gain(st, c); assert.notEqual(JSON.stringify(st), a, c.key); }
});
test('何度でも出る物は、まだ集めていない人にも3〜7割で混ざる', () => { const R = rng(5); let n = 0; for (let i = 0; i < 4000; i++) if (draw({}, 0, R).again) n++; assert.ok(n > 1200 && n < 2800, String(n)); assert.ok(CAPS.filter(c => c.again && c.t < 3).length >= 10); });
test('日替わりは日本時間の朝5時に変わる', () => { const k = s => dayKey(new Date(s)); assert.equal(k('2026-12-24T19:59:59Z'), k('2026-12-23T20:00:00Z')); assert.notEqual(k('2026-12-24T19:59:59Z'), k('2026-12-24T20:00:00Z')); });
test('日替わりセールは1日3つで、持っている物は並ばず、その日のうちは変わらない', () => { const st = fresh(); st.got[COLL[0].key] = 1; const a = deals(st, 'd1').map(q => q.c.key); assert.equal(a.length, 3); assert.equal(new Set(a).size, 3); assert.ok(!a.includes(COLL[0].key)); assert.deepEqual(deals(st, 'd1').map(q => q.c.key), a); assert.ok(deals(st, 'd1').every(q => q.yen > 0)); });
test('グランプリは3戦の点で決まり、3位でも参加費より多く戻る', () => { for (const g of GP) { assert.ok(g.pay[2] > g.fee); for (const c of g.L) assert.ok(COURSES.some(q => q.id === c)); } const st = { gp: { id: 'cho', leg: 0, pts: [0, 0, 0] }, got: {} }; assert.equal(gpAdd(st, [0, 1, 2], [1, 1, 1]), null); assert.equal(gpAdd(st, [1, 2, 0], [0, 1, 1]), null); assert.deepEqual(st.gp.pts, [10, 16, 9]); assert.equal(gpAdd(st, [0, 2, 1], [1, 1, 1]), 0); assert.equal(gpRank(st.gp)[0], 0); assert.ok(!gpOpen(st, 1)); st.got['deco:cup1'] = 1; assert.ok(gpOpen(st, 1)); });
test('メンテナンス用品は効きめがあり、使い切ると止まる', () => { const spec = assemble(sanitize({ ...DEFAULT })); for (const c of CARE) { const st = fresh(); addCare(st, c.id, 1); assert.deepEqual(tended(st, spec), spec); st.careUse[c.id] = 1; assert.notDeepEqual(tended(st, spec), spec); assert.equal(spendCare(st).length, 1); assert.deepEqual(tended(st, spec), spec); } });
test('ガレージは広げただけ置ける', () => { const st = fresh(); st.cars = Array(ROOMS[0][0]).fill({}); assert.equal(freeSlot(st), -1); st.cars[3] = null; assert.equal(freeSlot(st), 3); st.cars[3] = {}; st.room = 1; assert.equal(freeSlot(st), ROOMS[0][0]); assert.equal(roomOf(st), ROOMS[1][0]); });

test('ログインボーナスは1日1回。7日で1まわりし、間があいても続きから受け取れる', () => {
  const st = fresh(); for (let d = 1; d <= 15; d++) { const k = `2026-01-${d * 2}`, a = JSON.stringify({ ...st, log: 0 }); assert.equal(bonusDay(st), (d - 1) % 7); assert.equal(bonusTake(st, k), BONUS[(d - 1) % 7]); assert.notEqual(JSON.stringify({ ...st, log: 0 }), a); const b = JSON.stringify(st); assert.equal(bonusTake(st, k), null); assert.equal(JSON.stringify(st), b); }
  assert.equal(st.cells[2].n, 2); assert.equal(st.fuda, 2); assert.equal(st.tix, 12);
});
// バックアップの置き場のまね
const shelf = v => { const D = { v, n: 0 }; return { D, doc: () => ({ get: async () => ({ exists: !!D.v, data: () => D.v, metadata: { fromCache: false } }), set: async q => { D.v = q; D.n++; } }) }; };
const cloud = (db, st, o = {}) => openCloud({ db, uid: 'u1', get: () => st, had: () => true, take: () => assert.fail('取りこんだ'), ask: () => assert.fail('聞いた'), ...o });
test('バックアップ: 初めてなら端末のデータを置く', async () => { const db = shelf(), st = { ...fresh(), at: 5 }; const C = await cloud(db, st); assert.ok(C.on); assert.equal((await fromCode(db.D.v.s)).yen, 1000); });
test('バックアップ: 新しい端末では、バックアップから続ける', async () => { const db = shelf({ at: 9, s: await toCode({ ...fresh(), yen: 7777 }) }); let st = fresh(); await cloud(db, st, { had: () => false, take: d => { Object.assign(st, d); } }); assert.equal(st.yen, 7777); assert.equal((await fromCode(db.D.v.s)).yen, 7777); });
test('バックアップ: 食い違ったら聞くまで上書きせず、選んだほうが残る', async () => { for (const pick of ['mine', 'cloud']) { const db = shelf({ at: 9, s: await toCode({ ...fresh(), yen: 7777 }) }), st = fresh(); await cloud(db, st, { ask: async d => { assert.equal(db.D.n, 0); assert.equal(d.yen, 7777); return pick; }, take: d => Object.assign(st, d) }); assert.equal((await fromCode(db.D.v.s)).yen, pick === 'mine' ? 1000 : 7777); } });
test('バックアップ: 読めない形や、つながらないときは上書きしない', async () => { const db = shelf({ at: 9, s: 'こわれた' }); const C = await cloud(db, fresh()); C.push(1); assert.equal(db.D.n, 0); assert.ok(C.say); const e = await cloud({ doc: () => ({ get: async () => { throw new Error('x'); }, set: () => assert.fail() }) }, fresh()); assert.ok(!e.on); });
