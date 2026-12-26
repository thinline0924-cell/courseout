// 動く仕掛け: ローラーを逃がす AT・スライド・ユーロと、丁番で揺れる提灯・ローリヤ。
// どれも「動かない台」と「動く腕」に分けて作り、drive() と swing() で腕を動かす。寸法 mm。e は外向き(前 1 / 後ろ -1)
import * as THREE from '../../vendor/three.module.min.js';
import { metal, plastic, rubber, carbonMat, mesh, group, slab, poly, rod, lathe, pole, spring, screw, weight, stayMat, clearPlate, bake } from './partmesh.js';

const put = (g, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; }, named = (o, n) => { o.name = n; return o; };
const cyl = (r, h, m, n = 24) => mesh(new THREE.CylinderGeometry(r, r, h, n), m), nut = (m, r = 2.3, h = 1.9) => cyl(r, h, m, 6), washer = (m, r = 2.8) => lathe2([[1, -.25], [r, -.25], [r, .25], [1, .25]], m), lathe2 = (p, m, n = 24) => mesh(lathe(p, n), m), dark = () => plastic('#17181c', .5);
export const PIVOT = 10.6; // 動く板の高さ。ローラーのすぐ下
const G1 = 11, POST = 9;
// 前から見て左右に長い板。真ん中を広く、先はローラーのねじに合わせて丸く。穴は軽くするためのもの
function beam(w, e, k = 1, th = 1.2) {
  const P = [[-6 * e, 0], [-6 * e, 12], [-4.6 * e, 17], [-4 * e, w - 9], [-4.4 * e, w - 1], [-3.2 * e, w + 3.2], [0, w + 4.5], [3.2 * e, w + 3.2], [4.4 * e, w - 1], [3.4 * e, w - 9], [3.4 * e, 17], [5 * e, 12], [5 * e, 0]], H = [[0, w, 1.1], [0, -w, 1.1]];
  for (const s of [1, -1]) { if (k) H.push([0, s * POST, 2.6]); for (let z = 20; z < w - 7; z += 6.5) H.push([0, s * z, 1.5, 2.3]); }
  return poly([...P, ...P.slice(1, -1).reverse().map(([a, b]) => [a, -b])], th, H, .2);
}
// 1か所ぶんの受け。p 部品, w ローラー軸までの半幅, e 前後, stay 重ねる補強板, top 柱の先の高さの上限
export function euroRig(p, w, e = 1, stay = null, top = 99) {
  const R = new THREE.Group(), L = [], arm = n => { const a = named(new THREE.Group(), n); R.add(a); L.push(a); return a; }, sp = (n, r, len, k, col) => { const q = named(spring(r, len, k, col), n); R.add(q); L.push(q); return q; }, st = metal('#c9ccd0', .24), dk = dark(), by = stay?.g ? 7.4 : 8.7, blue = metal('#3b6fc0', .26), info = { look: p.look, e, w };
  const sole = (l, W) => { put(R, mesh(slab(W, l, 1.7, 3, [[-e * 4.6, 5, 1.1], [-e * 4.6, -5, 1.1]], .25), carbonMat()), -e * 1, by); for (const s of [1, -1]) put(R, screw(5, st), -e * 5.6, by + .9, s * 5); };
  if (p.look === 'at') {
    // 長いねじ2本に板を通し、上からばねで押さえる。壁に当たると板が傾き、ばねが縮む
    const y1 = Math.max(18.5, Math.min(29, top)), len = y1 - 5.5; info.y1 = y1 - 3.6; sole(32, 14); const A = arm('a'); A.position.y = PIVOT;
    A.add(mesh(beam(w, e), p.like ? carbonMat() : metal('#20242b', .42)));
    for (const s of [1, -1]) { put(A, lathe2([[1.3, -.4], [4.2, -.4], [4.2, .5], [3.1, .9], [2.3, 1.9], [1.3, 1.9]], metal('#d2a545', .22), 28), 0, .9, s * POST); put(R, pole(len), 0, y1 - len / 2, s * POST); put(R, nut(blue), 0, by - 1.7, s * POST); put(R, lathe2([[1.2, -.5], [3.3, -.5], [3.3, .1], [2.2, .6], [1.2, .6]], blue, 24), 0, info.y1 - .3, s * POST); put(sp('s' + (s > 0 ? 0 : 1), 2.35, 10, 6, '#dfe2e6'), new THREE.Group()); }
  }
  if (p.look === 'sl') {
    // 溝の付いた枠の中を板が横へすべる。板から立てた耳を、左右のばねが真ん中へ押し戻す
    const al = metal(p.col, .24), A = arm('a'); A.position.y = PIVOT; sole(50, 15);
    for (const x of [1, -1]) { put(R, mesh(slab(1.6, 50, 13.1 - by, .5), dk), x * 6.7, (13.1 + by) / 2 - .4); }
    put(R, mesh(slab(15, 50, 1.3, 3, [[0, 0, 2.6, 9], [-4.6, 19, 1.1], [4.6, 19, 1.1], [-4.6, -19, 1.1], [4.6, -19, 1.1]], .3), al), 0, 12.9);
    for (const s of [1, -1]) { for (const x of [1, -1]) put(R, screw(5, st), x * 4.6, 13.2 - 1.4, s * 19); put(R, mesh(slab(7, 3.2, 6.4, 1, [], .4), al), 0, 16.4, s * 18.4); put(R, lathe2([[1, -.9], [2.1, -.9], [2.3, -.3], [2.3, .7], [1, .9]], st).rotateX(s * Math.PI / 2), 0, 16.6, s * 20.4); }
    put(R, mesh(new THREE.CylinderGeometry(1, 1, 40, 12).rotateX(Math.PI / 2), metal('#eceef1', .12)), 0, 16.6);
    A.add(mesh(beam(w, e, 0), metal('#d5d8dc', .3))); put(A, mesh(slab(4.4, 3.4, 8.4, 1, [], .35), metal('#d5d8dc', .26)), 0, 4.2); put(A, mesh(new THREE.CylinderGeometry(2.5, 2.5, 4.6, 24).rotateX(Math.PI / 2), dk), 0, 6);
    for (const n of ['s0', 's1']) sp(n, 2.1, 10, 7, p.id === 'sls' ? '#3b78c9' : '#dfe2e6').position.y = 16.6;
  }
  if (p.look === 'eu') {
    // 左右の腕が、それぞれの軸で後ろへ逃げる。前へ出した耳どうしを引きばねがつなぎ、もとへ引き戻す
    sole(34, 14); put(R, mesh(slab(9, 33, 1.3, 3.5, [[0, 0, 2.6]], .25), carbonMat()), -e * 3, 12.9);
    for (const s of [1, -1]) { const A = arm('a' + (s > 0 ? 0 : 1)), l = w - G1, W = 4.2; A.position.set(-e * 3, PIVOT, s * G1); const P = [[-W * e, -3], [-W * e, 5], [(3 - 3.8) * e, l - 5], [(3 - 4) * e, l + 1], [3 * e, l + 4.4], [(3 + 4) * e, l + 1], [(3 + 3.4) * e, l - 6], [W * e, 5], [9 * e, 1], [9.4 * e, -2.6], [5 * e, -3.6], [2 * e, -W]].map(([x, z]) => [x, -s * z]); // poly は z が裏返る
      const H = [[3 * e, -s * l, 1.1]]; for (let z = 9; z < l - 6; z += 6) H.push([e * 3 * z / l, -s * z, 1.5, 2]); A.add(mesh(poly(P, 1.4, H, .2), p.id === 'euc' ? carbonMat() : metal(p.col, .3))); put(A, cyl(1, 6.4, st, 12), 7 * e, 3, -s * 1.2); put(A, lathe2([[.9, -.5], [1.9, -.5], [1.9, .5], [.9, .5]], st), 7 * e, 6, -s * 1.2);
      put(R, cyl(3.1, 6, metal('#d2a545', .22)), -e * 3, 10.9, s * G1); put(R, washer(st, 3.4), -e * 3, 13.9, s * G1); put(R, nut(blue, 2.6), -e * 3, 15, s * G1); put(R, cyl(1.1, 4, st, 12), -e * 3, 15, s * G1); }
    sp('s0', 1.7, 10, 8, '#dfe2e6');
  }
  bake(R, L); for (const q of L) if (q.name[0] === 'a') bake(q); R.userData.rig = info; drive(R, 0, 0, 0); return R;
}
const kids = new WeakMap(), kid = R => { let k = kids.get(R); if (!k) { k = {}; for (const c of R.children) if (c.name) k[c.name] = c; kids.set(R, k); } return k; }, AX = new THREE.Vector3(0, 1, 0), T0 = new THREE.Vector3(), T1 = new THREE.Vector3();
const along = (s, a, b, y) => { s.scale.set(1, Math.max(.2, Math.abs(b - a) / 10), 1); s.rotation.x = Math.PI / 2; s.position.set(0, y, (a + b) / 2); };
// a: +z 側のローラーが押し込まれた量, b: -z 側, l: 板が浮いた量(AT だけ)
export function drive(R, a, b, l = 0) {
  const { look, e, w, y1 } = R.userData.rig, k = kid(R), g = a - b;
  if (look === 'at') { const t = -g * .036, A = k.a, up = Math.abs(t) * 13 + l; A.position.set(0, PIVOT + up, -g); A.rotation.x = t; for (const [n, s] of [['s0', 1], ['s1', -1]]) { const y0 = PIVOT + 2.8 + up - s * POST * t, h = Math.max(1.6, y1 - .8 - y0); k[n].position.set(0, y0 + h / 2, s * POST); k[n].scale.y = h / 10; } }
  if (look === 'sl') { k.a.position.z = -g; along(k.s0, 2 - g, 16.8, 16.6); along(k.s1, -16.8, -2 - g, 16.6); }
  if (look === 'eu') { for (const [n, s, v] of [['a0', 1, a], ['a1', -1, b]]) { const A = k[n], t = -e * s * v * .034; A.rotation.y = t; A.position.z = s * (G1 - v * .75); } const P = (A, s, o) => o.set(7 * e, 6, -s * 1.2).applyEuler(A.rotation).add(A.position), p = P(k.a0, 1, T0), q = P(k.a1, -1, T1), s = k.s0; s.position.copy(p).add(q).multiplyScalar(.5); p.sub(q); s.scale.set(1, p.length() / 10, 1); s.quaternion.setFromUnitVectors(AX, p.normalize()); }
}
// その場所のローラーを載せている腕と、腕の元の位置
export const armOf = (R, z) => { const k = kid(R); return k.a || (z > 0 ? k.a0 : k.a1); };
export const armRest = (R, z) => { const { look, e } = R.userData.rig; return look === 'eu' ? [-e * 3, PIVOT, Math.sign(z) * G1] : [0, PIVOT, 0]; };

