// 描画の土台。車庫とレースの2つの場面を1つのキャンバスで切り替える
import { drop as dropOf } from '../sim/drop.js';
import * as THREE from '../../vendor/three.module.min.js';
import { buildCar, disposeCar } from './carmesh.js';
import { display, stance } from './partmesh.js';
import { drive, swing, jog, sway, hop, LONG } from './mech.js';
import { loadBody, hasBody } from './bodies.js';
import { buildVenue } from './venue.js';
import { Trail } from './trail.js';
import { checker, tower, LIFT } from './lab.js';
import { Shop } from './shop.js';
import { Town } from './town.js';
import { Booth } from './booth.js';
import { Desk } from './desk.js';
import { Bench } from './bench.js';
import { dress } from './dress.js';
import { Atelier } from './atelier.js';
import { Fx } from './fx.js';
import { Weather } from './weather.js';
import { foe, foeStep } from './foe.js';
import { Director } from './director.js';
import { boxArt, kitBox, packMesh } from './boxes.js';
import { TABLES, DEFAULT, DYES, assemble, sanitize } from '../data/parts.js';
import { trackMesh, startGate, lights, envMap, VENUES, LANE_COLORS } from './world.js';

const V3 = THREE.Vector3, tmp = new V3(), tmp2 = new V3(), tmp3 = new V3(), Q = new THREE.Quaternion();
export const CAMS = ['中継', '追走', '車載', '俯瞰', '俯瞰で追う'];

