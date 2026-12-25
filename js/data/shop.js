// 店に並ぶ箱(1台分のキット)と、吊り下げの小袋。どれも好きなだけ開けられる。開けたパーツだけが車に付く
import { TABLES, BODIES, CHASSIS, FINISH } from './parts.js';

const kit = (body, no, romaji, line, chassis, tire, gear, c1, c2, c3, pat, num, bg) => ({ id: 'k' + body, kind: 'kit', no, romaji, line, bg, cfg: { body, chassis, tire, gear, comp: 1, motor: 0, bat: 1, fr: 0, rr: 0, fb: 0, rb: 0, damp: 0, c1, c2, c3, pat, num } });
// bg: 箱絵の色 [空の上, 空の下, 地面, 土けむり]
export const KITS = [
  kit(0, 1, 'RAIGO', '低く、速く、まっすぐ。', 0, 1, 2, 3, 0, 0, 1, 7, ['#163a7c', '#f0b45a', '#7a3a1c', '#ffd9a0']),
  kit(1, 2, 'KABUTO', '角を立てろ、前へ出ろ。', 1, 3, 2, 0, 2, 2, 2, 11, ['#241018', '#e2572b', '#3a1a16', '#ffb27a']),
  kit(2, 3, 'SUZUME', '刺すような加速。', 5, 1, 0, 2, 4, 4, 5, 38, ['#0f5a52', '#d9e08a', '#4a5a24', '#f4f0c0']),
  kit(3, 4, 'KUJIRA', '荷物も夢も積んでいく。', 2, 2, 2, 9, 3, 1, 4, 52, ['#0d4a86', '#9fdcec', '#1d6f8c', '#e8fbff']),
  kit(4, 5, 'GOKUSAI', '押さえつけて、曲がる。', 8, 3, 2, 1, 7, 2, 3, 23, ['#2a1250', '#ea6aa0', '#3c1c58', '#ffc7de']),
  kit(5, 6, 'KEITORA', '働く車は、強い。', 4, 2, 4, 3, 0, 1, 1, 24, ['#3c7f9c', '#f3ecd2', '#5d7a3a', '#efe9c9']),
  kit(6, 7, 'KENZAN', '剣のように細く。', 6, 0, 1, 10, 1, 0, 6, 1, ['#101c3c', '#c9d6e6', '#3c4656', '#ffffff']),
  kit(7, 8, 'HITODAMA', '軽さは、正義だ。', 5, 0, 2, 8, 0, 10, 4, 44, ['#0d0b1e', '#5a3a9c', '#1c1438', '#b9a6ff']),
  kit(8, 9, 'DARUMA', '転んでも、起きる。', 9, 3, 3, 5, 3, 2, 2, 8, ['#14523a', '#f2d98a', '#3a5a2a', '#fff0c0']),
  kit(9, 10, 'SHIPPU', '二十四時間、風のなか。', 13, 3, 0, 4, 11, 0, 1, 2, ['#14141c', '#d8923a', '#2a2420', '#ffd49a']),
  kit(10, 11, 'DENKO', '光って、もう居ない。', 6, 1, 0, 3, 0, 1, 3, 5, ['#10245c', '#f2d23a', '#2a2a4a', '#fff6b0']),
  kit(11, 12, 'KUMAGORO', '川よりコースが好き。', 1, 3, 2, 9, 3, 0, 1, 9, ['#1a5f8c', '#eaf6fb', '#4c7f9c', '#ffffff']),
  kit(12, 13, 'BAYASHI', '腹つづみで、発進。', 9, 4, 3, 2, 4, 5, 6, 88, ['#28401c', '#f0a83c', '#4a3418', '#ffe0a0']),
  kit(13, 14, 'NEKOMATA', '夜道は、まかせて。', 5, 1, 2, 7, 1, 3, 2, 22, ['#1a1440', '#f08aa8', '#2c2050', '#ffd6e4']),
  kit(14, 15, 'KAZAGURUMA', '屋根なんか、いらない。', 8, 1, 1, 0, 3, 4, 0, 61, ['#2f86b8', '#ffe9b8', '#7a8a4a', '#fff8e0']),
  kit(15, 16, 'TETSUJIN', '油と革と、根性と。', 11, 4, 2, 5, 11, 11, 1, 3, ['#3a3426', '#e6cf9a', '#5a4a30', '#fff0cc']),
  kit(16, 17, 'DOHYO', '山を、ひとつ運ぶ。', 4, 5, 4, 2, 4, 4, 0, 70, ['#5a4a2a', '#f2c860', '#7a5a30', '#ffe6b0']),
  kit(17, 18, 'RYUSEI', '夜を引いて走る。', 6, 3, 0, 1, 10, 10, 2, 12, ['#0a0f2a', '#5a78d8', '#141c3c', '#c4d4ff']),
  kit(18, 19, 'ARASHI', '雨でも雪でも、踏んでいけ。', 14, 3, 2, 4, 3, 1, 1, 31, ['#37525c', '#e9c27a', '#6b4a2a', '#f3dcb0']),
  kit(19, 20, 'KITEKI', '煙を上げて、いざ出発。', 4, 2, 4, 2, 1, 4, 0, 66, ['#25303c', '#e8a45c', '#3a3a34', '#f0f0ea']),
  kit(20, 21, 'MOUGYU', '吠えろ、スーパーチャージャー。', 11, 3, 2, 3, 2, 4, 0, 9, ['#3a1410', '#f08a3a', '#4a2a1c', '#ffd0a0']),
  kit(21, 22, 'SOUDOU', 'ふたつの胴で、風を割る。', 8, 1, 1, 10, 1, 3, 4, 27, ['#0c2c4c', '#8fd0e0', '#24505c', '#e8fbff']),
  kit(22, 23, 'HAYABUSA', '一秒を、削りとれ。', 6, 0, 1, 4, 1, 0, 6, 16, ['#1c2440', '#f0c0a0', '#3c4450', '#ffffff']),
  kit(23, 24, 'DANGAN', '定刻どおり、最高速。', 2, 1, 1, 0, 10, 3, 0, 50, ['#2c6ca0', '#f6e6c8', '#4a7a5a', '#ffffff']),
  kit(24, 25, 'FUKA', '噛みついたら、離さない。', 5, 3, 2, 10, 0, 1, 0, 33, ['#062c44', '#3aa0b0', '#0c4a5c', '#d0f4f8']),
  kit(25, 26, 'HIKESHI', '一番乗りは、ゆずらない。', 9, 4, 4, 1, 0, 2, 0, 19, ['#2a1410', '#f0703a', '#3c2420', '#ffd8b0']),
  kit(26, 27, 'HIEN', '飛ばずに、飛ぶ。', 7, 1, 0, 3, 1, 0, 3, 55, ['#2a5aa0', '#dcecf8', '#5a7088', '#ffffff']),
  kit(27, 28, 'IWAYA', '道がなければ、作ればいい。', 3, 4, 3, 5, 2, 4, 0, 4, ['#4a3c2c', '#e8b870', '#7a5c3c', '#fbe4bc']),
  kit(28, 101, 'SENEI', '影だけが、先に着く。', 8, 3, 2, 1, 3, 12, 0, 21, ['#0a1840', '#ff7a3a', '#1c2440', '#ffd2a8']),
  kit(29, 102, 'GEKKO', '記録は、静かに破る。', 6, 1, 0, 4, 10, 9, 1, 1, ['#070b20', '#5a6ac8', '#10142c', '#dfe4ff']),
  kit(30, 103, 'KOKUYOU', '夜より黒く、刃より低く。', 9, 3, 3, 4, 31, 12, 0, 13, ['#08090e', '#c43a1c', '#1a1412', '#ffb890']),
  kit(31, 104, 'HOSHIFUNE', '次の星まで、あと三周。', 5, 0, 0, 3, 1, 12, 3, 42, ['#05060f', '#7a3ac0', '#1a1030', '#f0d8ff']),
  kit(32, 105, 'SOUJIN', '風ごと、断ち切れ。', 6, 1, 0, 10, 0, 1, 2, 77, ['#0a2348', '#4ab0e0', '#142c44', '#dff6ff']),
  kit(33, 106, 'GUREN', '燃えるのは、これからだ。', 1, 3, 2, 3, 1, 12, 1, 6, ['#2a0608', '#f0501c', '#3a1210', '#ffd09a']),
  kit(34, 107, 'JINRAI', '音より先に、駆け抜ける。', 9, 1, 2, 0, 1, 12, 3, 9, ['#0c1030', '#f2d84a', '#20244a', '#fff8c8']),
];
export const kitOf = body => KITS[body];

