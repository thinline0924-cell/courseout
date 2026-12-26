// レースのレギュレーション。車検(check)と、レギュレーションに合わせた組みかえ(fit)
import { DAMP, TABLES, CHASSIS, MOTORS, TIRES, assemble, sanitize, misfit } from './parts.js';
import { total, priceOf, SLOTS$, yen } from './price.js';

// モーターの級: 0 標準 1 中堅 2 強化 3 規格外
export const CLASS = ['ノーマル', 'スペック', 'パワー', 'オープン'];
export const classOf = i => { const p = MOTORS[i]; return p.ban ? 3 : /^(std|ss|st2)$/.test(p.id) ? 0 : /^(tq|rv|bl)/.test(p.id) ? 1 : 2; };
export const isOld = i => !CHASSIS[i].stay;
export const rollersOf = m => 4 + [m.fu, m.ru, m.ms].filter(Boolean).length * 2;
// レギュレーションの項目。0 はどれも「制限なし」。mot だけは、使えるいちばん上の級
const NONE = { yen: 0, mot: 2, rol: 0, dia: 0, damp: 0, stab: 0, euro: 0, old: 0, min: 0, rare: 0 };
const reg = (id, name, note, o = {}) => ({ id, name, note, ...NONE, ...o });
export const REGS = [
  reg('std', 'スタンダード', 'オープンクラスのモーターだけ禁止。ほかの制限はありません。'),
  reg('hira', 'イコールコンディション', 'ガチャ限定のパーツは使えません。色と柄は自由です。', { rare: 1 }),
  reg('y2', '2000円カップ', '車1台ぶんのパーツ代が2,000円まで。予算の配分が重要です。', { yen: 2000 }),
  reg('y35', '3500円カップ', 'パーツ代が3,500円まで。スペックモーターとベアリングを両方買うと、残りはわずかです。', { yen: 3500 }),
  reg('y6', '6000円カップ', 'パーツ代が6,000円まで。プレートと電池の両方に予算はかけられません。', { yen: 6000 }),
  reg('m0', 'ノーマルモーターカップ', 'ノーマル130系のみ使用できます。', { mot: 0 }),
  reg('m1', 'スペックモーターカップ', 'トルクスペック、スピードスペック、バランススペックまで。性能差が出にくいレギュレーションです。', { mot: 1 }),
  reg('r4', '4ローラーカップ', 'ローラーは前後に2個ずつの4個まで。スタビライザーとギミックバンパーも禁止。', { rol: 4, stab: 1, euro: 1 }),
  reg('bare', 'ノーダンパーカップ', 'マスダンパーも、板やボディの制振も禁止。', { damp: 1 }),
  reg('dai', '大径カップ', 'タイヤは直径30mm以上。', { dia: 2 }),
  reg('sho', '小径カップ', 'タイヤは直径26mm以下。', { dia: 1 }),
  reg('old', 'クラシックカップ', '後ろに板の付かない古いシャーシだけ。モーターはスペックまで。スタビライザー、ギミックバンパー、制振は禁止。', { old: 1, mot: 1, damp: 1, stab: 1, euro: 1 }),
  reg('omo', 'ヘビーカップ', '走れる状態で150g以上。減速のセッティングが重要です。', { min: 150 }),
  reg('open', 'オープンクラス', 'オープンクラスのモーターも使えます。', { mot: 3 }),
];
export const PICK = { yen: [0, 2000, 2500, 3500, 5000, 6000, 8000], mot: [0, 1, 2, 3], rol: [0, 4, 6, 8], dia: [0, 1, 2], damp: [0, 1, 2], stab: [0, 1], euro: [0, 1], old: [0, 1], min: [0, 110, 130, 150], rare: [0, 1] };
export const SAY = {
  yen: ['パーツ代', v => v ? yen(v) + 'まで' : '制限なし'], mot: ['モーター', v => v > 2 ? 'オープンも可' : v === 2 ? 'オープンだけ禁止' : v ? 'スペックまで' : 'ノーマルだけ'], rol: ['ローラー', v => v ? v + '個まで' : '制限なし'], dia: ['タイヤの直径', v => ['制限なし', '26mm以下', '30mm以上'][v]],
  damp: ['制振', v => ['自由', '全部禁止', 'マスダンパーだけ'][v]], stab: ['スタビライザー', v => v ? '禁止' : '自由'], euro: ['ギミックバンパー', v => v ? '禁止' : '自由'], old: ['シャーシ', v => v ? '古い型だけ' : '自由'], min: ['最低の重さ', v => v ? v + 'g以上' : '制限なし'], rare: ['ガチャ限定パーツ', v => v ? '禁止' : '自由'],
};
// 通信で届いたレギュレーションや、しまってあったレギュレーションを、決まった値だけに直す
export const cleanReg = r => { const p = typeof r === 'string' ? REGS.find(q => q.id === r) : r && REGS.find(q => q.id === r.id); if (p) return p; const o = { id: 'own', name: 'カスタムレギュレーション', note: '' }; for (const k in PICK) o[k] = PICK[k].includes(r?.[k]) ? r[k] : NONE[k]; return o; };
export const terms = r => Object.keys(SAY).filter(k => r[k] !== (k === 'mot' ? -1 : 0) || k === 'mot').map(k => `${SAY[k][0]} ${SAY[k][1](r[k])}`);
const okDia = (r, i) => !r.dia || (r.dia === 1 ? TIRES[i].d <= 26 : TIRES[i].d >= 30);

