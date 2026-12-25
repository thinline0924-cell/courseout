// 挑戦ごとに、カプセルを使わない車で山登りして、いちばん良い成績をさがす。使い方: node tools/probe.mjs 組 組の数 秒
import { DAILY, entries, mark, seedOf, GOAL, okPart } from '../js/data/daily.js';
import { TABLES, DIALS, DEFAULT, sanitize, encode, decode, misfit } from '../js/data/parts.js';
import { rares } from '../js/data/prize.js'; import { RIVALS } from '../js/data/rivals.js'; import { COURSES } from '../js/data/courses.js';
import { buildTrack } from '../js/sim/track.js'; import { trial } from '../js/sim/race.js'; import { check, REGS } from '../js/data/regs.js'; import fs from 'node:fs';
const [, , part, of, secs, only] = process.argv, file = new URL('./probe.json', import.meta.url), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}, out = {};
const L = DAILY.filter((d, i) => only ? only.split(',').includes(d.id) : i % of == part), KEYS = Object.keys(TABLES).filter(k => k !== 'body' && k !== 'dpos'), DK = Object.keys(DIALS); let s = 9 + +part; const R = () => (s = s * 48271 % 2147483647) / 2147483647;
for (const d of L) {
  const T = buildTrack(d.code, 3), sg = GOAL[d.goal][2], foes = d.rivals ? RIVALS[COURSES.findIndex(c => c.code === d.code)].map(r => decode(r[1])) : [], t0 = Date.now(), seen = new Map();
  const fix = m => { const q = { ...m }; for (const k of okPart(d, q, TABLES)) { const v = d.only[k][0]; q[k] = v === 'none' ? TABLES[k].findIndex(p => /なし/.test(p.name)) : v; } return sanitize(q); };
  const run = m => { const k = encode(m); if (seen.has(k)) return seen.get(k); const r = trial(T, entries(d, m, foes), d.laps, seedOf(d), d.env, d.max || 90), v = mark(d, r); let z = v === null ? 1e6 - (r.cars[0].dist / 1e3) : d.goal === 'beat' ? v * 1e3 + (r.cars[0].finished - (r.cars[0].release || 0)) : v * sg; const x = { z, v, t: r.cars[0].finished }; seen.set(k, x); return x; };
  const seeds = [...new Set([...(old[d.id] ? [old[d.id].code] : []), ...RIVALS.flat().map(r => r[1])])].map(c => fix(decode(c))).filter(m => !rares(m).filter(k => k !== 'fin').length); let best = null; const all = [];
  for (const m of seeds.slice(0, 24)) { const x = run(m); all.push(x.v); if (!best || x.z < best.z) best = { m, ...x }; if (Date.now() - t0 > secs * 500) break; }
  while (Date.now() - t0 < secs * 1000) { const m = { ...best.m }; for (let k = 0; k < 1 + (R() * 3 | 0); k++) { if (R() < .3) { const q = DK[R() * DK.length | 0], [a, b] = DIALS[q]; m[q] = Math.max(a, Math.min(b, m[q] + (R() < .5 ? -1 : 1))); } else { const q = KEYS[R() * KEYS.length | 0]; if (!TABLES[q]) continue; const i = R() * TABLES[q].length | 0; if (!TABLES[q][i].rare && !misfit(m, q, i)) m[q] = i; } } const n = fix(m); if (check(n, REGS[0]).length || rares(n).filter(k => k !== 'fin' && !/^(c\d|k..|pat)$/.test(k)).length) continue; const x = run(n); if (x.z < best.z) best = { m: n, ...x }; }
  const ok = all.filter(v => v !== null).sort((a, b) => (a - b) * sg); out[d.id] = { v: best.v, t: best.t, code: encode(best.m), n: seen.size, ok: `${ok.length}/${all.length}`, mid: ok[ok.length >> 1], first: ok[0] }; console.log(d.id.padEnd(8), d.goal.padEnd(5), 'best', best.v?.toFixed?.(3), 't', best.t?.toFixed(1), '完走', out[d.id].ok, '先頭', ok[0]?.toFixed(3), '中央', out[d.id].mid?.toFixed(3), 'n', seen.size);
}
fs.writeFileSync(new URL(`./probe.${part}.json`, import.meta.url), JSON.stringify(out));