// ---- 丁番で揺れる物 ----
// f は spec.fl。原点は丁番。foot(x, z) は柱の根元の高さ(丁番からの差)。返す物の中の 'arm' を回す
const knuckle = (R, A, w, y = 0) => { const st = metal('#c9ccd0', .22), br = metal('#aab0b7', .3), n = 5, l = 2 * w / n; put(R, mesh(new THREE.CylinderGeometry(.9, .9, 2 * w + 3, 12).rotateX(Math.PI / 2), st)); for (const s of [1, -1]) put(R, mesh(lathe([[0, -.7], [1.8, -.7], [1.8, .3], [1.1, .8], [0, .8]], 16).rotateX(s * Math.PI / 2), st), 0, 0, s * (w + 1.4)); for (let i = 0; i < n; i++) put(i % 2 ? A : R, mesh(new THREE.CylinderGeometry(2, 2, l - .3, 20).rotateX(Math.PI / 2), br), 0, 0, -w + l * (i + .5)); };
export function flapRig(p, f, foot = () => -14, bare = false) {
  const R = new THREE.Group(), A = named(new THREE.Group(), 'arm'), D = f.dir, L = f.len, k = f.k, st = metal('#c9ccd0', .24), al = metal('#aab0b7', .3), dk = dark(), X = [A]; R.add(A); const cf = p.id === 'lanc' || p.id === 'hikt', W = (r, h, x, y, z) => { put(A, weight(r, h, p.pnt ? '' : 'brass', p.pnt || ''), x, y, z); put(A, screw(h + 5, st), x, y + .4, z); };
  if (k === 'l') {
    // 柱2本に丁番を渡し、腕2本の先に大きな板を付ける。板は自分の重さで寝ていて、跳ねると浮き、着地で上から叩く
    for (const s of [1, -1]) { const y = foot(0, s * 14); put(R, cyl(2.1, -3.2 - y, metal('#3b6fc0', .26), 6), 0, (y - 3.2) / 2, s * 14); put(R, lathe2([[1.8, -.6], [4, -.6], [4.2, 0], [3.4, .7], [1.8, .7]], rubber('#17181c', { roughness: .6 })), 0, y + .4, s * 14); put(R, screw(5, st), 0, -.8, s * 14); }
    put(R, mesh(slab(6.5, 36, 1.5, 2, [[0, 0, 1.6, 8]], .25), al), 0, -2.6); knuckle(R, A, 9.5);
    const x1 = L + 1; put(A, mesh(poly([[1, -9], [6, -16.5], [11, -17.5], [11, 17.5], [6, 16.5], [1, 9]].map(([x, z]) => [x * D, z]), 1.3, [[7 * D, 0, 1.8, 7]], .2), al), 0, 1.4);
    for (const s of [1, -1]) { put(A, mesh(poly([[4, 12.2], [12, 11.6], [x1 - 8, 14.4], [x1 + 3, 14.2], [x1 + 4.5, 17], [x1 + 3, 20], [x1 - 9, 20.2], [12, 17.4], [4, 17]].map(([x, z]) => [x * D, s * z]), 1.6, [[14, 14.6, 1.1], [19, 15.4, 1.6], [24, 16.3, 1.6]].map(([x, z, r]) => [x * D, s * z, r]), .25), carbonMat()), 0, 2.8); for (const x of [6.5, 10]) put(A, screw(5, st), x * D, 2.6, s * 14.6); for (const x of [x1 - 5, x1 + 1.5]) { put(A, screw(6, st), x * D, 3, s * 17); put(A, nut(metal('#3b6fc0', .26), 2, 1.5), x * D, -.6, s * 17); } put(A, lathe2([[0, -2], [2.3, -2], [2.7, -1.2], [2.7, .6], [0, .6]], rubber('#c5281f', { roughness: .6 })), (x1 - 11) * D, .8, s * 17); }
    const O = [[x1 - 8, 0], [x1 - 8, 13], [x1 - 10.5, 18], [x1 - 10.5, 29], [x1 - 7, 33], [x1 + 3, 33], [x1 + 8, 28], [x1 + 11, 16], [x1 + 12, 0]].map(([x, z]) => [x * D, z]), H = []; for (const s of [1, -1]) { H.push([(x1 + 2) * D, s * 24.5, 4.2, 1.5], [(x1 + 2) * D, s * 28.6, 3.4, 1.1]); } H.push([(x1 + 5) * D, 0, 1.6, 8], [x1 * D, 0, 1.6, 8]);
    put(A, mesh(poly([...O, ...O.slice(1, -1).reverse().map(([a, b]) => [a, -b])], 1.2, H, .2), p.id === 'lanc' ? carbonMat() : clearPlate(p.col, .62)), 0, 1.3); if (p.wt) for (const s of [1, -1]) W(4.6, 5, (x1 + 5) * D, -2.2, s * 13);
  }
  if (k === 'h') {
    // 低い所の丁番から後ろへ伸ばした板。左右の重りが上下に揺れる
    for (const s of [1, -1]) { put(R, mesh(slab(8, 2, 10, 1, [], .3), dk), 0, -4.4, s * 14.6); put(R, screw(5, st).rotateX(s * Math.PI / 2), 0, -6.5, s * 15.6); } put(R, mesh(slab(8, 31, 1.6, 1.5, [[0, 0, 1.6, 7]], .25), al), 0, -9); knuckle(R, A, 12);
    const m = p.ks ? plastic(p.col, .4) : carbonMat(), P = [[2, 0], [2, 9], [6, 12.6], [L * .55, 10], [L * .68, 13], [L * .68, 25], [L * .74, 28], [L * .94, 28], [L, 25], [L, 0]].map(([x, z]) => [x * D, z]), H = [[L * .42 * D, 0, 4.2, 5.4]]; for (const s of [1, -1]) H.push([L * .84 * D, s * 6, 2, 3]);
    put(A, mesh(poly([...P, ...P.slice(0, -1).reverse().map(([a, b]) => [a, -b])], 1.6, H, .3), cf ? carbonMat() : m), 0, 1.9); if (p.wt) for (const s of [1, -1]) { W(5.4, 6.6, L * .84 * D, 6.1, s * 19); put(A, nut(metal('#3b6fc0', .26), 2.2, 1.6), L * .84 * D, .2, s * 19); }
    if (p.ks) for (const s of [1, -1]) { put(R, pole(22), D * 7.5, 2, s * 8); const q = named(spring(2.3, 10, 6, p.id === 'hikt' ? '#8fa6d8' : '#dfe2e6'), 's' + (s > 0 ? 0 : 1)); put(R, q, D * 7.5, 0, s * 8); X.push(q); }
    for (const s of [1, -1]) put(R, lathe2([[0, -1.6], [2.4, -1.6], [2.4, 0], [0, .3]], rubber('#c5281f', { roughness: .6 })), D * 5, -1, s * 4);
  }
  if (k === 'b' && !bare) { // ボディを留める丁番。揺れるのはボディのほう。車に付いているときは、ボディの内側に隠れるので描かない(bare)
    for (const s of [1, -1]) { put(R, mesh(poly([[-3.4, 2.6], [3.4, 2.6], [6.5, -9], [-6.5, -9]], 1.6, [[0, -4.6, 1.7]], .25).rotateX(Math.PI / 2), dk), 0, 0, s * 15); put(R, mesh(slab(13, 8, 1.4, 1.5, [[-4, 0, 1.1], [4, 0, 1.1]], .25), dk), 0, -8.8, s * 12.2); for (const x of [4, -4]) put(R, screw(5, st), x, -8, s * 12.2);
      const sp = metal('#dfe2e6', .2); for (let i = 0; i < 5; i++) put(R, mesh(new THREE.TorusGeometry(2.7, .38, 6, 24), sp), 0, 0, s * (6.6 + i * .8)); put(R, mesh(rod([0, 2.7, 0], [9 * D, 3.4, 0], .38), sp), 0, 0, s * 6.6);
      put(A, mesh(poly([[1, -4], [9, -4], [13, -1.5], [13, 1.5], [9, 4], [1, 4]].map(([x, z]) => [x * D, z]), 1.2, [[5 * D, 0, 1.1], [10 * D, 0, 1.1]], .2), metal('#d2a545', .24)), 0, 2, s * 9.5); for (const x of [5, 10]) put(A, screw(4, st), x * D, 2.2, s * 9.5); }
    knuckle(R, A, 13);
  }
  R.userData.flap = { k, D, turn: D / (L * .75), sp: X.length > 1 ? 1 : 0 }; bake(R, X); bake(A); swing(R, 0); return R;
}
// z: 重りが浮いた量(mm)
export function swing(R, z) { const { D, turn, sp } = R.userData.flap, k = kid(R); k.arm.rotation.z = z * turn; if (sp) { const y0 = 2.9 + 7.5 * Math.abs(z * turn), h = Math.max(1.6, 9.6 - y0); for (const n of ['s0', 's1']) { k[n].position.y = y0 + h / 2; k[n].scale.y = h / 10; } } }

