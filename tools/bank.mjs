import { buildTrack, inspect } from '../js/sim/track.js';
import { assemble, DEFAULT } from '../js/data/parts.js';
import { solo, Race } from '../js/sim/race.js';
const mk = o => assemble({ ...DEFAULT, motor: 1, bat: 3, fr: 3, rr: 3, chassis: 2, ...o });
for (const [n, code] of [['bank', 'SssllsssllL'.slice(0, 5) + 'sssll'.slice(0,0) + 'sssll'], ['flat', 'SssLLsssLL']]) {
  console.log(n, code, inspect(code).ok); const t = buildTrack(code);
  for (const motor of [1, 3, 5]) for (const rh of [0, 1]) for (const fth of [0, 3, 6]) for (const lane of [0, 2]) {
    const r = solo(t, mk({ motor, rh, fth }), 6, lane, 3, 40), c = r.car;
    console.log(n, 'motor', motor, 'rh', rh, 'th', fth, 'lane', lane, r.frac.toFixed(2), 'v', c.maxV.toFixed(1), c.why || '', c.outV?.toFixed(1) || '', c.outSide || '', c.why ? c.log.slice(-9).map(l => (l[3] * 1000).toFixed(0)).join(',') : '');
  }
}
