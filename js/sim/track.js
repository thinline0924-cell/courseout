// コース形状。区間(ピース)の並びから、レーンごとの細かい標本点列を作る。
// 座標は メートル・Y が上。車の進行方向 T、左 L、上 U で L = U×T。
import { sin, cos, hyp } from './num.js';
export const CELL = 0.54;         // 1マス = 実物のストレート1枚(540mm)。コーナーの中心半径も同じ540mm
export const LANE_W = 0.115;      // レーン内幅(実物と同じ115mm)
export const WALL_H = 0.05;       // 壁の高さ 50mm
export const WALL_T = 0.003;      // 外径 717mm = 540 + 118×1.5 になる厚み
export const PITCH = LANE_W + WALL_T;
export const LEVEL = 0.2;         // 立体交差1段ぶんの高さ
const DS = 0.01;
const BANK = 13 * Math.PI / 180;
const LOOP_R = 0.42;
// レーン数で変わる寸法。3レーンは実寸。5レーンは幅が広いぶん、マス目(とコーナーの半径)も大きくする
const mk = (lanes, cell) => ({ lanes, cell, half: PITCH * lanes / 2, loopIn: cell * 1.5, slope: cell / (2 * Math.PI * LOOP_R + 0.5), slot: Array.from({ length: lanes }, (_, i) => ((lanes - 1) / 2 - i) * PITCH), w2: (PITCH * lanes + 0.01) * (PITCH * lanes + 0.01) });
const G3 = mk(3, CELL), G5 = mk(5, 0.75);
export const geo = lanes => lanes === 5 ? G5 : G3;

export const PIECES = {
  S: { name: 'スタート', cells: 1 },
  s: { name: 'ストレート', cells: 1 },
  L: { name: '左コーナー', cells: 1, turn: 1 },
  R: { name: '右コーナー', cells: 1, turn: -1 },
  l: { name: '左バンク', cells: 1, turn: 1, bank: 1 },
  r: { name: '右バンク', cells: 1, turn: -1, bank: 1 },
  C: { name: 'レーンチェンジ', cells: 3 },
  U: { name: 'のぼり坂', cells: 2, rise: 1 },
  D: { name: 'くだり坂', cells: 2, rise: -1 },
  J: { name: 'テーブルトップ', cells: 3 },
  K: { name: 'ジャンプ台', cells: 3 },
  H: { name: 'ふたこぶ', cells: 2 },
  W: { name: 'ウェーブ', cells: 1 },
  G: { name: '芝', cells: 1 },
  o: { name: 'ループ(左へ)', cells: 3, shift: 1 },
  O: { name: 'ループ(右へ)', cells: 3, shift: -1 },
};

const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
// 傾きが台形に変わる坂。e は曲がり始めの長さ
function ramp(x, len, h, e) {
  if (x <= 0) return 0; if (x >= len) return h;
  const g = h / (len - e);
  if (x < e) return g * x * x / (2 * e);
  if (x > len - e) { const q = len - x; return h - g * q * q / (2 * e); }
  return g * (x - e / 2);
}

export const pieceLength = (k, G = G3) => {
  const p = PIECES[k];
  if (p.turn) return Math.PI / 2 * G.cell;
  if (p.shift) return 2 * G.loopIn + 2 * Math.PI * LOOP_R;
  return p.cells * G.cell;
};

