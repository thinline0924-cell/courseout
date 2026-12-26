import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES, DEFAULT, FINISH, encode, decode, sanitize, misfit, assemble } from '../js/data/parts.js';
import { KITS, SHELF, PACKS, gives, has, grant, grantCar, sourceOf, slotKey, kindOf } from '../js/data/shop.js';
import { isRare, plain } from '../js/data/prize.js';
import { loadBody } from '../js/view/bodies.js';
const SLOTS = ['body', 'chassis', 'motor', 'gear', 'bat', 'tire', 'comp', 'fr', 'rr', 'fb', 'rb', 'damp', 'rim', 'stay', 'resin', 'shaft', 'axle'];

test('どの部品にも、入っている箱か袋がある', () => {
  for (const s of SLOTS) TABLES[s].forEach((p, i) => assert.ok(has({}, s, i) || isRare(s, i) || sourceOf(s, i), `${s} ${p.name}`));
  FINISH.forEach((n, i) => assert.ok(has({}, 'fin', i) || isRare('fin', i) || sourceOf('fin', i), n)); for (const q of PACKS) assert.ok(!q.p.rare, q.id);
  assert.equal(new Set([...KITS, ...PACKS].map(q => q.id)).size, KITS.length + PACKS.length);
});
test('全部開けると、カプセルと電池以外の全部の部品が使える', () => {
  const got = {}; for (const q of [...SHELF, ...PACKS]) { grant(got, q); assert.equal(grant(got, q).length, 0); for (const k of gives(q)) assert.equal(!!got[k], !k.startsWith('bat:'), k); }
  for (const s of SLOTS) TABLES[s].forEach((p, i) => assert.equal(has(got, s, i), s === 'bat' ? !i : !isRare(s, i), `${s} ${p.name}`)); FINISH.forEach((n, i) => assert.equal(has(got, 'fin', i), !isRare('fin', i), n));
});
test('箱の1台は、電池さえあれば、その箱の部品だけで組める', () => {
  assert.equal(new Set(KITS.map(k => k.cfg.body)).size, TABLES.body.length);
  for (const k of KITS) { const m = sanitize({ ...DEFAULT, ...k.cfg }), got = {}; grant(got, k); for (const s of SLOTS) { assert.equal(m[s], k.cfg[s] ?? DEFAULT[s], `${k.id} ${s}`); assert.ok(s === 'bat' ? !has(got, s, m[s]) && sourceOf(s, m[s]) : has(got, s, m[s]), `${k.id} ${s} の入手先`); assert.ok(!misfit(m, s, m[s]), `${k.id} ${s}`); } }
});
test('組んである車の部品は開封ずみになる。電池は別に数える', () => { const got = {}, m = sanitize({ ...DEFAULT, motor: 5, fr: 4, fin: 2 }); grantCar(got, m); for (const s of [...SLOTS, 'fin']) assert.equal(has(got, s, m[s]), s !== 'bat' || !m.bat, s); assert.ok(slotKey('rr', 3) === slotKey('fr', 3)); });
test('仕上げがコードで往復し、前のコードはつや塗装のまま読める', () => {
  for (let f = 0; f < FINISH.length; f++) assert.equal(decode(encode(sanitize({ ...DEFAULT, fin: f }))).fin, f);
  for (const c of ['0A2GA9-KJQTNS-J3NZSG', '2K1NV3-2WAAND-5V73KR']) { const m = decode(c); assert.equal(m.fin, 0); assert.deepEqual(decode(encode(m)), m); }
  assert.equal(sanitize({ ...DEFAULT, fin: 99 }).fin, 0);
});
// ボディは、フェンダーも羽根もひとつながりの1枚の面であること
for (const k of KITS) test(`一体成形: ${k.romaji}`, async () => {
  const g = await loadBody(TABLES.body[k.cfg.body].id), I = g.index.array, P = g.attributes.position, n = P.count, root = Int32Array.from({ length: n }, (_, i) => i), find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
  // 色や角の境では頂点が分かれているので、同じ場所の頂点を1つとみなす
  const at = new Map(); for (let i = 0; i < n; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(q => Math.round(q * 200)).join(); if (at.has(k)) root[find(i)] = find(at.get(k)); else at.set(k, i); }
  const edge = new Map(), id = i => find(i); let x0 = 1e9, x1 = -1e9, z = 0; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); z = Math.max(z, P.getZ(i)); }
  const v = Array.from({ length: n }, (_, i) => id(i)); for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = v[I[i + k]], b = v[I[i + (k + 1) % 3]], e = a < b ? a * n + b : b * n + a; edge.set(e, (edge.get(e) || 0) + 1); }
  for (let i = 0; i < I.length; i += 3) { root[find(I[i + 1])] = find(I[i]); root[find(I[i + 2])] = find(I[i]); }
  assert.equal(new Set(Array.from({ length: n }, (_, i) => find(i))).size, 1, '離れた部分がある'); const open = [...edge.values()].filter(q => q % 2).length; assert.ok(open / edge.size < .002, `ふさがっていない辺 ${open}/${edge.size}`); assert.ok(x1 - x0 > 115 && z > 20, `${x1 - x0} ${z}`);
});
test('ボディは、通常・購入限定・ガチャ限定のどれか1つに入り、買うまで使えない', () => {
  const n = [0, 0, 0]; for (const [i, b] of TABLES.body.entries()) { const w = kindOf(i); n[w]++; assert.ok(!(b.rare && b.buy), b.id); if (w) assert.equal(kindOf(b.like), 0, `${b.id} の替わりが通常のボディでない`); if (w === 1) assert.ok(b.buy >= 500, b.id); }
  assert.ok(n.every(q => q > 9), n.join()); assert.equal(n[0] + n[1] + n[2], TABLES.body.length);
  const i = TABLES.body.findIndex(b => b.id === 'yoiyami'), m = sanitize({ ...DEFAULT, body: i }), got = {};
  assert.equal(plain(m, got).m.body, TABLES.body[i].like); grantCar(got, m); assert.ok(!has(got, 'body', i)); got['body:' + i] = 1; assert.equal(plain(m, got).m.body, i); const old = {}; grantCar(old, m, 1); assert.ok(has(old, 'body', i));
  for (let c = 0; c < TABLES.chassis.length; c++) assert.ok(PACKS.some(q => q.slot === 'chassis' && q.i === c) || KITS.some(k => k.cfg.chassis === c && !kindOf(k.cfg.body)), `${TABLES.chassis[c].name} が、お金を使わずに手に入らない`);
});
test('ボディ提灯は、前のヒンジで後ろが持ち上がる', () => { const s = assemble(sanitize({ ...DEFAULT, flap: TABLES.flap.findIndex(f => f.id === 'toh') })); assert.ok(s.fl.hx > 40 && s.fl.dir === -1); });
