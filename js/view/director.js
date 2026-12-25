// 中継の切り替え役。追いかける・前から撮る・脇で待つ・上から見る・跳ぶ所を狙う、を状況で選ぶ
import * as THREE from '../../vendor/three.module.min.js';
const V3 = THREE.Vector3, up = new V3(0, 1, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Director {
  constructor(track) { this.t = track; this.eye = new V3(); this.look = new V3(); this.kind = ''; this.age = 0; this.dur = 0; this.k = 0; this.dir = new V3(1, 0, 0); this.n = 0; }
  // 道のりで n コマ先(手前)の、同じレーンの点
  along(a, n) { const t = this.t, f = n > 0 ? t.next : t.prev; for (let k = Math.abs(n); k > 0; k--) { const b = f[a]; if (b < 0 || b === a) break; a = b; } return a; }
  pt(a, h, out = new V3()) { const P = this.t.P, k = a * 3; return out.set(P[k], P[k + 1] + h, P[k + 2]); }
  // コースの脇で、走路に当たらない場所。どちらにも無ければ null
  spot(i, off, h, prefer = 0) { const t = this.t, a = Math.floor(t.lanes / 2) * t.n + i, k = a * 3, c = t.cen[i], b = t.box, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; let best = null, bs = -1e9; for (const s of [1, -1]) { const x = c.x + t.L[k] * s * (t.half + off), z = c.z + t.L[k + 2] * s * (t.half + off); let m = 9; for (let j = 0; j < t.n; j += 3) { const q = t.cen[j]; if (Math.abs(q.y - c.y) < .45) m = Math.min(m, Math.hypot(q.x - x, q.z - z)); } if (m < t.half + Math.min(off, .1) - .012) continue; const v = (prefer ? s * prefer : 0) + (Math.hypot(x - cx, z - cz) - Math.hypot(c.x - cx, c.z - cz)) * .3; if (v > bs) { bs = v; best = new V3(x, c.y + h, z); } } return best; }
  // そこから、手前の壁や橋に隠れずに走路が見えるか。a は狙うレーンの点
  clear(p, a, max = 1) { const { P, N } = this.t; let bad = 0; for (const n of [-34, -16, 0, 14]) { const k = this.along(a, n) * 3, X = P[k], Y = P[k + 1] + .026, Z = P[k + 2], L = Math.hypot(X - p.x, Z - p.z); let hit = false; for (let u = .06; u < L - .05 && !hit; u += .035) { const f = u / L, x = p.x + (X - p.x) * f, y = p.y + (Y - p.y) * f, z = p.z + (Z - p.z) * f; for (let j = 0; j < N; j += 3) { const q = j * 3; if (Math.abs(P[q] - x) < .066 && Math.abs(P[q + 2] - z) < .066 && P[q + 1] + .044 > y && P[q + 1] - .02 < y + .03) { hit = true; break; } } } if (hit) bad++; } return bad <= max; }
  piece(i) { const t = this.t; return t.pieces[t.pid[i]]; }
  // 次の絵を決める
  cut(race, c, me) {
    const t = this.t, i = c.ci % t.n, v = Math.max(1.5, c.speed), ahead = s => (i + Math.round(s * 100)) % t.n, near = race.cars.reduce((m, q) => q === c || q.dead ? m : Math.min(m, Math.hypot(q.x[0] - c.x[0], q.x[2] - c.x[2])), 9); this.age = 0; this.n++; let kind = '', p = null, dur = 2.6;
    const left = race.goal - c.dist; if (!c.finished && left < v * 1.15 * 100 && left > 0) { p = this.pt(this.along(c.ci, Math.round(left) + 62), .15); kind = 'goal'; dur = 9; }
    if (!kind) for (let s = .12; s < v * .75; s += .1) { const j = ahead(s), q = this.piece(j); if (!q || this.kind === 'jump') break; if ('JK'.includes(q.k)) { p = this.spot(Math.min(t.n - 1, q.i0 + Math.round(q.n * (q.k === 'K' ? .72 : .62))), .24, .32); if (p && !this.clear(p, this.along(c.ci, Math.round(s * 100) + Math.round(q.n * .5)), 0)) p = null; if (p) { kind = 'jump'; dur = (s + q.n * .01) / v + .45; break; } } if ('oO'.includes(q.k)) { p = this.spot(q.i0 + (q.n >> 1), .85, .22); if (p) { kind = 'far'; dur = (s + q.len) / v + .3; break; } } }
    if (!kind) { const seq = near < .4 ? ['front', 'low', 'side', 'crane', 'low'] : ['low', 'side', 'crane', 'low', 'side', 'front']; kind = seq[this.n % seq.length]; if (kind === this.kind) kind = kind === 'low' ? 'side' : 'low'; if (kind === 'side') { const s = clamp(v * .3, .7, 1.5); for (const e of [s, s + .2, s - .2]) { const j = ahead(e); if (t.cen[j].loop) continue; p = this.spot(j, .1, .2); if (p && !this.clear(p, this.along(c.ci, Math.round(e * 100)))) p = null; if (p) { dur = (e + .5) / v; break; } } if (!p) kind = 'crane'; } else dur = { low: 3.4, front: 2.3, crane: 2.4 }[kind]; }
    this.kind = kind; this.at = p; this.dur = clamp(dur, .8, 9); return true;
  }
  frame(dt, race, id, portrait, X, fwd, fresh) {
    const c = race.cars[id], t = this.t; this.goalAt ??= c.sp ?? 40; this.age += dt; let cut = false; if (fresh || !this.kind || this.age > this.dur) cut = this.cut(race, c, id); if (cut) this.dir.copy(fwd); this.dir.lerp(fwd, 1 - Math.exp(-dt * 6)).normalize();
    const D = this.dir, k = c.ci * 3, flat = t.U[k + 1] > .8; let { kind } = this, fov = 50, rate = 40, lr = 45; const zoom = portrait ? 1.35 : 1, e = this.eye, l = this.look;
    if ((kind === 'low' || kind === 'front') && !flat) { e.set(X.x - D.x * .5, X.y + .42, X.z - D.z * .5); l.copy(X); fov = 52; }
    else if (kind === 'low') { const b = this.along(c.ci, -(portrait ? 40 : 33)); this.pt(b, .105, e); if (t.U[b * 3 + 1] < .8) e.y += .25; l.set(X.x + D.x * .22, X.y + .012, X.z + D.z * .22); fov = 60 + Math.min(12, c.speed * 1.9); rate = 38; }
    else if (kind === 'front') { const b = this.along(c.ci, portrait ? 46 : 40); this.pt(b, .092, e); if (t.U[b * 3 + 1] < .8) e.y += .25; l.set(X.x, X.y + .015, X.z); fov = 50; rate = 34; }
    else if (kind === 'crane') { const a = Math.sin(this.n * 2.4) * .8 + this.age * .12, d = portrait ? 1 : .7, x = -D.x * Math.cos(a) + D.z * Math.sin(a), z = -D.z * Math.cos(a) - D.x * Math.sin(a); e.set(X.x + x * d, X.y + .46, X.z + z * d); l.set(X.x + D.x * .16, X.y, X.z + D.z * .16); fov = 40; rate = 5; }
    else if (this.at) { e.copy(this.at); const d = e.distanceTo(X), w = kind === 'far' ? .55 : kind === 'jump' ? .24 : kind === 'goal' ? .2 : .2; l.set(X.x, X.y + .01, X.z); fov = clamp(2 * Math.atan(w * zoom / d) * 57.3, 17, kind === 'side' ? 74 : 62); lr = 60; if (kind === 'side' && this.age > .4 && d > 1.1 && (X.x - e.x) * D.x + (X.z - e.z) * D.z > 0) this.age = this.dur; }
    return { eye: e, look: l, fov, rate, lr, cut };
  }
}