// 同じパーツを前後で使うものは、1つの袋にまとめる
export const slotKey = (slot, i) => /^(fu|ru|ms)$/.test(slot) ? i ? 'fr:' + (i - 1) : 'fu:0' : ({ rr: 'fr', rb: 'fb', rstab: 'stab', dampm: 'damp', dampf: 'damp' }[slot] || slot) + ':' + i;
const FREE = new Set(['bat:0', 'fb:0', 'damp:0', 'fin:0', 'rim:0', 'stay:0', 'resin:0', 'shaft:0', 'axle:0', 'fu:0', 'stab:0', 'flap:0', 'euro:0']);
const CAT = [
  ['motor', 'モーター', '#d7261e', '#fff'], ['gear', 'ギヤ', '#f6c915', '#17181c'], ['bat', '電池', '#e8762c', '#fff'], ['tire', 'タイヤの径', '#1749a0', '#fff'], ['rim', 'ホイール', '#49b3d6', '#17181c'], ['comp', 'タイヤゴム', '#17181c', '#fff'],
  ['fr', 'ローラー', '#1c8a4c', '#fff'], ['stay', 'プレート', '#4e5b3a', '#fff'], ['shaft', 'シャフト', '#5c6670', '#fff'], ['axle', 'ベアリング', '#b87a2a', '#fff'], ['fb', 'ブレーキ', '#6a3a96', '#fff'], ['damp', 'マスダンパー', '#5c6a70', '#fff'], ['stab', 'スタビライザー', '#138a4b', '#fff'], ['flap', '提灯・スイングダンパー', '#3b78c9', '#fff'], ['euro', 'ギミックバンパー', '#a8481c', '#fff'], ['chassis', 'シャーシ', '#0d6f86', '#fff'], ['resin', 'シャーシの素材', '#e66f9c', '#17181c'], ['fin', 'ボディセット', '#b98a2d', '#fff'],
];
const FIN = [null, ['細かい金属粉が光る塗り。', 'どのボディもメタリックで塗れる。'], ['周りが映りこむ銀色の膜。', 'どのボディもメッキにできる。色を選ぶと色つきメッキ。'], ['', 'どのボディも透明の材料で作れる。'], ['', '光をはね返さない塗り。色が深く見える。'], ['', '白く光る粒の入った、やわらかいつや。'], ['', 'カーボンを貼り固めたボディ。重さは樹脂の約8割。'], ['', '薄い木を曲げて作るボディ。樹脂より少し軽い。'], ['', '光をためる粉を混ぜた樹脂。暗い会場でうっすら光る。'], ['', '見る向きで色が変わる塗り。'], ['', '薄い鉄板を打ち出したボディ。重さは樹脂の約1.5倍。'], ['', '革を貼ったボディ。少し重い。']];
export const CATS = CAT.map(([slot, name, bg, fg], c) => ({
  slot, name, bg, fg,
  packs: (slot === 'fin' ? FINISH.map((n, i) => ({ id: n, name: n, note: FIN[i]?.[1] })) : TABLES[slot]).slice(0, slot === 'fin' ? 9 : 999).map((p, i) => ({ id: 'p:' + slot + ':' + i, kind: 'pack', slot, i, p, cat: name, bg, fg, no: 15000 + c * 50 + i + 1 })).filter(q => !q.p.rare && !FREE.has(slotKey(slot, q.i)) && !(slot === 'chassis' && KITS.some(k => k.cfg.chassis === q.i && !TABLES.body[k.cfg.body].rare))),
}));
export const SHELF = KITS.filter(k => !TABLES.body[k.cfg.body].rare); // 店に並ぶ箱
export const PACKS = CATS.flatMap(c => c.packs);
// 電池は賞金で買う消耗品。ほかの袋は、いくつ開けてもお金がかからない
export const CELLS = PACKS.filter(q => q.slot === 'bat'), BAGS = PACKS.filter(q => q.slot !== 'bat');

