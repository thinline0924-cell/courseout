// 賞金、カプセル、飾り。どれも遊びの中だけのもので、実際のお金とはつながらない。
// カプセルの部品や飾りは、同じ物は二度出ない。電池や手入れ用品、賞金、引き換え札は使うと減るので、何度でも出る。だから回し続けても、はずれにも品切れにもならない
import { TABLES, PAINTS, PATTERNS, FINISH, DYES, sanitize } from './parts.js';
import { slotKey } from './shop.js';

export const TIER = ['', '並', '上', '特'], ODDS = [0, .58, .33, .09], SURE = 10; // 10個引くあいだに、特が残っていれば必ず1つ出る
const P1 = 32, PT1 = 15, F1 = 12; // ここから後ろの番号が、カプセルの物
const FNOTE = { 12: '見る角度で虹色に変わる銀。', 13: '濃い色の中に、星が光る。', 14: '貝を割って貼ったような、青緑と桃のかけら。', 15: '長い年月で銅に出る、緑のさび。', 16: '炭素のかけらを型で押し固めた、まだらの黒。地の色がうっすら乗る。', 17: '焼いて色を出した金属。金、紫、青が順に並ぶ。', 18: '薄い金箔を一枚ずつ貼り、はがれ目から地の色がのぞく。', 19: '溶けた銀が流れて、そのまま固まったような面。', 20: '暗いところで、柄の色の粒が光る。', 21: '前から後ろへ、地の色が柄の色に変わっていく。' };
const PNOTE = ['花びらが後ろへ流れる。', '基板の線と部品。', '波の模様をすき間なく並べる。', '一点からひびが走る。', '鼻先と後ろの角から糸を張る。', '市松の四角が、中ほどで消えていく。', '大小の歯車がかみ合って並ぶ。', '三色の三角で割った面。', '後ろから前へ、光の筋が集まる。', '左右から爪のような縞が入る。', '星を線で結んだ、三つの星座。', '山の地図のような輪。', '屋根いっぱいのゼッケンと、前の二本線。'];
const KIND = { body: 'ボディ', motor: 'モーター', bat: '電池', tire: 'タイヤ', rim: 'ホイール', comp: 'タイヤゴム', fr: 'ローラー', damp: 'マスダンパー', stay: '補強板', resin: 'シャーシの樹脂', shaft: '車軸', axle: '軸受け', gear: 'ギヤ', fb: 'ブレーキ', stab: 'スタビライザー', flap: '振り子ダンパー', euro: '可動バンパー' };
const HEAVY = new Set(['body', 'chassis']);
// 作業台。0 は最初からある机
export const BENCHES = [
  { id: 'std', name: '木の机と緑のマット', note: '最初からある作業台。' },
  { id: 'urushi', t: 3, name: '黒漆の大机', note: '顔が映るまで磨いた漆に、金の継ぎ目。' },
  { id: 'neon', t: 3, name: '光る硝子の台', note: '硝子の下を、青と桃の線が走る。部屋は夜。' },
  { id: 'pit', t: 2, name: '整備場の鉄板台', note: '縞鋼板と黄色い縁。後ろの壁は工具棚。' },
  { id: 'marble', t: 2, name: '白い大理石の台', note: '灰色の筋が入った石。車の色がいちばんよく見える。' },
  { id: 'space', t: 3, name: '宇宙船の整備台', note: '窓の外に星。台の縁が青く光る。' },
  { id: 'sakura', t: 2, name: '桜の一枚板', note: '白木の台に花びらが散る。後ろは満開の桜。' },
  { id: 'aqua', t: 3, name: '水族館の硝子台', note: '台の下を光がゆれる。後ろは大きな水槽。' },
  { id: 'kin', t: 3, name: '金屏風の間', note: '金箔の台と、松を描いた金の屏風。' },
  { id: 'yogan', t: 3, name: '溶岩の作業台', note: '黒い岩の割れ目が赤く光る。後ろは火口。' },
];
// ---- 賞金で買う物 ----
export const TICKET = 500, TEN = 4500;
export const DECOS = [
  { id: 'neko', name: '招き猫', yen: 800, note: '右手を上げている。金運の猫。' }, { id: 'radio', name: '古いラジオ', yen: 900, note: '布張りで、目盛りが光る。' }, { id: 'bonsai', name: '小さな松の盆栽', yen: 1200, note: '青い鉢に、曲がった幹。' },
  { id: 'fan', name: '卓上扇風機', yen: 1000, note: '羽根がゆっくり回る。' }, { id: 'lamp', name: '腕の曲がる電気スタンド', yen: 1400, note: '手もとをあたたかい色で照らす。' }, { id: 'sign', name: '赤青の信号機', yen: 1600, note: 'スタートの信号の、小さな模型。' },
  { id: 'trophy', name: '銀のカップ', yen: 2500, note: '取っ手が二つ。台に名札が付く。' }, { id: 'train', name: '蒸気機関車の置物', yen: 1800, note: '短い線路に乗せた、手のひら大の機関車。' }, { id: 'cola', name: '瓶とガラスのコップ', yen: 600, note: '休けい用。' }, { id: 'robo', name: 'ブリキのロボット', yen: 2000, note: '胸の窓が光る。' },
  { id: 'daruma', t: 1, name: '赤いだるま', note: '片目が入っている。勝ったらもう片方。' }, { id: 'rocket', t: 2, name: '銀のロケット', note: '赤い羽根が三枚。発射台つき。' }, { id: 'globe', t: 2, name: '光る地球儀', note: '夜の町の明かりがともり、ゆっくり回る。' }, { id: 'kabuto', t: 3, name: '黒漆の兜', note: '金の前立てが付いた、置物の兜。' },
  { id: 'cup1', won: '町内杯', name: '町内杯のカップ', note: '町内杯で優勝するともらえる。' }, { id: 'cup2', won: '県選手権', name: '県選手権の優勝杯', note: '県選手権で優勝するともらえる。' }, { id: 'cup3', won: '全国選手権', name: '全国の大優勝杯', note: '全国選手権で優勝するともらえる。いちばん大きい。' },
];
export const CASES = [
  { id: 'blue', name: '青と透明の箱', note: '最初からある部品箱。' }, { id: 'red', name: '赤い工具箱', yen: 1200, note: '赤い枠に、透明のふた。', c: ['#c81e1a', '#1c1d20'] }, { id: 'black', name: '黒と金の箱', yen: 2200, note: '黒い枠に、金の留め具。', c: ['#1a1b1e', '#d9a520'], tint: '#e8dcc0' },
  { id: 'wood', name: '木の道具箱', yen: 1800, note: '飴色の板を組んだ皿。', c: ['#9a6230', '#5c3416'], wood: 1 }, { id: 'pink', name: '桃色と水色の箱', yen: 1200, note: '桃色の皿、水色の留め具。', c: ['#e66f9c', '#49b3d6'], tint: '#ffe4f0' }, { id: 'mili', name: '濃い緑の箱', yen: 1500, note: '濃い緑の枠に、白い文字。', c: ['#4e5b3a', '#26301c'], tint: '#dfe6d0' }, { id: 'silver', name: '銀のアルミ箱', yen: 2800, note: '角に金具の付いた、運搬用の箱。', c: ['#b9bfc5', '#3a3d43'], metal: 1 },
  { id: 'carbon', t: 3, name: '炭素繊維の箱', note: '炭素の板で組んだ箱に、赤い留め具。', c: ['#24262b', '#d7261e'], tint: '#c9ced6', carbon: 1 }, { id: 'yuyake', t: 2, name: '夕焼け色の箱', note: '橙の皿と紫の留め具。ふたも夕焼け色。', c: ['#e8762c', '#6a3a96'], tint: '#ffd2a8' },
];
export const MATS = [{ id: 'green', name: '緑のマット', c: '#1c6a4c' }, { id: 'navy', name: '紺のマット', yen: 500, c: '#1c3460' }, { id: 'red', name: '赤のマット', yen: 500, c: '#8a1f22' }, { id: 'black', name: '黒のマット', yen: 700, c: '#232529' }, { id: 'pink', name: '桃色のマット', yen: 700, c: '#c2557c' }, { id: 'white', name: '白のマット', yen: 900, c: '#c9cfcd' }, { id: 'violet', t: 1, name: '紫のマット', c: '#4a2f78' }, { id: 'amber', t: 1, name: '琥珀色のマット', c: '#a8691c' }];
export const GOODS = [...DECOS.map((d, i) => ({ ...d, key: 'deco:' + d.id, set: 'deco', i })), ...CASES.map((d, i) => ({ ...d, key: 'case:' + d.id, set: 'case', i })), ...MATS.map((d, i) => ({ ...d, key: 'mat:' + d.id, set: 'mat', i }))];
export const SEATS = 3; // 飾りを置ける数

