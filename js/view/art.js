// 箱絵。車は立体から起こして墨の線と照り返しを足し、背景は毛束の跡が残る筆で塗る。構図、画法、題字の場所は箱ごとに変える
import * as THREE from '../../vendor/three.module.min.js';

const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t;
// 箱ごとの構図。v: [向き(度。0 が真正面、+ で車の左側、90 で真横、それ以上は後ろから), 見下ろす角度, 傾き, 画角]、f: 車の枠 [x, y, 幅, 高さ]
// t: 題字 [場所, 塗り]、c: 商標のすみ、p: 背景の画法、col: 背景に足す色
export const PLAN = {
  k0: { p: 'bolt', v: [38, 14, -7, 52], f: [.05, .2, .92, .74], t: ['tl', 'gold'], c: 'tr' },
  k1: { p: 'flame', v: [-24, 9, 5, 60], f: [.05, .17, .9, .76], t: ['bl', 'white'], c: 'tl' },
  k2: { p: 'brush', v: [52, 34, 14, 40], f: [.12, .05, .85, .84], t: ['lv', 'black'], c: 'tr', col: ['#f2c31a', '#2f9a5a', '#0f5a52'] },
  k3: { p: 'splash', v: [-46, 16, 6, 44], f: [.03, .21, .86, .74], t: ['tr', 'blue'], c: 'bl' },
  k4: { p: 'trail', v: [-32, 27, -10, 50], f: [.04, .16, .92, .78], t: ['tr', 'pink'], c: 'tl' },
  k5: { p: 'field', v: [40, 7, 4, 38], f: [.17, .08, .78, .82], t: ['lv', 'red'], c: 'br' },
  k6: { p: 'peak', v: [-58, 22, -9, 46], f: [.04, .2, .92, .74], t: ['tl', 'blue'], c: 'tr' },
  k7: { p: 'flame', v: [20, 24, 9, 54], f: [.08, .06, .86, .8], t: ['br', 'white'], c: 'tl', col: ['#3a1a9a', '#8a5af0', '#e4d4ff'] },
  k8: { p: 'sand', v: [-36, 12, -5, 46], f: [.04, .14, .82, .8], t: ['rv', 'red'], c: 'tl' },
  k9: { p: 'streak', v: [64, 11, -4, 58], f: [.03, .22, .94, .72], t: ['tr', 'gold'], c: 'bl' },
  k10: { p: 'brush', v: [-42, 30, -13, 44], f: [.06, .15, .9, .8], t: ['tr', 'red'], c: 'bl', col: ['#f6c915', '#1f56c4', '#10245c'] },
  k11: { p: 'splash', v: [30, 23, -8, 52], f: [.08, .06, .88, .8], t: ['bl', 'white'], c: 'tl' },
  k12: { p: 'sand', v: [44, 6, 8, 50], f: [.13, .06, .84, .84], t: ['lv', 'green'], c: 'tr' },
  k13: { p: 'city', v: [-28, 13, 6, 56], f: [.05, .16, .9, .78], t: ['tl', 'pink'], c: 'tr' },
  k14: { p: 'brush', v: [146, 26, 8, 44], f: [.06, .14, .9, .8], t: ['tl', 'red'], c: 'br', col: ['#58b4e0', '#ffcf3a', '#f28a4a'] },
  k15: { p: 'canyon', v: [58, 9, -6, 42], f: [.03, .18, .94, .76], t: ['tr', 'black'], c: 'bl' },
  k16: { p: 'sand', v: [-18, 5, -4, 48], f: [.05, .06, .78, .86], t: ['rv', 'black'], c: 'tl' },
  k17: { p: 'studio', v: [-66, 18, 5, 44], f: [.03, .2, .94, .7], t: ['bl', 'chrome'], c: 'tr', col: ['#3a6cf0', '#c4d4ff'] },
  k18: { p: 'mud', v: [34, 18, 11, 54], f: [.1, .2, .86, .76], t: ['tl', 'white'], c: 'br' },
  k19: { p: 'steam', v: [-40, 8, -5, 40], f: [.03, .25, .88, .7], t: ['tr', 'gold'], c: 'bl' },
  k20: { p: 'flame', v: [48, 10, -8, 56], f: [.04, .18, .93, .76], t: ['tl', 'white'], c: 'tr' },
  k21: { p: 'streak', v: [-14, 32, 8, 50], f: [.12, .05, .8, .86], t: ['bl', 'white'], c: 'tl' },
  k22: { p: 'studio', v: [26, 12, -4, 58], f: [.05, .16, .9, .72], t: ['tl', 'chrome'], c: 'br', col: ['#d7261e', '#ffb0a0'] },
  k23: { p: 'streak', v: [-52, 8, -9, 60], f: [.04, .2, .92, .72], t: ['tl', 'red'], c: 'tr', col: ['#ffffff', '#58a4dc', '#d7261e'] },
  k24: { p: 'splash', v: [22, 10, 7, 60], f: [.08, .08, .86, .82], t: ['br', 'white'], c: 'tl' },
  k25: { p: 'city', v: [50, 15, -5, 42], f: [.03, .16, .93, .78], t: ['bl', 'gold'], c: 'tr' },
  k26: { p: 'sky', v: [-34, -4, -12, 54], f: [.05, .12, .9, .76], t: ['br', 'blue'], c: 'tl' },
  k27: { p: 'canyon', v: [-30, 16, 9, 44], f: [.14, .06, .82, .84], t: ['lv', 'green'], c: 'tr' },
  k28: { p: 'flame', v: [36, 12, -8, 54], f: [.04, .16, .92, .78], t: ['tl', 'gold'], c: 'tr', col: ['#0c5a46', '#2fc08a', '#f4f0b0'] },
  k29: { p: 'streak', v: [-60, 10, 5, 50], f: [.03, .22, .94, .7], t: ['tl', 'chrome'], c: 'br', col: ['#10183c', '#6a86f0', '#e8ecff'] },
  k30: { p: 'flame', v: [18, 14, 6, 58], f: [.07, .1, .86, .82], t: ['br', 'white'], c: 'tl', col: ['#4a0a08', '#e8401c', '#ffd890'] },
  k31: { p: 'streak', v: [48, 20, -12, 54], f: [.04, .12, .92, .8], t: ['bl', 'chrome'], c: 'tr', col: ['#2a0c50', '#b050f0', '#ffe0ff'] },
  k32: { p: 'splash', v: [40, 17, -10, 56], f: [.04, .14, .92, .78], t: ['tl', 'chrome'], c: 'tr', col: ['#0a3a7a', '#4ac0f0', '#e8fbff'] },
  k33: { p: 'flame', v: [-38, 11, 7, 56], f: [.04, .18, .92, .76], t: ['tr', 'white'], c: 'bl', col: ['#7a0c0c', '#f0501c', '#ffe08a'] },
  k34: { p: 'bolt', v: [30, 24, -9, 54], f: [.05, .1, .9, .8], t: ['bl', 'gold'], c: 'tr' },
  k35: { p: 'sand', v: [-40, 20, -9, 54], f: [.05, .14, .92, .78], t: ['tr', 'red'], c: 'tl' },
  k36: { p: 'canyon', v: [36, 8, 6, 48], f: [.12, .1, .84, .8], t: ['lv', 'red'], c: 'tr' },
  k37: { p: 'city', v: [-34, 14, 6, 48], f: [.05, .14, .84, .8], t: ['rv', 'black'], c: 'tl' },
  k38: { p: 'field', v: [-42, 9, -4, 44], f: [.05, .14, .86, .78], t: ['tl', 'red'], c: 'tr' },
  k39: { p: 'city', v: [34, 11, -5, 46], f: [.06, .14, .88, .8], t: ['bl', 'gold'], c: 'tr' },
  k40: { p: 'studio', v: [-52, 12, 4, 44], f: [.04, .18, .92, .74], t: ['tl', 'gold'], c: 'br', col: ['#7a1020', '#f0d8a0'] },
  k41: { p: 'flame', v: [32, 10, -6, 52], f: [.05, .16, .9, .78], t: ['tl', 'white'], c: 'tr' },
  k42: { p: 'splash', v: [-30, 16, 9, 52], f: [.08, .08, .84, .84], t: ['bl', 'green'], c: 'tl' },
  k43: { p: 'brush', v: [38, 22, -9, 48], f: [.06, .14, .9, .8], t: ['tl', 'green'], c: 'br', col: ['#f6c915', '#7fa8c9', '#1c8a4c'] },
  k44: { p: 'mud', v: [44, 9, 5, 46], f: [.1, .12, .86, .8], t: ['lv', 'black'], c: 'tr' },
  k45: { p: 'brush', v: [-38, 10, -5, 44], f: [.05, .14, .9, .78], t: ['tl', 'green'], c: 'tr', col: ['#0b3d2e', '#e9dcc0', '#d7261e'] },
  k46: { p: 'streak', v: [-46, 9, 7, 56], f: [.03, .2, .94, .74], t: ['tl', 'chrome'], c: 'tr', col: ['#6a3a96', '#f05aa0', '#ffd8ec'] },
  k47: { p: 'mud', v: [30, 15, -9, 54], f: [.05, .14, .9, .8], t: ['tl', 'blue'], c: 'tr' },
  k48: { p: 'sky', v: [-40, 20, -11, 52], f: [.04, .12, .92, .8], t: ['bl', 'blue'], c: 'tr' },
  k49: { p: 'flame', v: [28, 20, 8, 56], f: [.06, .1, .88, .82], t: ['tl', 'white'], c: 'br', col: ['#3a0a3a', '#e0207a', '#ffc0dc'] },
  k50: { p: 'flame', v: [-26, 9, -7, 58], f: [.05, .12, .9, .82], t: ['br', 'gold'], c: 'tl' },
  k51: { p: 'streak', v: [40, 14, 7, 50], f: [.06, .12, .88, .82], t: ['bl', 'chrome'], c: 'tr', col: ['#1c2440', '#8a94b0', '#ffffff'] },
  k52: { p: 'splash', v: [-44, 14, 6, 54], f: [.04, .14, .92, .8], t: ['tr', 'gold'], c: 'bl', col: ['#04384a', '#20a8b0', '#e0fffa'] },
};
export const eyeOf = ([az, el, , ], d = .23) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [.004 + d * Math.cos(e) * Math.cos(a), .018 + d * Math.sin(e), d * Math.cos(e) * Math.sin(a)]; };
const hex = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).slice(0, 3).map(Number), mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t))})`; }, fade = (c, a) => { const h = hex(c); return `rgba(${h[0]},${h[1]},${h[2]},${a})`; };

// 車だけを透明の上に描く。shape: 画面の中で車が収まる枠 [x, y, 幅, 高さ](0〜1)
export function layer(stage, obj, W, H, { eye, at = [0, .018, 0], fov = 50, roll = 0, key = [.25, .5, .35], rim = '#ffffff', shape, spin, line = 1, wheels }) {
  const R = stage.r, s = new THREE.Scene(); s.environment = stage.env('studio'); s.environmentIntensity = .62; s.add(new THREE.HemisphereLight('#fff', '#6a5a58', .55));
  const l = new THREE.DirectionalLight('#fff4e0', 3.6), b = new THREE.DirectionalLight(rim, 2.6); l.position.set(...key); b.position.set(-.4, .25, -.4); s.add(l, b, obj); stage.selfShade(l, .13);
  const c = new THREE.PerspectiveCamera(fov, W / H, .005, 5); c.position.set(...eye); c.lookAt(...at); c.rotateZ(roll); c.updateMatrixWorld();
  const old = [R.getClearColor(new THREE.Color()), R.getClearAlpha()]; R.setClearColor(0, 0);
  const take = (w, h, n = 1) => { const t = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }); t.texture.internalFormat = 'RGBA8'; t.isXRRenderTarget = true; R.properties.get(t).__useRenderToTexture = false; const sum = n > 1 ? new Float32Array(w * h * 4) : null, buf = new Uint8Array(w * h * 4); for (let i = 0; i < n; i++) { if (n > 1) spin(i / n); R.setRenderTarget(t); R.clear(); R.render(s, c); R.readRenderTargetPixels(t, 0, 0, w, h, buf); if (sum) for (let k = 0; k < buf.length; k++) sum[k] += buf[k]; } R.setRenderTarget(null); t.dispose(); if (sum) for (let k = 0; k < buf.length; k++) buf[k] = sum[k] / n; return buf; };
  // まず小さく撮って車の範囲を調べ、枠いっぱいになるように切り出す
  { const w = 240, h = Math.round(240 * H / W), q = take(w, h); let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (q[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, h - 1 - y); y1 = Math.max(y1, h - y); }
    const bw = (x1 - x0) / w, bh = (y1 - y0) / h, k = Math.max(bw / shape[2], bh / shape[3]), cx = (x0 + x1) / 2 / w, cy = (y0 + y1) / 2 / h, tx = shape[0] + shape[2] / 2, ty = shape[1] + shape[3] / 2; c.setViewOffset(W, H, (cx - tx * k) * W, (cy - ty * k) * H, W * k, H * k); }
  const col = take(W, H, spin ? 7 : 1); s.overrideMaterial = new THREE.MeshNormalMaterial(); const nor = take(W, H); s.overrideMaterial.dispose(); s.overrideMaterial = null; R.setClearColor(...old); l.shadow.map?.dispose(); s.remove(obj);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), d = g.createImageData(W, H), D = d.data, r = Math.max(1, Math.round(W / 760 * line)), A = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : nor[(y * W + x) * 4 + 3];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, a = col[i + 3]; let e = 0, ex = 0; const n0 = nor[i + 3];
    for (const [p, q] of [[r, 0], [0, r]]) { const X = Math.min(W - 1, x + p), Y = Math.min(H - 1, y + q), U = Math.max(0, x - p), V = Math.max(0, y - q), j = (Y * W + X) * 4, m = (V * W + U) * 4; if (nor[j + 3] > 200 && nor[m + 3] > 200) e += Math.abs(nor[j] - nor[m]) + Math.abs(nor[j + 1] - nor[m + 1]) + Math.abs(nor[j + 2] - nor[m + 2]); }
    const R2 = r * 2; for (const [p, q] of [[R2, 0], [-R2, 0], [0, R2], [0, -R2], [r, r], [-r, r], [r, -r], [-r, -r]]) { const v = A(x + p, y + q); if (v >= 0) ex = Math.max(ex, n0 > 128 ? 0 : v); }
    if (!a) { if (ex > 0) { D[o] = 16; D[o + 1] = 14; D[o + 2] = 20; D[o + 3] = ex; } continue; }
    const k = 255 / a; let q = [col[i] * k, col[i + 1] * k, col[i + 2] * k]; const L = (q[0] * .3 + q[1] * .59 + q[2] * .11) / 255;
    // 絵の具らしく: 階調を寄せ、暗部を締め、色を濃くする
    const st = 6, T = L * st, f = T - Math.floor(T), Lp = (Math.floor(T) + (f < .35 ? 0 : f > .65 ? 1 : (f - .35) / .3)) / st, L2 = L * .45 + Lp * .55, L3 = L2 + (L2 - .46) * .3 * (1 - Math.abs(L2 * 2 - 1)), g2 = (L3 + .012) / (L + .012), ink = Math.min(.85, Math.max(0, (e - 95) / 230));
    for (let z = 0; z < 3; z++) { let v = q[z] * g2; v = L3 * 255 + (v - L3 * 255) * 1.22; D[o + z] = v * (1 - ink) + 14 * ink; } D[o + 3] = Math.max(a, ex);
  }
  g.putImageData(d, 0, 0); if (wheels) { const v = new THREE.Vector3(), p = (X, z) => { v.set(X, 0, z).project(c); return [(v.x + 1) / 2, (1 - v.y) / 2]; }; cv.foot = wheels.map(([X, z]) => p(X, z)); } return cv;
}

// ---- 筆。毛束を1本ずつ引く。始めと終わりはかすれ、途中も所どころ途切れる ----
function brush(g, P, wd, col, R, { a = .85, dry = .3, taper = 0, U = 1, var: vr = .16 } = {}) {
  const n = Math.max(3, Math.min(150, Math.round(wd / (2.6 * U)))), M = 16, C = []; for (let i = 0; i <= M; i++) { const t = i / M, k = 1 - t, [p, q, r] = P.length > 2 ? P : [P[0], [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], P[1]]; C.push([k * k * p[0] + 2 * k * t * q[0] + t * t * r[0], k * k * p[1] + 2 * k * t * q[1] + t * t * r[1]]); }
  const N = C.map((p, i) => { const q = C[Math.min(M, i + 1)], o = C[Math.max(0, i - 1)], x = q[0] - o[0], y = q[1] - o[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }); g.lineCap = 'round'; g.lineJoin = 'round'; let tone = 0;
  for (let b = 0; b < n; b++) { const o = (b + R()) / n - .5; tone = tone * .7 + (R() - .5) * vr * 1.4; const e = Math.abs(o) * 2, t0 = R() * R() * dry * (.35 + e * .5), t1 = 1 - R() * R() * dry * (.9 + e), i0 = Math.floor(t0 * M), i1 = Math.ceil(t1 * M); g.strokeStyle = tone > 0 ? mix(col, '#ffffff', Math.min(.6, tone * 2)) : mix(col, '#0a0a14', Math.min(.5, -tone * 1.6)); g.globalAlpha = a * (.6 + R() * .4); const lw = (wd / n) * (1 + R() * 1.3), f0 = R() * 6, am = wd * .012; let on = null, cur = 0; g.lineCap = 'butt'; for (let i = i0; i <= i1; i++) { if (R() < dry * .1 * (1 + e)) { on = null; continue; } const w = wd * (taper ? 1 - taper * (taper > 0 ? i / M : 1 - i / M) : 1), z = o * w + Math.sin(f0 + i * .5) * am, p = [C[i][0] + N[i][0] * z, C[i][1] + N[i][1] * z]; if (on) { const end = Math.min(i - i0, i1 - i + 1); const q = lw * (end < 2 ? .35 : end < 3 ? .7 : 1); if (q !== cur) { if (cur) g.stroke(); g.lineWidth = cur = q; g.beginPath(); g.moveTo(...on); } g.lineTo(...p); } else if (cur) g.moveTo(...p); on = p; } if (cur) g.stroke(); } g.globalAlpha = 1;
}
const soft = (g, x, y, r, c, a = 1, sy = 1) => { g.save(); g.translate(x, y); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, fade(c, a)); q.addColorStop(.5, fade(c, a * .45)); q.addColorStop(1, fade(c, 0)); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
const drop = (g, x, y, r, an, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * 1.5, r * .8, an, 0, TAU); g.fill(); };

// 車の接地点から、走る向きと奥行きの消える点を出す
export function pose(foot, x, y, w, h) {
  const [fl, fr, rl, rr] = foot.map(([a, b]) => [x + a * w, y + b * h]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], F = mid(fl, fr), B = mid(rl, rr); let dx = F[0] - B[0], dy = F[1] - B[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const a1 = fl[0] - rl[0], b1 = fl[1] - rl[1], a2 = fr[0] - rr[0], b2 = fr[1] - rr[1], D = a1 * b2 - b1 * a2; let vp = [B[0] - dx * w * 3, B[1] - dy * w * 3]; if (Math.abs(D) > 1e-3 * l * l) { const t = ((rr[0] - rl[0]) * b2 - (rr[1] - rl[1]) * a2) / D; if (t < 0 || t > 1) vp = [rl[0] + a1 * t, rl[1] + b1 * t]; } const vd = Math.hypot(vp[0] - B[0], vp[1] - B[1]); if (vd > w * 3) vp = [B[0] + (vp[0] - B[0]) / vd * w * 3, B[1] + (vp[1] - B[1]) / vd * w * 3];
  return { foot: [fl, fr, rl, rr], F, B, C: mid(F, B), dir: [dx, dy], vp, len: l, cy: Math.max(fl[1], fr[1], rl[1], rr[1]), ty: Math.min(fl[1], fr[1], rl[1], rr[1]) };
}
// 消える点から放射状に。流れる路面と空気
function rays(g, Z, x, y, w, h, R, cols, n, { wd = [3, 40], a = [.3, .9], in: inside = () => true, dry = .5 } = {}) {
  const U = w / 1000, [vx, vy] = Z.vp; for (let i = 0; i < n; i++) { const px = x + (R() * 1.3 - .15) * w, py = y + (R() * 1.3 - .15) * h; if (!inside(px, py)) continue; let dx = px - vx, dy = py - vy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const L = w * (.12 + R() * .5), k = R() * R(); brush(g, [[px - dx * L * .5, py - dy * L * .5], [px + dx * L * .5, py + dy * L * .5]], lerp(wd[0], wd[1], k) * U, cols[R() * cols.length | 0], R, { a: lerp(a[0], a[1], R()), dry, U, taper: Math.hypot(vx - Z.B[0], vy - Z.B[1]) < w * 2 ? -.5 : 0 }); }
}
// 雲や煙のかたまり。下は影、上は日なたの筆あと
function billow(g, x, y, r, c, R, n = 26, a = .9) { for (let i = 0; i < n; i++) { const t = i / n, an = R() * TAU, d = r * Math.sqrt(R()) * (1 - t * .35), X = x + Math.cos(an) * d * 1.5, Y = y + Math.sin(an) * d * .7 - t * r * .35, q = r * (.22 + R() * .3), col = mix(t < .5 ? c[0] : c[1], t < .5 ? c[1] : c[2], (t * 2) % 1), A = Math.PI * (1.1 + R() * .6); soft(g, X, Y, q * 1.7, col, a * .75, .85); const n0 = q * .8; brush(g, [[X + Math.cos(A) * n0, Y + Math.sin(A) * n0 * .8], [X + Math.cos(A + .7) * n0 * 1.3, Y + Math.sin(A + .7) * n0], [X + Math.cos(A + 1.5) * n0, Y + Math.sin(A + 1.5) * n0 * .8]], q * .34, mix(col, c[2], .45), R, { a: a * .45, dry: .8, U: r / 60 }); } }
// 背景ひとそろい。Z は pose の答え
export function paint(g, x, y, w, h, kit, Z, small = false) {
  const p = PLAN[kit.id], [s0, s1, gr, du] = kit.bg, R = rng(kit.no * 977 + (small ? 41 : 5)), U = w / 1000, k = p.p, W = '#fbfaf5', dir = Z.dir, base = Z.ty - h * .02, below = (a, b) => b > base + (a - Z.C[0]) * dir[1] / (Math.abs(dir[0]) + .4) * .25 * Math.sign(dir[0] || 1), full = (c0, c1) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x, y, w, h); }; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const N = small ? .45 : 1, wash = (cols, y0, y1, n, wd, a = .5) => { for (let i = 0; i < n * N; i++) { const t = (i + R()) / (n * N), Y = lerp(y0, y1, t), X = x + (R() * 1.1 - .2) * w, L = w * (.3 + R() * .6), c = cols[Math.min(cols.length - 2, t * (cols.length - 1) | 0)], d = cols[Math.min(cols.length - 1, (t * (cols.length - 1) | 0) + 1)]; brush(g, [[X, Y], [X + L / 2, Y - h * .03 * R()], [X + L, Y + (R() - .5) * h * .05]], h * wd * (.5 + R()), mix(c, d, t * (cols.length - 1) % 1), R, { a, dry: .55, U }); } };
  const ground = (cols, n = 80, a = [.45, .95]) => rays(g, Z, x, y, w, h, R, cols, n * N * 1.6 | 0, { wd: [6, 74], a, in: below });
  const speck = (n, cols, x0 = 0, x1 = 1, y0 = 0, y1 = 1, r = 5) => { for (let i = 0; i < n * N; i++) drop(g, x + lerp(x0, x1, R()) * w, y + lerp(y0, y1, R()) * h, (.6 + R() * R() * r) * U, Math.atan2(dir[1], dir[0]), cols[R() * cols.length | 0]); };
  // 山肌。稜線から斜めに塗りおろす。日なたと影を分ける
  const mount = (cx, top, hw, bot, lit, sh, snow) => { const j = Array.from({ length: 24 }, () => R()); for (const s of [-1, 1]) for (let i = 0; i < 34 * (small ? .6 : 1); i++) { const t = R(), X = cx + s * hw * t * .9, Y = lerp(top, bot, t * (.86 + j[i % 24] * .14)), l = (bot - Y) * (.4 + R() * .6); let c = mix(s > 0 ? sh : lit, s > 0 ? '#0a1024' : '#ffffff', R() * .22); if (snow && t < .24 + R() * .12) c = s > 0 ? mix(snow, sh, .35 + R() * .2) : snow; brush(g, [[X, Y], [X + s * l * .2, Y + l * .5], [X + s * l * (hw / (bot - top)) * .5, Y + l]], hw * .13, c, R, { a: .95, dry: .4, U }); } };
  if (k === 'brush') {
    g.fillStyle = W; g.fillRect(x, y, w, h); const C = p.col, an = Math.atan2(dir[1], dir[0]) + (R() - .5) * .2, c = Math.cos(an), s = Math.sin(an), L = w * .95; [[-.3, .24, 0], [.27, .2, 1], [-.02, .3, 1], [.1, .16, 2], [-.17, .1, 2], [.38, .09, 0], [-.42, .06, 1], [.02, .07, 0]].forEach(([o, wd, ci], i) => { const X = Z.C[0] - s * o * w + c * (R() - .5) * w * .14, Y = Z.C[1] - h * .22 + c * o * w, b = (R() - .5) * h * .22; brush(g, [[X - c * L * .62, Y - s * L * .62], [X - s * b, Y + c * b], [X + c * L * .62, Y + s * L * .62]], wd * h, C[ci], R, { a: .96, dry: .34, U, var: .2 }); }); speck(90, [...C, C[0]], 0, 1, .1, 1, 8); ground([C[2], mix(C[2], '#000000', .4), C[1]], 20, [.5, .9]);
  }
  if (k === 'sand' || k === 'field' || k === 'mud') {
    g.fillStyle = W; g.fillRect(x, y, w, h); const m = k === 'mud', O = m ? ['#4a3420', '#7a5a34', '#a88454', '#2c1e14', '#c9ab7a'] : ['#d99a2e', '#f0bf55', '#b8741c', '#f8dc96', '#8a5418', '#e8ac3c']; if (k === 'field') { wash(['#4a9cc8', '#8cc8e0', '#eaf4ee'], y, base - h * .06, 18, .16, .55); for (const [a, b, c] of [[.1, .05, 1], [.78, .11, .8], [.45, .02, .7]]) billow(g, x + w * a, y + h * (.12 + b), h * .11 * c, ['#a8c8dc', '#e4f0f6', '#ffffff'], R, 24); for (let i = 0; i < 70 * N; i++) { const X = x + R() * w, q = h * (.05 + R() * .1); brush(g, [[X, base + h * .05], [X + (R() - .5) * q, base - q * .5], [X + (R() - .5) * q * 1.6, base - q]], q * .5, ['#2f6a34', '#4c8a3c', '#1f4a2a', '#7aa848'][R() * 4 | 0], R, { a: .9, dry: .6, U }); } } else if (m) { wash(['#37525c', '#7a939a', '#d9dcd2'], y, base, 26, .2, .7); for (let i = 0; i < 150 * N; i++) { const X = x + R() * w * 1.2, Y = y + R() * h * .8, l = h * (.06 + R() * .16); g.globalAlpha = .25 + R() * .45; g.strokeStyle = '#ffffff'; g.lineWidth = (1 + R() * 2.4) * U; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - l * .4, Y + l); g.stroke(); } g.globalAlpha = 1; }
    else { wash([mix(s1, W, .55), W], y + h * .16, base, 6, .18, .35); // 車の後ろに舞い上がる砂
      for (let i = 0; i < 9; i++) { const t = i / 8; billow(g, x + w * (t * 1.06 - .03), base - h * (.03 + Math.sin(t * 9 + kit.no) * .05 + R() * .07), h * (.1 + R() * .07), ['#c98a2c', '#f0c468', '#fdeebc'], R, 16, .8); } }
    ground(O, 110); speck(150, O, 0, 1, .55, 1, 9);
  }
  if (k === 'streak') { const C = p.col || [s1, du, '#ffffff', s0]; full(mix(s0, '#000000', .3), mix(gr, '#000000', .45)); rays(g, Z, x, y, w, h, R, [s0, mix(s0, s1, .4), mix(s0, '#000000', .5), ...C], 210 * N | 0, { wd: [6, 86], a: [.4, .95] }); rays(g, Z, x, y, w, h, R, C, 130 * N | 0, { wd: [1.5, 11], a: [.6, 1], dry: .25 }); soft(g, Z.C[0], Z.C[1] - h * .24, w * .5, C[0], .5, .7); ground([mix(gr, '#000000', .55), mix(gr, '#000000', .7), gr, C[1]], 36, [.5, .9]); }
  if (k === 'bolt') {
    full('#0a1230', '#20306a'); wash(['#0a1028', '#1c3478', '#4a5aa8', s1], y - h * .02, base + h * .04, 60, .16, .75); for (let i = 0; i < 8; i++) billow(g, x + R() * w, y + h * (.02 + R() * .28), h * (.1 + R() * .09), ['#0c1430', '#2a3c7c', '#8c9ce0'], R, 18, .8); const arc = (X, Y, n, t, an) => { const P = [[X, Y]]; let f = 0; for (let i = 0; i < n; i++) { an += (R() - .5) * 1.5; an = lerp(an, Math.PI / 2 + (Z.C[0] < X ? .5 : -.5), .4); X += Math.cos(an) * h * .075; Y += Math.sin(an) * h * .075; P.push([X, Y]); if (t > 3 && f < 3 && R() > .55) { f++; arc(X, Y, n - i + 1 >> 1, t * .45, an + (R() - .5) * 2); } } for (const [lw, c, a] of [[t * 9, '#6a8cff', .25], [t * 4, '#bcd0ff', .5], [t * 1.5, '#fff6c0', 1], [t * .7, '#ffffff', 1]]) { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = lw * U; g.lineJoin = 'miter'; g.lineCap = 'round'; g.beginPath(); P.forEach(q => g.lineTo(...q)); g.stroke(); } g.globalAlpha = 1; }; arc(x + w * .88, y - 10, 11, 6, 1.9); arc(x + w * .1, y - 10, 9, 4.6, 1.3); arc(x + w * .56, y - 10, 6, 3.6, 1.7); ground(['#1a2448', '#0c1228', '#4a5aa8', '#e8b45a', '#26366c'], 90); speck(70, ['#fff6c0', '#bcd0ff'], 0, 1, .4, 1, 5);
  }
  if (k === 'flame') {
    const C = p.col || ['#c81c10', '#f58416', '#ffe04a']; full(mix(C[0], '#08040a', .82), mix(C[0], '#08040a', .6)); rays(g, Z, x, y, w, h, R, [mix(C[0], '#000000', .55), mix(C[0], '#000000', .75), C[0]], 80 * N | 0, { wd: [10, 90], a: [.4, .8] });
    // 車を包んで後ろへ流れる炎。外から内へ、暗い色から明るい色へ
    for (const [n, lo, c, L] of [[90, 1, C[0], .5], [80, .84, mix(C[0], C[1], .6), .42], [70, .68, C[1], .34], [60, .5, mix(C[1], C[2], .6), .26], [44, .36, C[2], .2], [22, .24, mix(C[2], '#ffffff', .6), .14]]) for (let i = 0; i < n * N; i++) { const t = (i + R()) / (n * N), X = lerp(x - w * .02, x + w * 1.02, t), Y = Z.cy - h * (.02 + R() * .2) - h * .12 * Math.sin(t * Math.PI), l = h * L * (.7 + R() * .8) * (1 + .5 * Math.sin(t * 17 + kit.no)) * 1.25, s = -Math.sign(dir[0] || 1) * (.25 + R() * .5), cv = (R() - .5) * l * .7; brush(g, [[X, Y], [X + s * l * .2 + cv, Y - l * .55 * lo], [X + s * l * .8 - cv * .3, Y - l * lo * 1.15]], h * .085 * (1.1 - lo * .3), c, R, { a: .85, dry: .35, taper: .95, U }); } speck(110, [C[1], C[2], '#ffffff'], 0, 1, 0, 1, 4); ground([mix(C[0], '#000000', .8), mix(C[0], '#000000', .6), C[1], mix(C[0], '#000000', .9)], 60);
  }
  if (k === 'splash') {
    g.fillStyle = W; g.fillRect(x, y, w, h); const C = [mix(s0, '#0860b0', .3), mix(gr, '#18a0d0', .4), s1, '#ffffff']; wash([mix(C[1], W, .35), mix(C[2], W, .4), W], y, base, 16, .17, .5); for (let i = 0; i < 46 * N; i++) { const s = i % 2 ? 1 : -1, t = R(), X0 = Z.C[0] + s * w * (.05 + t * .2), Y0 = Z.cy - h * (.05 + R() * .15), L = w * (.26 + R() * .34), up = h * (.3 + R() * .55); brush(g, [[X0, Y0], [X0 + s * L * .45, Y0 - up * 1.1], [X0 + s * L, Y0 - up * (.2 + R() * .7)]], h * (.03 + R() * .1), C[R() * 4 | 0], R, { a: .85, dry: .6, taper: .6, U }); } ground([C[0], C[1], mix(C[0], '#001830', .4), C[2], '#ffffff'], 110); for (let i = 0; i < 420 * N; i++) { const s = R() > .5 ? 1 : -1, an = -Math.PI / 2 + s * (.25 + R() * 1.1), d = w * (.16 + R() * .5), X = Z.C[0] + Math.cos(an) * d, Y = Z.cy - h * .08 + Math.sin(an) * d * .85, r = (1 + R() * R() * R() * 15) * U; drop(g, X, Y, r, an, mix(C[1], C[0], R())); drop(g, X - r * .3, Y - r * .25, r * .62, an, '#ffffff'); }
  }
  if (k === 'trail' || k === 'city') {
    const A = k === 'city' ? ['#ffd24a', '#ff5a3a', '#ffffff', s1] : ['#ff5ab0', '#6ad0ff', '#ffe04a', '#ffffff', '#a45aff']; full(mix(s0, '#000000', .45), mix(s0, '#000000', .1)); if (k === 'city') { for (const [q, t] of [[.62, .25], [.44, .55]]) for (let i = 0; i < 15; i++) { const bw = w * (.05 + R() * .06), X = x + w * (i / 14 * 1.1 - .08), bh = h * q * (.5 + R() * .6), c = mix(s0, '#000000', t + R() * .2); brush(g, [[X, base + h * .08], [X + bw * .04, base - bh]], bw, c, R, { a: 1, dry: .08, U }); for (let j = 0; j < 26 * N; j++) { g.globalAlpha = .35 + R() * .65; g.fillStyle = ['#ffe9a0', '#ffc05a', '#fff8dc', s1][R() * 4 | 0]; g.fillRect(X - bw * .4 + (R() * 7 | 0) * bw * .12, base - bh + (R() * 20 | 0) * bh / 20, bw * .07, bh * .022); } g.globalAlpha = 1; } for (let i = 0; i < 26; i++) { const r = h * (.012 + R() * .04); g.globalAlpha = .25 + R() * .35; g.fillStyle = A[R() * 4 | 0]; g.beginPath(); g.arc(x + R() * w, base - R() * h * .24, r, 0, TAU); g.fill(); } g.globalAlpha = 1; } else rays(g, Z, x, y, w, h, R, [s0, mix(s0, s1, .35), mix(s0, '#000000', .4), mix(s0, '#6a2ad0', .5)], 120 * N | 0, { wd: [20, 110], a: [.35, .7] });
    ground([mix(s0, '#000000', .7), mix(s0, '#000000', .5), mix(gr, '#000000', .3), mix(s1, s0, .55)], 80); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, c = A[i % A.length], o = (R() - .5) * h * .9, X = Z.vp[0], Y = Math.max(y - h * .5, Math.min(y + h * 1.5, Z.vp[1])), ex = X < Z.C[0] ? x + w * 1.1 : x - w * .1, ey = Z.C[1] + o + h * .15, P = [[X, Y], [lerp(X, ex, .5), lerp(Y, ey, .5) - s * h * (.1 + R() * .4)], [ex, ey]]; for (const [lw, al] of [[22, .07], [9, .16], [3, .65]]) { g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = lw * U * (.5 + R()); g.beginPath(); g.moveTo(...P[0]); g.quadraticCurveTo(...P[1], ...P[2]); g.stroke(); } } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  if (k === 'studio') { const [a, b] = p.col; full('#08090d', '#15161c'); soft(g, Z.C[0], Z.C[1] - h * .3, w * .62, a, .75, .6); soft(g, Z.C[0] - dir[0] * w * .2, Z.C[1] - h * .34, w * .3, b, .5, .6); for (let i = 0; i < 26; i++) { const o = (R() - .5) * h * 1.1; brush(g, [[x - w * .1, Z.C[1] + o - h * .2 - dir[1] / dir[0] * w * .3], [x + w * 1.1, Z.C[1] + o - h * .2 + dir[1] / dir[0] * w * .3]], (2 + R() * R() * 40) * U, R() > .5 ? a : '#05060a', R, { a: .18 + R() * .3, dry: .7, U }); } const q = g.createLinearGradient(0, base - h * .06, 0, y + h); q.addColorStop(0, 'rgba(8,9,13,0)'); q.addColorStop(.18, 'rgba(8,9,13,.95)'); q.addColorStop(.5, fade(mix(a, '#0a0a10', .72), 1)); q.addColorStop(1, '#050608'); g.fillStyle = q; g.fillRect(x, base - h * .06, w, y + h - base + h * .06); if (kit.id === 'k17') speck(130, ['#ffffff', b], 0, 1, 0, .5, 3); }
  if (k === 'peak' || k === 'canyon' || k === 'sky' || k === 'steam') {
    const sky = { peak: ['#1c4c9c', '#5a98d4', '#cfe6f6'], canyon: ['#2c7cb4', '#8cc4d8', '#fbe9c0'], sky: ['#0e4aa8', '#3c8cdc', '#b8e0fa'], steam: ['#3c3a50', '#c0705a', '#fbd08a'] }[k]; full(sky[0], sky[2]); wash(sky, y - h * .02, k === 'sky' ? y + h : base + h * .05, 70, .14, .8); if (k === 'steam') soft(g, x + w * .25, base, w * .5, '#fff0b0', .9, .7);
    if (k === 'peak') { mount(x + w * .8, y + h * .1, w * .34, base + h * .08, '#7ea6da', '#22407a', '#ffffff'); mount(x + w * .2, y + h * .24, w * .36, base + h * .08, '#6c98d0', '#1c3870', '#ffffff'); mount(x + w * .52, y + h * .32, w * .26, base + h * .08, '#5c84bc', '#163060', '#f4faff'); }
    if (k === 'canyon') { for (const [a, b, c] of [[.12, .2, .15], [.88, .12, .19], [.6, .34, .1], [.36, .38, .08]]) { const X = x + w * a, T = y + h * b, hw = w * c; for (let i = 0; i < 40; i++) { const t = R(), l = X - hw + hw * 2 * t, c0 = t < .6 ? mix('#e8955a', '#ffd090', R() * .6) : mix('#8a4428', '#4a2420', R() * .6), tp = T + (R() * R() * h * .05); brush(g, [[l, tp], [l + (t - .5) * hw * .2, (tp + base) / 2], [l + (t - .5) * hw * .55, base + h * .06]], hw * .16, c0, R, { a: .95, dry: .25, U }); } for (let i = 1; i < 7; i++) brush(g, [[X - hw * (1 + i * .03), lerp(T, base, i / 7)], [X + hw * (1 + i * .03), lerp(T, base, i / 7 + .02)]], h * .012, '#7a3820', R, { a: .5, dry: .7, U }); } }
    if (k === 'sky') { for (const [a, b, c] of [[.1, .82, 1.5], [.9, .88, 1.7], [.5, .98, 1.9], [.82, .3, .8], [.2, .4, .7], [.3, .92, 1.4], [.7, .95, 1.5]]) billow(g, x + w * a, y + h * b, h * .15 * c, ['#7cb0e0', '#dceefa', '#ffffff'], R, 34); rays(g, Z, x, y, w, h, R, ['#ffffff', '#d4ecfc', '#ffffff'], 60 * N | 0, { wd: [2, 14], a: [.4, .9] }); }
    if (k === 'steam') { ground(['#3a3230', '#6a5a4c', '#a8846a', '#241e20', '#e0a86a'], 90); const D = -Math.sign(dir[0] || 1); for (let i = 0; i < 15; i++) { const t = i / 14; billow(g, Z.C[0] + D * w * (t * .72 - .12), y + h * (.24 - t * .1 + R() * .16 + t * t * .16), h * (.08 + t * .13), ['#6e6a78', '#d2ccd0', '#fffaf0'], R, 24); } }
    else if (k !== 'sky') { const O = k === 'peak' ? ['#ffffff', '#cfe0f2', '#8fb0d8', '#eaf2fb', '#5a7cb0'] : ['#d9843a', '#f0b468', '#a8552a', '#ffd898', '#7a3820']; for (let i = 0; i < 8; i++) billow(g, x + w * (i / 7), base + h * (.05 - R() * .03), h * (.045 + R() * .03), [O[2], O[1], O[k === 'peak' ? 0 : 3]], R, 14, .7); ground(O, 110); speck(k === 'peak' ? 240 : 120, O, 0, 1, k === 'peak' ? 0 : .5, 1, 8); }
  }
  g.restore();
}
// 接地の影と、4つの車輪が蹴り上げるもの。front: 車の手前にかぶる分
export function kick(g, x, y, w, h, kit, Z, front) {
  const k = PLAN[kit.id].p, R = rng(kit.no * 331 + (front ? 3 : 7)), U = w / 1000, C = { sand: ['#b8741c', '#e8ac3c', '#fbe3a4'], field: ['#8a6a34', '#c9a860', '#f2e2b0'], canyon: ['#a8552a', '#e89a50', '#ffe0ac'], mud: ['#3c2a1a', '#7a5a34', '#b8946a'], peak: ['#8fb0d8', '#dce8f6', '#ffffff'], splash: ['#3a9ccc', '#b4e2f4', '#ffffff'], flame: (PLAN[kit.id].col || ['#c81c10', '#f58416', '#ffe04a']), steam: ['#6e6a78', '#c4bcc0', '#fff6ea'], bolt: ['#3c50a0', '#8ca4f0', '#fff6c0'] }[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (!front && k !== 'sky') { const c = k === 'brush' || k === 'sand' || k === 'field' ? '#2a1a10' : '#04040a', P = [Z.foot[0], Z.foot[1], Z.foot[3], Z.foot[2]], M = [Z.C[0], Z.C[1]]; for (const [s, a] of [[1.3, .22], [1.18, .35], [1.06, .55], [.92, .6]]) { g.fillStyle = fade(c, a); g.beginPath(); const q = P.map(([X, Y]) => [M[0] + (X - M[0]) * s, M[1] + (Y - M[1]) * s + h * .012]); for (let i = 0; i < 4; i++) { const a0 = q[i], b0 = q[(i + 1) % 4], m = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2]; i ? 0 : g.moveTo((q[3][0] + a0[0]) / 2, (q[3][1] + a0[1]) / 2); g.quadraticCurveTo(a0[0], a0[1], m[0], m[1]); } g.fill(); } }
  if (C) { const D = Z.dir, near = Z.foot.map((p, i) => [p, i]).sort((a, b) => b[0][1] - a[0][1]); for (const [[X, Y], i] of front ? near.slice(0, 3) : near) for (let n = 0; n < (front ? 13 : 60); n++) { const t = R(), d = Math.pow(R(), 1.4) * w * (front ? .1 : .3), sp = (R() - .5) * 1.5, bx = -D[0] + sp * .7, by = -D[1] * .6 - .25 - R() * .7, l = Math.hypot(bx, by), px = X + bx / l * d, py = Y + by / l * d * (front ? .45 : .75), s = w * (front ? .008 : .02) * (.6 + d / w * 7 * R() + R()), c = t < .3 ? C[0] : t < .7 ? C[1] : C[2]; brush(g, [[px, py], [px + bx / l * s * 1.4, py + by / l * s * 1.9 - s * .3], [px + bx / l * s * 2.6 + (R() - .5) * s, py + by / l * s * 1.6]], s * 1.1, c, R, { a: front ? .5 : .62, dry: .7, taper: .3, U }); if (R() > .45) drop(g, px + bx * s * 3, py + by * s * 3.4, (1 + R() * R() * 7) * U, Math.atan2(by, bx), c); } }
  g.restore();
}
// 照り返しの星
export const twinkle = (g, x, y, r) => { g.save(); g.translate(x, y); const q = g.createRadialGradient(0, 0, 0, 0, 0, r * .7); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.fillStyle = '#fff'; for (const a of [.12, .12 + Math.PI / 2]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, r * .035, r, 0); g.quadraticCurveTo(0, -r * .035, -r, 0); g.fill(); g.restore(); } g.restore(); };
