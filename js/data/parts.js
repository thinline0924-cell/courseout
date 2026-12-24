// パーツは実寸(mm)・実重量(g)で持つ。性能はここから計算で決まる。
// note は「何が起きるか」を書く。数字と食い違うことは書かない。
export const BODIES = [
  { id: 'raigo', name: '雷轟', yomi: 'らいごう', g: 11, top: 48, cd: 0.52, cl: 0.25, note: '低く長いカウル。空気抵抗が小さい。' },
  { id: 'kabuto', name: '兜割', yomi: 'かぶとわり', g: 16, top: 54, cd: 0.66, cl: 0.45, note: '角つき重装。重いぶん跳ねにくい。' },
  { id: 'suzume', name: '雀蜂', yomi: 'すずめばち', g: 9, top: 46, cd: 0.56, cl: 0.2, note: '軽量。加速はいいが着地で暴れやすい。' },
  { id: 'kujira', name: '鯨号', yomi: 'くじらごう', g: 17, top: 58, cd: 0.6, cl: 0.1, note: '丸いワゴン型。背が高く重い。' },
  { id: 'gokusai', name: '極彩', yomi: 'ごくさい', g: 12, top: 52, cd: 0.58, cl: 0.6, note: '大型リヤウイング。わずかに押さえつける。' },
  { id: 'keitora', name: '軽虎', yomi: 'けいとら', g: 14, top: 60, cd: 0.78, cl: 0.05, note: '四角いトラック。風の抵抗がとても大きい。' },
  { id: 'tsurugi', name: '剣山', yomi: 'けんざん', g: 10, top: 50, cd: 0.5, cl: 0.3, note: '尖ったノーズの葉巻型フォーミュラ。' },
  { id: 'hitodama', name: '人魂', yomi: 'ひとだま', g: 8, top: 40, cd: 0.54, cl: 0.12, note: '切り詰めた最軽量カウル。重心も低い。' },
  { id: 'daruma', name: '達磨', yomi: 'だるま', g: 14, top: 62, cd: 0.7, cl: 0.08, note: '丸目の軽自動車型。重心が高い。' },
  { id: 'hayate', name: '疾風迅雷', yomi: 'しっぷうじんらい', g: 12, top: 47, cd: 0.47, cl: 0.4, note: '長距離耐久車型。空力は一番きれい。' },
  { id: 'inazuma', name: '電光', yomi: 'でんこう', g: 9, top: 45, cd: 0.49, cl: 0.22, note: '面で割った一枚のくさび。軽くて抵抗も小さい。' },
  { id: 'kuma', name: '熊五郎', yomi: 'くまごろう', g: 13, top: 58, cd: 0.7, cl: 0.38, note: '白熊が運転するバギー。頭のぶん重心が高い。' },
  { id: 'tanuki', name: '狸囃子', yomi: 'たぬきばやし', g: 14, top: 60, cd: 0.74, cl: 0.2, note: '狸と骨組みの屋根。風をよく受ける。' },
  { id: 'nekomata', name: '猫又', yomi: 'ねこまた', g: 13, top: 58, cd: 0.7, cl: 0.42, note: '猫のバギー。立てた翼で少し押さえる。' },
  { id: 'kazaguruma', name: '風車', yomi: 'かざぐるま', g: 12, top: 50, cd: 0.68, cl: 0.06, note: '屋根のない二人乗り。見た目より風の抵抗がある。' },
  { id: 'tetsujin', name: '鉄人号', yomi: 'てつじんごう', g: 11, top: 48, cd: 0.62, cl: 0.02, note: '葉巻形の古い競走車。細く、翼はない。' },
  { id: 'dohyo', name: '土俵入', yomi: 'どひょういり', g: 19, top: 66, cd: 0.82, cl: 0.02, note: '石を積んだ大型ダンプ。いちばん重くて背が高い。' },
  { id: 'ryusei', name: '流星', yomi: 'りゅうせい', g: 13, top: 52, cd: 0.51, cl: 0.3, note: '低く流れる実車風クーペ。くせがない。' },
];
// シャーシ。[全長, 全幅, 軸間, トレッド前, 同後, 完成重量g, 地上高, そのときのタイヤ半径] は実在する21型の公表値を参考にした。
// eta/loss(駆動の効率と空転トルク)は公表値がないので、形式から見積もった値。
const ALL = [0, 1, 2, 3, 4], OLD = [2, 3, 4], S1 = [0, 2, 3, 4], DUAL = [0, 1, 2], OFF = [2, 4, 5, 6, 7];
const ch = (id, name, pos, [len, wid, wb, trf, trr, kit, gh, tr0], eta, loss, gears, stay, side, look, note) => ({ id, name, pos, len, wid, wb, trf, trr, kit, gh, drop: tr0 - gh, g: Math.round((kit - 77 - (tr0 > 14 ? 15.6 : 12)) * 10) / 10, eta, loss, gears, stay, side, look, note });
export const CHASSIS = [
  ch('A1', '熟成 80型', 'rear', [145, 90, 80, 64, 69, 113.8, 5, 15.5], .83, .5, ALL, 1, 'tri', ['#26302f'], '小回りがきく熟成型。ギヤの選択肢も広い。'),
  ch('SFT', '強腕 80型', 'rear', [150, 97, 80, 64, 64, 115, 5.3, 15.5], .82, .5, ALL, 1, 'rod', ['#232427', '#c5281f'], '前後の腕が太い。まとまりのよい万能型。'),
  ch('MID', '両軸 三分割', 'mid', [152, 92, 80, 67, 69, 124.7, 4, 15.5], .9, .36, DUAL, 1, 'box', ['#4a4c4e'], '両軸モーターで前後をじかに回す。重いが無駄がない。'),
  ch('FRT', '前置き 二代目', 'front', [144, 90, 83, 64, 64, 117.2, 5.5, 15.5], .8, .54, S1, 1, 'rod', ['#1f3233'], 'モーターが前。上り下りで頭が浮きにくい。'),
  ch('LNG', '長軸 84型', 'rear', [156, 92, 84, 70, 70, 111.8, 5.2, 13], .81, .52, ALL, 1, 'rod', ['#3b3c3e', '#6d6c62'], '軸間84mm・トレッド70mm。直線は安定、コーナーは抵抗増。'),
  ch('SHT', '軽量 新型', 'rear', [158, 98, 80, 59.5, 65.5, 108.3, 2.5, 13], .85, .46, ALL, 1, 'plate', ['#1b1c1f'], '軽くて低く、駆動も軽い。新しい後ろ置き。'),
  ch('ME', '両軸 しなり', 'mid', [156, 97, 80, 60, 66, 117, 2.5, 13], .91, .34, DUAL, 1, 'plate', ['#232528'], '両軸でいちばん軽い。床まで2.5mm。'),
  ch('MA', '両軸 一体', 'mid', [156, 97, 80, 59.5, 59.5, 125.9, 2.2, 13], .91, .34, DUAL, 1, 'plate', ['#35373b', '#2f63d8'], '重く低い一体型。坂の折れ目で腹をこすりやすい。'),
  ch('FMA', '前置き 新型', 'front', [150, 97, 83, 59.5, 59.5, 117, 2.5, 13], .84, .48, ALL, 1, 'plate', ['#e9e9e4', '#c5281f'], '前が重く、床が低い。ジャンプの多いコース向き。'),
  ch('FM', '前置き 初代', 'front', [132, 86, 83, 64, 64, 113, 7, 15.5], .77, .6, OLD, 0, 'rod', ['#6f6d66'], '前置きの元祖。床が高く、短い。'),
  ch('AR', '整備 82型', 'rear', [155, 97, 82, 67, 67, 123.5, 5, 15.5], .85, .45, ALL, 1, 'plate', ['#1d3438'], '電池が低い。重いぶん着地で落ち着く。'),
  ch('TZX', '高速 82改', 'rear', [148, 90, 82, 68, 68, 115.4, 5, 15.5], .82, .5, ALL, 1, 'tri', ['#1c1d22', '#5e5b50'], '軸間82mm。速い直線でふらつきにくい。'),
  ch('TZ', '高速 82型', 'rear', [147, 90, 82, 68, 68, 117.6, 5, 15.5], .81, .52, ALL, 1, 'tri', ['#1b1c20'], '底が平らで電池が低い。'),
  ch('XX', '広幅 84型', 'rear', [153, 98, 84, 70, 70, 119, 1.9, 13], .82, .5, ALL, 1, 'tri', ['#1f2022'], '床まで1.9mm。広く長く、いちばん踏んばる。'),
  ch('S1', '三色 80型', 'rear', [131, 90, 80, 64, 64, 111.5, 5, 15.5], .8, .54, S1, 0, 'tri', ['#3a3b3e', '#a3246f', '#17805f'], '左右の腕が外せる色ちがいの三色。'),
  ch('Z0', '低重心 80型', 'rear', [131, 86, 80, 64, 64, 109, 5, 15.5], .8, .54, S1, 0, 'none', ['#17181c', '#6f6d5f'], '軽くて短い。モーターも電池も低い。'),
  ch('T5', '五型', 'rear', [132, 86, 82, 64, 64, 113, 6, 15.5], .79, .56, S1, 0, 'rod', ['#14292a'], '底が平らな、肉うすの長め。'),
  ch('T4', '四型', 'rear', [128, 86, 82, 64, 64, 112, 7, 15.5], .78, .58, OLD, 0, 'rod', ['#2a2b2f'], '二型の電池を2mm下げたもの。後ろが重い。'),
  ch('T3', '三型', 'rear', [127, 86, 80, 64, 64, 115, 9, 15.5], .76, .62, OFF, 0, 'rod', ['#202125'], '床が高い。低いギヤが使える。'),
  ch('T2', '二型', 'rear', [128, 86, 82, 64, 64, 113, 8, 15.5], .77, .6, OLD, 0, 'rod', ['#25262b'], '最初の競技用。直線で安定する。'),
  ch('T1', '一型', 'rear', [127, 80.5, 80, 64, 64, 109, 10, 15.5], .75, .64, OFF, 0, 'none', ['#1c1512'], 'いちばん古い。床まで10mm、重心も高い。'),
];
// モーター。n / lt は 2.4V・推奨負荷での回転数とトルク(mN·m)で、公表値を参考にした。st(停動トルク)は力の評価から見積もり。
// 無負荷回転数 rpm = n / (1 - lt/st)。two は両軸シャーシ用の [n, lt, st]、無いものは片軸専用。ban は規則外
const mo = (id, name, n, lt, st, col, note, o = {}) => ({ id, name, n, lt, tq: st, rpm: Math.round(n / (1 - lt / st) / 100) * 100, g: 17, col, note, ...o });
export const MOTORS = [
  mo('std', '標準130', 10400, 1.1, 5.2, '#f1f0ea', '箱に入っているモーター。', { two: [10400, 1.1, 5.2] }),
  mo('tq', 'トルク型', 12300, 1.6, 9, '#ea6a3c', '坂と立ち上がりに強い。', { two: [12200, 1.7, 9.2] }),
  mo('rv', '回転型', 13400, 1.2, 6.4, '#2f62b5', '最高速型。坂では失速する。小径タイヤ向き。', { two: [13200, 1.2, 6.4] }),
  mo('bl', '中庸型', 12700, 1.5, 7.8, '#26272b', 'トルクと回転の中間。誰にでも使いやすい。', { two: [12300, 1.6, 7.8] }),
  mo('ld', '強化・軽', 14600, 1.3, 9.6, '#f2b51a', '強化型の入口。', { two: [14600, 1.3, 9.6] }),
  mo('hd', '強化・万能', 17200, 1.4, 11.2, '#d7261e', '速い。ブレーキなしの坂は飛び出す。', { two: [17200, 1.4, 11.2] }),
  mo('pd', '強化・剛力', 19900, 1.5, 14.5, '#1c8a5c', '重い車も大径タイヤも引っぱる。', { g: 18 }),
  mo('sd', '強化・韋駄天', 20700, 1.3, 10.4, '#8f9499', '長い直線むき。扱いは難しい。', { g: 18 }),
  mo('md', '強化・早馬', 20000, 1.3, 10.6, '#d7261e', '両軸シャーシで使える最速。', { g: 18, only2: 1, lab: '#f2c21a', two: [20000, 1.3, 10.6] }),
  mo('ut', '規格外・雷神', 24000, 1.4, 14.5, '#17181c', '大会では使えない。記録に挑むためのもの。', { g: 19, ban: 1, can: '#b98a5e' }),
  mo('pl', '規格外・風神', 25000, 1.4, 16.5, '#17181c', '大会では使えない。電池がみるみる減る。', { g: 20, ban: 1, can: '#232428' }),
  mo('st2', '標準130・静音', 9200, 1.0, 4.6, '#c9ccd0', '回転が低い。電池にやさしく、遅い。', { two: [9200, 1.0, 4.6] }),
  mo('tq2', 'トルク型・改', 13600, 1.8, 10.2, '#e8762c', 'トルク型の回転を上げたもの。', { two: [13600, 1.8, 10.2], can: '#e2ded2' }),
  mo('rv2', '回転型・改', 14700, 1.4, 7.4, '#49b3d6', '強化型の手前まで回る。出だしは弱い。', { two: [14700, 1.4, 7.4], can: '#e2ded2' }),
  mo('bl2', '中庸型・改', 14300, 1.6, 8.9, '#6a3a96', '扱いやすさのまま、一段速い。', { two: [14300, 1.6, 8.9], can: '#e2ded2' }),
  mo('hd1', '強化・初代', 15800, 1.4, 10.1, '#1749a0', '万能より少しおとなしい。飛びにくい。', { two: [15800, 1.4, 10.1], can: '#d8b13a' }),
];
// a: [ピニオン側, 相手] の歯数(絵に使う)、col: [カウンター, スパー] の色
export const GEARS = [
  { id: 'g35', name: '超速', r: 3.5, a: [8, 28], col: ['#9fd3ee', '#f5d21c'], note: '最高速重視。出だしは鈍い。' },
  { id: 'g37', name: '超速ひかえめ', r: 3.7, a: [10, 37], col: ['#2fa455', '#f5d21c'], note: '少しだけ加速寄り。' },
  { id: 'g40', name: '高速', r: 4.0, a: [9, 36], col: ['#1c1d20', '#e3c4a0'], note: '中間。迷ったらこれ。' },
  { id: 'g42', name: '中速', r: 4.2, a: [10, 42], col: ['#d9261e', '#e3c4a0'], note: '上りと立ち上がり向き。' },
  { id: 'g50', name: '力走', r: 5.0, a: [8, 40], col: ['#1d6fc0', '#74bd3a'], note: '重い車、芝、急坂用。' },
  { id: 'g64', name: '低速', r: 6.4, a: [8, 51], col: ['#c9ccd0', '#1c8a4c'], note: '一型と三型だけ。芝でも止まらない。' },
  { id: 'g87', name: '登坂', r: 8.75, a: [8, 56], col: ['#ee9cc4', '#74bd3a'], note: '一型と三型だけ。ひどく遅い。' },
  { id: 'g112', name: '悪路', r: 11.2, a: [7, 60], col: ['#f5d21c', '#1c8a4c'], note: '一型と三型だけ。野山を走るためのギヤ。' },
];
// その組み合わせが実際に組めるか。組めない理由を返す
export function misfit(m, slot, i) {
  const c = CHASSIS[slot === 'chassis' ? i : m.chassis];
  if (slot === 'gear' && !c.gears.includes(i)) return `${c.name} には入らない`;
  if (slot === 'motor') { const q = MOTORS[i]; if (c.pos === 'mid' && !q.two) return '片軸シャーシ専用'; if (c.pos !== 'mid' && q.only2) return '両軸シャーシ専用'; }
  return '';
}
export const BATTERIES = [
  { id: 'mn', name: 'マンガン', v: 2.86, peak: 0.16, drop: 1.5, ri: 0.42, g: 18, col: ['#b3261e', '#1b1b1b'], note: '軽いが、電流を引くとすぐ電圧が落ちる。' },
  { id: 'al', name: 'アルカリ', v: 2.92, peak: 0.12, drop: 0.7, ri: 0.24, g: 23, col: ['#c78a2b', '#1b1b1b'], note: '無負荷電圧は高い。強化モーターには力不足。' },
  { id: 'nh', name: 'ニッケル水素・容量', v: 2.56, peak: 0.12, drop: 0.35, ri: 0.075, g: 26, col: ['#f3f3ef', '#1749a0'], note: 'へたらない。重い。' },
  { id: 'np', name: 'ニッケル水素・パワー', v: 2.62, peak: 0.2, drop: 0.9, ri: 0.045, g: 25, col: ['#1b1b1b', '#d7261e'], note: '出だしが最強。長丁場では落ちてくる。' },
  { id: 'nl', name: 'ニッケル水素・軽量', v: 2.55, peak: 0.13, drop: 0.55, ri: 0.085, g: 19, col: ['#1c8a4c', '#f3f3ef'], note: '容量を減らして軽くした。後半で落ちる。' },
  { id: 'nc', name: 'ニッカド', v: 2.52, peak: 0.24, drop: 1.0, ri: 0.04, g: 22, col: ['#1d6fc0', '#f6c915'], note: '昔の充電池。最初の一瞬がとても強い。' },
  { id: 'lt', name: 'リチウム乾電池', v: 3.1, peak: 0.1, drop: 0.45, ri: 0.16, g: 15, col: ['#a9adb3', '#17181c'], note: 'いちばん軽くて電圧も高い。強いモーターでは電圧が下がる。' },
];
export const TIRES = [
  { id: 't24', name: '小径 24mm', d: 24, w: 10, g: 2.9, note: '加速がいい。重心も低い。' },
  { id: 't26', name: '小径 26mm', d: 26, w: 10, g: 3.1, note: '小回りのきく定番。' },
  { id: 't26w', name: '小径幅広 26mm', d: 26, w: 14, g: 4.1, note: '幅14mm。着地が安定、重い。' },
  { id: 't28', name: '中径 28mm', d: 28, w: 10, g: 3.5, note: '最高速と加速の中間。' },
  { id: 't30', name: '中径 30mm', d: 30, w: 10, g: 3.8, note: '強いモーターなら速い。' },
  { id: 't31w', name: '大径幅広 31mm', d: 31, w: 14, g: 5.3, note: '重く背が高い。直線番長用。' },
  { id: 't35', name: '超大径 35mm', d: 35, w: 9, g: 4.7, note: '最高速は最大。重心がかなり高い。' },
  { id: 't24n', name: '小径細身 24mm', d: 24, w: 8, g: 2.4, note: '幅8mm。いちばん軽い。' },
  { id: 't26b', name: '小径丸断面 26mm', d: 26, w: 12, g: 3.4, tr: 'round', mx: .9, cx: .86, note: '接地する幅が狭く、コーナーの抵抗が小さい。' },
  { id: 't28w', name: '中径幅広 28mm', d: 28, w: 14, g: 4.6, note: '幅14mmの中間サイズ。' },
  { id: 't30k', name: '中径ブロック 30mm', d: 30, w: 12, g: 4.6, tr: 'block', mx: 1.12, cx: 1.25, note: '深い溝の角ばったゴム。食いつくが転がりは重い。' },
  { id: 't33', name: '大径 33mm', d: 33, w: 10, g: 4.4, note: '超大径の一つ手前。' },
];
// ホイールの型と材質。g は1本の増減、k は固さ(着地の衝撃をどれだけ逃がすか)
export const RIMS = [
  { id: 'six', name: '六本スポーク 樹脂', g: 0, k: 1, mat: 'abs', note: '付属の型。くせがない。' },
  { id: 'fin', name: '十本フィン 薄肉樹脂', g: -.5, k: .94, mat: 'abs', note: '薄く作って軽くした。' },
  { id: 'dish', name: '皿形 樹脂', g: .4, k: 1.05, mat: 'abs', note: '穴が小さく丈夫。少し重い。' },
  { id: 'tri', name: '三本スポーク 炭素入り樹脂', g: -.3, k: 1.12, mat: 'cfrp', note: '固くて軽い。着地では跳ねやすい。' },
  { id: 'mesh', name: '網目 ポリカ', g: .1, k: .86, mat: 'pc', note: 'しなって衝撃を逃がす。' },
  { id: 'alu', name: '五本 アルミ削り出し', g: 2.4, k: 1.2, mat: 'alu', note: '重い。足もとの重りにはなるが、加速は鈍る。' },
  { id: 'star', name: '五角星 メッキ', g: .1, k: 1, mat: 'chrome', note: '見た目のためのメッキ。性能は付属とほぼ同じ。' },
  { id: 'neon', name: '八本 蛍光樹脂', g: 0, k: 1, mat: 'neon', note: '明るく光って見える色。性能は付属と同じ。' },
  { id: 'gold', name: '網目 金メッキ', g: .2, k: .9, mat: 'gold', note: '金色の網目。わずかに重い。' },
];
export const COMPOUNDS = [
  { id: 'soft', name: 'ソフト', mu: 1.25, crr: 0.034, k: 2600, rebound: 0.5, col: '#e8b43a', note: 'よく食いつく。コーナーで自分が抵抗になる。' },
  { id: 'norm', name: 'ノーマル', mu: 1.0, crr: 0.026, k: 3400, rebound: 0.45, col: '#26262a', note: '黒いふつうのゴム。' },
  { id: 'hard', name: 'ハード', mu: 0.78, crr: 0.02, k: 4600, rebound: 0.4, col: '#2f6fd0', note: 'コーナーで適度に滑る。' },
  { id: 'shard', name: 'スーパーハード', mu: 0.6, crr: 0.016, k: 5600, rebound: 0.42, col: '#c62a4a', note: '抵抗が少ない。出だしは空転する。' },
  { id: 'spg', name: 'スポンジ', mu: 1.45, crr: 0.05, k: 1500, rebound: 0.75, col: '#3a3a3a', note: '着地の衝撃を吸う。転がりは重い。' },
  { id: 'semi', name: 'セミハード', mu: 0.88, crr: 0.023, k: 4000, rebound: 0.42, col: '#e9e7de', note: 'ノーマルとハードの間。' },
  { id: 'lf', name: '低摩擦', mu: 0.5, crr: 0.014, k: 6000, rebound: 0.44, col: '#8a4bb0', note: 'いちばん滑る。強いモーターの出だしは空転する。' },
  { id: 'sil', name: 'シリコン', mu: 1.36, crr: 0.043, k: 2200, rebound: 0.6, col: '#cfe4ea', note: '半透明のゴム。食いつきはスポンジに近い。' },
  { id: 'hsp', name: '固めスポンジ', mu: 1.12, crr: 0.038, k: 2300, rebound: 0.62, col: '#d8586a', note: 'スポンジより軽く転がる。' },
];
export const ROLLERS = [
  { id: 'p11', name: '11mm プラ', d: 11, mu: 0.24, crr: 0.115, g: 0.5, k: 7000, col: '#d7261e', note: '付属品。軽いが軸受けがなく回りが渋い。' },
  { id: 'p13', name: '13mm 低摩擦プラ', d: 13, mu: 0.16, crr: 0.07, g: 0.7, k: 7000, col: '#f3f1ea', note: '壁をすべる。下向きの押さえは弱い。' },
  { id: 'a9', name: '9mm ベアリング', d: 9, mu: 0.27, crr: 0.03, g: 1.5, k: 11000, col: '#b9bec6', note: '回りは最高。小さいので継ぎ目に敏感。' },
  { id: 'a11', name: '11mm ベアリング', d: 11, mu: 0.27, crr: 0.034, g: 1.9, k: 11000, col: '#8b9099', note: '丈夫で軽く回る。' },
  { id: 'a13', name: '13mm アルミベアリング', d: 13, mu: 0.28, crr: 0.027, g: 2.6, k: 11000, col: '#3b78c9', note: 'コーナーで速い。先端が重くなる。' },
  { id: 'r13', name: '13mm ゴムリング付', d: 13, mu: 0.5, crr: 0.085, g: 2.2, k: 5200, col: '#26262a', note: '壁に食いつき強く押さえる。そのぶん遅い。' },
  { id: 'a17', name: '17mm アルミベアリング', d: 17, mu: 0.28, crr: 0.022, g: 3.6, k: 11000, col: '#d8b13a', note: '抵抗は最小。前後の端に重りが付くのと同じ。' },
  { id: 'a19', name: '19mm ゴムリング付', d: 19, mu: 0.46, crr: 0.05, g: 4.2, k: 5600, col: '#6b2f8a', note: '大径ゴム。安定重視の重量級。' },
  { id: 'p17', name: '17mm プラ', d: 17, mu: 0.23, crr: 0.095, g: 1.0, k: 6600, col: '#1749a0', note: '大きくて軽い。継ぎ目には強いが回りは渋い。' },
  { id: 'pm12', name: '12mm ポリアセタール', d: 12, mu: 0.13, crr: 0.075, g: 0.7, k: 6800, col: '#efe9d6', note: 'いちばんすべる樹脂。押さえは期待できない。' },
  { id: 'pk13', name: '13mm 炭素入り樹脂', d: 13, mu: 0.2, crr: 0.062, g: 0.8, k: 9000, col: '#3a3c40', note: '固くてへこまない樹脂。軽い。' },
  { id: 'as8', name: '8mm 鋼', d: 8, mu: 0.24, crr: 0.031, g: 1.7, k: 12500, col: '#8d9298', note: '最小径。継ぎ目の段差を拾いやすい。' },
  { id: 'ab9', name: '9mm 真ちゅう', d: 9, mu: 0.23, crr: 0.032, g: 2.6, k: 12000, col: '#c9a13c', note: '小さいのに重い。低い所の重りをかねる。' },
  { id: 'at11', name: '11mm チタン', d: 11, mu: 0.25, crr: 0.032, g: 1.4, k: 12000, col: '#7d86a0', note: '金属でいちばん軽い。' },
  { id: 'a13d', name: '13mm 二段アルミ', d: 13, mu: 0.31, crr: 0.03, g: 3.1, k: 11000, col: '#c5281f', note: '上下二か所で壁に当たる。食いつきは少し上。' },
  { id: 'a15', name: '15mm アルミベアリング', d: 15, mu: 0.28, crr: 0.024, g: 3.0, k: 11000, col: '#1c8a4c', note: '13mmと17mmの間。' },
  { id: 'r17', name: '17mm ゴムリング付', d: 17, mu: 0.48, crr: 0.066, g: 3.0, k: 5400, col: '#26262a', note: '押さえが強い。19mmより軽い。' },
];
export const BRAKES = [
  { id: 'none', name: 'なし', mu: 0, g: 0, col: '#ffffff', note: '坂で減速しない。' },
  { id: 'lo', name: '黒スポンジ', mu: 0.28, g: 1.0, col: '#33343a', note: '弱い。かるく触れる程度。' },
  { id: 'mid', name: '赤スポンジ', mu: 0.52, g: 1.0, col: '#c5332b', note: '中くらい。' },
  { id: 'hi', name: '灰スポンジ', mu: 0.85, g: 1.2, col: '#9a9da3', note: '強く効く。のぼり坂で止まることも。' },
  { id: 'lea', name: '革', mu: 0.18, g: 1.3, col: '#8a5a34', look: 'plain', note: 'なめらかで、ほとんど減速しない。' },
  { id: 'blu', name: '青スポンジ', mu: 0.4, g: 1.0, col: '#2f6fd0', note: '黒と赤の間。' },
  { id: 'wht', name: '白スポンジ(固め)', mu: 0.68, g: 1.1, col: '#efece2', note: '赤と灰の間。' },
  { id: 'rub', name: 'ゴム板', mu: 1.02, g: 1.9, col: '#26272b', look: 'plain', note: 'いちばん効く。速すぎる車の最後の手段。' },
];
export const DAMPERS = [
  { id: 'none', name: 'なし', g: 0, note: '軽い。' },
  { id: 's5', name: '小 5g', g: 5, note: '着地の跳ね返りを少し消す。' },
  { id: 'm9', name: '中 9g', g: 9, note: '定番の重さ。' },
  { id: 'l14', name: '大 14g', g: 14, note: 'よく効くが、加速ははっきり鈍る。' },
  { id: 's3', name: '極小 アルミ 3g', g: 3, mat: 'alu', note: 'お守りていど。ほとんど重くならない。' },
  { id: 'b7', name: '細身 真ちゅう 7g', g: 7, mat: 'brass', note: '小さい直径で重さをかせぐ。' },
  { id: 'h11', name: '六角 鋼 11g', g: 11, mat: 'hex', note: '中と大の間。' },
  { id: 'w18', name: '特大 タングステン 18g', g: 18, mat: 'dark', note: 'いちばん重い。遅くなるのを覚悟で。' },
];
// 前後の腕に重ねる補強板。g は前後2枚の重さ、k は壁に当たったときの固さ
export const STAYS = [
  { id: 'none', name: 'なし', g: 0, k: 1, note: '樹脂の腕のまま。いちばん軽い。' },
  { id: 'frp', name: 'ガラス繊維板 FRP', g: 3.4, k: 1.15, note: '定番。壁に当たっても腕が逃げにくい。' },
  { id: 'cfrp', name: '炭素繊維板 カーボン', g: 2.3, k: 1.3, note: '軽くて固い。' },
  { id: 'alu', name: 'アルミ板 肉抜き', g: 5.2, k: 1.5, note: 'いちばん固い。両端が重くなる。' },
  { id: 'pc', name: 'ポリカ板', g: 2.6, k: .78, note: 'しなって、当たりをやわらげる。' },
  { id: 'sus', name: 'ステンレス板', g: 7.8, k: 1.6, note: '重い。重心を下げたいときに。' },
  { id: 'col', name: '色つきFRP 赤', g: 3.4, k: 1.15, note: 'ガラス繊維板の赤いもの。効きは同じ。' },
];
// シャーシを成形する樹脂。m は重さの倍率、e は駆動の効率の増減(ねじれないほどギヤのかみ合いがずれない)
export const RESINS = [
  { id: 'abs', name: 'ABS 標準の色', m: 1, e: 0, note: '箱に入っている色のまま。' },
  { id: 'pcr', name: 'ポリカABS 赤', m: 1.03, e: .006, col: ['#c5281f', '#1c1d20'], note: '割れにくく、少しねじれにくい。' },
  { id: 'pcb', name: 'ポリカABS 青', m: 1.03, e: .006, col: ['#1749a0', '#1c1d20'], note: '赤と同じ材料の色ちがい。' },
  { id: 'pcw', name: 'ポリカABS 白', m: 1.03, e: .006, col: ['#efeee8', '#8f9499'], note: '赤と同じ材料の色ちがい。' },
  { id: 'gf', name: 'ガラス強化 灰', m: 1.06, e: .012, col: ['#7c8186', '#4a4d52'], note: 'ガラス繊維入り。固いが少し重い。' },
  { id: 'cf', name: 'カーボン強化 黒', m: 1.04, e: .016, col: ['#1a1b1e', '#1a1b1e'], rough: .72, note: '炭素繊維入り。いちばんねじれない。' },
  { id: 'clr', name: '透明ポリカ', m: 1.05, e: -.006, col: ['#e6eef2', '#e6eef2'], op: .42, note: '中が見える。すこし柔らかい。' },
  { id: 'smk', name: '透明ポリカ 煙色', m: 1.05, e: -.006, col: ['#3a3d44', '#3a3d44'], op: .6, note: '中がうっすら見える。すこし柔らかい。' },
  { id: 'neo', name: '蛍光ABS 橙', m: 1, e: 0, col: ['#ff6a1a', '#1c1d20'], glow: .35, note: '目立つ色。性能は標準と同じ。' },
  { id: 'neg', name: '蛍光ABS 緑', m: 1, e: 0, col: ['#7be021', '#1c1d20'], glow: .35, note: '目立つ色。性能は標準と同じ。' },
  { id: 'lum', name: '蓄光ABS', m: 1.02, e: 0, col: ['#d6efc0', '#d6efc0'], glow: .3, note: '暗い会場でうっすら光る。' },
  { id: 'lit', name: '軽量発泡ABS', m: .9, e: -.018, col: ['#d9d3c2', '#8a8576'], rough: .85, note: '軽いが、ねじれて駆動の無駄が増える。' },
];
// 車軸。g は前後2本の増減、l は回転の抵抗の倍率
export const SHAFTS = [
  { id: 'fe', name: '鉄 72mm', g: 0, l: 1, col: '#b9bec4', note: '付属の車軸。わずかに曲がっている。' },
  { id: 'hs', name: '焼き入れ鋼', g: 0, l: .92, col: '#6d7278', note: 'まっすぐで曲がらない。' },
  { id: 'sus', name: '中空ステンレス', g: -.9, l: .95, col: '#e2e5e8', note: '中が空洞で軽い。' },
  { id: 'ti', name: 'チタン', g: -.7, l: .92, col: '#8088a8', note: '軽くて曲がらない。' },
  { id: 'bk', name: '黒染め鋼', g: .1, l: .9, col: '#26282c', note: '表面がなめらか。回りがいちばん軽い。' },
];
export const AXLES = [
  { id: 'pl', name: '樹脂', g: 0, l: 1, col: '#e9e6da', note: '付属の軸受け。' },
  { id: 'cu', name: '含油青銅', g: .8, l: .9, col: '#c98a4b', note: '油がしみこんだ金属。樹脂より少し軽く回る。' },
  { id: 'bb', name: '丸穴ベアリング', g: 1.2, l: .72, col: '#cfd3d8', note: '玉が入っていて軽く回る。' },
  { id: 'hx', name: '六角穴ベアリング', g: 1.5, l: .66, col: '#8f959c', note: '軸がすべらない。抵抗がいちばん小さい。' },
];
export const DAMPER_POS = [
  { id: 'rear', name: '後ろ' }, { id: 'side', name: '両脇(低い)' }, { id: 'front', name: '前' },
];
export const PAINTS = [
  ['#d7261e', '紅'], ['#1749a0', '群青'], ['#f6c915', '黄'], ['#f7f7f4', '白'], ['#17181c', '黒'],
  ['#1c8a4c', '常磐'], ['#e8762c', '柿'], ['#e66f9c', '桃'], ['#6a3a96', '江戸紫'], ['#49b3d6', '水色'],
  ['#a9adb3', '銀'], ['#b98a2d', '金'],
  ['#ff5a1f', '蛍光橙'], ['#8fd61f', '黄緑'], ['#0f7f86', '青緑'], ['#7a1020', '臙脂'], ['#0e1c44', '紺'], ['#6d5f4a', '土'],
  ['#4e5b3a', '国防'], ['#e9dcc0', '生成り'], ['#c9a6dc', '藤'], ['#5c6670', '鉄色'], ['#f2a7a0', '珊瑚'], ['#b7e3d0', '薄荷'],
];
export const PATTERNS = ['無地', '一本線', '二本線', '稲妻', '炎', '市松', '斜め割り', '迷彩', '水玉', '日の出', 'うろこ', '三本爪', '網目', '前後塗り分け', '走り線'];

