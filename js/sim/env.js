// 天気・路面・マシントラブル。何も指定しなければ、いつものレースと1ビットも変わらない
export const ENV = {
  mu: 1,      // タイヤのグリップの倍率
  roll: 0,    // 転がり抵抗の上乗せ
  air: 1,     // 空気の濃さの倍率
  wx: 0, wz: 0, gust: 0, // 風(m/s)と、その強弱の幅
  g: 1,       // 重力の倍率
  volt: 1,    // 電圧の倍率
  drain: 1,   // 電池の減る速さの倍率
  heat: 0,    // モーターの熱のたまりやすさ
  soft: 0,    // 0より大きいと壊れやすい。大きいほどもろい
  rough: 0,   // 路面のでこぼこ(m)
};
// 重り(g と高さmm)を載せる、部品が欠けている、などを車の諸元へ反映する。元の諸元は変えない
export function wreck(s, { load, lose = [], eta = 1 } = {}) {
  s = { ...s, eta: s.eta * eta }; const cut = (k, f) => { s[k] = s[k].filter(f); };
  for (const q of lose) {
    if (q === 'fr') { const x = Math.max(...s.rollers.map(r => r.p[0])), z = Math.max(...s.rollers.filter(r => r.p[0] > x - .012).map(r => r.p[2])); cut('rollers', r => !(r.p[0] > x - .012 && r.p[2] > z - .004)); }
    if (q === 'rr') { const x = Math.min(...s.rollers.map(r => r.p[0])), z = Math.max(...s.rollers.filter(r => r.p[0] < x + .012).map(r => r.p[2])); cut('rollers', r => !(r.p[0] < x + .012 && r.p[2] > z - .004)); }
    if (q === 'pads') s.pads = []; if (q === 'damp') { s.mass -= s.dampers.reduce((a, d) => a + d.m, 0); s.dampers = []; }
  }
  if (load) { const m = load[0] / 1000, y = load[1] / 1000 - s.cg[1] / 1000, M = s.mass + m, d = m * y / M, I = m * s.mass / M * y * y, up = p => [p[0], p[1] - d, p[2]], mv = L => L.map(q => ({ ...q, p: up(q.p) })); s = { ...s, mass: M, cg: [s.cg[0], s.cg[1] + d * 1000, s.cg[2]], I: [s.I[0] + I, s.I[1], s.I[2] + I], wheels: s.wheels.map(up), hull: s.hull.map(up), rollers: mv(s.rollers), pads: mv(s.pads), dampers: mv(s.dampers) }; }
  return s;
}
