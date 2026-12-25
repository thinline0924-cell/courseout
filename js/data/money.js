// 賞金の使い道。どれも、使わなくても全部のレースに出られて、勝てる。使うと少し楽になるか、楽しみが増える
import { TABLES } from './parts.js';
import { COLL } from './prize.js';
import { addCell } from './cells.js';

// カプセルの中身を、自分の物にする
export function gain(st, c) { const g = c.give; if (!g) { st.got[c.key] = 1; return; } if (g.cell) addCell(st, ...g.cell); if (g.yen) st.yen += g.yen; if (g.tix) st.tix += g.tix; if (g.fuda) st.fuda = (st.fuda || 0) + g.fuda; if (g.care) for (const q of CARE) if (g.care[0] === '*' || g.care[0] === q.id) addCare(st, q.id, g.care[1]); }

// ---- 車の手入れ ---- 1つで3レースぶん。自分のレース(ふつうのレースと選手権)でだけ効く
export const CARE = [
  { id: 'oil', name: 'さらさらのギヤ油', short: 'ギヤ油', yen: 180, note: '歯車のむだが少し減り、最高速がわずかに伸びる。', f: s => ({ eta: Math.min(.95, s.eta + .015) }) },
  { id: 'wash', name: '軸受けの洗浄液', short: '洗浄液', yen: 180, note: '軸の抵抗が2割減る。', f: s => ({ tl: s.tl * .8 }) },
  { id: 'grip', name: 'タイヤの汚れ落とし', short: '汚れ落とし', yen: 150, note: 'タイヤが少し食いつく。', f: s => ({ mu: s.mu * 1.04 }) },
  { id: 'shine', name: '接点みがき', short: '接点みがき', yen: 200, note: '電気の通り道をみがく。立ち上がりが少し鋭くなる。', f: s => ({ Ri: s.Ri * .9 }) },
];
export const CAREN = 3;
export const careOn = st => CARE.filter(c => st.careUse?.[c.id] && st.care?.[c.id] > 0);
export const tended = (st, spec) => careOn(st).reduce((s, c) => ({ ...s, ...c.f(s) }), spec);
export function spendCare(st) { const L = careOn(st); for (const c of L) if (!--st.care[c.id]) st.careUse[c.id] = 0; return L; }
export const addCare = (st, id, n = CAREN) => { (st.care ??= {})[id] = (st.care[id] || 0) + n; };

// ---- 車庫の広さ ----
export const ROOMS = [[8, 0], [10, 2500], [12, 5000], [16, 10000]];
export const roomOf = st => ROOMS[st.room | 0][0], nextRoom = st => ROOMS[(st.room | 0) + 1];
export const freeSlot = st => { const n = roomOf(st), i = st.cars.findIndex((c, j) => !c && j < n); return i >= 0 ? i : st.cars.length < n ? st.cars.length : -1; };

// ---- 掘り出し物 ---- まだ持っていないカプセルの物が、1日3つだけ店に並ぶ
export const DEAL = [0, 1200, 3000, 8000];
const hash = s => { let h = 7; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h % 2147483646 + 1; };
export function deals(st, key) {
  if (st.deal?.key !== key) { let r = hash('deal' + key); const R = () => (r = r * 16807 % 2147483647) / 2147483647, L = []; for (const w of [[1, 1], [1, 2], [2, 3]]) { const t = w[R() < .5 ? 0 : 1]; for (const k of [t, 1, 2, 3]) { const P = COLL.filter(c => c.t === k && !st.got[c.key] && !L.includes(c.key)); if (P.length) { L.push(P[Math.floor(R() * P.length)].key); break; } } } st.deal = { key, L }; }
  return st.deal.L.map(k => COLL.find(c => c.key === k)).filter(Boolean).map(c => ({ c, yen: DEAL[c.t] }));
}
// ---- 引き換え札 ---- カプセルから出る札をためると、好きな物と取り替えられる
export const SWAP = [0, 6, 14, 36];

// ---- 選手権 ---- 3戦の合計点で決まる。3位でも参加費より多く戻るので、挑んで損はしない
export const GP = [
  { id: 'cho', foes: ['kazu', 'gen'], name: '町内杯', fee: 300, L: ['c0', 'd1', 'c2'], pay: [2400, 1200, 500], tix: 1, cup: 'cup1', note: '近所の3会場。はじめての選手権に。' },
  { id: 'ken', foes: ['yoko', 'tencho'], name: '県選手権', fee: 1000, L: ['c3', 'c5', 'c8'], pay: [6500, 3200, 1500], tix: 2, cup: 'cup2', note: '跳ぶ、登る、芝を抜ける。1台で全部こなせるか。' },
  { id: 'zen', foes: ['tencho', 'champ'], name: '全国選手権', fee: 2500, L: ['c9', 'c10', 'c12'], pay: [16000, 8000, 3500], tix: 4, cup: 'cup3', note: '縦の輪、高い坂、最後は大食堂。相手は手加減しない。' },
];
export const GPT = [10, 6, 3];
export const gpOf = st => st.gp && GP.find(g => g.id === st.gp.id);
export const gpOpen = (st, i) => !i || !!st.got['deco:' + GP[i - 1].cup];
// order: 着順に並べた席(0 = 自分)、fin: 完走した席。返り値は、終わったときの順位(まだなら null)
export function gpAdd(st, order, fin) { const g = st.gp; order.forEach((s, p) => { if (fin[s]) g.pts[s] += GPT[p]; }); g.last = order.map((s, p) => [s, fin[s] ? GPT[p] : 0]); g.leg++; return g.leg < 3 ? null : gpRank(g).indexOf(0); }
export const gpRank = g => [0, 1, 2].sort((a, b) => g.pts[b] - g.pts[a] || a - b);