// 塗装の仕上げ。1 以降は、ボディセットの袋を開けると使える
export const FINISH = ['つや塗装', 'メタリック', 'メッキ', 'クリヤー', 'つや消し', 'パール', '炭素繊維', '木目', '蓄光', '玉虫', '金属板', '革張り'];
// 素材で変わるボディの重さの倍率(塗り方だけのものは 1)
export const FIN_G = [1, 1, 1, 1, 1, 1, .78, .92, 1.02, 1, 1.45, 1.1];

export const TABLES = {
  body: BODIES, chassis: CHASSIS, motor: MOTORS, gear: GEARS, bat: BATTERIES, tire: TIRES, comp: COMPOUNDS,
  fr: ROLLERS, rr: ROLLERS, fb: BRAKES, rb: BRAKES, damp: DAMPERS, dpos: DAMPER_POS,
  rim: RIMS, stay: STAYS, resin: RESINS, shaft: SHAFTS, axle: AXLES,
};
// 数値で調整する項目 [最小, 最大, 刻み, 単位]
export const DIALS = {
  fth: [0, 7, 1, '°', 'フロントのスラスト角', '前ローラーを前下がりに傾ける角度。壁に当たると車体を下へ押すが、そのぶん抵抗になる。'],
  fw: [95, 105, 1, 'mm', 'フロントローラー幅', '105mmが規則の上限。広いほどレーン内で暴れない。'],
  rw: [95, 105, 1, 'mm', 'リヤローラー幅', '前より狭いと、おしりが振れやすい。'],
  rh: [0, 1, 1, '', 'リヤの段数', '二段にすると上のローラーが車体の傾きを止める。重心は上がる。'],
  gap: [1, 6, 1, 'mm', 'ブレーキの高さ', '床からのすき間。低いほど早く、長く効く。'],
};

