import { randomCourse, buildTrack } from '../js/sim/track.js';
import { rng } from '../js/sim/car.js';
const want = { 2: ['CHG', 3, 12, 15], 3: ['CWJ', 4, 13, 17], 4: ['CUDL', 5, 15, 20], 5: ['CllrrKs', 4, 15, 20], 6: ['CsssJssH', 4, 16, 22], 7: ['CWWWR', 6, 17, 22], 8: ['CGGKG', 6, 15, 20], 9: ['COHll', 5, 17, 23], 10: ['CUDJWs', 7, 20, 26], 11: ['CUKDllJ', 7, 21, 27], 12: ['CCUDoJWGll', 7, 27, 36] };
const rnd = rng(+process.argv[2] || 5);
for (const [k, [sp, f, a, b]] of Object.entries(want)) {
  let best = null, bs = 1e9;
  for (let i = 0; i < 25; i++) {
    const c = randomCourse(rnd, sp, f); if (!c) continue; const t = buildTrack(c); const w = t.box.x1 - t.box.x0, h = t.box.z1 - t.box.z0;
    if (t.length < a || t.length > b) continue; const s = w * h / t.length + Math.abs(Math.log(w / h / 1.5)) * 1.2 - (new Set(c)).size * .1; if (s < bs) bs = s, best = [c, t.length.toFixed(1), w.toFixed(1) + 'x' + h.toFixed(1)];
  }
  console.log(k, best);
}
