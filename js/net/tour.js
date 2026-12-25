// トーナメントの組み合わせ。1対1の試合を、5レーンのコースで2つ同時に走らせる(1回に4台)
// p: 参加者 [端末の番号(CPUは空), 名前, 車のコード] / w: 終わった試合の勝者(p の番号) / k: 次に走る回
export const PLAN = {
  4: { m: [[0, 1], [2, 3], ['w0', 'w1'], ['l0', 'l1']], h: [[0, 1], [2, 3]], n: ['準決勝', '準決勝', '決勝', '3位決定戦'], r: [[0, 1], [2, 3]] },
  8: { m: [[0, 1], [2, 3], [4, 5], [6, 7], ['w0', 'w1'], ['w2', 'w3'], ['w4', 'w5'], ['l4', 'l5']], h: [[0, 1], [2, 3], [4, 5], [6, 7]], n: ['準々決勝', '準々決勝', '準々決勝', '準々決勝', '準決勝', '準決勝', '決勝', '3位決定戦'], r: [[0, 1, 2, 3], [4, 5], [6, 7]] },
};
// 試合 i の2人。まだ決まっていない側は null
export function pair(t, i) { return PLAN[t.n].m[i].map(q => { if (typeof q === 'number') return q; const j = +q.slice(1), w = t.w[j]; if (w === undefined || w === null) return null; return q[0] === 'w' ? w : pair(t, j).find(x => x !== w) ?? null; }); }
export const heat = t => t.k < PLAN[t.n].h.length ? PLAN[t.n].h[t.k] : null;
export const over = t => t.k >= PLAN[t.n].h.length;
// 1〜4位の p の番号
export const places = t => { const f = PLAN[t.n].m.length - 2; if (!over(t)) return []; const o = i => { const w = t.w[i]; return [w, pair(t, i).find(x => x !== w)]; }; return [...o(f), ...o(f + 1)]; };
// 届いた組み合わせを、決まった形だけに直す
export function cleanTour(t, text) {
  if (!t || (t.n !== 4 && t.n !== 8) || !Array.isArray(t.p) || t.p.length !== t.n || !Array.isArray(t.w)) return null; const P = PLAN[t.n], k = Number.isInteger(t.k) && t.k >= 0 && t.k <= P.h.length ? t.k : 0; if (!t.p.every(q => Array.isArray(q) && q.length >= 3)) return null;
  const o = { n: t.n, k, p: t.p.map(q => [text(q[0], 64), text(q[1], 12) || 'ななし', text(q[2], 80)]), w: [] }; for (const h of P.h.slice(0, k)) for (const i of h) { const w = t.w[i]; if (!pair(o, i).includes(w) || w === null) return null; o.w[i] = w; } return o;
}
