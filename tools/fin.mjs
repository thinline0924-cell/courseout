import { randomCourse, buildTrack } from '../js/sim/track.js';
import { rng } from '../js/sim/car.js';
import { assemble, DEFAULT, sanitize } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
const S = [{ motor: 1, bat: 2, fr: 3, rr: 3, rh: 1, fth: 3 }, { motor: 3, bat: 2, chassis: 2, fr: 3, rr: 3, rh: 1, fth: 3, rb: 1, damp: 1, comp: 2 },
{ motor: 5, bat: 3, chassis: 2, fr: 4, rr: 4, rh: 1, fth: 2, comp: 2, body: 7 }, { motor: 5, bat: 3, chassis: 2, fr: 4, rr: 4, rh: 1, fth: 5, comp: 2, rb: 3, fb: 2, gap: 1, damp: 2, dpos: 1 }].map(o => assemble(sanitize({ ...DEFAULT, ...o })));
const rnd = rng(+process.argv[2]), T = Date.now();
while (Date.now() - T < 40000) {
  const c = randomCourse(rnd, ['C', 'C', 'U', 'D', 'o', 'J', 'W', 'G', 'l', 'l', 's', 's'], 7); if (!c || /[UHJKo][LRlr]|U[lr]|C[LR]|[CJ]C/.test(c)) continue;
  const t = buildTrack(c); if (t.length > 35 || t.length < 26) continue;
  const w = t.box.x1 - t.box.x0, h = t.box.z1 - t.box.z0; if (w > 9.1 || h > 7) continue;
  console.log(c, t.length.toFixed(1), w.toFixed(1) + 'x' + h.toFixed(1), S.map(s => { const r = solo(t, s, 3, 1, 1, 40), k = r.car; return r.t < 1e6 ? r.t.toFixed(1) : (r.frac * 100 | 0) + '%' + t.seq[k.outPiece ?? 0]; }).join(' | '));
}