// 測る道具。針の速度計は最初からある
export const TOOLS = [
  { id: 'hari', name: '針の速度計', note: '最初からある道具。最高速を針で読む。' },
  { id: 'digi', t: 2, kind: '速度計', name: '数字の速度計', note: '最高速のほかに、車輪の回転数、電流、速さが乗るまでの秒数が出る。' },
  { id: 'hikari', t: 3, kind: '速度計', name: '光る大型速度計', note: '加速の線を、前に測った車と重ねて見られる。電池があと何回もつかも出る。' },
  { id: 'juden', t: 2, kind: '充電器', name: '急速充電器', note: '充電できる電池の減り方が、半分になる。持っているだけで効く。' },
];
// 車の後ろに出る光
export const TRAILS = [{ name: 'なし' }, { t: 1, name: '白い煙の尾', note: '速いほど長くのびる。' }, { t: 2, name: '青い光の尾', note: '二本の青い線が後ろに残る。' }, { t: 2, name: '火の粉', note: '後輪から赤い粒が散る。' }, { t: 2, name: '花びら', note: '桃色の花びらが舞う。' }, { t: 3, name: '虹の帯', note: '七色の帯を引いて走る。' }];
export const CAPS = [
  ...Object.entries(KIND).flatMap(([slot, kind]) => TABLES[slot].map((p, i) => p.rare && { key: slotKey(slot, i), slot, i, t: p.rare, kind, name: p.name, note: p.note })).filter(Boolean),
  ...BENCHES.map((b, i) => b.t && { key: 'bench:' + i, bench: i, t: b.t, kind: '作業台', name: b.name, note: b.note }).filter(Boolean),
  ...FINISH.map((n, i) => i >= F1 && { key: 'fin:' + i, fin: i, t: 2, kind: '仕上げ', name: n, note: FNOTE[i] }).filter(Boolean),
  ...PATTERNS.map((n, i) => i >= PT1 && { key: 'pat:' + i, pat: i, t: 1, kind: '柄', name: n, note: PNOTE[i - PT1] }).filter(Boolean),
  ...TOOLS.map((q, i) => q.t && { key: 'tool:' + q.id, tool: i, t: q.t, kind: q.kind, name: q.name, note: q.note }).filter(Boolean),
  ...TRAILS.map((q, i) => q.t && { key: 'trail:' + i, trail: i, t: q.t, kind: '走りの光', name: q.name, note: q.note }).filter(Boolean),
  ...GOODS.filter(q => q.t).map(q => ({ key: q.key, good: q, t: q.t, kind: { deco: '飾り', case: '部品箱', mat: 'マット' }[q.set], name: q.name, note: q.note || '作業台に敷くマット。' })),
  ...PAINTS.map(([hex, n], i) => i >= P1 && { key: 'paint:' + i, paint: i, t: 1, kind: '塗料', name: n, hex, note: 'ボディにも、部品にも塗れる色。' }).filter(Boolean),
];
// 何度でも出る物。そろえる数には入れない。どれも、もらって損のない物だけ
for (const c of CAPS) if (c.slot === 'bat') { c.again = 1; c.give = { cell: [c.i, 1] }; c.note += '1組入り。'; }
const rep = (id, t, kind, name, note, give) => ({ key: 'rep:' + id, rep: id, again: 1, t, kind, name, note, give });
CAPS.push(
  rep('al', 1, '電池', 'アルカリ電池の2組パック', '走りこみ用に、まとめて。', { cell: [1, 2] }), rep('nh', 1, '電池', '充電池の2組パック', '長くもつニッケル水素が2組。', { cell: [2, 2] }), rep('nc', 1, '電池', 'ニッカドの2組パック', '力の強い充電池が2組。', { cell: [5, 2] }),
  rep('oil', 1, '手入れ', 'ギヤ油の小びん', '3レースぶん。歯車がよく回る。', { care: ['oil', 3] }), rep('wash', 1, '手入れ', '軸受けの洗浄液', '3レースぶん。軸の抵抗が減る。', { care: ['wash', 3] }), rep('grip', 1, '手入れ', 'タイヤの汚れ落とし', '3レースぶん。タイヤがよく食いつく。', { care: ['grip', 3] }), rep('shine', 1, '手入れ', '接点みがき', '3レースぶん。電気の通りがよくなる。', { care: ['shine', 3] }),
  rep('y1', 1, '賞金', '500円のぽち袋', '回した分が、そのまま戻る。', { yen: 500 }), rep('f1', 1, '引き換え札', '引き換え札 1枚', '店で、好きなカプセルの品と替えられる。', { fuda: 1 }),
  rep('nh2', 2, '電池', '大容量電池の2組パック', 'いちばん長くもつ充電池が2組。', { cell: [8, 2] }), rep('np2', 2, '電池', '競技用電池の2組パック', '力の強い充電池が2組。', { cell: [9, 2] }), rep('set', 2, '手入れ', '手入れ用品のひとそろい', '4種類が、3レースぶんずつ。', { care: ['*', 3] }),
  rep('y2', 2, '賞金', '1,500円の祝儀袋', '券3枚ぶんの賞金。', { yen: 1500 }), rep('x2', 2, 'カプセル券', 'カプセル券 3枚つづり', 'もう3回、まわせる。', { tix: 3 }), rep('f2', 2, '引き換え札', '引き換え札 3枚', '店で、好きなカプセルの品と替えられる。', { fuda: 3 }),
  rep('y3', 3, '賞金', '5,000円の大入り袋', '券10枚ぶんの賞金。', { yen: 5000 }), rep('x3', 3, 'カプセル券', 'カプセル券 11枚つづり', 'まだまだ、まわせる。', { tix: 11 }), rep('f3', 3, '引き換え札', '引き換え札 10枚', '店で、好きなカプセルの品と替えられる。', { fuda: 10 }),
);
export const COLL = CAPS.filter(c => !c.again), TOP = CAPS.filter(c => c.t === 3), AGAIN = [0, .55, .4, .25]; // AGAIN: 珍しさごとの、何度でも出る物の割合
// その部品が、カプセルでだけ出る物か
export const isRare = (slot, i) => slot === 'fin' ? i >= F1 : slot === 'pat' ? i >= PT1 : slot === 'paint' ? i >= P1 : !!TABLES[slot]?.[i]?.rare;
export const capOf = (slot, i) => { const k = slot === 'paint' || slot === 'pat' ? slot + ':' + i : slotKey(slot, i); return CAPS.find(c => c.key === k); };
export const capHas = (got, slot, i) => !isRare(slot, i) || !!got[slot === 'paint' || slot === 'pat' ? slot + ':' + i : slotKey(slot, i)];

