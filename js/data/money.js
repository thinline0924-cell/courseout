// 賞金の使い道。どれも、使わなくても全部のレースに出られて、勝てる。使うと少し楽になるか、楽しみが増える
import { TABLES } from './parts.js';
import { COLL } from './prize.js';
import { addCell } from './cells.js';

// カプセルの中身を、自分の物にする
export function gain(st, c) { const g = c.give; if (!g) { st.got[c.key] = 1; return; } if (g.cell) addCell(st, ...g.cell); if (g.yen) st.yen += g.yen; if (g.tix) st.tix += g.tix; if (g.fuda) st.fuda = (st.fuda || 0) + g.fuda; if (g.care) for (const q of CARE) if (g.care[0] === '*' || g.care[0] === q.id) addCare(st, q.id, g.care[1]); }

// ---- 車の手入れ ---- 1つで3レースぶん。自分のレース(ふつうのレースとグランプリ)でだけ効く
export const CARE = [
  { id: 'oil', name: 'ギヤオイル', short: 'ギヤオイル', yen: 180, note: 'ギヤのむだが少し減り、最高速がわずかに伸びる。', f: s => ({ eta: Math.min(.95, s.eta + .015) }) },
  { id: 'wash', name: 'ベアリングクリーナー', short: 'クリーナー', yen: 180, note: '軸の抵抗が2割減る。', f: s => ({ tl: s.tl * .8 }) },
  { id: 'grip', name: 'タイヤクリーナー', short: 'タイヤクリーナー', yen: 150, note: 'タイヤが少し食いつく。', f: s => ({ mu: s.mu * 1.04 }) },
  { id: 'shine', name: '接点グリス', short: '接点グリス', yen: 200, note: '電気の通り道をみがく。立ち上がりが少し鋭くなる。', f: s => ({ Ri: s.Ri * .9 }) },
];
export const CAREN = 3;
export const careOn = st => CARE.filter(c => st.careUse?.[c.id] && st.care?.[c.id] > 0);
export const tended = (st, spec) => careOn(st).reduce((s, c) => ({ ...s, ...c.f(s) }), spec);
export function spendCare(st) { const L = careOn(st); for (const c of L) if (!--st.care[c.id]) st.careUse[c.id] = 0; return L; }
export const addCare = (st, id, n = CAREN) => { (st.care ??= {})[id] = (st.care[id] || 0) + n; };

// ---- ガレージの広さ ----
export const ROOMS = [[8, 0], [10, 2500], [12, 5000], [16, 10000]];
export const roomOf = st => ROOMS[st.room | 0][0], nextRoom = st => ROOMS[(st.room | 0) + 1];
export const freeSlot = st => { const n = roomOf(st), i = st.cars.findIndex((c, j) => !c && j < n); return i >= 0 ? i : st.cars.length < n ? st.cars.length : -1; };

// ---- 日替わりセール ---- まだ持っていないガチャのNの物が、1日3つだけ店に並ぶ。RとSRは、ガチャとメダル交換でだけ手に入る
export const DEAL = 1200;
const hash = s => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h % 2147483646 + 1; };
export function deals(st, key) {
  if (st.deal?.key !== key) { let r = hash('deal' + key); const R = () => (r = r * 16807 % 2147483647) / 2147483647, P = COLL.filter(c => c.t === 1 && !st.got[c.key]), L = []; while (P.length && L.length < 3) L.push(P.splice(Math.floor(R() * P.length), 1)[0].key); st.deal = { key, L }; }
  return st.deal.L.map(k => COLL.find(c => c.key === k)).filter(c => c?.t === 1).map(c => ({ c, yen: DEAL }));
}
// ---- 交換メダル ---- カプセルから出るメダルをためると、好きな物と取り替えられる
export const SWAP = [0, 6, 14, 36];

// ---- グランプリ ---- 3戦の合計点で決まる。3位でも参加費より多く戻るので、挑んで損はしない
export const GP = [
  { id: 'cho', foes: ['kazu', 'gen'], name: 'ローカルカップ', fee: 300, L: ['c0', 'd1', 'c2'], pay: [2400, 1200, 500], tix: 1, cup: 'cup1', note: '初級の3会場。' },
  { id: 'ken', foes: ['yoko', 'tencho'], name: '県大会', fee: 1000, L: ['c3', 'c5', 'c8'], pay: [6500, 3200, 1500], tix: 2, cup: 'cup2', note: 'ジャンプ、登り坂、芝。総合力が問われる3会場。' },
  { id: 'zen', foes: ['tencho', 'champ'], name: '全国大会', fee: 2500, L: ['c9', 'c10', 'c12'], pay: [16000, 8000, 3500], tix: 4, cup: 'cup3', note: 'ループと高い坂を含む、難易度の高い3会場。' },
];
export const GPT = [10, 6, 3];
export const gpOf = st => st.gp && GP.find(g => g.id === st.gp.id);
export const gpOpen = (st, i) => !i || !!st.got['deco:' + GP[i - 1].cup];
// order: 着順に並べた席(0 = 自分)、fin: 完走した席。返り値は、終わったときの順位(まだなら null)
export function gpAdd(st, order, fin) { const g = st.gp; order.forEach((s, p) => { if (fin[s]) g.pts[s] += GPT[p]; }); g.last = order.map((s, p) => [s, fin[s] ? GPT[p] : 0]); g.leg++; return g.leg < 3 ? null : gpRank(g).indexOf(0); }
export const gpRank = g => [0, 1, 2].sort((a, b) => g.pts[b] - g.pts[a] || a - b);
