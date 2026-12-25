// 相手の車を規定に合わせる。合わせただけで完走できなければ、少しずつおとなしい組み方へ寄せる
import { GEARS, CHASSIS, assemble, sanitize, encode } from '../data/parts.js';
import { fit } from '../data/regs.js';
import { solo } from './race.js';

const lower = m => { const g = CHASSIS[m.chassis].gears.filter(i => GEARS[i].r > GEARS[m.gear].r + .01).sort((a, b) => GEARS[a].r - GEARS[b].r); return g.length ? g[0] : m.gear; };
export function ladder(m0, r) {
  const L = [], seen = new Set(), add = m => { const f = fit(sanitize(m), r); if (!f) return m; const k = encode(f); if (!seen.has(k)) { seen.add(k); L.push(f); } return m; };
  let m = add({ ...m0 }); m = add({ ...m, ru: m.ru || m.rr + 1, stab: m.stab || 6 }); m = add({ ...m, fth: Math.min(6, m.fth + 1), rb: m.rb || 2, gap: Math.min(m.gap, 2) });
  m = add({ ...m, gear: lower(m), fb: m.fb || 9, damp: m.damp || 2 }); m = add({ ...m, motor: 3, gap: 1 }); m = add({ ...m, motor: 1, gear: lower(m), fr: 9, rr: 9, ru: 10, fth: 5 }); add({ ...m, motor: 11, gear: 4, fr: 1, rr: 1, ru: 2, bat: 1, rb: 1, fth: 4 }); m = { ...m, motor: 11, gear: 5, chassis: 0, tire: 1, comp: 1, fr: 3, rr: 3, ru: 4, bat: 1, rb: 0, fb: 0, damp: 0, stab: 0, rim: 0, stay: 0 }; add(m); add({ ...m, gear: 4, motor: 1, fr: 9, rr: 9, ru: 10, rb: 1, gap: 2 }); add({ ...m, gear: 6 }); add({ ...m, gear: 5, motor: 1, fr: 1, rr: 1, ru: 2, rb: 2, gap: 1, fth: 6 });
  // 宙返りは、逆に勢いが足りないと落ちる。抵抗を減らし、軽くした組み方もためす
  for (const o of [{}, { rb: 1, gap: 2, stab: 6 }, { fr: 9, rr: 9, ru: 10, stab: 6 }]) for (const motor of [m0.motor, 5, 3, 1, 14, 0]) for (const gear of [1, 2, 3]) add({ ...m0, motor, gear, bat: 9, fr: 3, rr: 3, ru: 4, fth: 3, tire: 1, comp: 2, rim: 1, axle: 5, shaft: 6, stay: 0, damp: 0, flap: 0, fb: 0, rb: 0, body: 7, ...o }); return L;
}
export function tame(track, m, r, laps, tries = [[0, 5], [1, 9], [2, 14]], need = 2, max = 99) {
  const L = ladder(m, r).slice(0, max); let best = L[0], far = -1;
  for (const q of L) { const s = assemble(q); let ok = 0, sum = 0, n = 0; for (const [lane, seed] of tries) { const x = solo(track, s, laps, lane, seed, 90); n++; sum += Math.min(1, x.frac); if (x.t < 1e6) ok++; if (ok >= need || ok + tries.length - n < need) break; } if (ok >= need) return { m: q, ok: true }; if (sum / n > far) { far = sum / n; best = q; } }
  return best ? { m: best, ok: false } : null;
}
