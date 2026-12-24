// 店に並ぶ箱(1台分のキット)と、吊り下げの小袋。どれも好きなだけ開けられる。開けた部品だけが車に付く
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
];
export const kitOf = body => KITS[body];

// 同じ部品を前後で使うものは、1つの袋にまとめる
export const slotKey = (slot, i) => ({ rr: 'fr', rb: 'fb' }[slot] || slot) + ':' + i;
const FREE = new Set(['fb:0', 'damp:0', 'fin:0']);
const CAT = [
  ['motor', 'モーター', '#d7261e', '#fff'], ['gear', 'ギヤ', '#f6c915', '#17181c'], ['bat', '電池', '#e8762c', '#fff'], ['tire', 'ホイール', '#1749a0', '#fff'], ['comp', 'タイヤゴム', '#17181c', '#fff'],
  ['fr', 'ローラー', '#1c8a4c', '#fff'], ['fb', 'ブレーキ', '#6a3a96', '#fff'], ['damp', 'マスダンパー', '#5c6a70', '#fff'], ['chassis', 'シャーシ', '#0d6f86', '#fff'], ['fin', 'ボディセット', '#b98a2d', '#fff'],
];
const FIN = [null, ['細かい金属粉が光る塗り。', 'どのボディもメタリックで塗れる。'], ['周りが映りこむ銀色の膜。', 'どのボディもメッキにできる。色を選ぶと色つきメッキ。'], ['中のシャーシが透けて見える。', 'どのボディも透明の材料で作れる。']];
export const CATS = CAT.map(([slot, name, bg, fg], c) => ({
  slot, name, bg, fg,
  packs: (slot === 'fin' ? FINISH.map((n, i) => ({ id: n, name: n, note: FIN[i]?.[1] })) : TABLES[slot]).map((p, i) => ({ id: 'p:' + slot + ':' + i, kind: 'pack', slot, i, p, cat: name, bg, fg, no: 15000 + c * 100 + i + 1 })).filter(q => !FREE.has(slotKey(slot, q.i)) && !(slot === 'chassis' && KITS.some(k => k.cfg.chassis === q.i))),
}));
export const PACKS = CATS.flatMap(c => c.packs);

const KIT_SLOTS = ['body', 'chassis', 'motor', 'gear', 'tire', 'comp', 'fr'];
export const gives = q => q.kind === 'kit' ? KIT_SLOTS.map(s => slotKey(s, q.cfg[s])) : [slotKey(q.slot, q.i)];
export const has = (got, slot, i) => { const k = slotKey(slot, i); return FREE.has(k) || !!got[k]; };
export const grant = (got, q) => { const n = gives(q).filter(k => !got[k]); for (const k of n) got[k] = 1; return n; };
// 組んである車の部品は、もう開けたものとする
export const grantCar = (got, m) => { for (const s of ['body', 'chassis', 'motor', 'gear', 'bat', 'tire', 'comp', 'fr', 'rr', 'fb', 'rb', 'damp']) got[slotKey(s, m[s])] = 1; if (m.fin) got['fin:' + m.fin] = 1; };
// その部品が入っている箱か袋
export const sourceOf = (slot, i) => PACKS.find(q => slotKey(q.slot, q.i) === slotKey(slot, i)) || KITS.find(k => gives(k).includes(slotKey(slot, i)));