// 1つ引く。miss は、特が出ないで続いている回数。同じ珍しさの中で、まだ持っていない物と、何度でも出る物とを、決まった割合で混ぜる。10個めの保証では、持っていない物を出す
export function draw(got, miss, rnd = Math.random) {
  const left = CAPS.filter(c => c.again || !got[c.key]), n = t => left.filter(c => c.t === t);
  const sure = miss >= SURE - 1; let L = sure ? n(3) : null, T = 3; if (!L) { const w = [1, 2, 3].map(t => n(t).length ? ODDS[t] : 0); let r = rnd() * w.reduce((a, b) => a + b, 0), t = 0; while (t < 2 && (r -= w[t]) >= 0) t++; while (!n(t + 1).length) t = (t + 2) % 3; L = n(T = t + 1); }
  const news = L.filter(c => !c.again), cell = L.filter(c => c.again); L = !news.length ? cell : cell.length && !sure && rnd() < AGAIN[T] ? cell : news; return L[Math.min(L.length - 1, Math.floor(rnd() * L.length))];
}
// いまの残りから見た、それぞれの出やすさ(割合)
export const chances = got => { const w = [1, 2, 3].map(t => CAPS.some(c => c.t === t && (c.again || !got[c.key])) ? ODDS[t] : 0), s = w.reduce((a, b) => a + b, 0) || 1; return w.map(x => x / s); };

