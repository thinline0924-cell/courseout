import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLES, DEFAULT, DIALS, FINISH, assemble, sanitize, encode, decode } from '../js/data/parts.js';
import { PRICE, total, priceOf } from '../js/data/price.js';
import { REGS, PICK, check, fit, cleanReg, terms, barred, rollersOf } from '../js/data/regs.js';
import { FITS } from '../js/data/fits.js';
import { RIVALS } from '../js/data/rivals.js';
import { COURSES } from '../js/data/courses.js';
import { KITS } from '../js/data/shop.js';
import { buildTrack } from '../js/sim/track.js';
import { solo } from '../js/sim/race.js';

let s = 7; const rnd = n => (s = s * 16807 % 2147483647) % n, any = () => { const m = { ...DEFAULT }; for (const k in TABLES) m[k] = rnd(TABLES[k].length); for (const k in DIALS) m[k] = DIALS[k][0] + rnd(DIALS[k][1] - DIALS[k][0] + 1); m.fin = rnd(FINISH.length); return sanitize(m); };
const look = m => { const { name, rh, ...r } = m; return r; };
test('全部品に値段がある', () => { for (const k in TABLES) { assert.equal(PRICE[k]?.length, TABLES[k].length, k); assert.ok(PRICE[k].every(v => v >= 0 && v % 10 === 0), k); } assert.equal(PRICE.fin.length, FINISH.length); });
test('増えた部品も、コードに写して元に戻る', () => { for (let i = 0; i < 800; i++) { const m = any(); assert.deepEqual(look(decode(encode(m))), look(m)); } for (const k in TABLES) TABLES[k].forEach((_, i) => { const m = sanitize({ ...DEFAULT, [k]: i }); assert.equal(decode(encode(m))[k], m[k]); }); });
test('部品の名前と記号は重ならない', () => { for (const k in TABLES) { assert.equal(new Set(TABLES[k].map(p => p.id)).size, TABLES[k].length, k); assert.equal(new Set(TABLES[k].map(p => p.name)).size, TABLES[k].length, k); } });
test('どの組み合わせでも、つり合いの取れた車になる', () => { for (let i = 0; i < 400; i++) { const m = any(), a = assemble(m); assert.ok(a.mass > .06 && a.mass < .3 && a.cg.every(Number.isFinite) && a.rollers.length === rollersOf(m) + a.stabs.length, encode(m)); } });
test('レギュレーションに合わせると、必ず車検に通る', () => { const L = [...RIVALS.flat().map(r => decode(r[1])), ...KITS.map(k => sanitize({ ...DEFAULT, ...k.cfg })), ...Array.from({ length: 200 }, any)]; for (const r of REGS) for (const m of L) { const f = fit(m, r); if (!f) assert.ok(r.yen === 2000 || r.min, r.id + ' ' + encode(m)); else { assert.deepEqual(check(f, r), []); assert.ok(!r.yen || total(f) <= r.yen); if (!check(m, r).length) assert.equal(encode(f), encode(m)); } } });
test('カスタムレギュレーションでも落ちない。知らない値は無視する', () => { for (let i = 0; i < 300; i++) { const r = cleanReg({ id: 'own', ...Object.fromEntries(Object.entries(PICK).map(([k, v]) => [k, v[rnd(v.length)]])) }), f = fit(any(), r); if (f) assert.deepEqual(check(f, r), []); terms(r); for (const k in TABLES) barred(r, k, 0); } for (const x of [null, 5, 'zz', { id: 'own', yen: -4, mot: '1' }, []]) assert.equal(cleanReg(x).mot, 2); });
test('先に計算した相手の車は、どれもレギュレーションに合っている', () => { for (const r of REGS) if (!/^(std|open|hira)$/.test(r.id)) { assert.equal(FITS[r.id]?.length, COURSES.length, r.id); for (const l of FITS[r.id]) { assert.equal(l.length, 2); for (const c of l) assert.deepEqual(check(decode(c), r), [], r.id); } } });
test('レギュレーションつきの大会でも、相手は走りきる(抜き取り)', () => { let ok = 0, n = 0; REGS.forEach((r, i) => { if (!FITS[r.id]) return; const k = i * 5 % COURSES.length, c = COURSES[k], x = solo(buildTrack(c.code), assemble(decode(FITS[r.id][k][1])), c.laps, 1, 9, 90); n++; ok += x.t < 1e6; }); assert.ok(ok >= n - 1, ok + '/' + n); });
test('スタビライザーは、前と後ろに別々に付く。後ろに付けると、前後セットの後ろ半分と入れ替わる', () => { const at = o => { const m = sanitize({ ...DEFAULT, ...o }); assert.deepEqual(look(decode(encode(m))), look(m)); return assemble(m).stabs.map(q => q[4] + q[3] + (q[1] > 30 ? '上' : '下')).filter((_, i) => i % 2).join(); };
  assert.equal(at({ stab: 1, rstab: 3 }), 'stabf上,rstabr下'); assert.equal(at({ stab: 9, rstab: 2 }), 'stabf上,stabf下,rstabr上'); assert.equal(at({ rstab: 9 }), 'rstabr上,rstabr下'); assert.equal(at({ stab: 5 }), 'rstabr上'); assert.equal(at({ rstab: 4 }), ''); });
test('後ろ上段のない車は、スタビライザーで落ちにくくなる', () => { const run = o => COURSES.slice(0, 10).reduce((a, c, i) => a + Math.min(1, solo(buildTrack(c.code), assemble(sanitize({ ...DEFAULT, motor: 5, bat: 3, chassis: 2, fr: 4, rr: 4, fth: 3, comp: 2, rb: 1, ...o })), 2, i % 3, 7, 30).frac), 0); assert.ok(run({ stab: 6 }) > run({})); });
test('マスダンパーは前・横・後ろに同時に付き、前の「場所」の印も読める', () => {
  const m = sanitize({ ...DEFAULT, damp: 3, dampm: 17, dampf: 9, rstab: 2 }), a = assemble(m); assert.equal(a.wts.length, 6); assert.equal(a.dampers.length, 6); assert.deepEqual(decode(encode(m)), m);
  for (const [pos, k] of [[0, 'damp'], [1, 'dampm'], [2, 'dampf']]) { const q = sanitize({ ...DEFAULT, damp: 5, dpos: pos }); assert.equal(q[k], 5); assert.equal(q.dpos, 0); assert.equal(['damp', 'dampm', 'dampf'].filter(j => q[j]).length, 1); assert.deepEqual(decode(encode(q)), q); }
  const l = sanitize({ ...DEFAULT, flap: 1, dampf: 4 }); assert.equal(l.dampf, 0); assert.equal(l.damp, 4);
});