// マス目上での終点(方眼・向き・段)
export function advance(st, k) {
  const p = PIECES[k], d = DIRS[st.d], left = DIRS[(st.d + 3) % 4];
  const fwd = p.turn ? 1 : p.cells, lat = p.turn || p.shift || 0;
  return {
    x: st.x + d[0] * fwd + left[0] * lat, z: st.z + d[1] * fwd + left[1] * lat,
    d: p.turn ? (st.d + (p.turn > 0 ? 3 : 1)) % 4 : st.d,
    y: st.y + (p.rise || 0),
  };
}
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ピース内の位置 t(m) における局所形状: x前 / y上 / l左 / a向き(左+) / bank
function local(k, t, len, prevBank, nextBank, o, G) {
  const p = PIECES[k], R0 = G.cell, HALF = G.half, LOOP_IN = G.loopIn;
  o.x = t; o.y = 0; o.l = 0; o.a = 0; o.bank = 0; o.loop = -1; o.wob = 0;
  if (p.turn) {
    const a = t / R0;
    o.x = R0 * sin(a); o.l = p.turn * R0 * (1 - cos(a)); o.a = p.turn * a;
    if (p.bank) {
      const w = Math.min(prevBank ? 1 : smooth(t / 0.47), nextBank ? 1 : smooth((len - t) / 0.47));
      o.bank = -p.turn * w * BANK; // 内側が低い
      o.y = HALF * sin(w * BANK);
    }
  } else if (p.shift) {
    const lp = 2 * Math.PI * LOOP_R, s = G.slope;
    let l;
    const q = LOOP_IN - 0.5;
    if (t < q) l = 0;
    else if (t < LOOP_IN) l = s * (t - q) * (t - q) / (2 * 0.5);
    else if (t < LOOP_IN + lp) l = s * (0.25 + (t - LOOP_IN));
    else { const r = Math.max(0, len - q - t); l = G.cell - s * r * r / (2 * 0.5); }
    o.l = p.shift * l;
    if (t > LOOP_IN && t < LOOP_IN + lp) {
      const th = (t - LOOP_IN) / LOOP_R;
      o.loop = th; o.x = LOOP_IN + LOOP_R * sin(th); o.y = LOOP_R * (1 - cos(th));
    } else if (t >= LOOP_IN + lp) o.x = t - lp;
  } else if (k === 'U') o.y = ramp(t, len, LEVEL, 0.18);
  else if (k === 'D') o.y = -ramp(t, len, LEVEL, 0.18);
  else if (k === 'J') o.y = ramp(t, 0.63, 0.08, 0.15) - ramp(t - 0.99, 0.63, 0.08, 0.15);
  else if (k === 'K') o.y = ramp(t, 0.81, 0.08, 0.05) - ramp(t - 0.81, 0.12, 0.08, 0.03);
  else if (k === 'H') { const h = sin(Math.PI * t / (len / 2)); o.y = 0.02 * h * h; }
  else if (k === 'W') o.l = 0.013 * sin(2 * Math.PI * t / len) * smooth(t / 0.1) * smooth((len - t) / 0.1);
  return o;
}

// レーンチェンジ中の、スロット s の車線の横位置と高さ。
// 3レーン: 端の1本が橋で反対側へ渡り、ほかは一つずつずれる。
// 5レーン: 2本が並んで橋を渡り、3本が下をくぐる(0→2→4→3→1→0)。どの車線も横へ動くのは2本ぶんまでで、5周で全員が全レーンを走る
const NEXT = { 3: [1, 2, 0], 5: [2, 0, 4, 1, 3] };
function lcLane(s, u, G) {
  const to = NEXT[G.lanes][s], a = G.slot[s], b = G.slot[to], up = G.lanes === 3 ? s === 2 : to === s + 2;
  if (up) return [a + (b - a) * smooth((u - 0.24) / 0.52), 0.078 * (smooth(u / 0.33) - smooth((u - 0.67) / 0.33))];
  return [a + (b - a) * smooth((u - 0.3) / 0.4), 0];
}