export const DEFAULT = {
  name: '一号車', body: 0, chassis: 0, motor: 0, gear: 2, bat: 1, tire: 1, comp: 1, fr: 0, rr: 0, fb: 0, rb: 0,
  damp: 0, dpos: 0, fth: 2, fw: 105, rw: 105, rh: 0, gap: 3, c1: 0, c2: 3, c3: 4, pat: 1, num: 7, fin: 0, rim: 0, stay: 0, resin: 0, shaft: 0, axle: 0,
};

// ---- 組み立て: 部品表 → 剛体の諸元(SI) ----
export function assemble(m) {
  const P = {}; for (const k in TABLES) P[k] = TABLES[k][m[k]] || TABLES[k][0];
  const ch = P.chassis, r = P.tire.d / 2, hw = ch.wb / 2, items = [], mid = ch.pos === 'mid';
  const q2 = mid && P.motor.two, tq = q2 ? q2[2] : P.motor.tq, rpm = q2 ? q2[0] / (1 - q2[1] / q2[2]) : P.motor.rpm;
  const add = (g, x, y, z, bx = 0, by = 0, bz = 0) => { if (g) items.push([g, x, y, z, bx, by, bz]); };
  const bot = Math.max(1, r - ch.drop), by = bot + 8.5; // 床からシャーシの底まで、電池の中心
  add(ch.g * P.resin.m, { rear: -7, mid: 0, front: 7 }[ch.pos], bot + 8, 0, ch.len - 25, 14, 50);
  const mx = { rear: -hw + (ch.id === 'T1' ? 10 : 13), mid: 0, front: hw - 13 }[ch.pos], bx = { rear: 8, mid: 0, front: -8 }[ch.pos], my = Math.max(bot + 9, r - 1);
  add(P.motor.g, mx, my, 0, 20, 15, 25);
  for (const s of [1, -1]) add(P.bat.g, bx, by, s * (mid ? 19 : 8), 50, 14, 14);
  add(P.body.g * (FIN_G[m.fin | 0] || 1), -2, r + (P.body.top - r) * 0.45, 0, 120, 20, 60);
  const ex = (P.tire.w - 10) / 2, tzf = ch.trf / 2 + ex, tzr = ch.trr / 2 + ex, tz = (tzf + tzr) / 2;
  for (const sx of [1, -1]) for (const sz of [1, -1]) add(P.tire.g + P.rim.g + (P.shaft.g + P.axle.g) / 4, sx * hw, r, sz * (sx > 0 ? tzf : tzr), P.tire.d * .8, P.tire.d * .8, 4);
  // 後ろに腕のない旧型には、板のステーを足して後ろローラーを付ける
  const span = ch.len - 11 + (ch.stay ? 0 : 16) - ch.wb, fx = Math.max(hw + span * .52, hw + r + P.fr.d / 2 + 1), rx = -Math.max(hw + span * .48, hw + r + P.rr.d / 2 + 1), fy = 13, ry = 13;
  const frz = m.fw / 2 - P.fr.d / 2, rrz = m.rw / 2 - P.rr.d / 2, pf = fx - 3, pr = rx + 2;
  if (!ch.stay) add(4, rx + 5, ry + 1, 0, 6, 2, 90);
  if (P.stay.g) { add(P.stay.g / 2, fx - 2, 11, 0, 8, 2, 90); add(P.stay.g / 2, rx + 2, 11, 0, 8, 2, 90); }
  const rollers = [];
  const rol = (x, y, z, p, th) => { add(p.g + 0.4, x, y, z); rollers.push([x, y, z, p.d / 2, th, p.mu, p.crr, p.k * P.stay.k]); };
  for (const s of [1, -1]) {
    rol(fx, fy, s * frz, P.fr, m.fth);
    rol(rx, ry, s * rrz, P.rr, 0);
    if (m.rh) rol(rx, 37, s * rrz, P.rr, 0);
  }
  add(P.fb.g, pf, 4, 0, 6, 4, 50); add(P.rb.g, pr, 4, 0, 6, 4, 50);
  const dg = P.damp.g, dampers = [];
  if (dg) {
    const y = r + 12;
    if (m.dpos === 0) dampers.push([dg, rx + 4, y + 6, 0]);
    if (m.dpos === 1) dampers.push([dg / 2, 0, y - 4, 46], [dg / 2, 0, y - 4, -46]);
    if (m.dpos === 2) dampers.push([dg, fx - 10, y, 0]);
    for (const d of dampers) add(d[0], d[1], d[2], d[3]);
    add(1.4, dampers[0][1], y - 3, 0); // 支柱
  }
  let M = 0, cx = 0, cy = 0;
  for (const i of items) { M += i[0]; cx += i[0] * i[1]; cy += i[0] * i[2]; }
  cx /= M; cy /= M;
  let Ix = 0, Iy = 0, Iz = 0;
  for (const [g, x, y, z, bx, by, bz] of items) {
    const dx = x - cx, dy = y - cy;
    Ix += g * (dy * dy + z * z + (by * by + bz * bz) / 12);
    Iy += g * (dx * dx + z * z + (bx * bx + bz * bz) / 12);
    Iz += g * (dx * dx + dy * dy + (bx * bx + by * by) / 12);
  }
  const mm = 1e-3, L = (x, y, z) => [(x - cx) * mm, (y - cy) * mm, z * mm];
  const w0 = rpm * 2 * Math.PI / 60, Ke = 2.4 / w0, Kt = Ke * 0.93, Is = tq * mm / Kt, Rm = 2.4 / Is;
  const wheelJ = 4 * (0.55 * (P.tire.g + P.rim.g) * mm * (r * mm) * (r * mm));
  const spec = {
    parts: P, cfg: m, mass: M * mm, I: [Ix * 1e-9, Iy * 1e-9, Iz * 1e-9], cg: [cx, cy], wb: ch.wb, r: r * mm, tw: P.tire.w * mm,
    wheels: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => L(a * hw, r, b * (a > 0 ? tzf : tzr))),
    rollers: rollers.map(q => ({ p: L(q[0], q[1], q[2]), r: q[3] * mm, th: q[4] * Math.PI / 180, mu: q[5], crr: q[6], k: q[7] })),
    pads: [], hull: [], dampers: dampers.map(d => ({ m: d[0] * mm, p: L(d[1], d[2], d[3]) })),
    mu: P.comp.mu * (P.tire.w > 11 ? 1.05 : 1) * (P.tire.mx || 1), crr: P.comp.crr * (P.tire.w > 11 ? 1.12 : 1) * (P.tire.cx || 1), kt: P.comp.k * (P.tire.w > 11 ? 1.2 : 1) * P.rim.k, zt: P.comp.rebound,
    gear: P.gear.r, eta: ch.eta + P.resin.e, tl: ch.loss * P.shaft.l * P.axle.l * 1e-3, Ke, Kt, Rm, Ri: P.bat.ri, V0: P.bat.v, Vp: P.bat.peak, Vd: P.bat.drop,
    Jw: wheelJ, J: wheelJ + 1.7e-7 * P.gear.r * P.gear.r, cda: P.body.cd * 0.0042, cla: P.body.cl * 0.0042,
    dim: { fx, rx, fy, ry, r, tz, tzf, tzr, frz, rrz, hw, bot, mx, my, bx, by, pf, pr },
  };
  if (P.fb.mu) for (const s of [1, -1]) spec.pads.push({ p: L(pf, m.gap, s * 24), mu: P.fb.mu });
  if (P.rb.mu) for (const s of [1, -1]) spec.pads.push({ p: L(pr, m.gap, s * 24), mu: P.rb.mu });
  const T = P.body.top;
  for (const s of [1, -1]) spec.hull.push(L(fx + 2, 9, s * 30), L(rx - 2, 9, s * 30), L(hw - 14, bot, s * 20), L(-hw + 14, bot, s * 20), L(18, T - 6, s * 14), L(-hw - 14, T, s * 24), L(fx - 4, 20, s * 14));
  // 平地での釣り合い最高速
  const Rt = Rm + spec.Ri, V = spec.V0;
  let lo = 0, hi = 20;
  for (let q = 0; q < 30; q++) {
    const v = (lo + hi) / 2, w = v / spec.r * spec.gear, tq = Kt * (V - Ke * w) / Rt * spec.gear * spec.eta - spec.tl * spec.gear;
    if (tq / spec.r - spec.mass * 9.81 * spec.crr - 0.6 * spec.cda * v * v > 0) lo = v; else hi = v;
  }
  spec.vmax = lo;
  spec.pull = Math.min(spec.mu * spec.mass * 9.81, Kt * V / Rt * spec.gear * spec.eta / spec.r) / spec.mass;
  return spec;
}

