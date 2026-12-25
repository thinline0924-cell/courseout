// 作業台。車を部品ごとにばらして、まわりのマットに並べる。寸法は mm、前が +x、画面の手前が +z
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS } from '../data/parts.js';
import { shell, hasBody } from './bodies.js';
import { metal, group, mesh, chassisMesh, wheel, roller, screw, sponge, weight, pole, stayPlate, shaftMesh, bearing, bake, fitMotor, fitBats, fitGears, axleAt, slab, carbonMat, stabHead, flapMesh, euroMesh } from './partmesh.js';

const V = THREE.Vector3, Q = THREE.Quaternion, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ez = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
// ばらす順。組むときは逆
export const SLOTS = ['flap', 'stab', 'fu', 'ru', 'ms', 'body', 'damp', 'rr', 'fr', 'rb', 'fb', 'euro', 'stay', 'tire', 'rim', 'shaft', 'axle', 'bat', 'motor', 'gear'];
// その部品を外す前に、外しておかないと手が届かない物
const NEED = { bat: ['body'], motor: ['body'], gear: ['body'], rim: ['tire'], shaft: ['tire', 'rim'], axle: ['shaft'], stay: ['fr', 'rr', 'euro'], euro: ['fr', 'rr'], fr: ['fu', 'stab'], rr: ['ru', 'stab'], fu: ['stab'], ru: ['stab'], ms: ['stab'], body: ['flap'] };
// 並べる場所 [x, z] と、札を付ける手前の端 z
export const SPOT = { body: [-78, -118, -74], tire: [44, -118, -74], rim: [116, -118, -74], fr: [205, -118, -92], fu: [205, -62, -38], stab: [205, -8, 16], stay: [205, 88, 142], fb: [132, -46, -18], ms: [132, 4, 28], euro: [132, 60, 84], rr: [-205, -118, -92], ru: [-205, -62, -38], damp: [-205, -4, 26], rb: [-132, -20, 10], flap: [-195, 100, 146], motor: [-112, 106, 128], bat: [-58, 106, 128], gear: [10, 106, 128], shaft: [82, 98, 110], axle: [82, 132, 144], chassis: [0, 0, 62] };
export const FIELD = { w: 486, h: 326, z: 6 };
// 縦長の画面のときの並べ方
const TALL = { body: [-72, -194, -150], tire: [42, -194, -156], rim: [112, -194, -156], rr: [-126, -122, -96], fr: [126, -122, -96], ru: [-126, -72, -48], fu: [126, -72, -48], rb: [-126, -18, 12], fb: [126, -18, 12], damp: [-126, 44, 74], stab: [126, 42, 66], ms: [-62, 58, 82], euro: [24, 62, 84], stay: [130, 134, 188], motor: [-126, 116, 136], bat: [-64, 116, 136], gear: [22, 116, 136], flap: [-86, 200, 250], shaft: [38, 180, 194], axle: [38, 222, 236], chassis: [0, -46, 14] }, TF = { w: 312, h: 494, z: 10 };
const flat = s => new Q().setFromAxisAngle(new V(1, 0, 0), s * -Math.PI / 2), turn = a => new Q().setFromAxisAngle(new V(0, 1, 0), a), none = new Q();

