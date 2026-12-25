// デイリーチャレンジ。1日3つ、日付で決まる(どの端末でも同じ)
import { GOALS } from './goals.js';
import { COURSES } from './courses.js';
import { assemble } from './parts.js';
import { wreck } from '../sim/env.js';

const at = id => COURSES.find(c => c.id === id), flip = c => c.replace(/[LRlroO]/g, k => ({ L: 'R', R: 'L', l: 'r', r: 'l', o: 'O', O: 'o' })[k]);
const LONG = 'Sssssssssllssssssssssll', HOP = 'SssssKssLLssssssssssLL';
// 目標: time 速く / top 最高速 / air 長く飛ぶ / laps 電池が切れるまでの周 / save 電気を使わず / near ちょうどの時間 / beat 相手に勝つ / even 周ごとの差 / slow なるべく遅く
export const GOAL = {
  time: ['秒以内で完走', v => v.toFixed(2), 1], top: ['km/h以上', v => v.toFixed(1), -1], air: ['秒以上飛んで完走', v => v.toFixed(2), -1], laps: ['周以上', v => v.toFixed(1), -1], save: ['mAh以下で完走', v => v.toFixed(1), 1],
  near: ['秒以内のずれで完走', v => v.toFixed(2), 1], beat: ['着', v => v.toFixed(0), 1], even: ['秒以内の差で完走', v => v.toFixed(2), 1], slow: ['秒以上かけて完走', v => v.toFixed(1), -1],
};
const C = (id, name, tag, note, course, laps, goal, o = {}) => ({ id, name, tag, note, code: typeof course === 'string' ? at(course)?.code || course : course.code, venue: o.venue || at(course)?.venue || 'gym', laps, goal, ...o });
export const DAILY = [
  C('rain', '雨の屋上大会', '悪天候', '路面がぬれて、タイヤがすべります。水で車も重く進みます。', 'c5', 4, 'time', { env: { mu: .55, roll: .012 }, sky: 'rain' }),
  C('ice', '凍った坂道', '悪天候', '路面が凍っていて、タイヤのグリップがほとんどありません。', 'c4', 3, 'time', { env: { mu: .28 }, sky: 'snow', venue: 'roof' }),
  C('storm', '台風接近中', '悪天候', '強い雨と、向きの変わる突風が続きます。', 'c6', 3, 'time', { env: { mu: .6, roll: .01, wx: -5, wz: 3, gust: .9 }, sky: 'storm' }),
  C('head', '向かい風の河川敷', '悪天候', '行きは向かい風、帰りは追い風。', 'd2', 4, 'time', { env: { wx: -6 }, sky: 'wind', venue: 'roof' }),
  C('sand', '砂ぼこりの空き地', '悪天候', '細かい砂が、軸にもタイヤにも入ります。', 'c1', 6, 'time', { env: { mu: .7, roll: .022 }, sky: 'sand', venue: 'roof' }),
  C('top', '最高速チャレンジ', '記録', '長い直線で、いちばん速かった瞬間の速さを測ります。飛び出しても、それまでの記録は残ります。', LONG, 3, 'top', { venue: 'gym' }),
  C('jump', 'ジャンプチャレンジ', '記録', '1回でいちばん長く浮いていた時間を競います。着地して、最後まで走ること。', HOP, 2, 'air', { venue: 'roof' }),
  C('empty', '電池が空になるまで', '電池', '電池はいつもの60倍の速さで減ります。止まるまでに何周走れるか。', 'c0', 99, 'laps', { env: { drain: 60 }, max: 170 }),
  C('old', '弱った電池', '電池', '電池がいつもの12倍の速さで減ります。最後の周まで力は残るでしょうか。', 'd1', 6, 'time', { env: { drain: 12 } }),
  C('save', '省エネラン', '電池', '使った電気の少なさを競います。速さは問いません。', 'c1', 5, 'save'),
  C('clay', '壊れやすいボディ', 'マシントラブル', '衝突のたびにダメージがたまり、限界を超えるとリタイアです。', 'c3', 4, 'time', { env: { soft: .05 } }),
  C('lost', 'ローラーがひとつ足りない', 'マシントラブル', 'フロント右のローラーがない状態で走ります。', 'd1', 4, 'time', { wreck: { lose: ['fr'] } }),
  C('nobrake', 'ブレーキ紛失', 'マシントラブル', 'ブレーキは付けても外されます。坂はそのままです。', 'c5', 3, 'time', { wreck: { lose: ['pads'] } }),
  C('gear', 'ギヤの歯欠け', 'マシントラブル', '力の3分の1が、伝わる途中で消えます。', 'c8', 4, 'time', { wreck: { eta: .66 }, venue: 'roof' }),
  C('heat', '真夏の駐車場', 'マシントラブル', 'モーターに熱がたまり、使うほど力が落ちます。', 'c11', 4, 'time', { env: { heat: .0016 }, sky: 'heat', venue: 'roof' }),
  C('tofu', '豆腐の配達', 'マシントラブル', '屋根に40gの豆腐を載せて走ります。重心が高くなります。', 'c2', 4, 'time', { wreck: { load: [40, 52] }, cargo: 1 }),
  C('train', '電車とドローン', '異種レース', '相手は模型電車と小型ドローン。2台とも、コースアウトしません。', 'c3', 4, 'beat', { pace: ['drone', 'train'] }),
  C('beetle', 'ぜんまいとラジコン', '異種レース', '加速の速いぜんまいカブトと、直線の速い大きなラジコン。', 'c1', 6, 'beat', { pace: ['truck', 'beetle'], pk: 1.1 }),
  C('cat', '店のねこに勝つ', '異種レース', 'ねこは非常に速く、ときどき止まります。', 'd1', 5, 'beat', { pace: ['cat', 'train'], pk: .84, venue: 'shop' }),
  C('late', '遅れてスタート', 'ハンデ戦', '相手は2台。0.3秒遅れてスタートします。', 'c7', 4, 'beat', { rivals: 1, wait: .3 }),
  C('volt', '電圧オーバー', '特殊環境', '充電器の設定ちがいで、電圧がいつもの1.35倍です。', 'c1', 5, 'time', { env: { volt: 1.35 } }),
  C('moon', '月面大会', '特殊環境', '重力は半分です。ジャンプの滞空時間が長くなります。', 'c2', 4, 'time', { env: { g: .5, air: .1 }, sky: 'moon', venue: 'night' }),
  C('heavy', '重力2倍', '特殊環境', '重力は2倍です。ジャンプしにくい反面、加速が鈍ります。', 'c6', 3, 'time', { env: { g: 2 }, sky: 'heavy', venue: 'night' }),
  C('bump', '荒れた路面', '特殊環境', '古いコース板で、床が波打っています。', 'c0', 7, 'time', { env: { rough: .0011 } }),
  C('flip', 'ミラーコース', '特殊環境', '左右を反転したコースを走ります。', { code: flip(at('c3').code) }, 5, 'time', { venue: 'street' }),
  C('near', 'ぴったり25秒', 'ピタリ賞', '25.00秒ちょうどでゴールしてください。速すぎても遅すぎてもいけません。', 'c0', 14, 'near', { mark: 25 }),
  C('dark', '停電レース', 'ピタリ賞', '会場は停電中で、タイムは表示されません。30.00秒ちょうどを目指してください。', 'd1', 8, 'near', { mark: 30, sky: 'dark', blind: 1, venue: 'shop' }),
  C('even', 'ペースキープ', 'ピタリ賞', 'いちばん速い周と遅い周の差を、なるべく小さく。1周目は数えません。', 'c2', 8, 'even'),
  C('slow', 'スローレース', 'ピタリ賞', '止まらずに、できるだけゆっくりゴールしてください。140秒を過ぎると打ち切りです。', 'c1', 4, 'slow', { max: 140 }),
  C('long', '耐久20周', '耐久', '基本のコースを20周します。', 'c0', 20, 'time'),
  C('plain', 'ふつうのモーターで', 'パーツ制限', '使えるのは、キットに入っているふつうのモーターだけです。', 'd2', 4, 'time', { only: { motor: [0] } }),
  C('two', '付属のローラーだけ', 'パーツ制限', '使えるローラーは、キットに入っている前後2つずつだけです。上の段も横も付けられません。', 'd2', 3, 'time', { only: { fr: [0], rr: [0], fu: [0], ru: [0], ms: [0] } }),
];
export const byId = id => DAILY.find(d => d.id === id);
export const seedOf = d => [...d.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 99991, 7);
// 出走表。mk(m) は車の設定
export const entries = (d, m, foes = []) => [{ spec: wreck(assemble(m), d.wreck), lane: 1, wait: d.wait || 0 }, ...(d.pace || []).map((p, i) => ({ pace: p, k: d.pk || 1, lane: i ? 2 : 0 })), ...(d.rivals ? foes.map((f, i) => ({ spec: assemble(f), lane: i ? 2 : 0, wait: .2 })) : [])];
// 走り終えた車の成績。目標に届かない走りは null
export function mark(d, race) {
  const c = race.cars[0], fin = !!c.finished; if (d.goal === 'top') return c.maxV * 3.6; if (d.goal === 'laps') return c.why === 'out' || c.why === 'flip' ? null : Math.max(0, (c.dist - c.sp) / race.track.n); if (!fin) return null; const t = c.finished - (c.release || 0), L = c.lapTimes.slice(1, d.laps);
  return d.goal === 'time' || d.goal === 'slow' ? t : d.goal === 'air' ? Math.max(0, ...c.events.map(e => e.air)) : d.goal === 'save' ? c.used / 3.6 : d.goal === 'near' ? Math.abs(t - d.mark) : d.goal === 'even' ? Math.max(...L) - Math.min(...L) : race.ranking().indexOf(0) + 1;
}
// 0 なし 1 銅 2 銀 3 金
export const medal = (d, v) => { if (v === null || v === undefined) return 0; const g = GOALS[d.id], s = GOAL[d.goal][2]; for (let k = 3; k; k--) if (v * s <= g[k - 1] * s + 1e-9) return k; return 0; };
export const goalText = (d, k) => { const v = GOALS[d.id][k - 1], [t, f] = GOAL[d.goal]; return d.goal === 'beat' ? ['3着以内で完走', '2着以内', '1着'][k - 1] : f(v) + t; };
export const PAY = [0, 300, 600, 1000], MEDAL = ['', 'ブロンズ', 'シルバー', 'ゴールド'];
// その日の3つ。11日で一めぐりし、同じ日に同じ札は並ばない
export function today(key) {
  const n = Math.floor(Date.parse(key + 'T00:00:00Z') / 864e5), round = Math.floor(n / 10), k = n - round * 10; let s = round * 7919 + 17; const R = () => (s = s * 48271 % 2147483647) / 2147483647, L = [...DAILY]; for (let i = 0; i < 9; i++) R(); for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; }
  // 札が重ならないよう、組の中の重なりを後ろの物と入れ替える
  const at = d => L.slice(d * 3, d * 3 + 3); for (let d = 0; d < 10; d++) for (let i = 1; i < 3; i++) { const p = d * 3 + i; if (at(d).slice(0, i).some(q => q.tag === L[p].tag)) { const q = L.findIndex((x, y) => y > p && !at(d).slice(0, i).some(z => z.tag === x.tag)); if (q > 0) [L[p], L[q]] = [L[q], L[p]]; } } return at(k);
}
export const okPart = (d, m, T) => Object.entries(d.only || {}).filter(([k, L]) => !L.some(v => v === m[k])).map(([k]) => k);
// なぞかけと、あやしい棚のパーツ
export const TIPS = {
  rain: ['ぬれた床では、力いっぱい踏んでも空回りするだけです。', 'comp'], ice: ['氷の上ではタイヤより、壁に当たるローラーが重要です。', 'fr'], storm: ['風は、大きな物ほど強く押します。', 'body'], head: ['向かい風では、最高速重視のギヤ比が不利になることがあります。', 'gear'], sand: ['抵抗の大きい路面では、タイヤ径の影響が大きくなります。', 'tire'],
  top: ['計測は最高速の瞬間だけです。その後のコースアウトは影響しません。', 'gear'], jump: ['高く遠くへ飛ぶには、踏み切りの速さがいります。けれど、着地できなければ0点です。', 'damp'], empty: ['消費電流の大きいモーターほど、電池は早く減ります。', 'motor'], old: ['1周目と最終周のタイム差に注目してください。', 'bat'], save: ['回る所が軽ければ、押す力は少しで済みます。', 'axle'],
  clay: ['衝突時の速度が高いほど、ボディのダメージが大きくなります。', 'fr'], lost: ['片方が足りないなら、別の段で支える手があります。', 'fu'], nobrake: ['ブレーキなしで曲がりきれる速度に抑えてください。着地を安定させるパーツは使えます。', 'damp'], gear: ['力が足りないときは、ギヤ比を見直す方法もあります。', 'gear'], heat: ['負荷の大きいモーターほど、熱がたまります。', 'motor'], tofu: ['重心が高い状態です。下げる方法を考えてください。', 'stab'],
  train: ['電車もドローンも、ほぼ一定の速度で走ります。直線で追いつけるかがポイントです。', 'gear'], beetle: ['ラジコンはコーナーで大きく遅れます。あなたの車は、そこで遅れていませんか。', 'fr'], cat: ['ねこが止まるまで、差を広げられないようにしてください。', 'motor'], late: ['スタートの遅れは、周回ごとに少しずつ取り戻せます。', 'fr'],
  volt: ['通常よりパワーが出ます。普段のセッティングのままで曲がれるか確認してください。', 'rb'], moon: ['重力が小さいと、タイヤのグリップも小さくなります。', 'damp'], heavy: ['ジャンプしにくいので、速度を上げやすい条件です。', 'motor'], bump: ['荒れた路面に硬いタイヤと柔らかいタイヤのどちらが合うか試してください。', 'comp'], flip: ['左右が反転します。レーンの有利・不利も入れ替わります。', 'fr'],
  near: ['タイムの微調整に使えるパーツを探してください。', 'gear'], dark: ['同じセッティングなら、タイムは毎回同じです。', 'gear'], even: ['電池やモーターの性能低下が、周ごとのタイム差になります。', 'bat'], slow: ['坂の途中で止まるとリタイアです。', 'motor'], long: ['20周を走り切るには、1周だけのときより余裕のある速度が必要です。', 'rb'],
  plain: ['モーターが同じなら、回転抵抗とタイヤ径で差がつきます。', 'tire'], two: ['ローラーが選べないなら、壁に強く当てない工夫を。', 'comp'],
};
// 日替わりの区切り。日本時間の朝5時(世界時の20時)に次の日になる
export const dayKey = (t = Date.now()) => new Date(+t + 4 * 36e5).toISOString().slice(0, 10);