// 持っていないカプセルの物を、いちばん近い普通の物へ替える。もらったコードや、借りた車に使う
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), nearPaint = i => { const a = rgb(PAINTS[i][0]); let b = 0, d = 1e9; for (let k = 0; k < P1; k++) { const c = rgb(PAINTS[k][0]), e = c.reduce((s, v, j) => s + (v - a[j]) ** 2, 0); if (e < d) { d = e; b = k; } } return b; };
export function plain(m, got = {}) {
  const o = { ...m }; let n = 0; const sw = (k, v) => { if (o[k] !== v) { o[k] = v; n++; } };
  for (const slot of Object.keys(TABLES)) if (slot !== 'dpos' && !capHas(got, slot, o[slot])) { const f = /^(fu|ru|ms)$/.test(slot), p = TABLES[slot][o[slot]]; sw(slot, p.like + (f ? 1 : 0)); }
  for (const k of ['c1', 'c2', 'c3']) if (!capHas(got, 'paint', o[k])) sw(k, nearPaint(o[k])); for (const [k] of DYES) if (o[k] && !capHas(got, 'paint', o[k] - 1)) sw(k, nearPaint(o[k] - 1) + 1);
  if (!capHas(got, 'pat', o.pat)) sw('pat', [14, 11, 9, 2, 11, 5, 8, 6, 14, 11, 8, 9, 2][o.pat - PT1]); if (!capHas(got, 'fin', o.fin)) sw('fin', [2, 1, 5, 11, 6, 9, 2, 2, 8, 5][o.fin - F1]); return { m: sanitize(o), n };
}
export const rares = m => [...Object.keys(TABLES).filter(k => k !== 'dpos' && isRare(k, m[k])), ...(isRare('fin', m.fin) ? ['fin'] : [])];

// 着順ごとの賞金
export const PURSE = { cup: [800, 400, 200], net: [500, 350, 250, 150, 100], out: 50, first: 700, tour: 2000 };
export const cupPrize = (place, finished, firstWin) => (finished ? PURSE.cup[place] || 100 : PURSE.out) + (firstWin ? PURSE.first : 0);
