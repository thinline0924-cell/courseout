// 賞金、カプセル、飾り。どれも遊びの中だけのもので、実際のお金とはつながらない。
// カプセルは箱の中身が決まっていて、同じ物は二度出ない。全部引けば全部そろう
import { TABLES, PAINTS, PATTERNS, FINISH, DYES, sanitize } from './parts.js';
import { slotKey } from './shop.js';

export const TIER = ['', '並', '上', '特'], ODDS = [0, .58, .33, .09], SURE = 10; // 10個引くあいだに、特が残っていれば必ず1つ出る
const P1 = 32, PT1 = 15, F1 = 12; // ここから後ろの番号が、カプセルの物
const FNOTE = { 12: '見る角度で虹色に変わる銀。', 13: '濃い色の中に、星が光る。', 14: '貝を割って貼ったような、青緑と桃のかけら。', 15: '長い年月で銅に出る、緑のさび。' };
const PNOTE = ['花びらが後ろへ流れる。', '基板の線と部品。', '波の模様をすき間なく並べる。', '一点からひびが走る。', '鼻先と後ろの角から糸を張る。'];
const KIND = { body: 'ボディ', motor: 'モーター', bat: '電池', tire: 'タイヤ', rim: 'ホイール', comp: 'タイヤゴム', fr: 'ローラー', damp: 'マスダンパー', stay: '補強板', resin: 'シャーシの樹脂', shaft: '車軸', axle: '軸受け' };
const HEAVY = new Set(['body', 'chassis']);
// 作業台。0 は最初からある机
export const BENCHES = [
  { id: 'std', name: '木の机と緑のマット', note: '最初からある作業台。' },
  { id: 'urushi', t: 3, name: '黒漆の大机', note: '顔が映るまで磨いた漆に、金の継ぎ目。' },
  { id: 'neon', t: 3, name: '光る硝子の台', note: '硝子の下を、青と桃の線が走る。部屋は夜。' },
  { id: 'pit', t: 2, name: '整備場の鉄板台', note: '縞鋼板と黄色い縁。後ろの壁は工具棚。' },
  { id: 'marble', t: 2, name: '白い大理石の台', note: '灰色の筋が入った石。車の色がいちばんよく見える。' },
  { id: 'space', t: 3, name: '宇宙船の整備台', note: '窓の外に星。台の縁が青く光る。' },
];
export const CAPS = [
  ...Object.entries(KIND).flatMap(([slot, kind]) => TABLES[slot].map((p, i) => p.rare && { key: slotKey(slot, i), slot, i, t: p.rare, kind, name: p.name, note: p.note })).filter(Boolean),
  ...BENCHES.map((b, i) => b.t && { key: 'bench:' + i, bench: i, t: b.t, kind: '作業台', name: b.name, note: b.note }).filter(Boolean),
  ...FINISH.map((n, i) => i >= F1 && { key: 'fin:' + i, fin: i, t: 2, kind: '仕上げ', name: n, note: FNOTE[i] }).filter(Boolean),
  ...PATTERNS.map((n, i) => i >= PT1 && { key: 'pat:' + i, pat: i, t: 1, kind: '柄', name: n, note: PNOTE[i - PT1] }).filter(Boolean),
  ...PAINTS.map(([hex, n], i) => i >= P1 && { key: 'paint:' + i, paint: i, t: 1, kind: '塗料', name: n, hex, note: 'ボディにも、部品にも塗れる色。' }).filter(Boolean),
];
export const TOP = CAPS.filter(c => c.t === 3);
// その部品が、カプセルでだけ出る物か
export const isRare = (slot, i) => slot === 'fin' ? i >= F1 : slot === 'pat' ? i >= PT1 : slot === 'paint' ? i >= P1 : !!TABLES[slot]?.[i]?.rare;
export const capOf = (slot, i) => { const k = slot === 'paint' || slot === 'pat' ? slot + ':' + i : slotKey(slot, i); return CAPS.find(c => c.key === k); };
export const capHas = (got, slot, i) => !isRare(slot, i) || !!got[slot === 'paint' || slot === 'pat' ? slot + ':' + i : slotKey(slot, i)];

// 残りの中から1つ引く。miss は、特が出ないで続いている回数
export function draw(got, miss, rnd = Math.random) {
  const left = CAPS.filter(c => !got[c.key]); if (!left.length) return null; const n = t => left.filter(c => c.t === t);
  let L = miss >= SURE - 1 && n(3).length ? n(3) : null; if (!L) { const w = [1, 2, 3].map(t => n(t).length ? ODDS[t] : 0); let r = rnd() * w.reduce((a, b) => a + b, 0), t = 0; while (t < 2 && (r -= w[t]) >= 0) t++; while (!n(t + 1).length) t = (t + 2) % 3; L = n(t + 1); }
  return L[Math.min(L.length - 1, Math.floor(rnd() * L.length))];
}
// いまの残りから見た、それぞれの出やすさ(割合)
export const chances = got => { const w = [1, 2, 3].map(t => CAPS.some(c => c.t === t && !got[c.key]) ? ODDS[t] : 0), s = w.reduce((a, b) => a + b, 0) || 1; return w.map(x => x / s); };

