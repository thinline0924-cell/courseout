// 決勝の相手を、決勝コース上の探索で選ぶ: node tools/final.mjs <人物> <狙いの秒> <種>
import { buildTrack } from '../js/sim/track.js'; import { assemble, encode, sanitize, TABLES, DIALS, DEFAULT } from '../js/data/parts.js'; import { solo } from '../js/sim/race.js'; import { rng } from '../js/sim/car.js'; import { COURSES } from '../js/data/courses.js'; import { PEOPLE } from '../js/data/people.js';
const [who, goal, seed] = process.argv.slice(2), p = PEOPLE[who], rnd = rng(+seed), c = COURSES.at(-1), t = buildTrack(c.code), T = Date.now();
const fix = m => sanitize({ ...m, body: p.body, c1: p.c1, c2: p.c2, c3: p.c3, pat: p.pat, num: p.num });
let cur = fix({ ...DEFAULT, motor: 5, bat: 3, chassis: 2, comp: 2, fr: 4, rr: 4, fth: 2 + (seed % 3), rh: 1, tire: 1, rb: seed % 2 }), best = null, bs = 1e9;
const score = m => { const s = assemble(m); let f = 0, tt = 0; for (const [l, sd] of [[0, 5], [1, 9], [2, 14], [1, 40]]) { const r = solo(t, s, c.laps, l, sd, 30); if (r.t < 1e6) { f++; tt += r.t; } } return [f, f ? tt / f : 99]; };
while (Date.now() - T < 38000) { const m = best ? { ...best } : { ...cur }; if (bs < 1e9) for (let i = 0; i < 1 + rnd() * 2; i++) { const ks = Object.keys(TABLES).filter(k => k !== 'body').concat(Object.keys(DIALS)), k = ks[(rnd() * ks.length) | 0]; m[k] = TABLES[k] ? (rnd() * TABLES[k].length) | 0 : DIALS[k][0] + ((rnd() * (DIALS[k][1] - DIALS[k][0] + 1)) | 0); } const q = fix(m), [f, a] = score(q), s = (4 - f) * 3 + Math.abs(a - goal); if (s < bs || !best) { bs = s; best = q; var info = [f, a.toFixed(2)]; } }
console.log(who, encode(best), info.join('/4 '));