// ---- セッティングコード(友だちに渡す文字列) ----
const FIELDS = [['fin', 4], ['ch2', 4], ['body', 16], ['chassis', 8], ['motor', 16], ['gear', 8], ['bat', 4], ['tire', 8], ['comp', 8], ['fr', 16], ['rr', 16], ['fb', 4], ['rb', 4], ['damp', 4], ['dpos', 4], ['fth', 8], ['fw', 16, 95], ['rw', 16, 95], ['rh', 2], ['gap', 8], ['c1', 16], ['c2', 16], ['c3', 16], ['pat', 8], ['num', 128]];
// あとから増えた部品のぶん。どれか使っている車だけ、うしろに12文字のびる。h: 上の表に入りきらない番号の上の桁
const MORE = [['rim', 16], ['stay', 8], ['resin', 32], ['shaft', 8], ['axle', 8], ...['body', 'motor', 'bat', 'tire', 'comp', 'fr', 'rr', 'fb', 'rb', 'damp', 'fin', 'c1', 'c2', 'c3', 'pat'].map(k => ['h_' + k, 4])];
const LOW = Object.fromEntries(FIELDS), A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const pack = (F, m) => { let b = 0n; for (const [k, n, o = 0] of F) b = b * BigInt(n) + BigInt(Math.max(0, Math.min(n - 1, (m[k] | 0) - o))); return b; }, str = (b, l) => { let s = ''; for (let i = 0; i < l; i++) { s = A32[Number(b & 31n)] + s; b >>= 5n; } return s; }, sum = s => { let c = 7; for (const ch of s) c = (c * 33 + A32.indexOf(ch)) % 1021; return A32[c >> 5] + A32[c & 31]; };
export function encode(m0) {
  const m = { ...m0, ch2: m0.chassis >> 3, chassis: m0.chassis & 7 }; for (const [k] of MORE) if (k[1] === '_') { const q = k.slice(2); m[k] = Math.floor((m0[q] | 0) / LOW[q]); m[q] = (m0[q] | 0) % LOW[q]; }
  const e = pack(MORE, m); let s = str(pack(FIELDS, m), 16); if (e) s += str(e, 12); return (s + sum(s)).match(/.{1,6}/g).join('-');
}
export function decode(txt) {
  const s = (txt || '').toUpperCase().normalize('NFKC').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''), l = s.length - 2;
  if ((l !== 16 && l !== 28) || [...s].some(c => !A32.includes(c)) || sum(s.slice(0, l)) !== s.slice(l)) return null;
  const m = { ...DEFAULT }, un = (t, F) => { let b = 0n; for (const ch of t) b = b * 32n + BigInt(A32.indexOf(ch)); for (let i = F.length - 1; i >= 0; i--) { const [k, n, o = 0] = F[i]; m[k] = Number(b % BigInt(n)) + o; b /= BigInt(n); } };
  un(s.slice(0, 16), FIELDS); m.chassis += m.ch2 * 8; delete m.ch2; if (l > 16) { un(s.slice(16, 28), MORE); for (const [k] of MORE) if (k[1] === '_') { const q = k.slice(2); m[q] += m[k] * LOW[q]; delete m[k]; } } return sanitize(m);
}
export function sanitize(m) {
  const r = { ...DEFAULT, ...m };
  for (const k in TABLES) if (!(r[k] >= 0 && r[k] < TABLES[k].length && Number.isInteger(r[k]))) r[k] = DEFAULT[k];
  // 組めない組み合わせは、いちばん近いものへ置きかえる
  const c = CHASSIS[r.chassis]; if (!c.gears.includes(r.gear)) r.gear = c.gears.reduce((a, b) => Math.abs(GEARS[b].r - GEARS[r.gear].r) < Math.abs(GEARS[a].r - GEARS[r.gear].r) ? b : a);
  if (misfit(r, 'motor', r.motor)) r.motor = c.pos === 'mid' ? 8 : 7;
  for (const k in DIALS) { const [a, b] = DIALS[k]; r[k] = Math.max(a, Math.min(b, Math.round(+r[k]) || 0)); }
  for (const k of ['c1', 'c2', 'c3']) if (!PAINTS[r[k]]) r[k] = DEFAULT[k];
  if (!PATTERNS[r.pat]) r.pat = 0; if (!FINISH[r.fin]) r.fin = 0;
  r.num = Math.max(0, Math.min(99, r.num | 0));
  r.name = String(r.name || '無名').slice(0, 12);
  return r;
}
