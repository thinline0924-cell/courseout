// 代表的なセッティングが各コースでどうなるか
import { buildTrack } from '../js/sim/track.js';
import { assemble, DEFAULT, sanitize } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
import { COURSES } from '../js/data/courses.js';
const S = {
  box: {}, tq: { motor: 1, bat: 2, fr: 3, rr: 3, rh: 1, fth: 3 },
  mid: { motor: 3, bat: 2, chassis: 2, fr: 3, rr: 3, rh: 1, fth: 3, rb: 1, damp: 1, comp: 2 },
  safe: { motor: 1, bat: 2, chassis: 2, fr: 5, rr: 3, rh: 1, fth: 5, rb: 2, fb: 1, gap: 2, damp: 2, dpos: 1, tire: 2 },
  fast: { motor: 5, bat: 3, chassis: 2, fr: 4, rr: 4, rh: 1, fth: 2, comp: 2, body: 7 },
  fastb: { motor: 5, bat: 3, chassis: 2, fr: 4, rr: 4, rh: 1, fth: 5, comp: 2, rb: 3, fb: 2, gap: 1, damp: 2, dpos: 1 },
};
for (const c of COURSES) { const t = buildTrack(c.code); let s = c.id.padEnd(4);
  for (const [n, o] of Object.entries(S)) for (const lane of [0, 1]) { const r = solo(t, assemble(sanitize({ ...DEFAULT, ...o })), Math.min(3, c.laps), lane, 2, 40), k = r.car;
    s += `${n} ${r.t < 1e6 ? r.t.toFixed(1) : (r.frac * 100 | 0) + '%' + (k.why || 'slow') + t.seq[k.outPiece ?? 0] + '<' + (t.seq[k.outFrom] || '')} | `; }
  console.log(s); }
