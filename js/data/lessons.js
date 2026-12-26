// 基本の勉強。同じコースを、1か所だけ違う2台で走らせて比べる。乱数の種を決めてあるので、結果はいつも同じ(test/lesson.test.js が確かめる)
import { COURSES } from './courses.js';
import { DEFAULT, assemble, sanitize } from './parts.js';
import { aged } from './cells.js';
const BASE = { ...DEFAULT, bat: 1 }, FAST = { fr: 3, rr: 3 };
// a, b: 違えるところ。win: 正解(0 か 1)。pic: 写真 [種類, 番号] を並べる
export const LESSONS = [
  { id: 'motor', name: 'モーター', course: 'c0', base: {}, a: { motor: 0 }, b: { motor: 1 }, tag: ['ノーマル130', 'トルクスペック'], pic: [['motor', 0], ['motor', 1]], win: 1,
    text: ['モーターは、電池の力で車輪を回します。箱に入っているのは「ノーマル130」です。', '「スペック」「パワー」と上がるほど力が強くなり、電池も早く減ります。'], after: 'モーターを1段上げるだけで、1周あたりの時間が大きく縮みます。ただし、速くなるほどコーナーで飛び出しやすくなります。' },
  { id: 'gear', name: 'ギヤ', course: 'd2', base: { motor: 1, fth: 4, ...FAST }, a: { gear: 4 }, b: { gear: 1 }, tag: ['トルク', '準超速'], pic: [['gear', 4], ['gear', 1]], win: 1,
    text: ['ギヤは、モーターの回転を車輪へ伝える歯車です。', '数字の小さいギヤ(超速など)は最高速が伸び、大きいギヤ(トルクなど)は加速と坂に強くなります。'], after: '平らで直線の長いコースでは、最高速の出るギヤが有利です。坂や芝の多いコースでは、逆になることもあります。' },
  { id: 'roller', name: 'ローラー', course: 'd2', base: { motor: 1, gear: 2, fth: 4 }, a: { fr: 0, rr: 0 }, b: { ...FAST }, tag: ['11mm プラ', '11mm ベアリング'], pic: [['fr', 0], ['fr', 3]], win: 1,
    text: ['この車にはハンドルがありません。ローラーが壁に当たって曲がります。', 'ローラーが軽く回るほど、コーナーで速度が落ちません。'], after: 'コーナーの多いコースほど、ベアリング入りのローラーの差が出ます。' },
  { id: 'thrust', name: 'スラスト角', course: 'd1', base: { motor: 2, gear: 2, ...FAST }, a: { fth: 0 }, b: { fth: 5 }, tag: ['0度', '5度'], pic: null, win: 1,
    text: ['スラスト角は、前のローラーの傾きです。前へ傾けると、壁に当たったとき車を下へ押さえる力が生まれます。', '大きくするほど飛び出しにくくなり、そのぶんローラーの抵抗が増えます。'], after: '傾きのない車は、コーナーで浮き上がって飛び出しました。コースアウトするときは、まずスラスト角を確かめてください。' },
  { id: 'brake', name: 'ブレーキ', course: 'c4', base: { motor: 2, gear: 2, fth: 5, ...FAST }, a: { rb: 0 }, b: { rb: 2, gap: 1 }, tag: ['なし', '赤スポンジ'], pic: [null, ['rb', 2]], win: 1,
    text: ['車の下に付けるスポンジがブレーキです。平らな所では路面に触れず、坂の前後でだけこすれて速度を落とします。', '低く付けるほど強く効きます。'], after: '速い車は、坂の頂上から飛び出して着地できません。ブレーキで少し落とすと、最後まで走れます。' },
  { id: 'damp', name: 'マスダンパー', course: 'd3', base: { motor: 1, gear: 1, fth: 5, ...FAST }, a: {}, b: { damp: 3, dampf: 3 }, tag: ['なし', '大 14g を前後に'], pic: [null, ['damp', 3]], win: 1,
    text: ['マスダンパーは、上下に動く重りです。着地した瞬間に上から車体をたたき、跳ね返りを抑えます。', '付けすぎると車が重くなり、加速が鈍ります。'], after: 'ダンパーのない車は、着地で跳ねて壁を越えました。ジャンプのあるコースでは、重さが増えても付ける値打ちがあります。' },
  { id: 'bat', name: '電池の残り', course: 'c0', base: { motor: 1, gear: 3, fth: 4, ...FAST }, a: {}, b: {}, left: [.05, 1], tag: ['残り5%', '満タン'], pic: [['bat', 1], ['bat', 1]], win: 1,
    text: ['電池は走るほど減り、力が弱くなります。', '残りは自宅とメインメニューに出ます。箱に入っているマンガンだけは、いくら使っても減りません。'], after: '同じ車でも、電池が弱ると遅くなります。大事なレースの前には、新しい電池に替えてください。' },
  { id: 'start', name: 'スタート', course: 'c0', drill: 1, text: ['赤信号が3つ灯ったあと、青に変わります。青になったら、画面のどこでもすぐに押してください(PCはスペースキー)。', '青の前に押すとフライングで、0.45秒遅れます。'], after: '反応が早いほど前に出られます。0.25秒を切れば十分です。' },
];
export const lessonCourse = l => ({ ...COURSES.find(c => c.id === l.course), laps: 3 });
export const lessonCars = l => [l.a, l.b].map((x, i) => sanitize({ ...BASE, body: 0, c1: [0, 1][i], c2: 3, num: i + 1, ...l.base, ...x }));
export const lessonEntries = l => lessonCars(l).map((m, i) => ({ m, lane: i * 2, spec: l.left ? aged(assemble(m), l.left[i]) : assemble(m) }));
export const LSEED = 1;
