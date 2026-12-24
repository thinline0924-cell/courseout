import { buildTrack, inspect, autoClose } from '../js/sim/track.js';
import { assemble, DEFAULT } from '../js/data/parts.js';
import { solo } from '../js/sim/race.js';
const base = 'SsssLLCssLL';
console.log(inspect(base).ok, inspect(base).end, autoClose('SsssLLC'), autoClose('SUsLsLCD'));
const st = assemble(DEFAULT); console.log('mass', st.mass, 'I', st.I, 'cg', st.cg, 'vmax', st.vmax, 'pull', st.pull);
const hot = { ...DEFAULT, motor: 5, bat: 3, comp: 3, tire: 1, fr: 4, rr: 4, fth: 4, rh: 1, chassis: 2 };
const lib = { flat: 'SsLLsLLs'.replace('SsLLsLLs', 'SsLLssLL'), LC: base };
for (const p of ['J', 'K', 'H', 'W', 'G', 'O']) { const c = autoClose('Ss' + p + 'ss'); lib[p] = 'Ss' + p + 'ss' + c; }
{ const c = autoClose('SsUsD'); lib.UD = 'SsUsD' + c; }
lib.bank = 'Ssssllsssll';
for (const [n, code] of Object.entries(lib)) {
  const t = buildTrack(code);
  for (const [nm, m] of [['std', DEFAULT], ['hot', hot], ['hot+brk', { ...hot, fb: 2, rb: 2, gap: 2, damp: 2 }]]) {
    const T0 = performance.now(), r = solo(t, assemble(m), 4), T1 = performance.now();
    const c = r.car;
    console.log(n.padEnd(5), nm.padEnd(8), 'len', t.length.toFixed(1), t.closed, 't', r.t.toFixed(2), 'frac', r.frac.toFixed(2), 'max', c.maxV.toFixed(2), 'avg', (t.length * 4 * r.frac / c.time).toFixed(2), c.why || '', c.dead ? t.seq[c.outPiece] + '<' + (t.seq[c.outFrom] || '') : '', 'air', Math.max(0, ...c.events.map(e => e.air)).toFixed(2), 'cpu', (T1 - T0).toFixed(0) + 'ms');
  }
}
