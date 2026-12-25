import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { verify, merge, REC, fair } from '../js/sim/record.js';
import { cleanRun, cleanCars } from '../js/net/board.js';
import { HOUSE } from '../js/data/house.js';
import { COURSES } from '../js/data/courses.js';
import { DEFAULT, encode, decode, sanitize, TABLES } from '../js/data/parts.js';
const A = encode(sanitize({ ...DEFAULT }));
test('店の記録は、いま計算しても同じになる(抜き取り)', () => { for (const c of ['c0', 'c5', 'd4']) for (const [, code, t, k, v] of HOUSE[c].slice(0, 2)) { const s = verify(c, code); assert.deepEqual([s.t, s.c, s.v], [t, k, v], c); } assert.equal(Object.keys(HOUSE).length, COURSES.length); });
test('車検に落ちる車・読めないコード・ないコースの記録は作れない', () => { assert.equal(verify('c0', encode({ ...DEFAULT, motor: TABLES.motor.findIndex(m => m.ban) })), null); assert.equal(verify('c0', 'zzz'), null); assert.equal(verify('zz', A), null); assert.equal(verify('c0', A.toLowerCase() + ' '), null); });
test('良い記録だけが残り、ガチャ限定パーツの車は「なし」の順位に入らない', () => { const r = merge({}, 'c0', { t: 9, c: 5, v: 5, f: false }, 'x'); assert.deepEqual(Object.keys(r.c0).sort(), ['c', 't', 'v']); const q = merge(r, 'c0', { t: 10, c: 6, v: 4, f: true }, 'y'); assert.deepEqual([q.c0.t[1], q.c0.c[1], q.c0.v[1], q.c0.T[1]], ['x', 'y', 'x', 'y']); assert.equal(merge(q, 'c0', { t: 11, c: 1, v: 1, f: true }, 'z'), q); assert.equal(fair(sanitize({ ...DEFAULT, motor: 23 })), false); assert.equal(fair(sanitize({ ...DEFAULT, c1: 40, fin: 13 })), true); });
test('他人の書いた物は、形の合う物だけを通す', () => { assert.deepEqual(cleanRun('a', { n: '\u202e<b>x', r: { c0: { t: [5, 'zz'], c: 'x', v: [-1, A], T: [7, A] }, __proto__x: 1, zz: { t: [1, A] } } }).r, { c0: { T: [7, A] } }); assert.equal(cleanCars('a', { l: [{ id: '../x', c: A }, { id: 'abcd', c: 'no' }, { id: 'abcd', c: A, w: 'x'.repeat(500), name: 5 }, 7] }).length, 1); assert.deepEqual(cleanCars('a', null), []); });
test('サーバーは、計算の合わない記録を捨て、合う物だけを配る', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'co-')), 'd.json'), port = 18000 + (process.pid % 2000), p = spawn(process.execPath, [fileURLToPath(new URL('../server/board.mjs', import.meta.url)), port, f]); await new Promise(r => p.stdout.once('data', r)); const u = `http://127.0.0.1:${port}/`, post = b => fetch(u + 'board', { method: 'POST', body: JSON.stringify(b) }), key = 'k'.repeat(24), s = verify('c0', A);
  try {
    assert.equal((await post({ k: 'runs', key, n: 'たろう', r: { c0: { t: [s.t, A], c: [s.c + 1, A], T: [s.t, A] }, c1: { t: [1, A] } } })).status, 200); let d = await (await fetch(u + 'board')).json(); assert.equal(d.runs.length, 1); assert.deepEqual(d.runs[0][1].r, { c0: { t: [s.t, A], T: [s.t, A] } });
    assert.equal((await post({ k: 'cars', key, n: 'たろう', l: [{ id: 'abcdefgh', c: A, name: '1号車', w: 'よろしく', at: 9e15 }] })).status, 200); const id = d.runs[0][0]; await post({ k: 'likes', key, l: { [id + '/abcdefgh']: 1, 'x': 1 } }); d = await (await fetch(u + 'board')).json(); assert.ok(d.cars[0][1].l[0].at <= Date.now()); assert.deepEqual(d.likes, [[id + '/abcdefgh', 1]]); assert.ok(!JSON.stringify(d).includes(key));
    for (const bad of [{ k: 'runs' }, { k: 'x', key }, { k: '__proto__', key }]) assert.equal((await post(bad)).status, 400); assert.equal((await fetch(u)).status, 200); for (const q of ['server/data.json', '../package.json', '%2e%2e/%2e%2e/etc/passwd', 'server/board.mjs', '.git/config']) assert.equal((await fetch(u + q)).status, 404, q); assert.equal((await fetch(u, { method: 'GET' })).headers.get('content-type'), 'text/html; charset=utf-8'); let n = 0; for (let i = 0; i < 45; i++) n += (await post({ k: 'x', key })).status === 429; assert.ok(n > 0); assert.equal(REC.ver, 1);
  } finally { p.kill(); }
});
