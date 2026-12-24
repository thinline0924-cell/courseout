// パーツは実寸(mm)・実重量(g)で持つ。性能はここから計算で決まる。
// note は「何が起きるか」を書く。数字と食い違うことは書かない。
export const BODIES = [
  { id: 'raigo', name: '雷轟', yomi: 'らいごう', g: 17, top: 48, cd: 0.52, cl: 0.25, note: '低く長いカウル。空気抵抗が小さい。' },
  { id: 'kabuto', name: '兜割', yomi: 'かぶとわり', g: 24, top: 54, cd: 0.66, cl: 0.45, note: '角つき重装。重いぶん跳ねにくい。' },
  { id: 'suzume', name: '雀蜂', yomi: 'すずめばち', g: 14, top: 46, cd: 0.56, cl: 0.2, note: '軽量。加速はいいが着地で暴れやすい。' },
  { id: 'kujira', name: '鯨号', yomi: 'くじらごう', g: 26, top: 58, cd: 0.6, cl: 0.1, note: '丸いワゴン型。背が高く重い。' },
  { id: 'gokusai', name: '極彩', yomi: 'ごくさい', g: 18, top: 52, cd: 0.58, cl: 0.6, note: '大型リヤウイング。わずかに押さえつける。' },
  { id: 'keitora', name: '軽虎', yomi: 'けいとら', g: 22, top: 60, cd: 0.78, cl: 0.05, note: '四角いトラック。空気抵抗は最大。' },
  { id: 'tsurugi', name: '剣山', yomi: 'けんざん', g: 16, top: 50, cd: 0.5, cl: 0.3, note: '尖ったノーズの葉巻型フォーミュラ。' },
  { id: 'hitodama', name: '人魂', yomi: 'ひとだま', g: 12, top: 40, cd: 0.54, cl: 0.12, note: '切り詰めた最軽量カウル。重心も低い。' },
  { id: 'daruma', name: '達磨', yomi: 'だるま', g: 21, top: 62, cd: 0.7, cl: 0.08, note: '丸目の軽自動車型。重心が高い。' },
  { id: 'hayate', name: '疾風迅雷', yomi: 'しっぷうじんらい', g: 19, top: 47, cd: 0.47, cl: 0.4, note: '長距離耐久車型。空力は一番きれい。' },
];
export const CHASSIS = [
  { id: 'A1', name: 'A-1 標準', wb: 80, tr: 62, g: 47, pos: 'rear', eta: 0.8, loss: 0.55, note: '後ろ置きモーターの基本形。後ろ重心。' },
  { id: 'SFT', name: 'SF 高剛性', wb: 80, tr: 64, g: 55, pos: 'rear', eta: 0.83, loss: 0.45, note: '重いがねじれず、駆動のむだが少ない。' },
  { id: 'MID', name: 'MD 両軸', wb: 80, tr: 63, g: 50, pos: 'mid', eta: 0.9, loss: 0.35, note: 'モーター中央。前後の釣り合いがよく駆動も軽い。' },
  { id: 'FRT', name: 'FR 前置き', wb: 80, tr: 63, g: 49, pos: 'front', eta: 0.81, loss: 0.5, note: '前が重く、ジャンプで頭が下がる。' },
  { id: 'LNG', name: 'LW ロング', wb: 88, tr: 63, g: 51, pos: 'rear', eta: 0.81, loss: 0.5, note: '軸間88mm。まっすぐは安定、コーナーは抵抗増。' },
  { id: 'SHT', name: 'KS 軽量', wb: 78, tr: 60, g: 40, pos: 'rear', eta: 0.78, loss: 0.55, note: '40gと軽い。幅も狭く、横転には弱い。' },
];
// rpm / 停動トルク(mN·m) は 2.4V での値
export const MOTORS = [
  { id: 'std', name: '標準130', rpm: 13000, tq: 5.0, g: 17, col: '#c9ccd0', note: '箱に入っているモーター。' },
  { id: 'tq', name: 'トルク型', rpm: 14800, tq: 9.0, g: 17, col: '#e8762c', note: '坂と立ち上がりに強い。' },
  { id: 'rv', name: '回転型', rpm: 17600, tq: 6.4, g: 17, col: '#4aa3df', note: '最高速型。坂では失速する。' },
  { id: 'bl', name: '中庸型', rpm: 16200, tq: 7.8, g: 17, col: '#6cb04a', note: 'トルクと回転の中間。' },
  { id: 'ld', name: '強化・軽', rpm: 18400, tq: 9.6, g: 17, col: '#f2c21a', note: '強化型の入口。' },
  { id: 'hd', name: '強化・万能', rpm: 21000, tq: 11.2, g: 18, col: '#d7261e', note: '速い。ブレーキなしの坂は飛び出す。' },
  { id: 'pd', name: '強化・剛力', rpm: 19800, tq: 14.5, g: 18, col: '#7a3b8f', note: '重い車も大径タイヤも引っぱる。' },
  { id: 'sd', name: '強化・韋駄天', rpm: 25500, tq: 10.4, g: 18, col: '#1749a0', note: '最高回転。扱いはいちばん難しい。' },
];
export const GEARS = [
  { id: 'g35', name: '超速', r: 3.5, a: [8, 28], col: ['#f6c915', '#7cc4e8'], note: '最高速重視。出だしは鈍い。' },
  { id: 'g37', name: '超速ひかえめ', r: 3.7, a: [10, 37], col: ['#e88bb0', '#f3f1ea'], note: '少しだけ加速寄り。' },
  { id: 'g40', name: '高速', r: 4.0, a: [9, 36], col: ['#5bb46a', '#d9d9d2'], note: '中間。迷ったらこれ。' },
  { id: 'g42', name: '中速', r: 4.2, a: [10, 42], col: ['#e8762c', '#b9d8ea'], note: '上りと立ち上がり向き。' },
  { id: 'g50', name: '力走', r: 5.0, a: [8, 40], col: ['#d7261e', '#8b8f96'], note: '重い車、芝、急坂用。' },
];
export const BATTERIES = [
  { id: 'mn', name: 'マンガン', v: 2.86, peak: 0.16, drop: 1.5, ri: 0.42, g: 18, col: ['#b3261e', '#1b1b1b'], note: '軽いが、電流を引くとすぐ電圧が落ちる。' },
  { id: 'al', name: 'アルカリ', v: 2.92, peak: 0.12, drop: 0.7, ri: 0.24, g: 23, col: ['#c78a2b', '#1b1b1b'], note: '無負荷電圧は高い。強化モーターには力不足。' },
  { id: 'nh', name: 'ニッケル水素・容量', v: 2.56, peak: 0.12, drop: 0.35, ri: 0.075, g: 26, col: ['#f3f3ef', '#1749a0'], note: 'へたらない。重い。' },
  { id: 'np', name: 'ニッケル水素・パワー', v: 2.62, peak: 0.2, drop: 0.9, ri: 0.045, g: 25, col: ['#1b1b1b', '#d7261e'], note: '出だしが最強。長丁場では落ちてくる。' },
];
export const TIRES = [
  { id: 't24', name: '小径 24mm', d: 24, w: 10, g: 4.6, note: '加速がいい。重心も低い。' },
  { id: 't26', name: '小径 26mm', d: 26, w: 10, g: 5.0, note: '小回りのきく定番。' },
  { id: 't26w', name: '小径幅広 26mm', d: 26, w: 14, g: 6.6, note: '幅14mm。着地が安定、重い。' },
  { id: 't28', name: '中径 28mm', d: 28, w: 10, g: 5.6, note: '最高速と加速の中間。' },
  { id: 't30', name: '中径 30mm', d: 30, w: 10, g: 6.2, note: '強いモーターなら速い。' },
  { id: 't31w', name: '大径幅広 31mm', d: 31, w: 14, g: 8.6, note: '重く背が高い。直線番長用。' },
  { id: 't35', name: '超大径 35mm', d: 35, w: 9, g: 7.6, note: '最高速は最大。重心がかなり高い。' },
];
export const COMPOUNDS = [
  { id: 'soft', name: 'ソフト', mu: 1.25, crr: 0.034, k: 2600, rebound: 0.5, col: '#e8b43a', note: 'よく食いつく。コーナーで自分が抵抗になる。' },
  { id: 'norm', name: 'ノーマル', mu: 1.0, crr: 0.026, k: 3400, rebound: 0.45, col: '#26262a', note: '黒いふつうのゴム。' },
  { id: 'hard', name: 'ハード', mu: 0.78, crr: 0.02, k: 4600, rebound: 0.4, col: '#2f6fd0', note: 'コーナーで適度に滑る。' },
  { id: 'shard', name: 'スーパーハード', mu: 0.6, crr: 0.016, k: 5600, rebound: 0.42, col: '#c62a4a', note: '抵抗が少ない。出だしは空転する。' },
  { id: 'spg', name: 'スポンジ', mu: 1.45, crr: 0.05, k: 1500, rebound: 0.75, col: '#3a3a3a', note: '着地の衝撃を吸う。転がりは重い。' },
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
];
export const BRAKES = [
  { id: 'none', name: 'なし', mu: 0, g: 0, col: '#ffffff', note: '坂で減速しない。' },
  { id: 'lo', name: '黒スポンジ', mu: 0.28, g: 1.0, col: '#33343a', note: '弱い。かるく触れる程度。' },
  { id: 'mid', name: '赤スポンジ', mu: 0.52, g: 1.0, col: '#c5332b', note: '中くらい。' },
  { id: 'hi', name: '灰スポンジ', mu: 0.85, g: 1.2, col: '#9a9da3', note: '強く効く。のぼり坂で止まることも。' },
];
export const DAMPERS = [
  { id: 'none', name: 'なし', g: 0, note: '軽い。' },
  { id: 's5', name: '小 5g', g: 5, note: '着地の跳ね返りを少し消す。' },
  { id: 'm9', name: '中 9g', g: 9, note: '定番の重さ。' },
  { id: 'l14', name: '大 14g', g: 14, note: 'よく効くが、加速ははっきり鈍る。' },
];
export const DAMPER_POS = [
  { id: 'rear', name: '後ろ' }, { id: 'side', name: '両脇(低い)' }, { id: 'front', name: '前' },
];
export const PAINTS = [
  ['#d7261e', '紅'], ['#1749a0', '群青'], ['#f6c915', '黄'], ['#f7f7f4', '白'], ['#17181c', '黒'],
  ['#1c8a4c', '常磐'], ['#e8762c', '柿'], ['#e66f9c', '桃'], ['#6a3a96', '江戸紫'], ['#49b3d6', '水色'],
  ['#a9adb3', '銀'], ['#b98a2d', '金'],
];
export const PATTERNS = ['無地', '一本線', '二本線', '稲妻', '炎', '市松', '斜め割り'];

