// sweep.json の結果から、各コースのライバルのセッティングを決めて js/data/rivals.js に書く
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildTrack } from '../js/sim/track.js';
import { assemble, encode, sanitize } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { COURSES } from '../js/data/courses.js';
import { PEOPLE, LINEUP } from '../js/data/people.js';
if (isMainThread) {
  const res = {}; let left = 4;
  for (let w = 0; w < 4; w++) new Worker(new URL(import.meta.url), { workerData: w }).on('message', m => { res[m.i] = m; console.log(m.i + 1, m.log); }).on('exit', () => {
    if (--left) return;
    writeFileSync('js/data/rivals.js', '// tools/rivals.mjs が書き出す。[人物, セッティングコード] を遅い順に\nexport const RIVALS = [\n' + COURSES.map((c, i) => '  ' + JSON.stringify(res[i].out) + ',').join('\n') + '\n];\n');
  });
} else {
  const all = JSON.parse(readFileSync('tools/sweep.json'));
  const N = COURSES.length, ids = COURSES.map((_, i) => i).filter(i => Math.min(i % 8, 7 - i % 8) === workerData);
  for (const i of ids) {
    const c = COURSES[i], t = buildTrack(c.code), src = c.id;
    const ok = all.filter(x => x.c === src && x.t < 1e6).sort((a, b) => a.t - b.t), out = [], log = [];
    LINEUP[i].forEach((who, k) => {
      const p = PEOPLE[who], q = k ? 0.5 - 0.44 * i / (N - 1) : 0.8 - 0.55 * i / (N - 1);
      let at = Math.floor(q * (ok.length - 1)), best = null;
      for (let n = 0; n < 14 && !best; n++) {
        const j = at + (n % 2 ? -(n + 1) / 2 : n / 2) * 1, x = ok[Math.max(0, Math.min(ok.length - 1, j))];
        const m = sanitize({ ...x.m, body: p.body, c1: p.c1, c2: p.c2, c3: p.c3, pat: p.pat, num: p.num }), s = assemble(m); let fin = 0, tt = 0;
        for (const [ln, sd] of [[0, 5], [1, 9], [2, 14]]) { const r = solo(t, s, c.laps, ln, sd, 60); if (r.t < 1e6) { fin++; tt += r.t; } else if (!fin && ln) break; }
        if (fin >= 2) best = [who, encode(m), +(tt / fin).toFixed(2), fin];
      }
      log.push(best ? best.slice(0, 1).concat(best.slice(2)).join(' ') : who + ' NONE'); out.push(best && best.slice(0, 2));
    });
    parentPort.postMessage({ i, out, log: log.join(' | ') });
  }
}