// 車検。だめな所を [パーツの欄, 理由] で返す
export function check(m, r) {
  const L = [], c = classOf(m.motor), n = rollersOf(m);
  if (c > r.mot) L.push(['motor', r.mot > 1 ? 'オープンクラスのモーターは使えません' : `モーターは${CLASS[r.mot]}まで。いまは${CLASS[c]}です`]);
  if (r.old && !isOld(m.chassis)) L.push(['chassis', '古い型のシャーシだけです']);
  if (!okDia(r, m.tire)) L.push(['tire', `タイヤは直径${SAY.dia[1](r.dia)}。いまは${TIRES[m.tire].d}mmです`]);
  if (r.rol && n > r.rol) L.push([m.ms ? 'ms' : m.fu ? 'fu' : 'ru', `ローラーは${r.rol}個まで。いまは${n}個です`]);
  if (r.damp === 1) for (const k of DAMP) if (m[k]) L.push([k, 'マスダンパーは禁止です']);
  if (r.damp && m.flap) L.push(['flap', '板やボディの制振は禁止です']);
  if (r.stab) for (const k of ['stab', 'rstab']) if (m[k]) L.push([k, 'スタビライザーは禁止です']);
  if (r.euro && m.euro) L.push(['euro', 'ギミックバンパーは禁止です']);
  if (r.rare) for (const k of Object.keys(TABLES)) if (TABLES[k][m[k]]?.rare) L.push([k, `「${TABLES[k][m[k]].name}」は、ガチャ限定パーツなので使えません`]);
  if (r.yen) { const t = total(m); if (t > r.yen) L.push(['', `パーツ代が${yen(t - r.yen)}多すぎます`]); }
  if (r.min) { const g = assemble(m).mass * 1000; if (g < r.min) L.push(['', `あと${Math.ceil(r.min - g)}g足りません`]); }
  return L;
}
// パーツ1つだけを見て、そのレギュレーションで使えないなら理由
export const barred = (r, slot, i) => r.rare && TABLES[slot]?.[i]?.rare ? 'ガチャ限定パーツは使えません' : slot === 'motor' ? classOf(i) > r.mot && `${CLASS[classOf(i)]}モーターは使えません` : slot === 'chassis' ? r.old && !isOld(i) && '古い型ではありません' : slot === 'tire' ? !okDia(r, i) && '直径が規定外です' : DAMP.includes(slot) ? r.damp === 1 && i > 0 && '禁止です' : slot === 'flap' ? r.damp > 0 && i > 0 && '禁止です' : /^r?stab$/.test(slot) || slot === 'euro' ? r[slot] > 0 && i > 0 && '禁止です' : false;

