import test from 'node:test';
import assert from 'node:assert/strict';
import { gas } from '../tools/gas-mock.mjs';
import { cleanRun, cleanCars, pick } from '../js/net/board.js';
import { profile, players, table } from '../js/ui/board.js';
import { DEFAULT, encode, sanitize } from '../js/data/parts.js';
const A = encode(sanitize({ ...DEFAULT })), K = n => 'abcdefgh12345678' + n;
test('スプレッドシート版: 送った記録・車・いいねが、ほかの人に配られる', () => {
  const g = gas(); assert.deepEqual(g.get(), { app: 'courseout', runs: [], cars: [], likes: [] });
  assert.ok(g.post({ k: 'runs', key: K('a'), n: '=1+1', ver: 1, r: { c0: { t: [161895, A], x: [1, A] }, __proto__: 1, c1: { t: [-1, A] } }, p: { c: A, cn: '=x', w: '=IMPORTXML()', at: 9e15 } }).ok);
  let d = g.get(); const [id, q] = d.runs[0]; assert.match(id, /^[0-9a-f]{16}$/); assert.deepEqual(q.r, { c0: { t: [161895, A] } }); assert.ok(q.p.at <= Date.now()); const r = cleanRun(id, q); assert.equal(r.n, '=1+1'); assert.equal(r.p.cn, '=x');
  assert.ok(g.post({ k: 'cars', key: K('b'), n: 'はな', l: [{ id: 'abcdefgh', c: A, name: '1号車', w: '', at: 1.7e12 }] }).ok); d = g.get(); const C = cleanCars(...d.cars[0]); assert.equal(C.length, 1); g.post({ k: 'likes', key: K('a'), l: { [C[0].key]: 1, x: 1 } }); assert.deepEqual(g.get().likes, [[C[0].key, 1]]);
  g.post({ k: 'runs', key: K('a'), n: '改名', ver: 1, r: {} }); assert.equal(g.get().runs.length, 1); assert.equal(g.get().runs[0][1].n, '改名'); g.tabs.runs.R[1][4] = 'x'; g.box.clear(); assert.equal(g.get().runs.length, 0);
});
test('スプレッドシート版: 形の合わない物と、送りすぎは断る', () => { const g = gas(); for (const b of ['{', { k: 'runs' }, { k: 'x', key: K('a') }, { k: '__proto__', key: K('a') }, 'x'.repeat(50000)]) assert.equal(g.post(b).ok, false); let c; for (let i = 0; i < 22; i++) c = g.post({ k: 'likes', key: K('z'), l: {} }); assert.equal(c.code, 429); });
test('プレイヤーの情報: 順位、いまの車、投稿がまとまる。合わない記録は数えない', () => {
  const B = { runs: [{ ...cleanRun('a', { n: 'たろう', r: { c0: { t: [1000, A] }, c1: { t: [9e8, A] } }, p: { c: A, cn: '愛車', w: 'どうも', at: 1.7e12 } }), me: 1 }, cleanRun('b', { n: 'はな', r: { c0: { t: [900, A] } } })], cars: cleanCars('c', { n: '投稿だけ', l: [{ id: 'abcdefgh', c: A, name: '1号車', at: 1.7e12 }] }), likes: new Map() };
  let p = profile(B, 'a', new Set()); assert.equal(p.best.length, 2); assert.equal(p.best[0].i, 1); assert.equal(p.cn, '愛車'); assert.equal(p.pod, 1); p = profile(B, 'a', new Set(['c0t' + A + 900])); assert.equal(p.top, 1); assert.deepEqual(players(B, new Set()).map(q => q.id), ['b', 'a', 'c']); assert.equal(profile(B, 'zz', new Set()), null); const h = profile(B, 'p:' + 'kazu', new Set()); assert.ok(h.house && h.best.length > 3); assert.ok(table(B, 'c0', 't', false, new Set()).length > 3);
});
test('対戦した相手の情報: 形を確かめて残し、自分の分や壊れた物は入れない', () => {
  const id = '0123456789abcdef', b = { id, r: { c0: [1000, A], zz: [1, A], c1: 'x' }, p: { c: A, cn: '愛車', w: 'どうも' } }; let L = pick({}, 'はな', b, 'ffff', 5e12); assert.deepEqual(L[id].r, { c0: { t: [1000, A] } }); assert.equal(L[id].p.cn, '愛車'); assert.equal(pick(L, 'x', b, id), L); for (const q of [null, 'x', { id: '../' }, { id: '__proto__' }]) assert.equal(pick(L, 'x', q, 'f'), L);
  for (let i = 0; i < 80; i++) L = pick(L, 'n', { id: i.toString(16).padStart(16, '0') }, 'f', 6e12 + i); assert.equal(Object.keys(L).length, 60); assert.ok(!L[id]);
});
