// 電池は消耗品。いちばん下のマンガンだけは、いつでも新しい物が使える。ほかは1組ずつ減っていき、残りが少ないほど力が落ちる
import { TABLES } from './parts.js';
// 1組で流せる電気の量(アンペア秒)。強いモーターほど電流を食うので、早く空になる。並びは BATTERIES と同じ
export const LIFE = [Infinity, 320, 700, 560, 460, 440, 380, 500, 1000, 600, 900, 480, 600, 800, 1100];
export const FULL = i => ({ n: 1, left: 1 });
const bats = TABLES.bat;
export const cellHas = (st, i) => !i || (st.cells?.[i]?.n || 0) > 0;
export const cellLeft = (st, i) => !i ? 1 : st.cells?.[i]?.n ? st.cells[i].left : 0;
// 持ち物の印(got)は、組が残っているあいだだけ付ける。ガレージやパーツケースは、この印だけを見ればよい
const mark = (st, i) => { if (!i) return; if (cellHas(st, i)) st.got['bat:' + i] = 1; else delete st.got['bat:' + i]; };
export function addCell(st, i, n = 1) { if (!i || !bats[i]) return; const c = (st.cells ??= {})[i] ??= { n: 0, left: 1 }; if (!c.n) c.left = 1; c.n = Math.min(99, c.n + n); mark(st, i); }
// amp 秒ぶん使う。1組を使い切ると、残っていれば次の組へ替わる。ease は充電器を持っているときの減り方
export function drainCell(st, i, amps, ease = 1) {
  if (!i || !cellHas(st, i) || !(amps > 0)) return null; const c = st.cells[i], was = c.left; c.left -= amps * ease / LIFE[i]; let changed = 0;
  if (c.left <= .005) { c.n--; c.left = c.n > 0 ? 1 : 0; changed = 1; } mark(st, i); return { i, was, left: c.left, n: c.n, changed, gone: c.n <= 0 };
}
// 残りに合わせて弱った電池にする。新品なら何も変えない。w: 使った割合 0〜1
export const wear = w => ({ v: 1 - .05 * w ** 1.4, p: 1 - .75 * w, r: 1 + .55 * w });
export function aged(spec, left) { const w = Math.max(0, Math.min(1, 1 - left)); if (w < .001) return spec; const k = wear(w); return { ...spec, V0: spec.V0 * k.v, Vp: spec.Vp * k.p, Ri: spec.Ri * k.r, vmax: spec.vmax * (k.v - .02 * w) }; }
// 古い保存データの移しかえ: 開けてあった電池は、2組ずつ持っていることにする
export function firstCells(st) { if (st.cells) { for (let i = 1; i < bats.length; i++) mark(st, i); return; } st.cells = {}; let any = 0; for (let i = 1; i < bats.length; i++) if (st.got['bat:' + i]) { addCell(st, i, bats[i].rare ? 1 : 2); any = 1; } for (const m of st.cars) if (m?.bat && !st.cells[m.bat]) { addCell(st, m.bat, bats[m.bat].rare ? 1 : 2); any = 1; } if (!any) addCell(st, 1, 2); }
export const runsLeft = (st, i, use) => !i ? Infinity : cellHas(st, i) ? Math.max(1, Math.round(cellLeft(st, i) * LIFE[i] / Math.max(20, use))) : 0;