// 持っていないカプセルの物を、いちばん近い普通の物へ替える。もらったコードや、借りた車に使う
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), nearPaint = i => { const a = rgb(PAINTS[i][0]); let b = 0, d = 1e9; for (let k = 0; k < P1; k++) { const c = rgb(PAINTS[k][0]), e = c.reduce((s, v, j) => s + (v - a[j]) ** 2, 0); if (e < d) { d = e; b = k; } } return b; };
export function plain(m, got = {}) {
  const o = { ...m }; let n = 0; const sw = (k, v) => { if (o[k] !== v) { o[k] = v; n++; } };
  for (const slot of Object.keys(TABLES)) if (slot !== 'dpos' && !capHas(got, slot, o[slot])) { const f = /^(fu|ru|ms)$/.test(slot), p = TABLES[slot][o[slot]]; sw(slot, p.like + (f ? 1 : 0)); }
  for (const k of ['c1', 'c2', 'c3']) if (!capHas(got, 'paint', o[k])) sw(k, nearPaint(o[k])); for (const [k] of DYES) if (o[k] && !capHas(got, 'paint', o[k] - 1)) sw(k, nearPaint(o[k] - 1) + 1);
  if (!capHas(got, 'pat', o.pat)) sw('pat', [14, 11, 9, 2, 11][o.pat - PT1]); if (!capHas(got, 'fin', o.fin)) sw('fin', [2, 1, 5, 11][o.fin - F1]); return { m: sanitize(o), n };
}
export const rares = m => [...Object.keys(TABLES).filter(k => k !== 'dpos' && isRare(k, m[k])), ...(isRare('fin', m.fin) ? ['fin'] : [])];

// ---- 賞金で買う物 ----
export const TICKET = 500, TEN = 4500;
export const DECOS = [
  { id: 'neko', name: '招き猫', yen: 800, note: '右手を上げている。金運の猫。' }, { id: 'radio', name: '古いラジオ', yen: 900, note: '布張りで、目盛りが光る。' }, { id: 'bonsai', name: '小さな松の盆栽', yen: 1200, note: '青い鉢に、曲がった幹。' },
  { id: 'fan', name: '卓上扇風機', yen: 1000, note: '羽根がゆっくり回る。' }, { id: 'lamp', name: '腕の曲がる電気スタンド', yen: 1400, note: '手もとをあたたかい色で照らす。' }, { id: 'sign', name: '赤青の信号機', yen: 1600, note: 'スタートの信号の、小さな模型。' },
  { id: 'trophy', name: '銀のカップ', yen: 2500, note: '取っ手が二つ。台に名札が付く。' }, { id: 'train', name: '蒸気機関車の置物', yen: 1800, note: '短い線路に乗せた、手のひら大の機関車。' }, { id: 'cola', name: '瓶とガラスのコップ', yen: 600, note: '休けい用。' }, { id: 'robo', name: 'ブリキのロボット', yen: 2000, note: '胸の窓が光る。' },
];
export const CASES = [
  { id: 'blue', name: '青と透明の箱', note: '最初からある部品箱。' }, { id: 'red', name: '赤い工具箱', yen: 1200, note: '赤い枠に、透明のふた。', c: ['#c81e1a', '#1c1d20'] }, { id: 'black', name: '黒と金の箱', yen: 2200, note: '黒い枠に、金の留め具。', c: ['#1a1b1e', '#d9a520'], tint: '#e8dcc0' },
  { id: 'wood', name: '木の道具箱', yen: 1800, note: '飴色の板を組んだ皿。', c: ['#9a6230', '#5c3416'], wood: 1 }, { id: 'pink', name: '桃色と水色の箱', yen: 1200, note: '桃色の皿、水色の留め具。', c: ['#e66f9c', '#49b3d6'], tint: '#ffe4f0' }, { id: 'mili', name: '濃い緑の箱', yen: 1500, note: '濃い緑の枠に、白い文字。', c: ['#4e5b3a', '#26301c'], tint: '#dfe6d0' }, { id: 'silver', name: '銀のアルミ箱', yen: 2800, note: '角に金具の付いた、運搬用の箱。', c: ['#b9bfc5', '#3a3d43'], metal: 1 },
];
export const MATS = [{ id: 'green', name: '緑のマット', c: '#1c6a4c' }, { id: 'navy', name: '紺のマット', yen: 500, c: '#1c3460' }, { id: 'red', name: '赤のマット', yen: 500, c: '#8a1f22' }, { id: 'black', name: '黒のマット', yen: 700, c: '#232529' }, { id: 'pink', name: '桃色のマット', yen: 700, c: '#c2557c' }, { id: 'white', name: '白のマット', yen: 900, c: '#c9cfcd' }];
export const GOODS = [...DECOS.map((d, i) => ({ ...d, key: 'deco:' + d.id, set: 'deco', i })), ...CASES.map((d, i) => ({ ...d, key: 'case:' + d.id, set: 'case', i })), ...MATS.map((d, i) => ({ ...d, key: 'mat:' + d.id, set: 'mat', i }))];
export const SEATS = 3; // 飾りを置ける数

// 着順ごとの賞金
export const PURSE = { cup: [800, 400, 200], net: [500, 350, 250, 150, 100], out: 50, first: 700, tour: 2000 };
export const cupPrize = (place, finished, firstWin) => (finished ? PURSE.cup[place] || 100 : PURSE.out) + (firstWin ? PURSE.first : 0);