// ---- 見本の動き ----
// AT の板は、下から突き上げられると、ばねを縮めて浮く。vy は車の上下の速さ(m/s)
export function jog(R, a, b, vy, dt) {
  if (R.userData.rig.look === 'at') { const q = R.jog ??= { z: 0, v: 0, y: vy }; const d = vy - q.y; q.y = vy; if (d > .12) q.v = Math.min(420, q.v + d * 260); if (q.z || q.v) { const n = Math.min(8, Math.ceil(dt / .004)), h = Math.min(dt, .04) / n; for (let i = 0; i < n; i++) { q.v += (-3600 * q.z - 34 * q.v - 900) * h; q.z += q.v * h; if (q.z < 0) { q.z = 0; q.v = q.v < -60 ? -q.v * .3 : 0; } if (q.z > 4.5) { q.z = 4.5; q.v = 0; } } } drive(R, a, b, q.z); } else drive(R, a, b);
}
// 手で押して離したときの動き。t 秒 → [右の逃げ, 左の逃げ, 浮き]。m は動く幅(mm)
export const LONG = 3.4;
export function sway(look, m, t, late = 0) {
  t -= late; if (t < 0 || t > LONG) return [0, 0, 0]; const env = Math.min(1, t * 5) * Math.min(1, (LONG - t) * 1.6), s = Math.sin(t * 6.6);
  if (look === 'eu') return [Math.max(0, s) * m * env, Math.max(0, Math.sin(t * 6.6 - 1.9)) * m * env, 0]; return [Math.max(0, s) * m * env, Math.max(0, -s) * m * env, look === 'at' && t > 2 ? Math.abs(Math.sin((t - 2) * 8)) * 3 * env : 0];
}
// 重りや板を、下から跳ね上げたときの高さ(mm)
export const hop = (st, t) => { let h = st * .8, u = t - .15; for (let i = 0; i < 6 && u >= 0; i++) { const T = .3 + .28 * Math.sqrt(h / st); if (u < T) { const x = u / T; return 4 * h * x * (1 - x); } u -= T + (i ? 0 : .06); h *= .62; } return 0; };