const MM = new THREE.Matrix4(), blob = {}; let dark; const shade = () => dark ??= (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d'); g.filter = 'blur(7px)'; g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(16, 26, 96, 44); g.fillStyle = 'rgba(0,0,0,.5)'; for (const x of [32, 88]) for (const y of [16, 66]) g.fillRect(x - 9, y, 20, 14); const t = new THREE.CanvasTexture(c); t.userData.keep = 1; return t; })();
const tofu = s => { const g = new THREE.Group(), m = new THREE.MeshPhysicalMaterial({ color: '#f8f4e6', roughness: .35, clearcoat: .6 }), a = new THREE.Mesh(new THREE.BoxGeometry(.036, .021, .03), m), b = new THREE.Mesh(new THREE.BoxGeometry(.044, .003, .038), new THREE.MeshStandardMaterial({ color: '#c9a271' })), y = .046 - s.cg[1] * .001; a.position.set(0, y + .013, 0); b.position.set(0, y, 0); g.add(a, b); return g; };
// 落下の途中で、床に当たった時刻と強さ
const thuds = d => { const L = []; let was = true, p = d.F[0]; for (const f of d.F) { const on = f[8] < .35; if (on && !was) L.push([f[0], Math.min(1, Math.max(.08, (p[2] - f[2]) / .008 / 1.1))]); was = on; p = f; } if (!L.length) L.push([d.hit, .8]); return L; };
// 重りや板を、mm だけ浮かせる
const bob = (w, z) => { if (w.userData.flap) { swing(w, z); if (w.hull) w.hull.rotation.z = z * w.userData.flap.turn; } else if (w.userData.turn) w.rotation.z = z * w.userData.turn; else w.position.y = w.userData.y + z; };
// 凹凸の計算は、面が画素より小さいと 0 で割って壊れる。壊れた1画素が映り込みに入ると、映り込みを使う物がすべて真っ黒になるので、そのときは元の向きを使う
{ const k = 'bumpmap_pars_fragment', a = 'return normalize( abs( fDet ) * surf_norm - vGrad );', c = THREE.ShaderChunk[k]; if (c.includes(a)) THREE.ShaderChunk[k] = c.replace(a, 'vec3 nB = abs( fDet ) * surf_norm - vGrad; float lB = dot( nB, nB ); return lB > 1e-30 && lB < 1e30 ? nB / sqrt( lB ) : surf_norm;'); else console.warn('bump'); }
export class Stage {
  constructor(canvas) {
    this.cv = canvas; this.small = Math.min(innerWidth, innerHeight) < 600;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.debug.checkShaderErrors = /localhost|127\.0/.test(location.hostname) && /[?&]dev/.test(location.search); this.r.shadowMap.enabled = true; this.dirty = true; this.scale = 1; this.quality('auto'); this.r.shadowMap.type = this.small ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1;
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => this.revive()); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.relight(); });
    this.cam = new THREE.PerspectiveCamera(32, 1, .01, 60); this.envs = {}; this.mode = ''; this.camMode = 0; this.slow = 0;
    this.garage = new THREE.Scene(); this.garage.background = new THREE.Color('#2a1a0e'); this.garage.fog = new THREE.Fog('#2a1a0e', 1, 3.2);
    // 机と灯りは、いつも画面の正面を向く。指で回すと、車だけが回って見える
    this.rig = new THREE.Group(); { const l = this.sun = new THREE.DirectionalLight('#fff0d8', 3), c = l.shadow.camera, R = .43; l.position.set(-.34, .86, .42); l.castShadow = true; l.shadow.autoUpdate = false; c.left = c.bottom = -R; c.right = c.top = R; c.near = .1; c.far = 2.4; l.target.position.set(0, 0, -.09); l.shadow.mapSize.setScalar(this.small ? 1536 : 2560); l.shadow.bias = -.0004; l.shadow.normalBias = .0008; this.hemi = new THREE.HemisphereLight('#fff4e2', '#6a4a30', .75); this.rig.add(l, l.target, this.hemi); } this.room = new Atelier(this); this.rig.add(this.room.g); this.garage.add(this.rig); this.yaw = this.ty = Math.PI / 4 - .1; this.pitch = this.tp = .3; this.spin = 0;
    this.look = new V3(); this.eye = new V3(); this.goal = new V3(); this.aimAt = new V3(); this.fov = 40;
    const pt = new Map(); let gap = 0; const zoom = k => { this.dirty = true; if (this.mode === 'garage') this.near = Math.max(.55, Math.min(1.5, (this.near || 1) / k)); else this.zoom = Math.max(1, Math.min(6, this.zoom * k)); };
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014)); }, { passive: false });
    canvas.addEventListener('pointerdown', e => { pt.set(e.pointerId, e); gap = 0; });
    canvas.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, e); if (pt.size === 2) { const [p, q] = [...pt.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (gap) zoom(d / gap); gap = d; drag = null; } });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { pt.delete(e.pointerId); gap = 0; });
    let drag = null, moved = 0, vx = 0, vy = 0, vt = 0; canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; moved = 0; this.spin = 0; vx = vy = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (this.mode === 'desk') { this.dirty = true; this.desk.drag(dx, dy); } else if (this.mode === 'shop') this.shop.drag(dx, dy); else if (this.mode === 'garage') { const n = e.timeStamp, q = Math.max(1, n - vt); vt = n; vx += (dx / q - vx) * .4; vy += (dy / q - vy) * .4; this.turn(dx, dy); } else { this.oy = (this.oy || 0) + dx * .008; this.op = Math.max(-.3, Math.min(.5, (this.op || 0) + dy * .003)); } });
    const up = e => { this.dirty = true; if (this.mode === 'garage' && drag && e.timeStamp - vt < 60) this.turn(vx * 130, vy * 60); if (this.mode === 'desk' && drag) { if (moved < 8) { if (this.desk.free) this.desk.tap?.(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2); else this.desk.auto(); } else this.desk.release(); } if (this.mode === 'booth' && drag && moved < 8 && e.type === 'pointerup') this.booth.skip(); if (this.mode === 'town' && drag && moved < 8 && e.type === 'pointerup') { const k = this.town.tap(e.clientX / this.vis[0] * 2 - 1, 1 - (e.clientY - (this.inset.t || 0)) / this.vis[1] * 2); if (k) this.onSpot?.(k); } if (this.mode === 'garage' && drag && moved < 8 && e.type === 'pointerup' && this.bench?.act) this.bench.fast = 5; else if (this.mode === 'garage' && drag && moved < 8 && e.type === 'pointerup') this.onTap?.(this.prop(e.clientX, e.clientY) || this.touch(e.clientX, e.clientY)); drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  get top2() { return this.camMode > 2; }
  turn(dx, dy) { this.ty += dx * .009; this.tp = Math.max(.08, Math.min(1.35, this.tp + dy * .006)); if (this.bench?.open) { const c = this.front(); this.ty = Math.max(c - .6, Math.min(c + .6, this.ty)); this.tp = Math.max(.5, this.tp); } }
  front() { return Math.PI / 2 + Math.round((this.ty - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2; }
  // ---- 分解 ----
  bay() { if (!this.bench) { this.bench = new Bench(n => this.snd?.(n)); this.garage.add(this.bench.g); } if (this.car || this.want) this.bench.load(this.want || this.held || this.car.userData.spec); return this.bench; }
  // 机の上の物に触れたか。部品箱なら '@case'、立てかけた箱なら '@kit'
  prop(x, y) { const [vw, vh] = this.vis || [1, 1], t = this.inset.t || 0, r = new THREE.Raycaster(), b = new THREE.Box3(); if (x > vw || y < t || y > t + vh || this.bench?.open) return null; r.setFromCamera(new THREE.Vector2(x / vw * 2 - 1, 1 - (y - t) / vh * 2), this.view0()); let best = null, bd = 1e9; for (const [k, o] of [['@case', this.room.box], ['@kit', this.room.kb], ['', this.car]]) { if (!o) continue; const p = r.ray.intersectBox(b.setFromObject(o), tmp); if (p) { const d = p.distanceTo(r.ray.origin); if (d < bd) { bd = d; best = k; } } } return best; }
  // 部品箱の札を付ける画面の位置
  caseAt() { const o = this.room.box; if (!o || this.bench?.open || !this.vis) return null; const [vw, vh] = this.vis, v = o.localToWorld(tmp.set(-60, 52, 96)); v.project(this.view0()); return v.z > 1 ? null : [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh + (this.inset.t || 0)]; }
  touch(x, y) { const [vw, vh] = this.vis || [1, 1], t = this.inset.t || 0; if (x > vw || y < t || y > t + vh) return null; const b = this.bay(); b.g.visible = true; const s = b.hit(x / vw * 2 - 1, 1 - (y - t) / vh * 2, this.view0(), [2 / vw, 2 / vh]); if (!b.open && !b.busy) b.g.visible = false; return s; }
  view0() { const c = this.cam.clone(); c.clearViewOffset(); return c; }
  // 部品を組み込む。old の車に載っている slots を、now の車の物と取り替える。close: 終わったら元どおりに組む / 'all': 全部ばらした所から組む
  install(slots, old, now, close, done) {
    const b = this.bay(); if (b.act) b.quit(); this.want = this.held = null; b.load(old); if (close === 'all') b.lay(); this.back ??= [this.ty, this.tp]; this.spin = 0; this.near = 1; this.ty = this.front() - .3; this.tp = .74; const F = b.field; this.goalAim = close === 'all' ? { x: 0, z: F.z, w: F.w, h: F.h } : { x: 0, z: 0, w: 230, h: 150 }; if (close === 'all') this.tp = 1; this.held = now; this.rev = 0; this.show = !!close;
    b.onHero = s => { this.goalAim = this.carAim(s); this.dirty = true; }; b.install(slots, now, close, cut => { if (!b.open) { this.back = null; this.ty = this.front() - Math.PI / 2 + .75; this.tp = .3; } else this.goalAim = this.carAim(slots[0]); this.dirty = true; done?.(cut); }); if (matchMedia('(prefers-reduced-motion: reduce)').matches) b.fast = 4; this.dirty = true;
  }
  // 車の上の、その部品が付くあたり
  carAim(slot) { const L = this.bench.items.get(slot) || []; let x = 0, z = 0; for (const it of L) { x += it.A.x / L.length; z += it.A.z / L.length; } return { x: x * .6, z: z * .6 - 4, w: slot === 'body' || slot === 'chassis' ? 210 : 176, h: 138 }; }
  // 分解をはじめる・もどす。f は Bench の操作
  work(f) { const b = this.bay(), was = b.open; f(b); if (b.open && !was) { this.back = [this.ty, this.tp]; this.near = 1; this.ty = this.front(); this.tp = 1.12; this.spin = 0; } else if (!b.open && was && this.back) { this.ty = this.front() - Math.PI / 2 + .75; this.tp = .3; } this.dirty = true; }
  // 机全体を見るか、選んだ部品のまわりに寄るか(せまい画面)
  aim(slot) { const B = this.bench; if (B.act) return; if (slot && slot !== 'chassis' && B.open && !B.off.has(slot) && B.has(slot)) { this.goalAim = this.carAim(slot); this.dirty = true; return; } const F = this.bench.field, s = slot && this.bench.spot[slot]; this.goalAim = s ? { x: s[0] * .8, z: s[1] * .86 + 6, w: slot === 'body' || slot === 'chassis' ? 200 : 150, h: slot === 'stay' || slot === 'body' ? 150 : 110 } : { x: 0, z: F.z, w: F.w, h: F.h }; this.dirty = true; }
  // 部品の置き場所を画面の座標に
  where(slot) { const S = this.bench.spot[slot], x = S[0], z = this.bench.has(slot) ? S[2] : S[1] - 6, [vw, vh] = this.vis, v = tmp.set(x * .001, 0, z * .001).project(this.view0()); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh + (this.inset.t || 0)]; }
  // 画質。auto は、実際のコマの間隔を見て解像度を上げ下げする
  quality(q, learned) { this.q = q; const d = devicePixelRatio || 1; this.cap = Math.min(d, q === 'hi' ? 2.5 : q === 'mid' ? 1.5 : q === 'low' ? 1 : this.small ? 2 : 1.75); if (learned) this.scale = learned; else this.scale = q === 'auto' && this.small ? .8 : 1; this.top = 1; this.lite = q === 'low' || q === 'auto' && this.scale < .6; this.ms = []; this.was = 0; this.hold = false; this.setRes(); }
  setRes() { const a = (this.w || 1) * (this.h || 1), k = this.q === 'hi' ? 9 : 2.6e6; this.dpr = Math.max(.7, this.cap * this.scale); if (this.q !== 'hi' && a * this.dpr ** 2 > k) this.dpr = Math.sqrt(k / a); this.r.setPixelRatio(this.dpr); if (this.w) this.r.setSize(this.w, this.h, false); this.dirty = true; }
  pace(ms) {
    if (this.q !== 'auto' || ms > 1200) return; const L = this.ms; L.push(ms); this.sum = L.length < 2 ? ms : this.sum + ms; if (L.length < 24 && (L.length < 6 || this.sum < 700)) return; const m = [...L].sort((a, b) => a - b)[L.length >> 1]; L.length = 0;
    if (m > 21) { this.good = 0; if (this.hold) return; this.was ||= { m, k: this.scale }; if (this.scale < this.was.k * .66 && m > this.was.m * .85) { this.scale = this.was.k; this.hold = true; return this.setRes(); } // 画素を半分以下にしても変わらない = 描画が原因ではない
      this.top = this.scale * .96; this.scale = Math.max(.38, this.scale * Math.max(.62, Math.min(.92, Math.sqrt(16 / m)))); this.setRes(); this.onScale?.(this.scale); }
    else { this.was = 0; if (m < 17.6 && ++this.good > 6 && this.scale < this.top * .97) { this.good = 0; this.scale = Math.min(this.top, this.scale * 1.08); this.setRes(); this.onScale?.(this.scale); } }
  }
  // ---- 計測台 ----
  // kind: '' しまう / 'drop' 落下試験 / 'meter' 速度計。n: 速度計の種類
  labOn(kind, n = 0) {
    const k = kind && kind + n; if (this.labK === k) return; this.labK = k; this.play1 = null; if (this.lab) { this.lab.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); o.material.map?.dispose(); }); this.lab.removeFromParent(); this.lab = null; } this.labKind = kind; const c = this.car || {}, s = this.want || this.held || c.userData?.spec;
    if (kind) { const g = this.lab = kind === 'drop' ? tower() : checker(n, s?.wb * 1 || 82); g.scale.setScalar(.001); this.garage.add(g); this.ty = this.front() + (kind === 'drop' ? .26 : .2); this.tp = kind === 'drop' ? .2 : .5; this.spin = 0; this.near = kind === 'drop' ? .86 : 1.08; } else { this.near = 1; this.ty = this.front() - Math.PI / 2 + .75; this.tp = .3; } this.room.back.visible = kind !== 'drop' || true; this.labBase(); this.dirty = this.sun.shadow.needsUpdate = true;
  }
  labBase() { if (!this.car) return; const s = this.car.userData.spec, u = this.car.userData; this.car.position.set(s.cg[0] * .001, s.cg[1] * .001 + (this.labKind === 'meter' ? LIFT * .001 : 0), 0); this.car.quaternion.identity(); u.weights?.forEach(w => bob(w, 0)); u.rigs?.forEach(r => { r.R.jog = null; drive(r.R, 0, 0); }); }
  // 落とす: d は drop() の答え。slow 倍にのばして見せる
  dropRun(d, slow, was, on) { this.labBase(); const u = this.lab.userData; u.pin.visible = false; u.old.visible = !!was; if (was) u.old.position.y = was; this.play1 = { d, t: -.75, on, slow, hit: 0, n: 0, air: 0, hits: thuds(d) }; this.dirty = true; }
  // 組んだ車の、動く部品を手で動かして見せる
  gimmick(slot) { if (this.bench?.open) this.bench.demo(slot); else { this.toy = { slot, t: 0 }; this.dirty = true; } }
  toyStep(dt) { const T = this.toy, u = this.car?.userData; if (!u?.weights || this.play1 || this.fall) return void (this.toy = null); T.t += dt; const end = T.t > LONG + .5, s = u.spec, n = s.wts.length; if (T.slot === 'euro') u.rigs.forEach((r, i) => drive(r.R, ...(end ? [0, 0, 0] : sway(r.R.userData.rig.look, s.rollers.find(q => q.ym)?.ym * 1000 || 3, T.t, i * .45)))); u.weights.forEach((w, j) => { const k = s.wts[j]?.[3] || 'flap'; if (k === T.slot) bob(w, end ? 0 : hop(s.dampers[j].st * 1000, T.t - (j % 2) * .04)); }); this.dirty = this.sun.shadow.needsUpdate = true; if (end) this.toy = null; }
  // 作業台に着いたとき、車をそっと置く。3cm 上から、本当の速さで落ちて小さく弾む
  letFall() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const go = () => { if (!this.car) return void requestAnimationFrame(go); const s = this.car.userData.spec, d = dropOf(s, 30, 1, .9); this.fall = { d, s, t: 0, hits: thuds(d) }; this.dirty = true; }; go(); }
  fallStep(dt) { const P = this.fall, c = this.car; if (P.s !== c?.userData.spec) return void (this.fall = null); P.t += dt; const F = P.d.F, i = Math.min(F.length - 1, P.t / .008), a = F[i | 0], b = F[Math.min(F.length - 1, (i | 0) + 1)], k = i % 1, f = a.map((v, j) => v + (b[j] - v) * k); c.position.set(P.s.cg[0] * .001 + f[1], f[2], f[3]); c.quaternion.set(f[4], f[5], f[6], f[7]).normalize(); this.shake(c.userData, f, (b[2] - a[2]) / .008, dt, 1); while (P.hits.length && P.t >= P.hits[0][0]) this.snd?.('set', P.hits.shift()[1]); this.dirty = this.sun.shadow.needsUpdate = true; if (P.t > .85) { this.fall = null; this.labBase(); } }
  // 落下の1コマに合わせて、重りと板を動かす
  shake(u, f, vy, dt, k) { u.weights.forEach((w, j) => bob(w, (f[9 + j] || 0) * 1000 * k)); u.rigs?.forEach(r => jog(r.R, 0, 0, vy, dt)); }
  meterRun(m, on) { this.labBase(); this.play1 = { m, t: 0, on, top: 0 }; this.dirty = true; }
  labStep(dt) {
    const P = this.play1, car = this.car; if (!P || !car || !this.lab) return; this.dirty = this.sun.shadow.needsUpdate = true; const u = car.userData, s = u.spec, L = this.lab.userData;
    if (P.d) { const F = P.d.F, f0 = F[0]; P.t += dt; let f = f0, up = 0; if (P.t < 0) { up = Math.max(0, 1 - (P.t + .75) / .6); up = up * up * (3 - 2 * up); } const q = Math.max(0, P.t) / P.slow, i = Math.min(F.length - 1, q / .008), a = F[i | 0], b = F[Math.min(F.length - 1, (i | 0) + 1)], k = i % 1; f = a.map((v, j) => v + (b[j] - v) * k);
      car.position.set(s.cg[0] * .001 + f[1], f[2] + (s.cg[1] * .001 - f0[2]) * up, f[3]); car.quaternion.set(f[4], f[5], f[6], f[7]).normalize(); if (up) car.quaternion.slerp(new THREE.Quaternion(), up); this.shake(u, f, P.t < 0 ? 0 : (b[2] - a[2]) / .008, dt / P.slow, 1 - up);
      while (P.hits.length && P.t > 0 && q >= P.hits[0][0]) this.snd?.('land', P.hits.shift()[1]); P.on?.(q, f[8]); if (q > P.d.hit + .02 && f[8] > (P.max || 0)) P.max = f[8]; if (P.max) { L.pin.visible = true; L.pin.position.y = Math.min(P.d.top, Math.max(P.max, P.d.top * Math.min(1, (q - P.d.hit) / .12))); }
      if (q > P.d.hit + P.d.settle + .25 || q >= F.at(-1)[0]) { this.play1 = null; P.on?.(-1); this.labBase(); } }
    else { const m = P.m; P.t += dt; const end = 5, t = Math.min(P.t, end), l = m.L[Math.min(m.L.length - 1, t / .02 | 0)], off = P.t > end ? Math.exp(-(P.t - end) * 3) : 1, v = l[1] * off; P.top = Math.max(P.top, v); const w = l[2] / 60 * 2 * Math.PI * off; for (const q of u.wheels) q.rotation.z -= Math.min(w, 47) * dt; for (const q of L.rolls) q.rotation.z += Math.min(w * 2.6, 60) * dt; car.position.y = (s.cg[1] + LIFT) * .001 + (Math.random() - .5) * .00035 * Math.min(1, v / 18); L.draw(v, P.top, l, m.L, t); P.on?.(t, v, l); if (P.t > end + 1.1) { this.play1 = null; L.draw(0, P.top, m.L.at(-1), m.L, end); this.labBase(); P.on?.(-1, P.top); } }
  }
  // 机の場面(開封・工具箱)へ切り替える
  toDesk() { this.desk ??= new Desk(this); this.mode = 'desk'; this.dirty = true; return this.desk; }
  // メインメニューの街
  toTown(spec) { this.town ??= new Town(this); this.mode = 'town'; this.town.go = null; this.town.hold = 0; this.town.setCar(spec); this.dirty = true; return this.town; }
  // 塗装ブース。終わると、もとの場面に戻す
  toBooth(a, b, id, on) { this.booth ??= new Booth(this); this.mode = 'booth'; this.dirty = true; return this.booth.start(a, b, id, on); }
  shadeDisc() { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .73).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false, opacity: .8 })); return b; }
  // 模型店の中
  toShop(k, snap) { if (!this.shop) snap = true; this.shop ??= new Shop(this); this.mode = 'shop'; this.shop.go(k, snap); }
  // 立体を2次元の絵(箱絵や側面の図)に写し込む。背景は、いまそこに描いてある絵
  stamp(g, obj, x, y, w, h, { eye, at, fov, key, bg }) {
    const s = new THREE.Scene(), k = g.getTransform().a, [X, Y, W, H] = [x, y, w, h].map(v => Math.round(v * k)); let t = null; if (bg) s.background = new THREE.Color(bg); else { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(g.canvas, X, Y, W, H, 0, 0, W, H); t = s.background = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; }
    s.environment = this.env('studio'); s.environmentIntensity = .75; s.add(new THREE.HemisphereLight('#fff', '#b9a08a', .8)); const l = new THREE.DirectionalLight('#fff3dc', 3); l.position.set(...key); s.add(l, obj); this.selfShade(l, .13); const c = new THREE.PerspectiveCamera(fov, w / h, .01, 5); c.position.set(...eye); c.lookAt(...at);
    this.shoot(W, H, s, c); g.drawImage(this.cv, 0, 0, W, H, x, y, w, h); this.unshoot(); t?.dispose(); l.shadow.map?.dispose(); s.remove(obj);
  }
  selfShade(l, r) { l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = .01; c.far = 2; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -.0005; l.shadow.normalBias = .0008; }
  // 小さな写真。別の描画先に撮るので、画面は止まらない。背景は透明
  async capture(s, c, w, h) {
    const R = this.r, t = new THREE.WebGLRenderTarget(w, h, { samples: 4, colorSpace: THREE.SRGBColorSpace }); t.texture.internalFormat = 'RGBA8'; t.isXRRenderTarget = true; R.properties.get(t).__useRenderToTexture = false; const col = R.getClearColor(new THREE.Color()), a = R.getClearAlpha(); R.setClearColor(0, 0); R.setRenderTarget(t); R.render(s, c); const buf = new Uint8Array(w * h * 4), wait = R.readRenderTargetPixelsAsync(t, 0, 0, w, h, buf); R.setRenderTarget(null); R.setClearColor(col, a); await wait; t.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, A = buf[i + 3]; if (!A) continue; const k = 255 / A; d.data[o] = buf[i] * k; d.data[o + 1] = buf[i + 1] * k; d.data[o + 2] = buf[i + 2] * k; d.data[o + 3] = A; } g.putImageData(d, 0, 0); return cv;
  }
  shoot(w, h, s, c) { this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, c); }
  unshoot() { this.r.setPixelRatio(this.dpr); this.r.setSize(this.w || 300, this.h || 200, false); }
  // 店の棚に並べる写真
  async shelfShot(q, cfg, w = q.kind === 'kit' ? 600 : 220, h = q.kind === 'kit' ? 430 : 380) {
    const kit = q.kind === 'kit', o = kit ? kitBox(boxArt(this, q)).g : packMesh(q, cfg), s = new THREE.Scene(); s.background = kit ? null : this.peg ??= (() => { const c = document.createElement('canvas'); c.width = 220; c.height = 380; const g = c.getContext('2d'); g.fillStyle = '#c3cbc6'; g.fillRect(0, 0, 220, 380); for (let y = 0; y < 9; y++) for (let x = 0; x < 5; x++) { const X = 22 + x * 44, Y = 21 + y * 42.2; g.fillStyle = '#eef2ef'; g.beginPath(); g.arc(X + 1, Y + 1.4, 4.4, 0, 7); g.fill(); g.fillStyle = '#5d6863'; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); s.environment = this.env('studio'); s.environmentIntensity = kit ? .28 : .95; s.add(new THREE.HemisphereLight('#fff', '#ccc', kit ? 2.3 : 1.6)); const l = new THREE.DirectionalLight('#fff', kit ? 1.5 : 1.9); l.position.set(-60, 160, 170); s.add(l, o); this.selfShade(l, 130); l.shadow.camera.far = 500; l.shadow.bias = -.002; l.shadow.normalBias = .5;
    const c = new THREE.PerspectiveCamera(kit ? 12.6 : 15, w / h, 10, 4000); if (kit) { o.rotation.y = -.13; c.position.set(20, 690, 414); c.lookAt(1, 14, 3); } else { o.rotation.y = -.16; c.position.set(0, 0, 640); c.lookAt(0, -36, 0); const hk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 46, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8eaec', metalness: 1, roughness: .2 })); hk.position.set(0, 27.4, 6); hk.castShadow = true; s.add(hk); const wl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .3 })); wl.position.z = -16; wl.receiveShadow = true; s.add(wl); }
    const u = await this.capture(s, c, w, h); l.shadow.map?.dispose(); disposeCar(o); return u;
  }
  env(v) { return this.envs[v] ??= envMap(this.r, v); }
  // 描いてためてある影と映り込みは、画面の裏に回っている間に端末が捨てることがある。戻ってきたら作り直す
  worlds() { return [this.garage, this.desk?.scene, this.shop?.scene, this.town?.scene, this.booth?.scene, this.scene].filter(Boolean); }
  // スマホのメモリは少ないので、離れた場所の形と絵は描画側から降ろす。元は残るので、戻れば送り直される
  rest() {
    const S = this.mode === 'race' ? this.scene : this.mode === 'garage' ? this.garage : this[this.mode]?.scene, P = this.seen; if (!S || S === P) return; this.seen = S; if (!P || !this.small || !this.worlds().includes(P)) return;
    P.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isSprite && !o.isLine) return; o.geometry?.dispose(); for (const m of [].concat(o.material)) for (const t of Object.values(m)) if (t?.isTexture && !t.isRenderTargetTexture) t.dispose(); });
  }
  relight() { for (const S of this.worlds()) S.traverse(o => { if (o.isLight && o.castShadow) o.shadow.needsUpdate = true; }); this.dirty = true; }
  revive() { this.lost = false; const old = this.envs, L = Object.keys(old); this.envs = {}; const to = new Map(L.map(v => [old[v], this.env(v)])); for (const S of this.worlds()) if (S.environment) S.environment = to.get(S.environment) || (S === this.scene ? this.env(this.venueId) : S.environment); this.relight(); }
  // 見せる範囲(シートに隠れない部分)に合わせる
  size(w, h, inset = {}) { const n = w !== this.w || h !== this.h; this.w = w; this.h = h; this.inset = inset; if (n) this.setRes(); this.dirty = true; this.fit(); }
  fit() {
    const { w, h, inset: { r = 0, b = 0, t = 0 } } = this; if (!w || !h) return;
    const vw = Math.max(50, w - r), vh = Math.max(50, h - b - t); this.cam.aspect = vw / vh;
    this.cam.setViewOffset(vw, vh, 0, -t, w, h); this.vis = [vw, vh]; this.cam.updateProjectionMatrix();
  }
  showCar(spec) { this.mode = 'garage'; this.want = spec; this.dirty = true; if (!hasBody(spec.parts.body.id)) loadBody(spec.parts.body.id).then(() => { const now = this.want || this.held || this.car?.userData.spec; if (this.mode === 'garage' && now?.parts.body === spec.parts.body) this.showCar(now); }); }
  putCar() { const spec = this.want; this.want = null; this.sun.shadow.needsUpdate = true; if (this.car) disposeCar(this.car); this.car = buildCar(spec); this.car.position.y = spec.cg[1] * .001; this.car.position.x = spec.cg[0] * .001; this.garage.add(this.car); if (this.lab) this.labBase(); this.garage.environment = this.env('studio'); this.garage.environmentIntensity = .6; }
  // はじめの画面が出ているあいだに、作業台の絵の具(シェーダー)を用意しておく
  async warm() { if (this.want) this.putCar(); this.cam.updateMatrixWorld(); try { await Promise.race([this.r.compileAsync(this.garage, this.cam), new Promise(r => setTimeout(r, 6000))]); } catch { } this.dirty = true; }
  openRace(track, race, course) {
    this.closeRace(); const S = this.scene = new THREE.Scene(), v = this.venueId = course.venue || 'gym'; this.track = track; this.race = race; this.mode = 'race';
    S.background = new THREE.Color(VENUES[v].sky);  S.environmentIntensity = v === 'night' ? .7 : .55; S.fog = new THREE.Fog(VENUES[v].sky, 13, 34);
    this.venue = buildVenue(v, track.box, track); this.zoom = 1; this.over = null; S.add(trackMesh(track, v, this.lite || this.small), this.venue, this.set = dress(track, v, course.name, this.lite || this.small), this.lamp2 = lights(v, track.box, this.small || this.lite)); this.gate = startGate(course.name, track.half); S.add(this.gate); this.fx = new Fx(S, this.lite || this.small); this.tv = new Director(track); this.jolt = 0; this.airs = race.cars.map(() => 0); this.clack = race.cars.map(() => 0);
    // 映り込みは、いま組んだ会場をコースの中から撮ったものを使う
    if (this.lite || this.small) S.environment = this.env(v); else { const b = track.box, p = new THREE.PMREMGenerator(this.r), sh = this.r.shadowMap.enabled; this.refl?.dispose(); S.environment = this.env(v); this.r.shadowMap.enabled = false; this.refl = p.fromScene(S, .015, .05, 40, { position: new V3((b.x0 + b.x1) / 2, .5, (b.z0 + b.z1) / 2) }); this.r.shadowMap.enabled = sh; S.environment = this.refl.texture; p.dispose(); }
    this.cars = race.cars.map(c => { const m = c.pace ? foe(c.kind) : buildCar(c.spec, false, true); if (course.cargo && !c.pace) m.add(tofu(c.spec)); m.traverse(q => { q.castShadow = false; }); S.add(m); m.userData.roll = 0; const b = new THREE.Mesh(blob.g ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); b.geometry.userData.keep = 1; b.scale.set(.178, 1, .118); S.add(b); m.userData.blob = b; return m; });
    // 小さい画面と軽い画質では、見分けのつきにくい重ね塗りの反射と床の凹凸をはぶく
    if (this.lite || this.small) S.traverse(q => { for (const m of q.material ? [].concat(q.material) : []) { if (m.clearcoat && !m.userData.keep) { m.clearcoat = 0; m.roughness *= .7; } if (q.parent === this.venue && m.bumpMap) m.bumpMap = null; } });
    this.sky = new Weather(S, course.sky, this.lite || this.small, this.cars, track);
    // 動かない物の影は最初に1回だけ描く。車の影は、路面に置く1枚の絵
    for (const l of this.lamp2.children) if (l.shadow && l.isDirectionalLight) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
    // 俯瞰で車を見つけるための目印
    this.pins = race.cars.map(c => { const p = new THREE.Mesh(new THREE.ConeGeometry(.02, .045, 4), new THREE.MeshBasicMaterial({ color: LANE_COLORS[c.lane], toneMapped: false, depthTest: false, transparent: true })); p.rotation.x = Math.PI; p.renderOrder = 9; p.visible = false; S.add(p); return p; });
    this.snap = true; this.focus = 0; this.follow = null; this.oy = this.op = 0; this.hold = false; this.was = 0; this.top = 1; this.ms.length = 0; return this.r.compileAsync(S, this.cam).catch(() => { });
  }
  closeRace() { if (!this.scene) return; this.scene.traverse(o => { if (o.isMesh) { if (!o.geometry.userData.keep) o.geometry.dispose(); for (const m of [].concat(o.material)) for (const t of Object.values(m)) if (t?.isTexture && !t.isRenderTargetTexture && !t.userData.keep) t.dispose(); if (o.dispose) o.dispose(); } if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); }); this.fx?.free(); this.trail?.free(); this.trail = null; this.fx = this.set = this.tv = this.sky = null; this.scene = null; this.cars = null; this.race = null; this.wasOver = undefined; this.inset = {}; }
  // 自分の車の後ろに光を引く
  tail(kind, i) { this.trail?.free(); this.trail = kind && this.race?.cars[i] ? new Trail(this.scene, kind) : null; this.trailCar = i; }
  syncCars(dt) {
    this.race.cars.forEach((c, i) => {
      const m = this.cars[i], u = m.userData, a = this.race.acc; if (c.pace) foeStep(m, c, dt); m.position.set(c.x[0] + c.v[0] * a, c.x[1] + c.v[1] * a, c.x[2] + c.v[2] * a); // 計算の刻みの端数ぶん先へ送る
      m.quaternion.set(c.q[0], c.q[1], c.q[2], c.q[3]);
      u.roll -= c.om * dt; for (const w of u.wheels) w.rotation.z = u.roll; for (const r of u.rollers) r.rotation.y += c.speed * dt * 60;
      c.damp.forEach((d, j) => { const w = u.weights[j]; if (w) { bob(w, d.z * 1000); } }); if (u.rigs) for (const r of u.rigs) jog(r.R, c.pts[r.i[0]].g * 1000, c.pts[r.i[1]].g * 1000, c.v[1], dt);
      { const t = this.track, k = c.ci * 3, U = tmp.set(t.U[k], t.U[k + 1], t.U[k + 2]), h = tmp2.copy(m.position).sub(tmp3.set(t.P[k], t.P[k + 1], t.P[k + 2])).dot(U), b = u.blob, o = c.out || h < -.02; const y = o ? m.position.y : h; if (o) U.set(0, 1, 0); b.position.copy(m.position).addScaledVector(U, .0016 - y); b.material.opacity = .8 * Math.max(0, 1 - Math.max(0, y - .02) / .16); b.visible = b.material.opacity > .02; tmp2.set(c.R[0], c.R[3], c.R[6]).addScaledVector(U, -(c.R[0] * U.x + c.R[3] * U.y + c.R[6] * U.z)); if (tmp2.lengthSq() > .05) { tmp2.normalize(); tmp3.crossVectors(tmp2, U).normalize(); b.quaternion.setFromRotationMatrix(MM.makeBasis(tmp2, U, tmp3)); } }
    });
  }
  // 走りに合わせて出る物: 壁に当たった火花、着地のほこり、風の筋
  // 屋根に載せて運ぶ豆腐
  play(dt, target) {
    if (this.trail) this.trail.step(dt, this.cars[this.trailCar], this.race.cars[this.trailCar], this.track, this.fx);
    const F = this.fx, t = this.track, over = this.top2; if (!F) return;
    this.race.cars.forEach((c, i) => { if (c.parked) return; const X = this.cars[i].position, k = c.ci * 3, me = i === target; this.clack[i] -= dt;
      if (c.hit > .55 && this.clack[i] <= 0) { this.clack[i] = .1; const L = tmp2.set(t.L[k], t.L[k + 1], t.L[k + 2]), s = Math.sign(tmp3.set(X.x - t.P[k], 0, X.z - t.P[k + 2]).dot(L)) || 1; if (!over) F.spark(tmp3.copy(X).addScaledVector(L, s * .052).addScaledVector(tmp.set(t.T[k], 0, t.T[k + 2]), .05), L.multiplyScalar(-s * .7), Math.min(9, 2 + c.hit * 4 | 0)); if (me) this.jolt = Math.min(1, this.jolt + c.hit * .22); }
      if (c.air) this.airs[i] += dt; else { if (this.airs[i] > .07 && !over) { F.puff(tmp3.set(X.x, X.y - .012, X.z), Math.min(12, 4 + this.airs[i] * 40 | 0), .45); if (me) this.jolt = Math.min(1.2, this.jolt + this.airs[i] * 3); } this.airs[i] = 0; }
      if (c.out && c.speed > .6 && Math.random() < dt * 26) { F.puff(tmp3.set(X.x, .01, X.z), 1, .5); if (X.y < .06) F.spark(tmp3.set(X.x, .012, X.z), tmp2.set(-c.v[0], 0, -c.v[2]).multiplyScalar(.3), 2); }
      if (me && !over && c.speed > 2.2 && !c.out) { const n = (c.speed - 1.6) * dt * 26, D = tmp2.set(t.T[k], t.T[k + 1], t.T[k + 2]); for (let q = 0; q < n; q++) if (q + 1 <= n || Math.random() < n - q) { const e = (Math.random() > .5 ? 1 : -1) * (.09 + Math.random() * .3), f = .1 + Math.random() * .7; F.wind(tmp3.set(X.x + D.x * f + t.L[k] * e, X.y + .02 + Math.random() * .2, X.z + D.z * f + t.L[k + 2] * e), D, .06 + c.speed * .022, .1 + Math.random() * .22); } } });
    F.step(dt);
  }
  camera(dt, target) {
    const C = this.cam, c = this.race.cars[target], X = tmp.copy(this.cars[target].position), R = c.R; let fov = 32; const portrait = C.aspect < .9;
    const fwd = tmp2.set(R[0], 0, R[6]); if (fwd.lengthSq() < .01) fwd.set(1, 0, 0); fwd.normalize();
    if (!this.dir || this.snap) this.dir = fwd.clone(); this.dir.lerp(fwd, 1 - Math.exp(-dt * 5)).normalize();
    const sel = this.camMode, mode = c.out && sel < 3 ? 9 : [0, 1, 2, 3, 4][sel]; let eye, look, rate = 12, lr = 45; const over = sel > 2; if (this.set) this.set.userData.hi.visible = !over;
    if (over !== this.wasOver) { this.wasOver = over; this.inset = over && this.hudInset ? this.hudInset : {}; this.fit(); }
    this.pins.forEach((p, i) => { const q = this.race.cars[i]; p.visible = over && !q.parked; if (!p.visible) return; const d = this.eye.distanceTo(tmp3.set(q.x[0], q.x[1], q.x[2])); p.scale.setScalar(d * (portrait ? .5 : .36)); p.position.set(q.x[0], q.x[1] + .05 + d * (portrait ? .012 : .009), q.x[2]); });
    if (mode === 1) { const a = this.oy || 0, dx = this.dir.x * Math.cos(a) - this.dir.z * Math.sin(a), dz = this.dir.x * Math.sin(a) + this.dir.z * Math.cos(a), D = portrait ? .5 : .38, hh = portrait ? .17 : .14; eye = new V3(X.x - dx * D, X.y + hh + (this.op || 0), X.z - dz * D); if (!a && !c.out) { // 走ってきたレーンの上にカメラを置く。真後ろだとコーナーで壁の裏に入る
        const t = this.race.track; let i = c.ci, flat = true; for (let n = 0; n < D / .01 && t.prev[i] !== i; n++) { i = t.prev[i]; if (t.U[i * 3 + 1] < .8) flat = false; }
        if (flat) eye.set(t.P[i * 3], Math.max(t.P[i * 3 + 1], X.y - .02) + hh + (this.op || 0), t.P[i * 3 + 2]); else eye.y += .25; }
      look = new V3(X.x + this.dir.x * .2, X.y + .015, X.z + this.dir.z * .2); fov = 56 + Math.min(12, c.speed * 1.9); rate = 40; }
    else if (mode === 2) { eye = new V3(X.x + R[1] * .055 - R[0] * .06, X.y + R[4] * .055 - R[3] * .06, X.z + R[7] * .055 - R[6] * .06); look = eye.clone().add(new V3(R[0], R[3] - .06, R[6])); fov = 74; rate = 60; C.up.set(R[1], R[4], R[7]); }
    else if (mode === 3) { // コースの脇に立って見下ろす。引き具合は全体がちょうど収まるように計算
      const el = Math.max(.5, Math.min(1.45, .98 + (this.op || 0) * 1.6)), a = this.oy || 0; fov = 36; rate = 9;
      const key = [el.toFixed(2), a.toFixed(2), C.aspect.toFixed(2)].join(); if (this.over?.key !== key) this.over = { key, ...this.frameAll(el, a, fov, this.over?.turn) };
      const O = this.over, z = 1 / this.zoom, k = 1 - z; look = new V3(O.c.x * z + X.x * k, X.y * k, O.c.z * z + X.z * k); eye = look.clone().addScaledVector(O.dir, O.d * z);
    } else if (mode === 4) { const a = this.oy || 0, el = Math.max(.5, Math.min(1.5, 1.02 + (this.op || 0) * 1.6)), D = (portrait ? 2.5 : 1.9) / this.zoom; look = new V3(X.x + this.dir.x * .2, X.y, X.z + this.dir.z * .2); eye = look.clone().add(new V3(Math.sin(a) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(a) * Math.cos(el) * D)); fov = 36; rate = 14; }
    else if (mode === 9) { // 飛び出した車を、低い所から追う
      this.crash ??= { p: new V3(X.x - this.dir.x * .42, Math.max(.09, X.y + .1), X.z - this.dir.z * .42), t: 0 }; const q = this.crash; q.t += dt; const d = q.p.distanceTo(X); if (d > .75) q.p.lerp(X, 1 - Math.exp(-dt * (d - .75) * 5)); q.p.y += (.12 + Math.min(.16, q.t * .05) - q.p.y) * (1 - Math.exp(-dt * 2)); eye = q.p; look = X.clone(); fov = 46; rate = 14; lr = 14; }
    else { const s = this.tv.frame(dt, this.race, target, portrait, X, fwd, this.snap); if (s.cut) this.snap = true; ({ eye, look, fov, rate, lr } = s); if (this.oy && this.tv.kind === 'low') { const a = this.oy, x = eye.x - X.x, z = eye.z - X.z; eye.x = X.x + x * Math.cos(a) - z * Math.sin(a); eye.z = X.z + x * Math.sin(a) + z * Math.cos(a); eye.y += .04; } }
    if (mode !== 9) this.crash = null; if (mode !== 2) C.up.set(0, 1, 0);
    if (mode !== this.lastMode) { this.snap = true; this.lastMode = mode; }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * rate), kl = this.snap ? 1 : 1 - Math.exp(-dt * lr); this.eye.lerp(eye, k); this.look.lerp(look, kl); if (this.eye.y < .03) this.eye.y = .03;
    this.fov = this.snap ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 6)); this.snap = false;
    this.cull(); C.position.copy(this.eye); C.lookAt(this.look); if (!over) { this.jolt *= Math.exp(-dt * 7); const w = this.wob = (this.wob || 0) + dt * 34, a = this.jolt * .013 + (mode === 1 || mode === 0 && this.tv.kind === 'low' ? c.speed * .00042 : 0); C.rotateX(Math.sin(w * 1.7) * a); C.rotateY(Math.sin(w * 1.13 + 2) * a); if (mode < 2) { const t2 = this.track, u = c.ci * 3, m = Math.min(1, dt * 5), nx = t2.next[c.ci] * 3, bend = (t2.T[u] * t2.T[nx + 2] - t2.T[u + 2] * t2.T[nx]) * 100; this.lean = (this.lean || 0) + ((mode === 1 || this.tv.kind === 'low' ? bend * -.045 : 0) - (this.lean || 0)) * m; C.rotateZ(this.lean); } } if (C.fov !== this.fov) { C.fov = this.fov; C.updateProjectionMatrix(); }
  }
  // 部品棚や表に出す小さな写真
  static key(spec) { return [...DYES.map(d => spec.cfg[d[0]] || ''), spec.cfg.body, spec.cfg.c1, spec.cfg.c2, spec.cfg.c3, spec.cfg.pat, spec.cfg.fin, spec.cfg.num, spec.cfg.tire, spec.cfg.comp, spec.cfg.fr, spec.cfg.rr, spec.cfg.fu, spec.cfg.ru, spec.cfg.ms, spec.cfg.stab, spec.cfg.rstab || '', spec.cfg.damp, spec.cfg.dampm, spec.cfg.dampf, spec.cfg.flap, spec.cfg.euro, spec.cfg.chassis, spec.cfg.rim, spec.cfg.stay, spec.cfg.resin].join(); }
  async thumb(spec, w = 300, h = 190) {
    await loadBody(spec.parts.body.id);
    const s = new THREE.Scene(); s.environment = this.env('studio'); s.environmentIntensity = .6; s.add(new THREE.HemisphereLight('#fff', '#999', 1.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(.2, .5, .3); s.add(l); const c = buildCar(spec, false, 2); c.position.set(spec.cg[0] * .001, spec.cg[1] * .001, 0); s.add(c);
    const cam = new THREE.PerspectiveCamera(20, w / h, .01, 5); cam.position.set(.3, .2, .3); cam.lookAt(0, .02, 0); const u = await this.capture(s, cam, w, h); disposeCar(c); return new Promise((ok, ng) => u.toBlob(b => b ? ok(b) : ng(Error('写真')), 'image/webp', .85));
  }
  chassisShot(p) { // 車輪だけ付けた素のシャーシ
    const i = TABLES.chassis.indexOf(p), a = assemble(sanitize({ ...DEFAULT, chassis: i, tire: p.kit && p.gh < 3 ? 1 : 4, fr: 0, rr: 0 })), c = buildCar(a, true); return c;
  }
  async partShot(slot, p, w = 192, h = 138) {
    const o = slot === 'chassis' ? this.chassisShot(p) : display(slot, p); if (!o) return null;
    const s = new THREE.Scene(); s.environment = this.env('studio'); s.environmentIntensity = .75; s.add(new THREE.HemisphereLight('#fff', '#aaa', 1.1)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(20, 60, 40); s.add(l, o);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new V3()), z = { motor: 44, gear: 40, bat: 62, tire: 74, comp: 42, fr: 46, rr: 46, fb: 60, rb: 60, damp: 50, chassis: 172, rim: 58, stay: 66, resin: 62, shaft: 58, axle: 30, stab: 62, flap: 66, euro: 82 }[slot], cam = new THREE.PerspectiveCamera(12, w / h, 1, 2000), D = z / (2 * Math.tan(Math.PI / 30)) / 1.25;
    cam.position.copy(c).add((slot === 'chassis' ? new V3(.25, 1, .55) : new V3(.42, .5, .76)).normalize().multiplyScalar(D)); cam.lookAt(c); const u = await this.capture(s, cam, w, h); disposeCar(o); return u;
  }
  // 会場の箱がちょうど収まる距離と向き
  frameAll(el, a, fov, turn) {
    const b = this.track.box, m = .32, asp = this.cam.aspect, th = Math.tan(fov * Math.PI / 360), c = new V3((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2), pts = []; for (const x of [b.x0 - m, b.x1 + m]) for (const z of [b.z0 - m, b.z1 + m]) for (const y of [0, .12]) pts.push(new V3(x, y, z).sub(c));
    const need = az => { const dir = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), r = new V3(Math.cos(az), 0, -Math.sin(az)), u = dir.clone().cross(r); let d = 0; for (const p of pts) d = Math.max(d, p.dot(dir) + Math.max(Math.abs(p.dot(r)) / asp, Math.abs(p.dot(u))) / th); return { dir, d, c }; };
    const A = need(a), B = need(a + Math.PI / 2); turn ??= B.d < A.d * .93; return { ...(turn ? B : A), turn };
  }
  // カメラより手前の壁や棚は描かない
  cull() { const h = this.top2, d = this.eye, o = this.venue.position, b = this.track.box; for (const q of this.venue.children) { if (q.userData.top) { q.visible = !h; continue; } const at = q.userData.at, x = at ? at[0] : q.position.x, z = at ? at[1] : q.position.z; if (Math.abs(x) + Math.abs(z) < .01) continue; const ex = d.x - o.x, ez = d.z - o.z, near = (ex * x + ez * z) / (Math.hypot(ex, ez) || 1); q.visible = !(h && near > Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2 + .7); } }
  // スタート前。待っているあいだは自分の車と並びを交互に、信号が動きだしたら車の後ろから灯りを見る
  grid(t, go, me = 0, dt = .016) {
    const C = this.cam, p = C.aspect < .9, X = this.cars[Math.max(0, me)].position, kind = go ? 'go' : t % 11 < 6.4 ? 'me' : 'all', cut = this.gk !== kind + me; this.gk = kind + me; let fov = 40; if (this.inset !== (this.gridInset || {}) && !this.wasOver) { this.inset = this.gridInset || {}; this.fit(); } C.up.set(0, 1, 0); for (const q of this.pins) q.visible = false; if (this.set) this.set.userData.hi.visible = true; for (const q of this.venue.children) q.visible = true;
    if (kind === 'go') { this.goal.set(X.x - (p ? .5 : .4), X.y + (p ? .2 : .155), X.z + (p ? 0 : .02)); this.aimAt.set(X.x + .3, X.y + (p ? .09 : .07), X.z * .75); fov = p ? 62 : 56; }
    else if (kind === 'me') { const u = t % 11 / 6.4, a = -.5 + u, d = p ? .4 : .27; this.goal.set(X.x + Math.cos(a) * d, X.y + (p ? .17 : .125) - u * .02, X.z + Math.sin(a) * d * .55); this.aimAt.set(X.x + .004, X.y - .004, X.z); fov = 36; }
    else { const a = Math.sin((t % 11 - 6.4) * .3) * .3, d = p ? .95 : .72; this.goal.set(X.x + d * Math.cos(a), .24, d * .75 * Math.sin(a) + .1); this.aimAt.set(X.x + .03, .03, 0); fov = p ? 50 : 40; }
    const k = cut && kind !== 'go' ? 1 : 1 - Math.exp(-dt * 5); this.eye.lerp(this.goal, k); this.look.lerp(this.aimAt, k); this.fov = cut && kind !== 'go' ? fov : this.fov + (fov - this.fov) * k; C.position.copy(this.eye); C.lookAt(this.look); C.fov = this.fov; C.updateProjectionMatrix(); this.snap = this.top2; if (kind === 'go' && !this.top2) { this.tv.kind = 'low'; this.tv.age = 0; this.tv.dur = 2.4; }
  }
  // raw: 前のコマからの実際の間隔(ミリ秒)。止まっている画面は描かない
  render(dt, raw = 0) { if (this.mode !== 'shop') { this.cam.near = .01; this.cam.far = 60; } if (this.mode === 'race') { this.sky?.step(dt, this.cam); this.venue?.userData.step?.(Math.min(dt, .1)); } this.rest();
    if (raw) this.pace(raw); // 解像度を変えると画面が消えるので、描く前に決める
    if (this.mode === 'desk') { const mv = this.desk.update(Math.min(dt, .05)); if (!mv && !this.dirty) return void (this.ms.length = 0); this.dirty = false; const h = stance(this.desk.scene); if (h !== this.deskH) { this.deskH = h; this.desk.sun.shadow.needsUpdate = true; } this.r.render(this.desk.scene, this.cam); }
    else if (this.mode === 'shop') { const mv = this.shop.update(Math.min(dt, .15)); if (!mv && !this.dirty) return void (this.ms.length = 0); this.dirty = false; this.r.render(this.shop.scene, this.cam); }
    else if (this.mode === 'town') { this.town.update(Math.min(dt, .05)); this.r.render(this.town.scene, this.cam); }
    else if (this.mode === 'booth') { this.booth.update(Math.min(dt, .05)); this.r.render(this.booth.scene, this.cam); }
    else if (this.mode === 'garage') {
      const g = this.goalAim; if (g) { const A = this.aimed ??= { ...g }, q = this.bench.wide ? 1 - Math.exp(-dt * 7) : 1; let d = 0; for (const n in g) { d += Math.abs(g[n] - A[n]); A[n] += (g[n] - A[n]) * q; } if (d > .3) this.dirty = true; else { Object.assign(A, g); this.goalAim = null; } }
      const B = this.bench, on = B && (B.open || B.busy); if (this.want) { if (on) { B.load(this.want); this.held = this.want; this.want = null; this.dirty = true; } else this.putCar(); } if (!this.car && !on) return; if (this.play1) this.labStep(Math.min(dt, .05)); if (this.fall) this.fallStep(Math.min(dt, .033)); if (this.toy && !on) this.toyStep(Math.min(dt, .05));
      if (B) { if (on && B.update(dt)) this.dirty = this.sun.shadow.needsUpdate = true; const now = B.open || B.busy; if (!now && B.g.visible) { B.g.visible = false; B.fast = 1; if (this.show) { this.show = false; this.rev = 1.1; } if (this.held) { this.want = this.held; this.held = null; this.putCar(); } this.dirty = this.sun.shadow.needsUpdate = true; } if (now !== B.g.visible) { B.g.visible = now; this.sun.shadow.needsUpdate = true; } if (this.car) this.car.visible = !B.g.visible; const w = B.open || B.act ? 1 : 0; if (B.wide !== w) { B.wide = Math.abs(w - B.wide) < .004 ? w : B.wide + (w - B.wide) * (1 - Math.exp(-dt * 6)); this.dirty = true; } } if (this.spin > 0) { this.ty += dt * this.spin * .8; this.spin -= dt * .75; } const ey = this.ty - this.yaw, ep = this.tp - this.pitch; if (Math.abs(ey) + Math.abs(ep) > 4e-4) { const k = 1 - Math.exp(-dt * 20); this.yaw += ey * k; this.pitch += ep * k; } else if (!this.dirty && !this.rev) return void (this.ms.length = 0); this.dirty = false; if (this.rigAt !== this.yaw) { this.rigAt = this.yaw; this.rig.rotation.y = Math.PI / 2 - this.yaw; if (!this.small || (this.odd = !this.odd) || Math.abs(ey) < .01) this.sun.shadow.needsUpdate = true; }
      if (this.rev && this.car?.visible) { this.rev -= dt; const k = this.rev > .5 ? Math.min(1, (1.1 - this.rev) * 5) : Math.max(0, this.rev * 2); if (this.rev > 0) this.dirty = true; else this.rev = 0; for (const q of this.car.userData.wheels) q.rotation.z -= dt * 55 * k; this.car.position.y = this.car.userData.spec.cg[1] * .001 + (this.rev ? Math.random() * .0005 * k : 0); if (!this.revved) { this.revved = 1; this.snd?.('spin'); } if (!this.rev) this.revved = 0; }
      this.room.spread(B?.wide || 0); const [vw, vh] = this.vis || [1, 1], a = vw / vh, D = (.43 * Math.max(1, 1.22 / a) + .02) * (this.near || 1), C = this.cam, k = B?.wide || 0, A = this.aimed ??= { x: 0, z: 0, w: 400, h: 300 }, th = Math.tan(13 * Math.PI / 180), DW = Math.max(A.h / 2 * (.35 + .65 * Math.sin(this.pitch)) / th, A.w / 2 / th / a) * .00108 * (this.near || 1), R0 = D + (DW - D) * k; C.fov = 26; C.up.set(0, 1, 0); C.position.set(Math.cos(this.yaw) * Math.cos(this.pitch) * R0 + A.x * .001 * k, Math.sin(this.pitch) * R0 + .034 * (1 - k), Math.sin(this.yaw) * Math.cos(this.pitch) * R0 + A.z * .001 * k); C.lookAt(A.x * .001 * k, .034 * (1 - k), A.z * .001 * k); C.updateProjectionMatrix(); C.updateMatrixWorld(); this.r.render(this.garage, C); this.onDraw?.();
    } else if (this.scene) this.r.render(this.scene, this.cam);
  }
}