export class Bench {
  constructor(snd) { this.g = new THREE.Group(); this.g.scale.setScalar(.001); this.g.visible = false; this.off = new Set(); this.items = new Map(); this.keys = {}; this.gone = []; this.snd = snd; this.wide = 0; this.last = 0; this.tall = false; }
  get spot() { return this.tall ? TALL : SPOT; }
  get field() { return this.tall ? TF : FIELD; }
  // 画面の縦横が変わったら、並べ直す
  shape(tall) { if (tall === this.tall) return; this.tall = tall; for (const [slot, L] of this.items) for (const it of L) { it.B.x += this.spot[slot][0] - it.at[0]; it.B.z += this.spot[slot][1] - it.at[1]; it.at = this.spot[slot]; this.pose(it); } this.moved = true; }
  // 部品を作る。返り値は [物, 引き抜く向き, 並べる向き, 並べる位置のずれx, z] の列
  make(slot, s) {
    const P = s.parts, m = s.cfg, d = s.dim, c = P.chassis, L = [], put = (o, x, y, z, pull = [0, 30, 0], rot = none, dx = 0, dz = 0, spin = 0) => { const h = new THREE.Group(); o.position.set(x, y, z); h.add(o); L.push({ h, pull, rot, dx, dz, spin }); }, corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (slot === 'body') { const b = shell(m, P.body.id, P.body.name, d.r, d.hw); put(b, 0, Math.max(0, d.r - 13) + Math.max(0, d.r - 16.6), 0, [0, 60, 0]); }
    else if (slot === 'chassis') put(chassisMesh(c, d, null, null, null, P.resin, false), 0, 0, 0);
    else if (slot === 'motor') { const q = fitMotor(c, d, P.motor); put(group(q), 0, 0, 0, [0, 50, 0], c.pos === 'mid' ? none : turn(Math.PI / 2)); }
    else if (slot === 'bat') fitBats(c, d, P.bat).forEach((q, i) => put(group(q), 0, 0, 0, [0, 50, 0], none, 0, i ? -9 : 9));
    else if (slot === 'gear') { const l = fitGears(c, d, P.gear), n = l.length; l.forEach((q, i) => { const rod = q.isMesh; put(group(q), 0, 0, 0, [0, 45, 0], rod ? none : c.pos === 'mid' && (i % 3) === 2 ? new Q().setFromAxisAngle(new V(0, 0, 1), Math.PI / 2) : flat(1), rod ? 0 : (i % Math.ceil((n - (n % 2)) / 2) - (Math.ceil((n - (n % 2)) / 2) - 1) / 2) * 17, rod ? 16 : i < n / 2 - .5 ? -9 : 7); }); }
    else if (slot === 'tire' || slot === 'rim') corners.forEach(([a, b], i) => put(wheel(P.tire, P.comp, PAINTS[m.c3][0], b, P.rim, slot), a * d.hw, d.r, b * (a > 0 ? d.tzf : d.tzr), [0, 0, b * 42], flat(b), a * (slot === 'tire' ? d.r + 2 : 13), b * (slot === 'tire' ? d.r + 2 : 13)));
    else if (slot === 'shaft') [1, -1].forEach(a => put(shaftMesh(P.shaft, 2 * (a > 0 ? d.tzf : d.tzr)), a * d.hw, d.r, 0, [0, 0, 60], turn(Math.PI / 2), 0, a * 6));
    else if (slot === 'axle') axleAt(c, d).forEach(([x, y, z], i) => put(bearing(P.axle), x, y, z, [0, 0, Math.sign(z) * 26], flat(Math.sign(z)), (i % 2 ? 1 : -1) * 6, (i < 2 ? -1 : 1) * 6));
    else if (slot === 'fr') [1, -1].forEach(b => put(group(roller(P.fr), screw(10, metal())), d.fx, d.fy, b * d.frz, [0, 34, 0], none, 0, b * (P.fr.d / 2 + 2), 14));
    else if (slot === 'rr') [1, -1].forEach(b => put(group(roller(P.rr), screw(10, metal())), d.rx, d.ry, b * d.rrz, [0, 34, 0], none, 0, b * (P.rr.d / 2 + 2), 14));
    else if ((slot === 'fu' || slot === 'ru') && P[slot].d) [1, -1].forEach(b => { const x = slot === 'fu' ? d.fx : d.rx, z = b * (slot === 'fu' ? d.fuz : d.ruz), r = P[slot].d / 2 + 2; put(group(roller(P[slot]), screw(10, metal())), x, 37, z, [0, 30, 0], none, -r, b * r, 14); put(pole(30), x, 25, z, [0, 44, 0], new Q().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2), b * 5 + r + 6, 0, 14); });
    else if (slot === 'ms' && P.ms.d) [1, -1].forEach(b => { put(group(roller(P.ms), screw(10, metal())), 0, 14, b * d.mz, [0, 30, b * 12], none, -10, b * (P.ms.d / 2 + 2), 14); put(mesh(slab(11, d.mz - 24, 1.8, 3), carbonMat()), 0, 10.4, b * (d.mz + 28) / 2, [0, 18, b * 20], none, 8 + b * 6, 0); });
    else if (slot === 'stab' && P.stab.g) s.stabs.forEach(([x, y, z], i) => { const n = s.stabs.length, o = group(stabHead(P.stab)); if (y > 20) { const q = pole(y - 9); q.position.y = (9 - y) / 2; o.add(q); } put(o, x, y, z, [0, y > 20 ? 44 : 30, 0], y > 20 ? flat(1) : none, (i - (n - 1) / 2) * (n > 4 ? 8 : 11), y > 20 ? 0 : -14); });
    else if (slot === 'flap' && s.fl) { const f = s.fl; put(flapMesh(P.flap, f), f.hx, f.hy, 0, [0, 60, 0]); }
    else if (slot === 'euro' && P.euro.g) { const l = P.euro.r ? 1 : 0; put(euroMesh(P.euro, d.frz, 1), d.fx, 11.6, 0, [26, 24, 0], turn(Math.PI / 2), 0, l * -12); if (l) put(euroMesh(P.euro, d.rrz, -1), d.rx, 11.6, 0, [-26, 24, 0], turn(Math.PI / 2), 0, 12); }
    else if (slot === 'stay' && P.stay.g) { put(stayPlate(P.stay, 2 * d.frz + 9), d.fx - 1, 10.6, 0, [26, 20, 0], none, 7, 0); if (c.stay) put(stayPlate(P.stay, 2 * d.rrz + 9), d.rx + 1, 10.6, 0, [-26, 20, 0], none, -7, 0); }
    else if (slot === 'fb' && P.fb.mu) put(sponge(P.fb, 46), d.pf, m.gap + 1.7, 0, [30, 0, 0]);
    else if (slot === 'rb' && P.rb.mu) put(sponge(P.rb, 46), d.pr, m.gap + 1.7, 0, [-30, 0, 0]);
    else if (slot === 'damp' && P.damp.g) {
      const R = (P.damp.mat === 'brass' || P.damp.mat === 'dark' ? 3 : 4) + P.damp.g * .16, dy = d.r + 12, at = m.dpos === 0 ? [[d.rx + 4, dy + 6, 0]] : m.dpos === 1 ? [[0, dy - 4, 46], [0, dy - 4, -46]] : [[d.fx - 10, dy, 0]], w = m.dpos === 1 ? 7 : 11;
      for (const [x, y, z] of at) { put(weight(R, w, P.damp.mat), x, y, z, [0, 40, 0], none, 0, Math.sign(z) * 14, 14); put(pole(), x, y + 2, z, [0, 46, 0], new Q().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2), 18, Math.sign(z) * 14 * .6, 14); } if (m.dpos === 1) put(mesh(slab(8, 102, 1.8, 3.5), carbonMat()), 0, dy - 17, 0, [0, 40, 0], none, -20, 0);
    }
    return L;
  }
  // 変わった所だけ作り直す。並べてある部品を替えたら、古い方は脇へよけ、新しい方が上から降りてくる
  load(spec) {
    const P = spec.parts, m = spec.cfg, D = Object.values(spec.dim).map(v => v.toFixed(2)).join(), K = { body: [P.body.id, m.c1, m.c2, m.c3, m.pat, m.fin, m.num, hasBody(P.body.id)], chassis: [P.chassis.id, P.resin.id], motor: [P.motor.id], bat: [P.bat.id], gear: [P.gear.id], tire: [P.tire.id, P.comp.id], rim: [P.rim.id, m.c3], shaft: [P.shaft.id], axle: [P.axle.id], fr: [P.fr.id], rr: [P.rr.id], fu: [P.fu.id], ru: [P.ru.id], ms: [P.ms.id], stab: [P.stab.id], flap: [P.flap.id], euro: [P.euro.id], stay: [P.stay.id], fb: [P.fb.id], rb: [P.rb.id], damp: [P.damp.id, m.dpos] };
    this.spec = spec; for (const slot of ['chassis', ...SLOTS]) {
      const own = K[slot].join(), key = own + '|' + D; if (this.keys[slot] === key) continue; const fresh = this.keys[slot] && this.keys[slot].split('|')[0] !== own; this.keys[slot] = key;
      for (const it of this.items.get(slot) || []) { if (fresh && this.off.has(slot) && it.t > .5) { it.v = new V(it.B.x * .5, 0, it.B.z * .5 - 30); it.life = 0; this.gone.push(it); } else this.drop(it); }
      const L = this.make(slot, spec), at = this.spot[slot]; for (const it of L) { it.at = at;
        const { h } = it, o = h.children[0]; if (o.isMesh ? slot !== 'body' : true) bake(h); h.updateMatrixWorld(true); // 置き場所の計算は、まだどこにも付いていない状態で行う
        const b = new THREE.Box3().setFromObject(h), c = b.isEmpty() ? new V() : b.getCenter(new V()); for (const k of h.children) k.position.sub(c); it.A = c; h.quaternion.copy(it.rot); h.updateMatrixWorld(true); const f = new THREE.Box3().setFromObject(h); it.B = new V(at[0] + it.dx, b.isEmpty() ? 0 : -f.min.y + .3, at[1] + it.dz); it.slot = slot; it.t = it.goal = this.off.has(slot) ? 1 : 0; it.wait = 0; it.fall = fresh && it.t ? 1 : 0; h.userData.slot = slot; this.g.add(h); this.pose(it);
      } this.items.set(slot, L);
    } this.moved = true;
  }
  drop(it) { it.h.removeFromParent(); it.h.traverse(q => { if (q.isMesh && it.slot !== 'body') q.geometry.dispose(); if (q.isMesh && q.material.map && !q.material.map.userData.keep) q.material.map.dispose(); }); }
  pose(it) { const { h, A, B, t } = it, e = ez(cl((t - .22) / .78)), k = Math.sin(Math.PI * Math.min(1, t * 1.02)), a = cl(t / .3), p = it.pull, hold = ez(a) * (1 - e), up = it.fall ? it.fall * it.fall * 90 : 0; h.position.set(mix(A.x, B.x, e) + p[0] * hold, mix(A.y, B.y, e) + p[1] * hold + k * 34 + up, mix(A.z, B.z, e) + p[2] * hold); h.quaternion.copy(none).slerp(it.rot, e); if (it.spin && t < 1 && t > 0) h.rotateY(it.spin * (1 - t)); }
  // 外す・付ける。手前に邪魔な物があれば、それも一緒に
  take(slot, w = { n: 0 }) { if (slot === 'chassis') return this.takeAll(); if (this.off.has(slot)) return; for (const q of NEED[slot] || []) this.take(q, w); this.off.add(slot); this.send(slot, 1, w); }
  fit(slot, w = { n: 0 }) { if (!this.off.has(slot)) return; for (const q in NEED) if (NEED[q].includes(slot)) this.fit(q, w); this.off.delete(slot); this.send(slot, 0, w); }
  takeAll() { const w = { n: 0 }; for (const s of SLOTS) this.take(s, w); }
  fitAll() { const w = { n: 0 }; for (const s of [...SLOTS].reverse()) this.fit(s, w); }
  send(slot, goal, w) { const L = this.items.get(slot) || []; L.forEach((it, i) => { it.goal = goal; it.wait = w.n + i * .045; it.rang = false; }); if (L.length) w.n += L.length * .045 + .07; }
  get open() { return this.off.size > 0; }
  get busy() { if (this.gone.length) return true; for (const L of this.items.values()) for (const it of L) if (it.t !== it.goal || it.fall) return true; return false; }
  click(n) { const t = performance.now(); if (t - this.last > 55) { this.last = t; this.snd?.(n); } }
  update(dt) {
    let mv = this.moved; this.moved = false; for (const L of this.items.values()) for (const it of L) {
      if (it.fall) { it.fall = Math.max(0, it.fall - dt * 3.2); if (!it.fall) this.click('put'); this.pose(it); mv = true; } if (it.t === it.goal) continue; mv = true; if ((it.wait -= dt) > 0) continue; if (!it.rang) { it.rang = true; if (it.goal) this.click('pick'); }
      it.t = it.goal ? Math.min(1, it.t + dt / .62) : Math.max(0, it.t - dt / .5); if (it.t === it.goal) this.click(it.goal ? 'put' : 'snap'); this.pose(it);
    }
    for (const it of [...this.gone]) { mv = true; it.life += dt * 2.4; it.h.position.addScaledVector(it.v, dt * 3.5); it.h.position.y += Math.cos(it.life * 3) * dt * 160; it.h.scale.setScalar(Math.max(.01, 1 - it.life)); if (it.life >= 1) { this.gone.splice(this.gone.indexOf(it), 1); this.drop(it); } } return mv;
  }
  // 画面のどの部品を押したか。細い物も押せるよう、少しまわりも探す
  hit(x, y, cam, px) { const r = new THREE.Raycaster(); this.g.updateMatrixWorld(true); for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [16, 0], [-16, 0], [0, 16], [0, -16]]) { r.setFromCamera(new THREE.Vector2(x + a * px[0], y + b * px[1]), cam); const q = r.intersectObject(this.g, true)[0]; if (q) { let o = q.object; while (o && !o.userData.slot) o = o.parent; if (o && !(a || b) || o && o.userData.slot !== 'chassis') return o.userData.slot; } } return null; }
  has(slot) { return (this.items.get(slot) || []).length > 0; }
}