export function buildTrack(code, lanes = 3) {
  const G = geo(lanes), CELL = G.cell;
  const seq = [...code].filter(c => PIECES[c]);
  let st = { x: 0, z: 0, d: 0, y: 0 };
  const cen = []; // 中心線の標本
  const pieces = [];
  let slots = G.slot.map((_, i) => i), lcs = 0;
  const o = {};
  const laneRaw = slots.map(() => []);
  seq.forEach((k, idx) => {
    const len = pieceLength(k, G), n = Math.max(2, Math.round(len / DS));
    const pb = PIECES[seq[(idx + seq.length - 1) % seq.length]], nb = PIECES[seq[(idx + 1) % seq.length]], me = PIECES[k];
    const prevB = me.bank && pb.bank && pb.turn === me.turn, nextB = me.bank && nb.bank && nb.turn === me.turn;
    const d = DIRS[st.d], left = DIRS[(st.d + 3) % 4];
    pieces.push({ k, i0: cen.length, n, len, st });
    for (let j = 0; j < n; j++) {
      const t = len * j / n; local(k, t, len, prevB, nextB, o, G);
      const px = st.x * CELL + d[0] * o.x + left[0] * o.l, pz = st.z * CELL + d[1] * o.x + left[1] * o.l;
      const py = st.y * LEVEL + o.y;
      // 水平な向き
      const ca = cos(o.a), sa = sin(o.a);
      const tx = d[0] * ca + left[0] * sa, tz = d[1] * ca + left[1] * sa;
      const lx = tz, lz = -tx; // L = U×T (U=上)
      let ux = 0, uy = 1, uz = 0;
      if (o.loop >= 0) { const s = sin(o.loop), c = cos(o.loop); ux = -s * tx; uy = c; uz = -s * tz; }
      else if (o.bank) { const s = sin(o.bank), c = cos(o.bank); ux = -s * lx; uz = -s * lz; uy = c; }
      // bank>0: 左が高い → L は上向き成分を持つ
      const Lx = o.bank ? lx * cos(o.bank) : lx, Lz = o.bank ? lz * cos(o.bank) : lz, Ly = o.bank ? sin(o.bank) : 0;
      cen.push({ x: px, y: py, z: pz, ux, uy, uz, loop: o.loop >= 0, p: idx });
      for (let q = 0; q < lanes; q++) {
        let off = G.slot[slots[q]], up = 0;
        if (k === 'C') [off, up] = lcLane(slots[q], j / n, G);
        laneRaw[q].push(px + Lx * off, py + Ly * off + up, pz + Lz * off);
      }
    }
    if (k === 'C') { slots = slots.map(s => NEXT[lanes][s]); lcs++; }
    st = advance(st, k);
  });
  const n = cen.length, end = st;
  const closed = n > 0 && end.x === 0 && end.z === 0 && end.d === 0 && end.y === 0 && seq.length > 3;
  const N = n * lanes;
  const f = () => new Float64Array(N);
  const t = {
    code: seq.join(''), n, N, lanes, cell: CELL, half: G.half, seq, pieces, end, closed, lcs, slots,
    P: new Float64Array(N * 3), T: new Float64Array(N * 3), L: new Float64Array(N * 3), U: new Float64Array(N * 3),
    g: f(), s: f(), next: new Int32Array(N), prev: new Int32Array(N),
    pid: new Int16Array(N), surf: new Uint8Array(N), laneLen: G.slot.map(() => 0), cen,
  };
  for (let q = 0; q < lanes; q++) for (let i = 0; i < n; i++) {
    const a = q * n + i;
    t.P.set(laneRaw[q].slice(i * 3, i * 3 + 3), a * 3);
    const u = cen[i]; t.U[a * 3] = u.ux; t.U[a * 3 + 1] = u.uy; t.U[a * 3 + 2] = u.uz;
    t.pid[a] = u.p; t.surf[a] = seq[u.p] === 'G' ? 1 : 0;
    const nx = i + 1 < n ? a + 1 : (closed ? slots[q] * n : a);
    t.next[a] = nx;
    if (nx !== a) t.prev[nx] = a;
  }
  if (!closed) for (let q = 0; q < lanes; q++) t.prev[q * n] = q * n;
  for (let a = 0; a < N; a++) {
    const b = t.next[a], c = t.prev[a];
    let dx = t.P[b * 3] - t.P[c * 3], dy = t.P[b * 3 + 1] - t.P[c * 3 + 1], dz = t.P[b * 3 + 2] - t.P[c * 3 + 2];
    const ux = t.U[a * 3], uy = t.U[a * 3 + 1], uz = t.U[a * 3 + 2];
    const up = dx * ux + dy * uy + dz * uz;
    let tx = dx - up * ux, ty = dy - up * uy, tz = dz - up * uz;
    const l = hyp(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    t.T[a * 3] = tx; t.T[a * 3 + 1] = ty; t.T[a * 3 + 2] = tz;
    t.g[a] = cen[a % n].loop ? 0 : up / l;
    t.L[a * 3] = uy * tz - uz * ty; t.L[a * 3 + 1] = uz * tx - ux * tz; t.L[a * 3 + 2] = ux * ty - uy * tx;
  }
  for (let q = 0; q < lanes; q++) {
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const a = q * n + i, b = t.next[a]; t.s[a] = acc;
      acc += hyp(t.P[b * 3] - t.P[a * 3], t.P[b * 3 + 1] - t.P[a * 3 + 1], t.P[b * 3 + 2] - t.P[a * 3 + 2]);
    }
    t.laneLen[q] = acc;
  }
  t.length = t.laneLen.reduce((a, b) => a + b, 0) / lanes;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const c of cen) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); z0 = Math.min(z0, c.z); z1 = Math.max(z1, c.z); }
  t.box = n ? { x0, x1, z0, z1 } : { x0: 0, x1: 0, z0: 0, z1: 0 };
  return t;
}

