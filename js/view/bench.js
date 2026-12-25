// 作業台。車を部品ごとにばらして、まわりのマットに並べる。寸法は mm、前が +x、画面の手前が +z
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS } from '../data/parts.js';
import { shell, hasBody, dodge } from './bodies.js';
import { fitSound } from '../ui/sound.js';
import { metal, group, mesh, chassisMesh, wheel, roller, screw, sponge, weight, pole, damperSize, damperPlate, dye, bolts, idOf, stayPlate, shaftMesh, bearing, bake, fitMotor, fitBats, fitGears, axleAt, slab, carbonMat, stabHead, flapMesh, euroMesh } from './partmesh.js';

const V = THREE.Vector3, Q = THREE.Quaternion, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ez = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
// ばらす順。組むときは逆
export const SLOTS = ['flap', 'stab', 'fu', 'ru', 'ms', 'body', 'damp', 'rr', 'fr', 'rb', 'fb', 'euro', 'stay', 'tire', 'rim', 'shaft', 'axle', 'bat', 'motor', 'gear'];
// その部品を外す前に、外しておかないと手が届かない物
const NEED = { bat: ['body'], motor: ['body'], gear: ['body'], rim: ['tire'], shaft: ['body', 'tire', 'rim'], axle: ['body', 'shaft'], stay: ['fr', 'rr', 'euro'], euro: ['fr', 'rr'], fr: ['fu', 'stab'], rr: ['ru', 'stab'], fu: ['stab'], ru: ['stab'], ms: ['stab'], body: ['flap'] };
// 並べる場所 [x, z] と、札を付ける手前の端 z
export const SPOT = { body: [-78, -118, -74], tire: [44, -118, -74], rim: [116, -118, -74], fr: [205, -118, -92], fu: [205, -62, -38], stab: [205, -8, 16], stay: [205, 88, 142], fb: [132, -46, -18], ms: [132, 4, 28], euro: [132, 60, 84], rr: [-205, -118, -92], ru: [-205, -62, -38], damp: [-205, -4, 26], rb: [-132, -20, 10], flap: [-195, 100, 146], motor: [-112, 106, 128], bat: [-58, 106, 128], gear: [10, 106, 128], shaft: [82, 98, 110], axle: [82, 132, 144], chassis: [0, 0, 62] };
export const FIELD = { w: 486, h: 326, z: 6 };
// 縦長の画面のときの並べ方
const TALL = { body: [-72, -194, -150], tire: [42, -194, -156], rim: [112, -194, -156], rr: [-126, -122, -96], fr: [126, -122, -96], ru: [-126, -72, -48], fu: [126, -72, -48], rb: [-126, -18, 12], fb: [126, -18, 12], damp: [-126, 44, 74], stab: [126, 42, 66], ms: [-62, 58, 82], euro: [24, 62, 84], stay: [130, 134, 188], motor: [-126, 116, 136], bat: [-64, 116, 136], gear: [22, 116, 136], flap: [-86, 200, 250], shaft: [38, 180, 194], axle: [38, 222, 236], chassis: [0, -46, 14] }, TF = { w: 312, h: 494, z: 10 };
const flat = s => new Q().setFromAxisAngle(new V(1, 0, 0), s * -Math.PI / 2), turn = a => new Q().setFromAxisAngle(new V(0, 1, 0), a), none = new Q(), UP = new V(0, 1, 0), tq = new Q();
// ねじ回し。先が原点、柄が上
let DRV; const driver = () => { DRV ??= [[new THREE.CylinderGeometry(1.5, 1.5, 34, 12).translate(0, 17, 0), new THREE.MeshStandardMaterial({ color: '#d5d8dc', metalness: 1, roughness: .22 })], [new THREE.CylinderGeometry(5.4, 4.2, 9, 8).translate(0, 37, 0), new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .5 })], [new THREE.CylinderGeometry(6.6, 6, 34, 8).translate(0, 58, 0), new THREE.MeshPhysicalMaterial({ color: '#f6c915', roughness: .22, clearcoat: .8 })], [new THREE.SphereGeometry(6.4, 12, 8).scale(1, .5, 1).translate(0, 75, 0), new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .5 })]]; const g = new THREE.Group(); for (const [a, b] of DRV) { const m = new THREE.Mesh(a, b); m.castShadow = true; g.add(m); } return g; };
const SCREWED = new Set(['stay', 'euro', 'flap', 'stab']), HEAVY = { body: 1, motor: 1, bat: .9, chassis: 1, damp: .8, stay: .8 };