// 値を下げるとき、なくしても困りにくい順
const CUT = ['rim', 'resin', 'fin', 'axle', 'shaft', 'stay', 'euro', 'ms', 'flap', 'fu', 'stab', 'rstab', 'bat', 'dampm', 'dampf', 'damp', 'comp', 'tire', 'fr', 'rr', 'ru', 'motor', 'gear', 'fb', 'rb', 'chassis', 'body'];
const near = (L, f) => L.reduce((a, b) => f(b) < f(a) ? b : a);
// レギュレーションに合うよう、いちばん近いパーツへ替えた車を返す。どうしても合わなければ null
export function fit(m0, r) {
  let m = sanitize({ ...m0 }); const all = k => TABLES[k].map((_, i) => i).filter(i => !TABLES[k][i].rare && !(k === 'body' && TABLES[k][i].buy)), use = (k, i) => { m = sanitize({ ...m, [k]: i }); };
  if (r.old && !isOld(m.chassis)) { const c = CHASSIS[m.chassis]; use('chassis', near(all('chassis').filter(isOld), i => Math.abs(CHASSIS[i].wb - c.wb) * 2 + CHASSIS[i].gh)); }
  const motor = (max = 1e9) => { const p = MOTORS[m0.motor], L = all('motor').filter(i => classOf(i) <= r.mot && !misfit(m, 'motor', i) && priceOf('motor', i) <= max); return L.length ? near(L, i => Math.abs(MOTORS[i].tq - p.tq) * 900 + Math.abs(MOTORS[i].n - p.n)) : -1; };
  if (classOf(m.motor) > r.mot) use('motor', motor());
  if (!okDia(r, m.tire)) use('tire', near(all('tire').filter(i => okDia(r, i)), i => Math.abs(TIRES[i].d - TIRES[m.tire].d) + Math.abs(TIRES[i].w - TIRES[m.tire].w) / 9));
  if (r.rare) for (const k of Object.keys(TABLES)) { const p = TABLES[k][m[k]]; if (p?.rare) use(k, p.like + (/^(fu|ru|ms)$/.test(k) ? 1 : 0)); }
  if (r.damp === 1) for (const k of DAMP) use(k, 0); if (r.damp) use('flap', 0); if (r.stab) { use('stab', 0); use('rstab', 0); } if (r.euro) use('euro', 0);
  for (const k of ['ms', 'fu', 'ru']) if (r.rol && rollersOf(m) > r.rol) use(k, 0);
  // パーツ代。軽い変更から順に、1段ずつ安い物へ
  for (let n = 0; r.yen && n < 200 && total(m) > r.yen; n++) {
    let hit = false; for (const k of CUT) { const now = priceOf(k, m[k]), over = total(m) - r.yen; if (over <= 0) break; const L = (k === 'fin' ? [0] : all(k)).filter(i => priceOf(k, i) < now && !barred(r, k, i) && !misfit(m, k, i)); if (!L.length) continue; const ok = L.filter(i => now - priceOf(k, i) >= over); use(k, ok.length ? near(ok, i => -priceOf(k, i)) : near(L, i => n ? priceOf(k, i) : Math.abs(priceOf(k, i) - now * .5))); hit = true; } if (!hit) break;
  }
  // 重さ。低い所の重りから足す
  const heavy = () => assemble(m).mass * 1000 >= r.min, room = (k, i) => !r.yen || total(m) - priceOf(k, m[k]) + priceOf(k, i) <= r.yen;
  if (r.min) for (const [k, L] of [['stay', [5, 10]], ['shaft', [7]], ['fb', [10]], ['damp', r.damp === 1 ? [] : [3, 7, 13]], ['bat', [2, 8]], ['rim', [12, 5]], ['tire', all('tire').filter(i => okDia(r, i)).sort((a, b) => TIRES[a].g - TIRES[b].g).slice(-1)], ['chassis', r.old ? [18] : [7]], ['body', [16]]]) for (const i of L) { if (heavy()) break; if (!room(k, i) || misfit(m, k, i) || (k !== 'fin' && (TABLES[k][i].g ?? 0) <= (TABLES[k][m[k]].g ?? 0))) continue; use(k, i); if (classOf(m.motor) > r.mot) use('motor', motor()); }
  return check(m, r).length ? null : m;
}