// ピースを 0.12m 間隔の点に。重なり判定用
export function footprint(st, k, G = G3) {
  const CELL = G.cell, len = pieceLength(k, G), out = [], o = {}, d = DIRS[st.d], left = DIRS[(st.d + 3) % 4], n = Math.ceil(len / 0.12);
  for (let j = 0; j <= n; j++) {
    local(k, len * j / n, len, false, false, o, G);
    const y = st.y * LEVEL + o.y;
    out.push([st.x * CELL + d[0] * o.x + left[0] * o.l, y, st.z * CELL + d[1] * o.x + left[1] * o.l]);
  }
  return out;
}
export function hits(fpA, fpB, W2 = G3.w2) {
  for (const a of fpA) for (const b of fpB) {
    const dx = a[0] - b[0], dz = a[2] - b[2];
    if (dx * dx + dz * dz < W2 && Math.abs(a[1] - b[1]) < 0.16) return true;
  }
  return false;
}
// 並び全体の検査。{ok, clash:[i,j], low, end}
export function inspect(code, lanes = 3) {
  const G = geo(lanes);
  const seq = [...code]; let st = { x: 0, z: 0, d: 0, y: 0 };
  const fps = [], r = { clash: null, low: -1, closed: false };
  seq.forEach((k, i) => { fps.push(footprint(st, k, G)); st = advance(st, k); if (st.y < 0 && r.low < 0) r.low = i; });
  r.end = st; r.closed = seq.length > 3 && !st.x && !st.z && !st.d && !st.y;
  for (let i = 0; i < fps.length && !r.clash; i++) for (let j = i + 2; j < fps.length; j++) {
    if (r.closed && i === 0 && j === fps.length - 1) continue;
    if (hits(fps[i], fps[j], G.w2)) { r.clash = [i, j]; break; }
  }
  r.ok = r.closed && !r.clash && r.low < 0;
  return r;
}

// 今の終点からスタートまで、直線とコーナーと坂で最短につなぐ
export function autoClose(code, limit = 60000) {
  const seq = [...code]; let st = { x: 0, z: 0, d: 0, y: 0 };
  const fixed = [];
  seq.forEach(k => { fixed.push(footprint(st, k)); st = advance(st, k); });
  const key = s => (s.x + 200) * 64000 + (s.z + 200) * 80 + s.d * 10 + s.y;
  const heur = s => (Math.abs(s.x) + Math.abs(s.z)) + s.y * 2;
  const open = [{ s: st, c: 0, f: heur(st), p: null, k: '' }], best = new Map([[key(st), 0]]);
  let it = 0;
  while (open.length && it++ < limit) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    const s = cur.s;
    if (!s.x && !s.z && !s.d && !s.y && cur.p) {
      let r = ''; for (let q = cur; q.p; q = q.p) r = q.k + r;
      if (inspect(code + r).ok) return r;
      continue;
    }
    if (it > 6000 && open.length > 9000) break;
    for (const k of s.y > 0 ? 'sLRD' : 'sLR') {
      const ns = advance(s, k); if (Math.abs(ns.x) > 24 || Math.abs(ns.z) > 24) continue;
      const c = cur.c + PIECES[k].cells + (PIECES[k].turn ? 0.6 : 0), kk = key(ns);
      if (best.has(kk) && best.get(kk) <= c) continue;
      const fp = footprint(s, k), home = !ns.x && !ns.z && !ns.d && !ns.y;
      let bad = false;
      for (let i = 0; i < fixed.length && !bad; i++) {
        if (i === fixed.length - 1 && cur.p === null) continue;
        if (i === 0 && home) continue;
        if (hits(fp, fixed[i])) bad = !(i === fixed.length - 1 && cur.p && cur.p.p === null && false);
      }
      if (bad) continue;
      best.set(kk, c); open.push({ s: ns, c, f: c + heur(ns), p: cur, k });
    }
  }
  return null;
}

// おまかせ生成: 入れたいピースを散らして道をのばし、最後に自動でつなぐ
export function randomCourse(rnd, specials, filler = 6) {
  for (let att = 0; att < 60; att++) {
    const bag = [...specials]; for (let i = 0; i < filler; i++) bag.push('sLRLRs'[(rnd() * 6) | 0]);
    for (let i = bag.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0;[bag[i], bag[j]] = [bag[j], bag[i]]; }
    let code = 'Ss', st = [...code].reduce((s, k) => advance(s, k), { x: 0, z: 0, d: 0, y: 0 });
    const fps = [footprint({ x: 0, z: 0, d: 0, y: 0 }, 'S'), footprint({ x: 1, z: 0, d: 0, y: 0 }, 's')];
    const place = k => {
      const fp = footprint(st, k); for (let i = 0; i < fps.length - 1; i++) if (hits(fp, fps[i])) return false;
      const ns = advance(st, k); if (ns.y < 0 || ns.y > 1) return false;
      fps.push(fp); code += k; st = ns; return true;
    };
    let ok = true;
    for (const k of bag) {
      if (place(k)) continue;
      const alt = rnd() < 0.5 ? 'LRs' : 'RLs'; let done = false;
      for (const a of alt) { if (place(a)) { done = place(k); if (done || !'sLR'.includes(k)) break; done = true; break; } }
      if (!done) { ok = false; break; }
    }
    if (!ok) continue;
    const tail = autoClose(code, 2500); if (tail === null) continue;
    if (inspect(code + tail).ok) return code + tail;
  }
  return null;
}
