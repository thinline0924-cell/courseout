// 裏ステージの相手を探す。店で買えるパーツだけで、その悪条件のまま3レーンとも走りきる速い車を残す
// 使い方: node tools/ura.mjs <書き出し先.jsonl> <1面あたりの秒数> [面の id…]。何度でも続きから探せる(前に見つけた車から始める)
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { readFileSync, appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { assemble, encode, decode, sanitize, TABLES } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { rng } from '../js/sim/car.js';
import { REGS, check, fit } from '../js/data/regs.js';
import { RIVALS } from '../js/data/rivals.js';
import { URA } from '../js/data/ura.js';
const [out, sec, ...ids] = isMainThread ? process.argv.slice(2) : workerData;
if (isMainThread) {
  if (!existsSync(out)) writeFileSync(out, ''); const jobs = (ids.length ? ids : URA.map(c => c.id)).map((id, n) => ({ id, n }));
  for (let w = 0; w < (+process.env.W || 4); w++) { const k = new Worker(new URL(import.meta.url), { workerData: [out, +sec] }), next = () => { const j = jobs.shift(); if (j) k.postMessage(j); else k.terminate(); }; k.on('message', m => { appendFileSync(out, JSON.stringify(m) + '\n'); console.log(m.id, m.n + '台', '完走' + m.fin, '最速', JSON.stringify(m.L.slice(0, 2)), '6番め', m.L[5]?.[0]); next(); }); next(); }
} else {
  const GENE = { chassis: 1, motor: 2, gear: 3, bat: 1, tire: 2, comp: 2, fr: 2, rr: 2, fu: 1, ru: 1, ms: 1, stab: 1, rstab: 1, flap: 1, euro: 1, damp: 1, dampm: 1, dampf: 1, rim: 1, stay: 1, resin: 1, shaft: 1, axle: 1, fb: 2, rb: 2, fth: 2, rth: .5, gap: 2, fin: .5 }, KEYS = Object.keys(GENE), SUM = KEYS.reduce((a, k) => a + GENE[k], 0);
  const LEGAL = Object.fromEntries(Object.keys(TABLES).map(k => [k, TABLES[k].map((_, i) => i).filter(i => !TABLES[k][i].rare)])); LEGAL.fin = [0, 6]; LEGAL.fth = [0, 1, 2, 3, 4, 5, 6, 7]; LEGAL.rth = [0, 1, 2, 3]; LEGAL.gap = [1, 2, 3, 4, 5, 6];
  const plainer = m => { const o = { ...m }; for (const k in TABLES) { const p = TABLES[k][o[k]]; if (p?.rare) o[k] = p.like + (/^(fu|ru|ms)$/.test(k) ? 1 : 0); } return o; };
  parentPort.on('message', ({ id }) => {
    const c = URA.find(q => q.id === id), t = buildTrack(c.code, 3), rnd = rng(Date.now() % 1e6 + id.charCodeAt(1)), T0 = Date.now(), skin = m => { const q = sanitize({ ...plainer(m), body: 9, fw: 105, rw: 105 }); return check(q, REGS[0]).length ? fit(q, REGS[0]) : q; };
    const seen = new Set(), L = [], half = []; let n = 0, fin = 0;
    // 走りきれない車も、進んだ割合を手がかりに残しておく
    const run = m0 => { const m = m0 && skin(m0); if (!m) return; const k = encode(m); if (seen.has(k)) return; seen.add(k); n++; const s = assemble(m); let sum = 0, far = 0, ok = 1; const bar = L.length >= 6 ? L[5].t * 1.004 : 90; for (const [lane, seed] of [[1, 9], [0, 5], [2, 14]]) { const x = solo(t, s, c.laps, lane, seed, bar, c.env); far += x.frac; if (x.t > 1e6) { ok = 0; break; } sum += x.t; } if (ok) { fin++; L.push({ t: sum / 3, m }); L.sort((a, b) => a.t - b.t); L.length = Math.min(L.length, 60); } else if (L.length < 6) { half.push({ f: far, m }); half.sort((a, b) => b.f - a.f); half.length = Math.min(half.length, 12); } };
    for (const l of readFileSync(out, 'utf8').split('\n').filter(Boolean)) { const o = JSON.parse(l); if (o.id === id) for (const [, k] of o.L.slice(0, 8)) run(decode(k)); }
    // 低い重力では、弱いモーターと強いスラストの車から始めないと、1台も残らない
    const G = RIVALS.flat().map(r => decode(r[1])); for (const mo of c.env.g < .5 ? [1, 0, 2, -1] : [-1, 2]) for (const m of G) if (Date.now() - T0 < sec * 400) run(mo < 0 ? m : { ...m, motor: mo, rh: 0, fth: 6, rth: 2 });
    const pick = () => { let a = rnd() * SUM; for (const k of KEYS) if ((a -= GENE[k]) < 0) return k; return 'motor'; };
    while (Date.now() - T0 < sec * 1000) { const P = L.length >= 3 ? L : [...L, ...half]; if (!P.length) break; const a = P[Math.floor(rnd() ** 2 * Math.min(8, P.length))].m, m = { ...a }; if (rnd() < .2 && P.length > 3) { const b = P[Math.floor(rnd() * Math.min(10, P.length))].m; for (const k of KEYS) if (rnd() < .5) m[k] = b[k]; } for (let j = 1 + (rnd() * 3 | 0); j--;) { const k = pick(), V = LEGAL[k]; if (/^(gap|fth)$/.test(k) && rnd() < .7) m[k] += rnd() < .5 ? 1 : -1; else m[k] = V[rnd() * V.length | 0]; } run(m); }
    const ok = []; for (const x of L) { const s = assemble(x.m); if (ok.length < 8) { let good = 1; for (const [lane, seed] of [[0, 21], [1, 22], [2, 23], [0, 34], [2, 35]]) if (solo(t, s, c.laps, lane, seed, 90, c.env).t > 1e6) { good = 0; break; } if (!good) continue; } ok.push([+x.t.toFixed(2), encode(x.m)]); }
    parentPort.postMessage({ id, n, fin, L: ok });
  });
}