const KIT_SLOTS = ['body', 'chassis', 'motor', 'gear', 'tire', 'comp', 'fr'];
export const gives = q => q.kind === 'kit' ? KIT_SLOTS.map(s => slotKey(s, q.cfg[s])) : [slotKey(q.slot, q.i)];
// ガチャ限定パーツも、箱や袋と同じ入れ物に包んで開けられるようにする
export const wrap = (slot, i) => { const c = CATS.find(q => q.slot === ({ rr: 'fr', rb: 'fb', fu: 'fr', ru: 'fr', ms: 'fr', rstab: 'stab', dampm: 'damp', dampf: 'damp' }[slot] || slot)); return slot === 'body' ? KITS[i] : { id: 'p:' + slot + ':' + i, kind: 'pack', rare: 1, slot, i, p: slot === 'fin' ? { id: FINISH[i], name: FINISH[i] } : TABLES[slot][i], cat: c.name, bg: c.bg, fg: c.fg, no: 19000 + i }; };
export const has = (got, slot, i) => { const k = slotKey(slot, i); return FREE.has(k) || !!got[k]; };
export const grant = (got, q) => { const n = gives(q).filter(k => !got[k] && !k.startsWith('bat:')); for (const k of n) got[k] = 1; return n; };
// 組んである車のパーツは、もう開けたものとする
const rare = (s, i) => !!TABLES[s]?.[i]?.rare;
export const grantCar = (got, m) => { for (const s of ['body', 'chassis', 'motor', 'gear', 'tire', 'comp', 'fr', 'rr', 'fb', 'rb', 'damp', 'dampm', 'dampf', 'rim', 'stay', 'resin', 'shaft', 'axle', 'fu', 'ru', 'ms', 'stab', 'rstab', 'flap', 'euro']) if (!rare(s, m[s]) && (m[s] || !/^(fu|ru|ms|r?stab|flap|euro)$/.test(s))) got[slotKey(s, m[s])] = 1; if (m.fin && m.fin < 9) got['fin:' + m.fin] = 1; };
// そのパーツが入っている箱か袋
export const sourceOf = (slot, i) => PACKS.find(q => slotKey(q.slot, q.i) === slotKey(slot, i)) || KITS.find(k => gives(k).includes(slotKey(slot, i)));
