// 各コースで速い車を探す。店で買えるパーツだけを使い、少しずつ変えて走らせ、3レーンとも走りきる速い車を残す。
// 使い方: node tools/hard.mjs <書き出し先.jsonl> <1件あたりの秒数> [レギュレーションid…(std が先)]
// 1行 = {r: 規定, i: コース番号, who, L: [[平均秒, コード], …速い順。途中の遅い車も含む]}
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { readFileSync, appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { assemble, encode, decode, sanitize, TABLES, CHASSIS } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { rng } from '../js/sim/car.js';
import { COURSES } from '../js/data/courses.js';
import { PEOPLE, LINEUP } from '../js/data/people.js';
import { REGS, check, fit } from '../js/data/regs.js';
const [out, sec, ...ids] = isMainThread ? process.argv.slice(2) : workerData;
if (isMainThread) {
  if (!existsSync(out)) writeFileSync(out, ''); const had = new Set(readFileSync(out, 'utf8').split('\n').filter(Boolean).map(l => { const o = JSON.parse(l); return o.r + o.i + o.who; }));
  const jobs = (ids.length ? ids : ['std']).flatMap(r => COURSES.flatMap((_, i) => LINEUP[i].map(who => ({ r, i, who })))).filter(j => !had.has(j.r + j.i + j.who)), n = jobs.length; let done = 0;
  for (let w = 0; w < (+process.env.W || 4); w++) { const k = new Worker(new URL(import.meta.url), { workerData: [out, +sec] }), next = () => { const j = jobs.shift(); if (j) k.postMessage(j); else k.terminate(); }; k.on('message', m => { appendFileSync(out, JSON.stringify(m) + '\n'); console.log(`${++done}/${n}`, m.r, COURSES[m.i].id, m.who, m.n + '台', m.L[0]?.[0], m.L[0]?.[1]); next(); }); next(); }
} else {
  const sweep = JSON.parse(readFileSync(new URL('./sweep.json', import.meta.url))), GENE = { chassis: 1, motor: 2, gear: 3, bat: 1, tire: 2, comp: 2, fr: 2, rr: 2, fu: 1, ru: 1, ms: 1, stab: 1, rstab: 1, flap: 1, euro: 1, damp: 1, dampm: 1, dampf: 1, rim: 1, stay: 1, resin: 1, shaft: 1, axle: 1, fb: 2, rb: 2, fth: 2, rth: .5, gap: 2, fin: .5 }, KEYS = Object.keys(GENE), SUM = KEYS.reduce((a, k) => a + GENE[k], 0);
  const LEGAL = Object.fromEntries(Object.keys(TABLES).map(k => [k, TABLES[k].map((_, i) => i).filter(i => !TABLES[k][i].rare)])); LEGAL.fin = [0, 6]; LEGAL.fth = [0, 1, 2, 3, 4, 5, 6, 7]; LEGAL.rth = [0, 1, 2, 3]; LEGAL.gap = [1, 2, 3, 4, 5, 6];
  const plainer = m => { const o = { ...m }; for (const k in TABLES) { const p = TABLES[k][o[k]]; if (p?.rare) o[k] = p.like + (/^(fu|ru|ms)$/.test(k) ? 1 : 0); } return o; };
  parentPort.on('message', ({ r, i, who }) => {
    const R = REGS.find(q => q.id === r), c = COURSES[i], t = buildTrack(c.code, 3), p = PEOPLE[who], rnd = rng(i * 131 + who.length * 7 + who.charCodeAt(1) + r.length * 977 + r.charCodeAt(0)), T0 = Date.now(), skin = m => { const q = sanitize({ ...plainer(m), body: p.body, c1: p.c1, c2: p.c2, c3: p.c3, pat: p.pat, num: p.num, fw: 105, rw: 105 }); return check(q, R).length ? fit(q, R) : q; };
    const seen = new Set(), L = []; let n = 0; const lim = () => L.length >= 6 ? L[5].t * 1.004 : 90;
    const run = m0 => { const m = m0 && skin(m0); if (!m) return; const k = encode(m); if (seen.has(k)) return; seen.add(k); n++; const s = assemble(m); let sum = 0, bar = lim(); for (const [lane, seed] of [[1, 9], [0, 5], [2, 14]]) { const x = solo(t, s, c.laps, lane, seed, bar); if (x.t > 1e6) return; sum += x.t; } L.push({ t: sum / 3, m }); L.sort((a, b) => a.t - b.t); };
    if (r !== 'std') for (const l of readFileSync(out, 'utf8').split('\n').filter(Boolean)) { const o = JSON.parse(l); if (o.r === 'std' && o.i === i) for (const [, k] of o.L.slice(0, 6)) run(decode(k)); }
    const P = sweep.filter(x => x.c === c.id && x.t < 1e6).sort((a, b) => a.t - b.t); for (const x of P.slice(0, 12)) run(x.m); for (const q of [1, 2, 3, 4]) if (P.length) run(P[Math.floor(P.length * q / 5)].m); for (const x of sweep.filter(x => x.t < 1e6).slice(i, i + 200)) { if (L.length > 2) break; run(x.m); }
    const pick = () => { let a = rnd() * SUM; for (const k of KEYS) if ((a -= GENE[k]) < 0) return k; return 'motor'; };
    while (Date.now() - T0 < sec * 1000 && L.length) { const a = L[Math.floor(rnd() ** 2 * Math.min(6, L.length))].m, m = { ...a }; if (rnd() < .15 && L.length > 3) { const b = L[Math.floor(rnd() * Math.min(8, L.length))].m; for (const k of KEYS) if (rnd() < .5) m[k] = b[k]; } for (let j = 1 + (rnd() * 3 | 0); j--;) { const k = pick(), V = LEGAL[k]; if (/^(gap|fth)$/.test(k) && rnd() < .7) m[k] += rnd() < .5 ? 1 : -1; else m[k] = V[rnd() * V.length | 0]; } run(m); }
    // 上位は、別の始まり方でもう一度確かめて、落ちにくい車だけを残す
    const ok = []; for (const x of L) { const s = assemble(x.m), hard = ok.length < 3; let good = 1; if (hard) for (const [lane, seed] of [[0, 21], [1, 22], [2, 23], [0, 34], [2, 35]]) if (solo(t, s, c.laps, lane, seed, 90).t > 1e6) { good = 0; break; } if (good) ok.push([+x.t.toFixed(2), encode(x.m)]); }
    parentPort.postMessage({ r, i, who, n, L: ok });
  });
}