export const TABLES = {
  body: BODIES, chassis: CHASSIS, motor: MOTORS, gear: GEARS, bat: BATTERIES, tire: TIRES, comp: COMPOUNDS,
  fr: ROLLERS, rr: ROLLERS, fb: BRAKES, rb: BRAKES, damp: DAMPERS, dpos: DAMPER_POS,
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
  damp: 0, dpos: 0, fth: 2, fw: 105, rw: 105, rh: 0, gap: 3, c1: 0, c2: 3, c3: 4, pat: 1, num: 7,
};

// ---- 組み立て: 部品表 → 剛体の諸元(SI) ----
export function assemble(m) {
  const P = {}; for (const k in TABLES) P[k] = TABLES[k][m[k]] || TABLES[k][0];
  const ch = P.chassis, r = P.tire.d / 2, hw = ch.wb / 2, items = [];
  const add = (g, x, y, z, bx = 0, by = 0, bz = 0) => { if (g) items.push([g, x, y, z, bx, by, bz]); };
  add(ch.g, 0, r + 1, 0, 130, 14, 50);
  const mx = { rear: -hw - 8, mid: 0, front: hw + 8 }[ch.pos];
  add(P.motor.g, mx, r + 2, 0, 25, 15, 20);
  if (ch.pos === 'mid') { add(P.bat.g, 0, r - 1, 21, 50, 14, 14); add(P.bat.g, 0, r - 1, -21, 50, 14, 14); }
  else { add(P.bat.g, 0, r - 1, 9, 50, 14, 14); add(P.bat.g, 0, r - 1, -9, 50, 14, 14); }
  add(P.body.g, -2, r + (P.body.top - r) * 0.45, 0, 120, 20, 60);
  const tz = ch.tr / 2 + P.tire.w / 2;
  for (const sx of [1, -1]) for (const sz of [1, -1]) add(P.tire.g, sx * hw, r, sz * tz, P.tire.d * .8, P.tire.d * .8, 4);
  const fx = hw + 39, rx = -hw - 37, fy = 13, ry = 13;
  const frz = m.fw / 2 - P.fr.d / 2, rrz = m.rw / 2 - P.rr.d / 2;
  add(6, fx - 6, fy + 1, 0, 6, 2, 90); add(5, rx + 5, ry + 1, 0, 6, 2, 90); // ステー
  const rollers = [];
  const rol = (x, y, z, p, th) => { add(p.g + 0.6, x, y, z); rollers.push([x, y, z, p.d / 2, th, p.mu, p.crr, p.k]); };
  for (const s of [1, -1]) {
    rol(fx, fy, s * frz, P.fr, m.fth);
    rol(rx, ry, s * rrz, P.rr, 0);
    if (m.rh) rol(rx, 37, s * rrz, P.rr, 0);
  }
  add(P.fb.g, fx - 14, 4, 0, 6, 4, 50); add(P.rb.g, rx + 10, 4, 0, 6, 4, 50);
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
  const w0 = P.motor.rpm * 2 * Math.PI / 60, Ke = 2.4 / w0, Kt = Ke * 0.93, Is = P.motor.tq * mm / Kt, Rm = 2.4 / Is;
  const wheelJ = 4 * (0.55 * P.tire.g * mm * (r * mm) ** 2);
  const spec = {
    parts: P, cfg: m, mass: M * mm, I: [Ix * 1e-9, Iy * 1e-9, Iz * 1e-9], cg: [cx, cy], wb: ch.wb, r: r * mm, tw: P.tire.w * mm,
    wheels: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => L(a * hw, r, b * tz)),
    rollers: rollers.map(q => ({ p: L(q[0], q[1], q[2]), r: q[3] * mm, th: q[4] * Math.PI / 180, mu: q[5], crr: q[6], k: q[7] })),
    pads: [], hull: [], dampers: dampers.map(d => ({ m: d[0] * mm, p: L(d[1], d[2], d[3]) })),
    mu: P.comp.mu * (P.tire.w > 11 ? 1.05 : 1), crr: P.comp.crr * (P.tire.w > 11 ? 1.12 : 1), kt: P.comp.k * (P.tire.w > 11 ? 1.2 : 1), zt: P.comp.rebound,
    gear: P.gear.r, eta: ch.eta, tl: ch.loss * 1e-3, Ke, Kt, Rm, Ri: P.bat.ri, V0: P.bat.v, Vp: P.bat.peak, Vd: P.bat.drop,
    Jw: wheelJ, J: wheelJ + 1.7e-7 * P.gear.r ** 2, cda: P.body.cd * 0.0042, cla: P.body.cl * 0.0042,
    dim: { fx, rx, fy, ry, r, tz, frz, rrz, hw },
  };
  if (P.fb.mu) for (const s of [1, -1]) spec.pads.push({ p: L(fx - 14, m.gap, s * 24), mu: P.fb.mu });
  if (P.rb.mu) for (const s of [1, -1]) spec.pads.push({ p: L(rx + 10, m.gap, s * 24), mu: P.rb.mu });
  const T = P.body.top;
  for (const s of [1, -1]) spec.hull.push(L(fx + 2, 9, s * 30), L(rx - 2, 9, s * 30), L(0, r - 9, s * 24), L(18, T - 6, s * 14), L(-hw - 14, T, s * 24), L(fx - 4, 20, s * 14));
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
const FIELDS = [['body', 16], ['chassis', 8], ['motor', 16], ['gear', 8], ['bat', 4], ['tire', 8], ['comp', 8], ['fr', 16], ['rr', 16], ['fb', 4], ['rb', 4], ['damp', 4], ['dpos', 4], ['fth', 8], ['fw', 16, 95], ['rw', 16, 95], ['rh', 2], ['gap', 8], ['c1', 16], ['c2', 16], ['c3', 16], ['pat', 8], ['num', 128]];
const A32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function encode(m) {
  let b = 0n;
  for (const [k, n, o = 0] of FIELDS) b = b * BigInt(n) + BigInt(Math.max(0, Math.min(n - 1, (m[k] | 0) - o)));
  let s = ''; for (let i = 0; i < 16; i++) { s = A32[Number(b & 31n)] + s; b >>= 5n; }
  let c = 7; for (const ch of s) c = (c * 33 + A32.indexOf(ch)) % 1021;
  s += A32[c >> 5] + A32[c & 31];
  return s.match(/.{1,6}/g).join('-');
}
export function decode(txt) {
  const s = (txt || '').toUpperCase().normalize('NFKC').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (s.length !== 18 || [...s].some(c => !A32.includes(c))) return null;
  let c = 7; for (const ch of s.slice(0, 16)) c = (c * 33 + A32.indexOf(ch)) % 1021;
  if (A32[c >> 5] + A32[c & 31] !== s.slice(16)) return null;
  let b = 0n; for (const ch of s.slice(0, 16)) b = b * 32n + BigInt(A32.indexOf(ch));
  const m = { ...DEFAULT };
  for (let i = FIELDS.length - 1; i >= 0; i--) { const [k, n, o = 0] = FIELDS[i]; m[k] = Number(b % BigInt(n)) + o; b /= BigInt(n); }
  return sanitize(m);
}
export function sanitize(m) {
  const r = { ...DEFAULT, ...m };
  for (const k in TABLES) if (!(r[k] >= 0 && r[k] < TABLES[k].length && Number.isInteger(r[k]))) r[k] = DEFAULT[k];
  for (const k in DIALS) { const [a, b] = DIALS[k]; r[k] = Math.max(a, Math.min(b, Math.round(+r[k]) || 0)); }
  for (const k of ['c1', 'c2', 'c3']) if (!PAINTS[r[k]]) r[k] = DEFAULT[k];
  if (!PATTERNS[r.pat]) r.pat = 0;
  r.num = Math.max(0, Math.min(99, r.num | 0));
  r.name = String(r.name || '無名').slice(0, 12);
  return r;
}
