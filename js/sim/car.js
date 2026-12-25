// 1台ぶんの力学。6自由度の剛体 + 直結四駆の駆動系(4輪が同じ回転数) + モーター・電池 + ローラー・タイヤ・
// ブレーキ・マスダンパーの接触。0.5ms 刻みの半陰的オイラー法。
import { LANE_W, WALL_H, WALL_T } from './track.js';
import { sin, cos, atan2, exp, hyp } from './num.js';
import { ENV } from './env.js';

export const DT = 0.0005;
const G = 9.81, HW = LANE_W / 2, VS = 0.12;
const RHO = 1.2;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Car {
  constructor(spec, track, lane, seed = 1, env) {
    this.e = env ? { ...ENV, ...env } : ENV; this.hot = 0; this.wear = 0; this.bumpT = 0; this.spec = spec; this.tr = track; this.lane = lane;
    const s = spec, rnd = rng(seed * 7919 + lane * 104729 + 13);
    // 接触点を1本の表に: 種類 0車輪 1ローラー 2ブレーキ 3車体
    this.pts = [
      ...s.wheels.map(p => ({ t: 0, p })), ...s.rollers.map(q => ({ t: 1, ...q })),
      ...s.pads.map(q => ({ t: 2, ...q })), ...s.hull.map(p => ({ t: 3, p })),
    ];
    this.cur = new Int32Array(this.pts.length);
    this.x = [0, 0, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.R = new Float64Array(9);
    this.F = [0, 0, 0]; this.Tq = [0, 0, 0];
    this.om = 0; this.used = 0; this.amp = 0; this.volt = s.V0 + s.Vp;
    this.mb = s.mass - s.dampers.reduce((a, d) => a + d.m, 0);
    this.damp = s.dampers.map(d => ({ ...d, z: 0, v: 0 }));
    this.power = false; this.held = true; this.time = 0;
    this.out = false; this.outAt = -1; this.dead = false; this.finished = 0; this.still = 0;
    this.lap = 0; this.dist = 0; this.maxV = 0; this.airT = 0; this.air = false; this.grip = 1;
    this.hit = 0; this.scrape = 0; this.rub = 0; this.load = 0; this.lapTimes = []; this.lapT0 = 0;
    this.events = []; this.log = []; this.logT = 0; this.vNoise = 1 + (rnd() - 0.5) * 0.02;
    // スタート位置に置く。人が置くので毎回ほんの少しずれる
    const n = track.n, i0 = Math.min(34, n - 1), a = lane * n + i0;
    this.sp = i0; this.startA = a;
    const yaw = (rnd() - 0.5) * 0.02, lat = (rnd() - 0.5) * 0.006;
    const T = track.T, P = track.P, L = track.L;
    const th = atan2(-T[a * 3 + 2], T[a * 3]) + yaw;
    this.q = [0, sin(th / 2), 0, cos(th / 2)];
    const h = s.cg[1] * 1e-3 - 0.0001;
    for (let k = 0; k < 3; k++) this.x[k] = P[a * 3 + k] + L[a * 3 + k] * lat + (k === 1 ? h : 0);
    this.cur.fill(a); this.ci = a; this.s0 = track.s[a]; this.ls = this.s0;
    this.laneNow = lane; this.rot();
  }
  rot() {
    const [x, y, z, w] = this.q, R = this.R;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
    R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
    R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
  }
  // 点 p が含まれる標本区間へカーソルを進める
  walk(a, px, py, pz) {
    const { P, T, next, prev } = this.tr;
    for (let k = 0; k < 40; k++) {
      const i = a * 3, d = (px - P[i]) * T[i] + (py - P[i + 1]) * T[i + 1] + (pz - P[i + 2]) * T[i + 2];
      if (d < 0) { const b = prev[a]; if (b === a) return a; a = b; const j = a * 3; if ((px - P[j]) * T[j] + (py - P[j + 1]) * T[j + 1] + (pz - P[j + 2]) * T[j + 2] >= 0) return a; continue; }
      const b = next[a]; if (b === a) return a; const j = b * 3;
      if ((px - P[j]) * T[j] + (py - P[j + 1]) * T[j + 1] + (pz - P[j + 2]) * T[j + 2] >= 0) a = b; else return a;
    }
    return a;
  }
  // 区間 a での局所座標 → this.lat, this.h と基底 N(床の法線), Lx.. を設定
  frame(a, px, py, pz) {
    const { P, T, L, U, g, next } = this.tr, b = next[a], i = a * 3, j = b * 3;
    const d0 = (px - P[i]) * T[i] + (py - P[i + 1]) * T[i + 1] + (pz - P[i + 2]) * T[i + 2];
    const d1 = b === a ? -1 : (px - P[j]) * T[j] + (py - P[j + 1]) * T[j + 1] + (pz - P[j + 2]) * T[j + 2];
    let f = d0 / (d0 - d1 || 1); f = f < 0 ? 0 : f > 1 ? 1 : f; const e = 1 - f;
    const cx = P[i] * e + P[j] * f, cy = P[i + 1] * e + P[j + 1] * f, cz = P[i + 2] * e + P[j + 2] * f;
    this.lx = L[i] * e + L[j] * f; this.ly = L[i + 1] * e + L[j + 1] * f; this.lz = L[i + 2] * e + L[j + 2] * f;
    const ux = U[i] * e + U[j] * f, uy = U[i + 1] * e + U[j + 1] * f, uz = U[i + 2] * e + U[j + 2] * f;
    const tx = T[i] * e + T[j] * f, ty = T[i + 1] * e + T[j + 1] * f, tz = T[i + 2] * e + T[j + 2] * f;
    const gg = g[a] * e + g[b] * f, il = 1 / Math.sqrt(1 + gg * gg);
    this.lat = (px - cx) * this.lx + (py - cy) * this.ly + (pz - cz) * this.lz;
    this.h = (px - cx) * ux + (py - cy) * uy + (pz - cz) * uz;
    this.nx = (ux - gg * tx) * il; this.ny = (uy - gg * ty) * il; this.nz = (uz - gg * tz) * il; this.il = il;
  }
  push(fx, fy, fz, rx, ry, rz) {
    const F = this.F, T = this.Tq;
    F[0] += fx; F[1] += fy; F[2] += fz;
    T[0] += ry * fz - rz * fy; T[1] += rz * fx - rx * fz; T[2] += rx * fy - ry * fx;
  }
  // 法線 n, めり込み pen の接触 + 等方クーロン摩擦。返り値は法線力
  contact(nx, ny, nz, pen, rx, ry, rz, k, c, mu) {
    const v = this.v, w = this.w;
    const vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx;
    const vn = vx * nx + vy * ny + vz * nz;
    let N = k * pen - c * vn; if (N <= 0) return 0;
    const sx = vx - vn * nx, sy = vy - vn * ny, sz = vz - vn * nz, f = mu * N / Math.sqrt(sx * sx + sy * sy + sz * sz + VS * VS);
    this.push(N * nx - f * sx, N * ny - f * sy, N * nz - f * sz, rx, ry, rz);
    return N;
  }
  step() {
    const S = this.spec, tr = this.tr, x = this.x, v = this.v, w = this.w, R = this.R, F = this.F, T = this.Tq;
    F[0] = F[1] = F[2] = T[0] = T[1] = T[2] = 0;
    const fwx = R[0], fwy = R[3], fwz = R[6], upx = R[1], upy = R[4], upz = R[7], rtx = R[2], rty = R[5], rtz = R[8];
    let ground = 0, sumC = 0, sumT = 0, load = 0, hit = 0, scr = 0, slip = 0, rub = 0;
    const om = this.om, r = S.r, onTrack = !this.out, E = this.e;
    for (let n = 0; n < this.pts.length; n++) {
      const pt = this.pts[n], p = pt.p;
      const rx = R[0] * p[0] + R[1] * p[1] + R[2] * p[2], ry = R[3] * p[0] + R[4] * p[1] + R[5] * p[2], rz = R[6] * p[0] + R[7] * p[1] + R[8] * p[2];
      const px = x[0] + rx, py = x[1] + ry, pz = x[2] + rz;
      const rad = pt.t === 0 ? r : 0;
      let a = this.cur[n], floor = false, inLane = false, sf = 0;
      if (onTrack) {
        a = this.cur[n] = this.walk(a, px, py, pz); this.frame(a, px, py, pz);
        floor = inLane = true; sf = tr.surf[a];
      } else {
        // コース外: 全レーンのうち、点の真下にある床で一番高いもの。なければ地面
        const i = this.cur[n] % tr.n; let bh = 1e9, ba = -1;
        for (let q = 0; q < tr.lanes; q++) {
          const c = this.walk(q * tr.n + i, px, py, pz); this.frame(c, px, py, pz);
          if (Math.abs(this.lat) < HW + 0.003 && this.h > -0.025 && this.h < 0.4 && this.h < bh) { bh = this.h; ba = c; }
          if (q === this.laneNow) a = c;
        }
        this.cur[n] = ba >= 0 ? ba : a;
        if (ba >= 0) { this.frame(ba, px, py, pz); floor = true; sf = tr.surf[ba]; }
        else { this.nx = 0; this.ny = 1; this.nz = 0; this.h = py + 0.002; this.lat = 0; this.il = 1; floor = true; }
      }
      const al = Math.abs(this.lat), sd = this.lat > 0 ? 1 : -1;
      if (pt.t === 0) {
        // ---- 車輪 ----
        let hh = this.h, top = false;
        if (inLane && al > HW && al < HW + 0.05) { // 壁の上
          if (al < HW + WALL_T + 0.004 && hh - r < WALL_H && hh - r > WALL_H - 0.014) { hh -= WALL_H; top = true; }
          else if (al > HW + WALL_T + 0.004) hh = 1;
        }
        if (E.rough) { const j = (a % tr.n) * 7 + (this.pts[n].p[2] > 0 ? 3 : 0); hh -= E.rough * (sin(j * 1.7) + sin(j * .43 + 2)) * .5; }
        const pen = r - hh * this.il;
        if (pen > 0 && pen < r * 1.6) {
          const nx = this.nx, ny = this.ny, nz = this.nz, cx = rx - nx * r, cy = ry - ny * r, cz = rz - nz * r;
          const vx = v[0] + w[1] * cz - w[2] * cy, vy = v[1] + w[2] * cx - w[0] * cz, vz = v[2] + w[0] * cy - w[1] * cx;
          const vn = vx * nx + vy * ny + vz * nz, k = S.kt;
          const N = Math.min(60, k * pen - S.zt * 2 * Math.sqrt(k * S.mass * 0.25) * vn);
          if (N > 0) {
            ground++; load += N; if (vn < -0.35) hit = Math.max(hit, -vn);
            // 進む向き = 車軸 × 法線
            let dx = ny * rtz - nz * rty, dy = nz * rtx - nx * rtz, dz = nx * rty - ny * rtx; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
            const ax = dy * nz - dz * ny, ay = dz * nx - dx * nz, az = dx * ny - dy * nx;
            const vf = vx * dx + vy * dy + vz * dz, vs = vx * ax + vy * ay + vz * az, sl = om * r - vf;
            const mu = sf ? 0.62 : top ? 0.3 : S.mu * E.mu, m = Math.sqrt(sl * sl + vs * vs + VS * VS), g = mu * N / m;
            slip = Math.max(slip, hyp(sl, vs));
            const ff = g * sl, fs = -g * vs;
            this.push(N * nx + ff * dx + fs * ax, N * ny + ff * dy + fs * ay, N * nz + ff * dz + fs * az, cx, cy, cz);
            const roll = S.crr + E.roll + (sf ? 0.055 * (0.013 / r) * Math.sqrt(0.013 / r) : 0);
            sumC += g * r * r; sumT += g * r * vf - roll * N * r * om / (Math.abs(om) + 4);
          }
        }
        // 車輪の側面が壁に当たる
        const half = S.tw / 2;
        if (inLane && al + half > HW && al < HW && this.h < WALL_H && this.h > 0) {
          const q = -sd; scr += this.contact(q * this.lx, q * this.ly, q * this.lz, al + half - HW, rx, ry, rz, 5000, 6, 0.3);
        }
      } else if (pt.t === 1) {
        // ---- ローラー ----
        const pen = al + pt.r - HW - pt.g; let Nr = 0;
        if (inLane && pen > 0 && al < HW + 0.002 && this.h < WALL_H + 0.001 && this.h > -0.01) {
          const lx = this.lx * sd, ly = this.ly * sd, lz = this.lz * sd;
          const cx = rx + lx * pt.r, cy = ry + ly * pt.r, cz = rz + lz * pt.r;
          const vx = v[0] + w[1] * cz - w[2] * cy, vy = v[1] + w[2] * cx - w[0] * cz, vz = v[2] + w[0] * cy - w[1] * cx;
          const vn = vx * lx + vy * ly + vz * lz, k = pt.k * 0.6;
          const N = Math.min(70, k * pen + 5.5 * vn);
          if (N > 0) { Nr = N;
            if (vn > 0.25) hit = Math.max(hit, vn * 0.8);
            const c = cos(pt.th), s = sin(pt.th);
            // 回転軸(前へ傾けると s>0)と、壁面内で転がる向き
            const ax = upx * c + fwx * s, ay = upy * c + fwy * s, az = upz * c + fwz * s;
            const dx = fwx * c - upx * s, dy = fwy * c - upy * s, dz = fwz * c - upz * s;
            const sl = vx * ax + vy * ay + vz * az, vr = vx * dx + vy * dy + vz * dz;
            const f = pt.mu * N * sl / Math.sqrt(sl * sl + VS * VS), rr = pt.crr * N * vr / (Math.abs(vr) + 0.1);
            this.push(-N * lx - f * ax - rr * dx, -N * ly - f * ay - rr * dy, -N * lz - f * az - rr * dz, cx, cy, cz);
            rub += N;
          }
        } else if (inLane && al > HW - 0.004 && al + pt.r > HW && this.h >= WALL_H - 0.012 && this.h < WALL_H + 0.004) {
          this.contact(this.nx, this.ny, this.nz, WALL_H + 0.004 - this.h, rx, ry, rz, 2500 * pt.top, 3, 0.25); // 壁の上に乗り上げた
        } else if (this.h < 0.004) this.contact(this.nx, this.ny, this.nz, 0.004 - this.h, rx, ry, rz, 3000, 4, 0.25);
        if (pt.ym) { const g = pt.g + DT * (Nr - pt.yk * pt.g) / pt.yc; pt.g = g < 0 ? 0 : g > pt.ym ? pt.ym : g; } // 可動式の腕の逃げ
      } else if (pt.t === 2) {
        if (this.h < 0 && this.h > -0.03 && (!inLane || al < HW)) scr += this.contact(this.nx, this.ny, this.nz, -this.h, rx, ry, rz, 2200, 2.4, sf ? pt.mu * 0.7 : pt.mu) * 0.4;
      } else {
        if (this.h < 0 && this.h > -0.05 && (!inLane || al < HW)) { const N = this.contact(this.nx, this.ny, this.nz, -this.h, rx, ry, rz, 3500, 3.5, 0.3); scr += N; if (N > 8) hit = Math.max(hit, N * 0.05); }
        else if (inLane && al > HW && al < HW + 0.012 && this.h < WALL_H) { const q = -sd; scr += this.contact(q * this.lx, q * this.ly, q * this.lz, al - HW, rx, ry, rz, 4000, 4, 0.3); }
      }
    }
    // ---- 空気 ----
    const sp2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2], sp = Math.sqrt(sp2);
    if (E.wx || E.wz) { // 風は、強くなったり弱くなったりする
      const k = 1 + E.gust * sin(this.time * 2.3) * sin(this.time * .9 + 1), a = v[0] - E.wx * k, b = v[2] - E.wz * k, kd = 0.5 * RHO * E.air * S.cda * Math.sqrt(a * a + v[1] * v[1] + b * b); F[0] -= kd * a; F[1] -= kd * v[1]; F[2] -= kd * b;
    } else { const kd = 0.5 * RHO * E.air * S.cda * sp; F[0] -= kd * v[0]; F[1] -= kd * v[1]; F[2] -= kd * v[2]; }
    const dn = 0.5 * RHO * E.air * S.cla * sp2 * Math.max(0, upy); F[0] -= upx * dn; F[1] -= upy * dn; F[2] -= upz * dn;
    // ---- マスダンパー: 支柱の上を滑る重り ----
    const gv = G * E.g, gu = -gv * upy;
    for (const d of this.damp) {
      const p = d.p, rx = R[0] * p[0] + R[1] * p[1] + R[2] * p[2], ry = R[3] * p[0] + R[4] * p[1] + R[5] * p[2], rz = R[6] * p[0] + R[7] * p[1] + R[8] * p[2];
      const vb = (v[0] + w[1] * rz - w[2] * ry) * upx + (v[1] + w[2] * rx - w[0] * rz) * upy + (v[2] + w[0] * ry - w[1] * rx) * upz;
      const rel = d.v - vb; d.z += rel * DT; let f = -d.ks * d.z - d.cs * rel;
      if (d.z < 0) f += Math.max(0, -d.z * 2500 - d.c * rel); else if (d.z > d.st) f -= Math.max(0, (d.z - d.st) * 2500 + d.c * rel);
      d.v += (gu + f / d.m) * DT;
      if (f) this.push(-f * upx, -f * upy, -f * upz, rx, ry, rz);
    }
    // ---- 電池・モーター・4輪直結の駆動系。回転数は陰的に解く ----
    const gr = S.gear;
    let cm = 0, t0 = 0;
    if (this.power) {
      const V = (S.V0 + S.Vp * exp(-this.used / 25) - S.Vd * this.used / 1400) * this.vNoise * E.volt * (1 - this.hot), Rt = S.Rm + S.Ri;
      const I = Math.max(0, (V - S.Ke * om * gr) / Rt); this.amp = I; this.volt = V - I * S.Ri; this.used += I * DT * E.drain; if (E.heat) this.hot = Math.min(.6, this.hot + (I * I * E.heat - this.hot * .03) * DT);
      if (I > 0) { cm = S.Kt * S.Ke * gr * gr * S.eta / Rt; t0 = S.Kt * V / Rt * gr * S.eta; }
      else cm = S.Kt * S.Ke * gr * gr * 0.5 / Rt, t0 = S.Kt * V / Rt * gr * 0.5;
    } else this.amp = 0;
    const loss = S.tl * gr * om / (Math.abs(om) + 8);
    const om1 = (S.J * om + DT * (t0 + sumT - loss)) / (S.J + DT * (cm + sumC));
    // 車輪が回り出す/止まるぶんの反動(空中で頭が上がる・下がる)。車軸 = 右向き、前進回転は -右
    const react = S.Jw * (om1 - om) / DT; this.om = om1;
    T[0] += rtx * react; T[1] += rty * react; T[2] += rtz * react;
    // ---- 積分 ----
    const M = S.mass, fu = F[0] * upx + F[1] * upy + F[2] * upz, ex = fu * (1 / this.mb - 1 / M);
    v[0] += (F[0] / M + ex * upx) * DT; v[1] += (F[1] / M + ex * upy - gv) * DT; v[2] += (F[2] / M + ex * upz) * DT;
    let l0 = R[0] * w[0] + R[3] * w[1] + R[6] * w[2], l1 = R[1] * w[0] + R[4] * w[1] + R[7] * w[2], l2 = R[2] * w[0] + R[5] * w[1] + R[8] * w[2];
    const k0 = R[0] * T[0] + R[3] * T[1] + R[6] * T[2], k1 = R[1] * T[0] + R[4] * T[1] + R[7] * T[2], k2 = R[2] * T[0] + R[5] * T[1] + R[8] * T[2], I = S.I;
    const n0 = l0 + DT * (k0 - (I[2] - I[1]) * l1 * l2) / I[0], n1 = l1 + DT * (k1 - (I[0] - I[2]) * l2 * l0) / I[1], n2 = l2 + DT * (k2 - (I[1] - I[0]) * l0 * l1) / I[2];
    w[0] = R[0] * n0 + R[1] * n1 + R[2] * n2; w[1] = R[3] * n0 + R[4] * n1 + R[5] * n2; w[2] = R[6] * n0 + R[7] * n1 + R[8] * n2;
    if (this.held) { v[0] *= 0.9; v[2] *= 0.9; w[0] *= 0.98; w[1] *= 0.9; w[2] *= 0.98; }
    x[0] += v[0] * DT; x[1] += v[1] * DT; x[2] += v[2] * DT;
    const q = this.q, hx = w[0] * DT / 2, hy = w[1] * DT / 2, hz = w[2] * DT / 2, [qx, qy, qz, qw] = q;
    q[0] += hx * qw + hy * qz - hz * qy; q[1] += hy * qw + hz * qx - hx * qz; q[2] += hz * qw + hx * qy - hy * qx; q[3] -= hx * qx + hy * qy + hz * qz;
    const l = hyp(q[0], q[1], q[2], q[3]); q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; this.rot();
    // ---- 記録 ----
    this.time += DT; this.speed = sp; this.load = load; this.slip = slip;
    if (E.soft && !this.dead && hit > .5 && this.time > this.bumpT) { this.bumpT = this.time + .04; this.wear += (hit - .5) * E.soft; if (this.wear >= 1) { this.dead = true; this.power = false; this.why = 'break'; this.outAt = this.dist; this.outPiece = tr.pid[this.ci]; this.outT = this.time; this.outV = sp; } }
    this.hit = Math.max(this.hit * 0.995, hit); this.scrape += (scr - this.scrape) * 0.01; this.rub += (rub - this.rub) * 0.01;
    if (ground === 0) { this.airT += DT; if (!this.air && this.airT > 0.03) { this.air = true; this.takeoff = this.ci; } }
    else { if (this.air && onTrack) this.events.push({ t: this.time, k: 'land', p: tr.pid[this.ci], from: tr.pid[this.takeoff], air: this.airT }); this.air = false; this.airT = 0; }
    if (onTrack) this.progress(sp);
    if (!this.held) this.watch(sp);
  }
  progress(sp) {
    const tr = this.tr, x = this.x, a0 = this.ci, a = this.ci = this.walk(a0, x[0], x[1], x[2]);
    this.frame(a, x[0], x[1], x[2]);
    const q = (a / tr.n) | 0, q0 = (a0 / tr.n) | 0;
    if (a !== a0) {
      const i = a % tr.n, i0 = a0 % tr.n;
      if (i < 100 && i0 > tr.n - 100) { this.lap++; this.laneNow = q; this.lapDone = true; }
      else if (i > tr.n - 100 && i0 < 100) { this.lap--; this.laneNow = q; }
    }
    if (this.lapDone && a % tr.n >= this.sp) { this.lapDone = false; this.lapTimes.push(this.time - this.lapT0); this.lapT0 = this.time; }
    this.dist = this.lap * tr.n + a % tr.n; // 標本数で測る進み(全レーン共通)
    if (!this.finished && sp > this.maxV) this.maxV = sp;
    if (this.time >= this.logT) { this.logT += 0.02; this.log.push([this.time, this.dist, sp, this.h, this.amp]); }
    // 重心がレーンの外へ、または高く上がりすぎ
    if (Math.abs(this.lat) > HW + 0.004 && this.h > 0.02) this.leave('out');
  }
  leave(k) {
    this.out = true; this.outAt = this.dist; this.outPiece = this.tr.pid[this.ci]; this.outT = this.time; this.outV = this.speed;
    this.outFrom = this.takeoff !== undefined && (this.air || this.time - (this.events.at(-1)?.t ?? -9) < 0.35) ? this.tr.pid[this.takeoff] : -1;
    this.outSide = this.lat > 0 ? '左' : '右'; this.dead = true; this.why = k;
  }
  watch(sp) {
    if (this.dead) { if (this.time - (this.outT ?? this.time) > 1.2) this.power = false; return; }
    this.still = sp < 0.12 ? this.still + DT : 0;
    if (this.still > 1.6) { this.dead = true; this.outAt = this.dist; this.outPiece = this.tr.pid[this.ci]; this.outT = this.time; this.why = this.R[4] < 0.3 ? 'flip' : 'stop'; }
  }
}
