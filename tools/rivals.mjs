// tools/hard.mjs の結果から、各コースのライバルの車を決めて js/data/rivals.js と js/data/fits.js に書く
// 使い方: node tools/rivals.mjs <hard.mjs の書き出し.jsonl> [std か fits だけ]
// 見つかったいちばん速い車を 0 として、最初のコースは余裕をもって遅く、終わりの4コースはそのまま使う
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { assemble, encode, decode, sanitize } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { COURSES } from '../js/data/courses.js';
import { PEOPLE, LINEUP } from '../js/data/people.js';
import { REGS, check, fit } from '../js/data/regs.js';
const [file, only] = isMainThread ? process.argv.slice(2) : workerData, H = {}; for (const l of readFileSync(file, 'utf8').split('\n').filter(Boolean)) { const o = JSON.parse(l); H[[o.r, o.i, o.who]] = o.L; }
const sweep = JSON.parse(readFileSync(new URL('./sweep.json', import.meta.url))), N = COURSES.length;
// 遅い方・速い方が、いちばん速い車より何割遅いか
const GAP = i => { const x = Math.min(1, i / (N - 5)); return [.58 * (1 - x) ** 1.1 + .02, .42 * (1 - x) ** 1.15]; };
const EASY = ['15HGQ0-045TMR-J0C4DM', '050GRB-N3KTN8-J0C4NN']; // 最初の2コースの遅い方は、初めの車で届く相手にしておく
function choose(r, i) {
  const R = REGS.find(q => q.id === r), c = COURSES[i], t = buildTrack(c.code, 3), all = LINEUP[i].map(who => H[[r, i, who]] || []), top = Math.min(...all.flat().map(q => q[0])), used = new Set(), log = [];
  const out = LINEUP[i].map((who, k) => {
    const p = PEOPLE[who], want = top * (1 + GAP(i)[k]), skin = m => { const q = sanitize({ ...m, body: p.body, c1: p.c1, c2: p.c2, c3: p.c3, pat: p.pat, num: p.num }); return check(q, R).length ? fit(q, R) : q; };
    if (r === 'std' && !k && EASY[i]) { log.push(who + ' 手始め'); return [who, EASY[i], 99]; }
    const C = all[k].map(([s, q]) => [s, decode(q)]).concat(i < N - 5 ? sweep.filter(x => x.c === c.id && x.t < want * 1.35 && x.t > want * .7).map(x => [x.t, x.m]) : []).sort((a, b) => Math.abs(a[0] - want) - Math.abs(b[0] - want));
    let best = null, n = 0; for (const [, m0] of C) { if (n > 40) break; if (best && n > 14) break; const m = skin(m0); if (!m) continue; const code = encode(m); if (used.has(code)) continue; n++; const s = assemble(m), lim = want * 1.3, near = best ? best.e : .2, t0 = solo(t, s, c.laps, 1, 9, lim).t; if (t0 > 1e6 || Math.abs(t0 - want) / want > near + .03) continue; let sum = t0 / 6, bad = 0; for (const [l, d] of [[0, 5], [2, 14], [0, 21], [1, 22], [2, 23]]) { const x = solo(t, s, c.laps, l, d, lim); if (x.t > 1e6) { bad = 1; break; } sum += x.t / 6; } if (bad) continue; const e = Math.abs(sum - want) / want; if (!best || e < best.e) best = { e, t: sum, code }; if (best.e < .012) break; }
    if (!best) { log.push(who + ' なし'); return [who, null]; } used.add(best.code); log.push(`${who} ${best.t.toFixed(1)}(+${((best.t / top - 1) * 100).toFixed(0)}%)`); return [who, best.code, best.t];
  });
  return { out, log: `${r} ${c.id} 最速${top.toFixed(1)} ${log.join(' ')}` };
}
if (!isMainThread) parentPort.on('message', ([r, i]) => parentPort.postMessage({ r, i, ...choose(r, i) }));
else {
  const js = (f, s) => writeFileSync(new URL('../js/data/' + f, import.meta.url), s), all = jobs => new Promise(ok => { const R = {}, W = +process.env.W || 4; let left = W; for (let w = 0; w < W; w++) { const k = new Worker(new URL(import.meta.url), { workerData: [file, only] }), next = () => { const j = jobs.shift(); if (j) k.postMessage(j); else k.terminate(); }; k.on('message', m => { R[[m.r, m.i]] = m.out; console.log(m.log); next(); }); k.on('exit', () => { if (!--left) ok(R); }); next(); } });
  if (only !== 'fits') { const R = await all(COURSES.map((_, i) => ['std', i])); js('rivals.js', '// tools/rivals.mjs が書き出す。[人物, セッティングコード] を遅い順に\nexport const RIVALS = [\n' + COURSES.map((_, i) => '  ' + JSON.stringify(R[['std', i]].sort((a, b) => (b[2] || 0) - (a[2] || 0)).map(([a, b]) => [a, b])) + ',').join('\n') + '\n];\n'); }
  if (only !== 'std') { const { RIVALS } = await import('../js/data/rivals.js?' + Date.now()), { FITS } = await import('../js/data/fits.js'), ids = REGS.filter(q => q.id !== 'std' && q.id !== 'open' && COURSES.some((_, i) => H[[q.id, i, LINEUP[i][0]]])).map(q => q.id), R = await all(ids.flatMap(r => COURSES.map((_, i) => [r, i]).filter(([r, i]) => LINEUP[i].some(w => H[[r, i, w]])))), F = Object.fromEntries(ids.map(r => [r, COURSES.map((_, i) => RIVALS[i].map(([who], k) => R[[r, i]]?.find(o => o[0] === who)?.[1] || H[[r, i, who]]?.at(-1)?.[1] || FITS[r]?.[i]?.[k]))])); js('fits.js', '// tools/rivals.mjs が書き出す。レギュレーションごと、コースごとの [遅い方, 速い方] の車\nexport const FITS = {\n' + Object.entries(F).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n'); }
}