export class Bench {
  constructor(snd) { this.g = new THREE.Group(); this.g.scale.setScalar(.001); this.g.visible = false; this.off = new Set(); this.items = new Map(); this.keys = {}; this.gone = []; this.snd = snd; this.wide = 0; this.last = 0; this.tall = false; this.act = null; this.stay = false; this.kick = 0; this.kt = 0; }
  get spot() { return this.tall ? TALL : SPOT; }
  get field() { return this.tall ? TF : FIELD; }
  // 画面の縦横が変わったら、並べ直す
  shape(tall) { if (tall === this.tall) return; this.tall = tall; for (const [slot, L] of this.items) for (const it of L) { it.B.x += this.spot[slot][0] - it.at[0]; it.B.z += this.spot[slot][1] - it.at[1]; it.at = this.spot[slot]; this.pose(it); } this.moved = true; }
  // 部品を作る。返り値は [物, 引き抜く向き, 並べる向き, 並べる位置のずれx, z] の列
  make(slot, s) { return bolts(s.cfg.ksc ? PAINTS[s.cfg.ksc - 1][0] : '', () => this.made(slot, s)); }
  made(slot, s) {
    const P = dye(s.parts, s.cfg), m = s.cfg, d = s.dim, c = P.chassis, L = [], put = (o, x, y, z, pull = [0, 30, 0], rot = none, dx = 0, dz = 0, spin = 0) => { const h = new THREE.Group(); o.position.set(x, y, z); h.add(o); L.push({ h, pull, rot, dx, dz, spin }); }, corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (slot === 'body') { const b = shell(m, P.body.id, P.body.name, d.r, d.hw); put(b, 0, Math.max(0, d.r - 13) + Math.max(0, d.r - 16.6), 0, [0, 60, 0]); }
    else if (slot === 'chassis') put(chassisMesh(c, d, null, null, null, P.resin, false), 0, 0, 0);
    else if (slot === 'motor') { const q = fitMotor(c, d, P.motor); put(group(q), 0, 0, 0, [0, 50, 0], c.pos === 'mid' ? none : turn(Math.PI / 2)); }
    else if (slot === 'bat') fitBats(c, d, P.bat).forEach((q, i) => put(group(q), 0, 0, 0, [0, 50, 0], none, 0, i ? -9 : 9));
    else if (slot === 'gear') { const l = fitGears(c, d, P.gear), n = l.length; l.forEach((q, i) => { const rod = q.isMesh; put(group(q), 0, 0, 0, [0, 45, 0], rod ? none : c.pos === 'mid' && (i % 3) === 2 ? new Q().setFromAxisAngle(new V(0, 0, 1), Math.PI / 2) : flat(1), rod ? 0 : (i % Math.ceil((n - (n % 2)) / 2) - (Math.ceil((n - (n % 2)) / 2) - 1) / 2) * 17, rod ? 16 : i < n / 2 - .5 ? -9 : 7); }); }
    else if (slot === 'tire' || slot === 'rim') corners.forEach(([a, b], i) => put(wheel(P.tire, P.comp, PAINTS[m.c3][0], b, P.rim, slot), a * d.hw, d.r, b * (a > 0 ? d.tzf : d.tzr), [0, 0, b * 42], flat(b), a * (slot === 'tire' ? d.r + 2 : 13), b * (slot === 'tire' ? d.r + 2 : 13)));
    else if (slot === 'shaft') [1, -1].forEach(a => put(shaftMesh(P.shaft, 2 * (a > 0 ? d.tzf : d.tzr)), a * d.hw, d.r, 0, [0, 0, 60], turn(Math.PI / 2), 0, a * 6));
    else if (slot === 'axle') axleAt(c, d).forEach(([x, y, z], i) => put(bearing(P.axle), x, y, z, [0, 0, Math.sign(z) * 26], flat(Math.sign(z)), (i % 2 ? 1 : -1) * 6, (i < 2 ? -1 : 1) * 6));
    else if (slot === 'fr') [1, -1].forEach(b => put(group(roller(P.fr), screw(10)), d.fx, d.fy, b * d.frz, [0, 34, 0], none, 0, b * (P.fr.d / 2 + 2), 14));
    else if (slot === 'rr') [1, -1].forEach(b => put(group(roller(P.rr), screw(10)), d.rx, d.ry, b * d.rrz, [0, 34, 0], none, 0, b * (P.rr.d / 2 + 2), 14));
    else if ((slot === 'fu' || slot === 'ru') && P[slot].d) [1, -1].forEach(b => { const x = slot === 'fu' ? d.fx : d.rx, z = b * (slot === 'fu' ? d.fuz : d.ruz), r = P[slot].d / 2 + 2; put(group(roller(P[slot]), screw(10)), x, 37, z, [0, 30, 0], none, -r, b * r, 14); put(pole(30), x, 25, z, [0, 44, 0], new Q().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2), b * 5 + r + 6, 0, 14); });
    else if (slot === 'ms' && P.ms.d) [1, -1].forEach(b => { put(group(roller(P.ms), screw(10)), 0, 14, b * d.mz, [0, 30, b * 12], none, -10, b * (P.ms.d / 2 + 2), 14); put(mesh(slab(11, d.mz - 24, 1.8, 3), carbonMat()), 0, 10.4, b * (d.mz + 28) / 2, [0, 18, b * 20], none, 8 + b * 6, 0); });
    else if (slot === 'stab' && P.stab.g) s.stabs.forEach(([x, y, z], i) => { const n = s.stabs.length, o = group(stabHead(P.stab)); if (y > 20) { const q = pole(y - 9); q.position.y = (9 - y) / 2; o.add(q); } put(o, x, y, z, [0, y > 20 ? 44 : 30, 0], y > 20 ? flat(1) : none, (i - (n - 1) / 2) * (n > 4 ? 8 : 11), y > 20 ? 0 : -14); });
    else if (slot === 'flap' && s.fl) { const f = s.fl; put(flapMesh(P.flap, f), f.hx, f.hy, 0, [0, 60, 0]); }
    else if (slot === 'euro' && P.euro.g) { const l = P.euro.r ? 1 : 0; put(euroMesh(P.euro, d.frz, 1), d.fx, 11.6, 0, [26, 24, 0], turn(Math.PI / 2), 0, l * -12); if (l) put(euroMesh(P.euro, d.rrz, -1), d.rx, 11.6, 0, [-26, 24, 0], turn(Math.PI / 2), 0, 12); }
    else if (slot === 'stay' && P.stay.g) { put(stayPlate(P.stay, 2 * d.frz + 9), d.fx - 1, 10.6, 0, [26, 20, 0], none, 7, 0); if (c.stay) put(stayPlate(P.stay, 2 * d.rrz + 9), d.rx + 1, 10.6, 0, [-26, 20, 0], none, -7, 0); }
    else if (slot === 'fb' && P.fb.mu) put(sponge(P.fb, 46), d.pf, m.gap + 1.7, 0, [30, 0, 0]);
    else if (slot === 'rb' && P.rb.mu) put(sponge(P.rb, 46), d.pr, m.gap + 1.7, 0, [-30, 0, 0]);
    else if (slot === 'damp' && P.damp.g) {
      const [R, w] = damperSize(P.damp);
      const DW = dodge(P.body.id, 'rsf'[m.dpos]), W = s.wts.map(([x, y, z]) => [x + DW[0], y, z + Math.sign(z) * DW[1]]); for (const [x, y, z] of W) { put(weight(R, w, P.damp.mat, P.damp.pnt), x, y, z, [0, 40, 0], none, 0, Math.sign(z) * 14, 14); put(pole(32), x, y + 8, z, [0, 46, 0], new Q().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2), 18, Math.sign(z) * 14 * .6, 14); }
      { const q = damperPlate(W, m.dpos, d), { x, y } = q.position; q.position.set(0, 0, 0); put(q, x, y, 0, [0, 40, 0], none, -20, 0); }
    }
    return L;
  }
  // 変わった所だけ作り直す。並べてある部品を替えたら、古い方は脇へよけ、新しい方が上から降りてくる
  load(spec) {
    if (this.act && !this.act.loaded) { this.act.spec = spec; return; } // 古い部品を外している途中なら、外し終えてから替える
    const P = dye(spec.parts, spec.cfg), m = spec.cfg, D = Object.values(spec.dim).map(v => v.toFixed(2)).join(), K = { body: [P.body.id, m.c1, m.c2, m.c3, m.pat, m.fin, m.num, hasBody(P.body.id)], chassis: [P.chassis.id, idOf(P.resin), P.bolt], motor: [P.motor.id], bat: [P.bat.id], gear: [idOf(P.gear)], tire: [P.tire.id, idOf(P.comp)], rim: [idOf(P.rim), m.c3], shaft: [P.shaft.id], axle: [P.axle.id], fr: [idOf(P.fr), P.bolt], rr: [idOf(P.rr), P.bolt], fu: [idOf(P.fu), P.bolt], ru: [idOf(P.ru), P.bolt], ms: [idOf(P.ms), P.bolt], stab: [idOf(P.stab), P.bolt], flap: [idOf(P.flap)], euro: [idOf(P.euro)], stay: [idOf(P.stay)], fb: [idOf(P.fb)], rb: [idOf(P.rb)], damp: [idOf(P.damp), P.bolt, m.dpos] };
    this.spec = spec; for (const slot of ['chassis', ...SLOTS]) {
      const own = K[slot].join(), key = own + '|' + D; if (this.keys[slot] === key) continue; const fresh = this.keys[slot] && this.keys[slot].split('|')[0] !== own; this.keys[slot] = key;
      for (const it of this.items.get(slot) || []) { if (fresh && (this.off.has(slot) && it.t > .5 || slot === 'chassis' && this.open)) { it.v = new V(it.B.x * .5, 0, it.B.z * .5 - 30); it.life = 0; this.land(it); this.gone.push(it); } else this.drop(it); }
      const L = this.make(slot, spec), at = this.spot[slot]; for (const it of L) { it.at = at;
        const { h } = it, o = h.children[0]; if (o.isMesh ? slot !== 'body' : true) bake(h); h.updateMatrixWorld(true); // 置き場所の計算は、まだどこにも付いていない状態で行う
        const b = new THREE.Box3().setFromObject(h), c = b.isEmpty() ? new V() : b.getCenter(new V()); for (const k of h.children) k.position.sub(c); it.A = c; h.quaternion.copy(it.rot); h.updateMatrixWorld(true); const f = new THREE.Box3().setFromObject(h); it.B = new V(at[0] + it.dx, b.isEmpty() ? 0 : -f.min.y + .3, at[1] + it.dz); it.slot = slot; it.t = it.goal = this.off.has(slot) ? 1 : 0; it.wait = 0; it.top = b.isEmpty() ? 0 : b.max.y - c.y; it.fall = fresh && (it.t || slot === 'chassis' && this.open) && !this.act ? 1 : 0; if (this.act?.step === 0 && this.act.set.has(slot) && fresh) it.S = new V(c.x * .4 + it.pull[0] * 2.4, 128, c.z * .4 + it.pull[2] * 1.5 - 26), h.visible = false; h.userData.slot = slot; this.g.add(h); this.pose(it);
      } this.items.set(slot, L);
    } this.moved = true;
  }
  drop(it) { this.land(it); it.h.removeFromParent(); it.h.traverse(q => { if (q.isMesh && it.slot !== 'body') q.geometry.dispose(); if (q.isMesh && q.material.map && !q.material.map.userData.keep) q.material.map.dispose(); }); }
  pose(it) { const { h, A, B, t } = it, e = ez(cl((t - .22) / .78)), k = Math.sin(Math.PI * Math.min(1, t * 1.02)), a = cl(t / .3), p = it.pull, hold = ez(a) * (1 - e), up = it.fall ? it.fall * it.fall * 90 : 0; h.position.set(mix(A.x, B.x, e) + p[0] * hold, mix(A.y, B.y, e) + p[1] * hold + k * 34 + up, mix(A.z, B.z, e) + p[2] * hold); h.quaternion.copy(none).slerp(it.rot, e); if (it.spin && t < 1 && t > 0) h.rotateY(it.spin * (1 - t)); }
  // 組み込む。手に取って真上へ運び、向きを合わせ、ひと息おいてから、はまる向きへ押し込む(ねじは回しながら)
  poseIn(it) {
    const { h, A, u } = it, S = it.S || it.B, p = it.pull, l = Math.hypot(...p) || 1, k = 1 + 14 / l, a = ez(cl(u / .4)), Hx = A.x + p[0] * k, Hy = A.y + p[1] * k + (p[1] ? 0 : 5), Hz = A.z + p[2] * k, sc = it.screw, w = cl((u - .5) / (sc ? .4 : .2)), d = sc ? w : w * w, aim = Math.sin(cl((u - .4) / .1) * Math.PI) * 1.6;
    h.position.set(mix(mix(S.x, Hx, a), A.x, d), mix(mix(S.y, Hy, a) + Math.sin(Math.PI * a) * (it.S ? 0 : 46) + aim, A.y, d), mix(mix(S.z, Hz, a), A.z, d)); h.quaternion.copy(it.S ? none : it.rot).slerp(none, a); tq.setFromAxisAngle(it.S ? new V(1, 0, 0) : new V(0, 0, 1), Math.sin(Math.PI * a) * (it.S ? .3 : -.34)); h.quaternion.premultiply(tq); if (it.spin) h.rotateY((it.spin + 6) * (1 - d));
    if (sc && u > .34 && u < 1) { if (!it.drv) this.g.add(it.drv = driver()); const o = u < .5 ? (1 - ez((u - .34) / .16)) * 95 : u > .9 ? ez((u - .9) / .1) * 80 : 0; it.drv.position.set(h.position.x, h.position.y + it.top + o, h.position.z); it.drv.rotation.y = -(it.spin + 12) * d * 1.4; } else if (it.drv) { it.drv.removeFromParent(); it.drv = null; }
  }
  // 外す・付ける。手前に邪魔な物があれば、それも一緒に
  take(slot, w = { n: 0 }) { if (!w.act) this.quit(); if (slot === 'chassis') return this.takeAll(); if (this.off.has(slot)) return; for (const q of NEED[slot] || []) this.take(q, w); this.off.add(slot); this.send(slot, 1, w); }
  fit(slot, w = { n: 0 }) { if (!w.act) this.quit(); if (!this.off.has(slot)) return; for (const q in NEED) if (NEED[q].includes(slot)) this.fit(q, w); this.off.delete(slot); this.send(slot, 0, w); }
  takeAll() { const w = { n: 0 }; for (const s of SLOTS) this.take(s, w); }
  fitAll() { this.stay = false; const w = { n: 0 }; for (const s of [...SLOTS].reverse()) this.fit(s, w); }
  // 選んだ部品を組み込む一連の動き。古い部品とじゃまな部品を外す → 新しい部品をひとつずつはめる → (close なら)残りも元どおりに組む
  install(slots, spec, close, done) {
    this.quit(); slots = SLOTS.filter(s => slots.includes(s)).reverse(); const A = this.act = { slots, set: new Set(slots), spec, close, done, step: 0, i: 0, n: 0, loaded: false, wait: close === 'all' ? .8 : 0 }; const w = { n: 0, act: 1 }; for (const s of [...slots].reverse()) this.take(s, w); this.moved = true; return A;
  }
  // ばらばらに並んだ状態から始める
  lay() { for (const s of SLOTS) { this.off.add(s); for (const it of this.items.get(s) || []) { it.t = it.goal = 1; this.pose(it); } } this.moved = true; }
  // 途中でやめる。いまの状態から、すぐ終わりの状態へ
  quit() { const A = this.act; if (!A) return; this.act = null; this.fast = 1; if (!A.loaded) this.load(A.spec); for (const L of this.items.values()) for (const it of L) if (it.u !== undefined || it.S) { it.t = it.goal; this.land(it); this.pose(it); } if (A.close) { const w = { n: 0, act: 1 }; for (const s of [...SLOTS].reverse()) this.fit(s, w); for (const L of this.items.values()) for (const it of L) if (it.t !== it.goal) { it.t = it.goal; this.pose(it); } } A.done?.(true); }
  land(it) { it.u = undefined; it.h.visible = true; it.S = null; if (it.drv) { it.drv.removeFromParent(); it.drv = null; } }
  hero(slot) { const L = this.items.get(slot) || []; L.forEach((it, i) => { it.goal = 0; it.u = 0; it.screw = it.spin > 0 || SCREWED.has(slot); it.wait = i * (it.screw ? .5 : L.length > 2 ? .16 : .3); it.dur = it.screw ? 1.25 : .95; it.t = 1; this.poseIn(it); }); return L.length; }
  // 進める。ひとつの段階が終わるまで待って次へ
  run(dt) {
    const A = this.act; if (!A) return; if ((A.wait -= dt) > 0) return; let still = false; for (const L of this.items.values()) for (const it of L) if (it.u !== undefined || it.t !== it.goal) { still = true; break; } if (still) return;
    if (A.step === 0) { A.loaded = true; this.load(A.spec); A.step = 1; A.wait = .04; return; }
    if (A.step === 1) { while (A.i < A.slots.length) { const s = A.slots[A.i++]; if (!this.off.has(s)) continue; const w = { n: 0, act: 1 }, under = Object.keys(NEED).filter(q => NEED[q].includes(s) && this.off.has(q)); for (const q of under) this.fit(q, w); this.off.delete(s); A.now = s; if (this.hero(s)) { if (w.n) for (const it of this.items.get(s)) it.wait += w.n + .2; this.onHero?.(s); return; } this.click('put'); } A.step = 2; A.wait = A.close ? .06 : 0; return; }
    if (A.step === 2) { A.step = 3; if (A.close) { const w = { n: 0, act: 1 }; for (const s of [...SLOTS].reverse()) this.fit(s, w); return; } }
    this.act = null; this.fast = 1; this.moved = true; A.done?.(false);
  }
  send(slot, goal, w) { const L = this.items.get(slot) || []; L.forEach((it, i) => { it.goal = goal; it.wait = w.n + i * .045; it.rang = false; }); if (L.length) w.n += L.length * .045 + .07; }
  get open() { return this.off.size > 0 || this.stay; } // stay: 部品を選んでいるあいだは、組めていても近くで見せる
  get busy() { if (this.gone.length || this.act || this.kick) return true; for (const L of this.items.values()) for (const it of L) if (it.t !== it.goal || it.fall || it.u !== undefined) return true; return false; }
  dent(k) { this.kick = k; this.kt = 0; }
  click(n, must) { const t = performance.now(); if (must || t - this.last > 55) { this.last = t; this.snd?.(n); } }
  update(dt) {
    dt *= this.fast || 1; if (this.act) this.run(dt); let mv = this.moved; this.moved = false; const mat = this.act?.step === 0 ? 1.7 : 1; for (const L of this.items.values()) for (const it of L) {
      if (it.fall) { it.fall = Math.max(0, it.fall - dt * 3.2); if (!it.fall) { this.click('put'); this.dent(.5); } this.pose(it); mv = true; }
      if (it.u !== undefined) { mv = true; if ((it.wait -= dt) > 0) continue; const was = it.u, n = it.slot, m = it.screw ? .9 : .7, snd = fitSound(n); it.u = Math.min(1, it.u + dt / it.dur); if (!was) { it.h.visible = true; this.click('pick'); } const at = it.screw ? .5 : n === 'motor' || n === 'shaft' || n === 'gear' || n === 'tire' || n === 'bat' || n === 'body' ? .57 : .69; if (was < at && it.u >= at) this.click(it.screw ? 'screw' : snd, 1); if (was < m && it.u >= m) { if (it.screw) this.click(snd, 1); this.dent(HEAVY[n] || .55); } if (it.u >= 1) { it.t = 0; this.land(it); this.pose(it); } else this.poseIn(it); continue; }
      if (it.t === it.goal) continue; mv = true; if ((it.wait -= dt) > 0) continue; if (!it.rang) { it.rang = true; if (it.goal) this.click('pick'); }
      it.t = it.goal ? Math.min(1, it.t + dt * mat / .62) : Math.max(0, it.t - dt / .5); if (it.t === it.goal) { this.click(it.goal ? 'put' : fitSound(it.slot)); if (!it.goal) this.dent(it.slot === 'body' ? 1 : .35); } this.pose(it);
    }
    // はめた衝撃で、車が一瞬沈んで戻る
    if (this.kick) { mv = true; this.kt += dt; if (this.kt > .34) this.kick = 0; const y = -this.kick * 2.6 * Math.exp(-this.kt * 13) * Math.cos(this.kt * 42); for (const L of this.items.values()) for (const it of L) if (!it.t && it.u === undefined) it.h.position.y = it.A.y + (this.kick ? y : 0); }
    for (const it of [...this.gone]) { mv = true; it.life += dt * 2.4; it.h.position.addScaledVector(it.v, dt * 3.5); it.h.position.y += Math.cos(it.life * 3) * dt * 160; it.h.scale.setScalar(Math.max(.01, 1 - it.life)); if (it.life >= 1) { this.gone.splice(this.gone.indexOf(it), 1); this.drop(it); } } return mv;
  }
  // 画面のどの部品を押したか。細い物も押せるよう、少しまわりも探す
  hit(x, y, cam, px) { const r = new THREE.Raycaster(); this.g.updateMatrixWorld(true); for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9], [16, 0], [-16, 0], [0, 16], [0, -16]]) { r.setFromCamera(new THREE.Vector2(x + a * px[0], y + b * px[1]), cam); const q = r.intersectObject(this.g, true)[0]; if (q) { let o = q.object; while (o && !o.userData.slot) o = o.parent; if (o && !(a || b) || o && o.userData.slot !== 'chassis') return o.userData.slot; } } return null; }
  has(slot) { return (this.items.get(slot) || []).length > 0; }
}
