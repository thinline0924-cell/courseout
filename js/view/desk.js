// 作業机の場面。箱を開ける・袋を破る・工具箱を開く。指で引いた量がそのまま開き具合になる
import * as THREE from '../../vendor/three.module.min.js';
import { bench0, bottle, looks } from './atelier.js';
import { gachaBox, capsule } from './deco.js';
import { shell } from './bodies.js';
import { mesh, slab } from './partmesh.js';
import { BENCHES, MATS } from '../data/prize.js';
import { wrap } from '../data/shop.js';
import { sanitize, TABLES } from '../data/parts.js';
import { boxArt, kitBox, boxTape, kitContents, packMesh, toolCase, contents, BOX } from './boxes.js';
import { disposeCar } from './carmesh.js';

const V = THREE.Vector3, ez = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export class Desk {
  constructor(stage) {
    this.S = stage; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#2a1a0e'); s.environment = stage.env('studio'); s.environmentIntensity = .62; s.fog = new THREE.Fog('#2a1a0e', 1.2, 3.2);
    this.sk = ''; this.hemi = new THREE.HemisphereLight('#fff6e6', '#6a4a30', .9); s.add(this.hemi); const l = new THREE.DirectionalLight('#fff4e2', 2); l.position.set(.35, .8, .45); l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -.36; c.right = c.top = .36; c.near = .1; c.far = 2; l.shadow.mapSize.setScalar(stage.small ? 1024 : 2048); l.shadow.bias = -.0004; l.shadow.normalBias = .0008; s.add(l); this.sun = l; this.style(0, 0);
    this.root = new THREE.Group(); this.root.scale.setScalar(.001); s.add(this.root); this.eye = new V(); this.look = new V(); this.yaw = 0; this.pit = 0; this.anim = []; this.cam = { at: [0, 0, 0], dir: [0, 1, 1], w: 200, h: 200 };
  }
  // 作業台とマットを、車庫と同じ物にする
  style(b, m) { const id = BENCHES[b]?.id || 'std', c = MATS[m]?.c, k = id + c; if (k === this.sk) return; this.sk = k; if (this.top) { this.scene.remove(this.top); this.top.traverse(q => { if (!q.isMesh) return; q.geometry.dispose(); for (const n of ['map', 'bumpMap', 'emissiveMap']) q.material[n]?.dispose(); }); } this.top = bench0(id, c); this.top.scale.setScalar(.001); this.scene.add(this.top); const L = looks(id); this.scene.background.set(L.haze); this.scene.fog.color.set(L.haze); this.hemi.color.set(L.light[2]); this.hemi.groundColor.set(L.light[3]); this.sun.color.set(L.light[0]); }
  // ---- カプセル ----
  // 中身の立体。どれも、だいたい 60mm の大きさにそろえる
  prize(c, cfg) {
    let o; if (c.slot === 'body') o = shell(sanitize({ ...wrap('body', c.i).cfg }), TABLES.body[c.i].id, TABLES.body[c.i].name); else if (c.slot) o = contents(wrap(c.slot, c.i), cfg); else if (c.paint !== undefined) o = bottle(c.paint); else if (c.bench !== undefined) { o = bench0(BENCHES[c.bench].id, MATS[0].c); const d = o.children[0]; o.remove(d); const t = mesh(slab(760, 580, 30, 10), d.material, 0, -20, 0); t.material.map?.repeat.set(1, 1); o.add(t); } else o = shell(sanitize({ ...cfg, ...(c.fin !== undefined ? { fin: c.fin } : { pat: c.pat, c1: 32, c2: 1 }) }), TABLES.body[cfg.body].id, TABLES.body[cfg.body].name);
    const b = new THREE.Box3().setFromObject(o), z = b.getSize(new V()), m = b.getCenter(new V()), g = new THREE.Group(); if (!isFinite(z.x) || z.x < 1) { z.set(130, 40, 80); m.set(0, 25, 0); b.min.y = 10; } o.position.sub(new V(m.x, b.min.y, m.z)); g.add(o); g.userData.k = (c.paint !== undefined ? 46 : 74) / Math.max(z.x, z.z, z.y); g.userData.h = z.y; return g;
  }
  openCaps(list, cfg, on) {
    this.clear(); this.kind = 'caps'; this.on = on; const M = gachaBox(), u = M.userData, R = this.root, n = list.length, tall = this.S.cam.aspect < 1, cols = tall ? 2 : 5, one = n === 1; M.position.set(0, 0, -150); R.add(M); this.S.snd?.('put');
    const spot = i => one ? [0, 96] : [(i % cols - (cols - 1) / 2) * 92, 30 + Math.floor(i / cols) * 92 + (tall ? -10 : 40)], caps = list.map((c, i) => { const q = capsule(c.t); q.visible = false; q.userData.r = [Math.random() * 6, Math.random() * 6]; R.add(q); return q; }), heap = u.heap.position.clone(), wide = () => this.view(one ? { at: [0, 40, 60], dir: [0, .62, .86], w: 190, h: 190 } : tall ? { at: [0, 0, 190], dir: [0, 1, .42], w: 210, h: 500 } : { at: [0, 10, 96], dir: [0, .9, .6], w: 500, h: 230 });
    this.view({ at: [0, 172, -90], dir: [.12, .22, 1], w: 250, h: 390 }, true); let clk = 0;
    this.steps = [
      { hint: 'つまみを回す', way: [1, .35], snd: 'dial', f: p => { u.crank.rotation.z = -p * Math.PI * 2; const c = Math.floor(p * 8); if (c !== clk) { clk = c; this.S.snd?.('dial'); } const w = Math.sin(p * 3.14); u.heap.position.set(heap.x + Math.sin(p * 40) * 1.6 * w, heap.y + Math.abs(Math.sin(p * 27)) * 3 * w, heap.z); }, end: () => { this.S.snd?.('put'); caps.forEach((q, i) => { const [x, z] = spot(i), o = u.out, r0 = q.userData.r[0]; this.run(i * .13, .85, t => { q.visible = true; const e = out(t), hop = Math.abs(Math.cos(t * 9)) * (1 - t) * 26; q.position.set(mix(o[0], x, e), 22 + hop + (1 - e) * 10, mix(o[2] - 150, z, e)); q.rotation.set((1 - e) * 9 + .62, 0, (1 - e) * r0); }, () => this.S.snd?.('pick')); }); wide(); } },
      { hint: one ? 'カプセルを開ける' : 'まとめて開ける', way: [0, -1], snd: 'latch', f: p => { const e = ez(p); caps.forEach(q => { q.userData.up.position.y = e * 14; q.userData.up.rotation.z = -e * .5; q.rotation.y = Math.sin(p * 22) * .1 * (1 - p); }); }, end: () => {
        list.forEach((c, i) => { const q = caps[i], [x, z] = spot(i), g = this.prize(c, cfg), k = g.userData.k * (one ? 1.35 : 1); g.visible = false; R.add(g); this.run(i * .1, .5, t => { const e = out(t); q.userData.up.position.set(e * 40, 14 + e * 40, -e * 60); q.userData.up.rotation.z = -.5 - e * 3; q.userData.lo.position.y = -e * 4; if (t > .5) { q.visible = false; } g.visible = true; g.scale.setScalar(k * (.2 + .8 * e)); g.position.set(x, Math.sin(t * 3.14) * 36 + 1, z); g.rotation.y = -.5 + e * .5; }, () => { if (i % 3 === 0) this.S.snd?.('pick'); (this.turns ??= []).push(g); }); });
        this.run(.6 + n * .1, .01, () => { }, () => { this.free = true; this.spin = one ? this.turns[0] : null; this.on.done(); }); } },
    ]; this.turns = []; this.next();
  }
  clear() { disposeCar(this.root); this.scene.add(this.root); this.root.clear(); this.anim = []; this.step = -1; this.p = 0; this.goal = null; this.yaw = this.pit = 0; this.free = false; this.spin = null; this.kind = ''; this.tick = null; this.tap = null; }
  // 時間で動かす: f(0→1)
  run(d, dur, f, end) { this.anim.push({ t: -d, dur, f, end }); }
  view(o, snap) { Object.assign(this.cam, o); if (snap) this.snap = true; }
  // ---- 箱 ----
  openKit(kit, on) {
    this.clear(); this.kind = 'kit'; this.on = on; const art = boxArt(this.S, kit), b = kitBox(art), tape = boxTape(), R = this.root; b.g.add(tape); b.g.rotation.y = -.16; R.add(b.g); this.S.snd?.('put');
    this.view({ at: [0, 18, 0], dir: [0, .86, .62], w: 252, h: 190 }, true);
    const items = kitContents(kit, art), H = BOX.h; let built = false;
    // 箱に収まっているときの並び [x, y, z, 向き, 縮み]
    const inBox = [[-6, 20, 6, 0, .92], [20, 9, -6, 0, .7], [-48, 6, 0, 0, .86], [42, 12, 4, 1.57, .72], [66, 8, 30, 0, .6], [-36, 34, -22, .1, .8], [34, 33, 14, -.12, .84]];
    const hold = items.map(([, o], i) => { const h = new THREE.Group(); h.add(o); const [x, y, z, r, k] = inBox[i]; h.position.set(x, y, z); h.rotation.y = r; h.scale.setScalar(k); h.visible = false; b.g.add(h); return h; });
    this.steps = [
      { hint: '封のテープを切る', way: [0, 1], f: p => { tape.children.forEach((c, i) => { c.position.x = 24 + p * 60; c.rotation.z = -p * .8 * (i ? 1 : .6); c.position.y = [H + .3, H / 2, H / 2][i] + p * p * 50; }); }, snd: 'rip', end: () => { tape.visible = false; } },
      { hint: 'ふたを持ち上げる', way: [0, -1], f: p => { if (p > 0 && !built) { built = true; hold.forEach(h => { h.visible = true; }); } const e = ez(p); b.lid.position.y = e * 110; b.lid.position.z = -e * e * 40; b.lid.rotation.x = -e * .5; }, snd: 'box', end: () => this.spread(b, items, hold, kit) },
    ]; this.next();
  }
  spread(b, items, hold, kit) {
    const tall = this.S.cam.aspect < 1, R = this.root; // 縦長の画面は2列、横長は3列で並べる
    const spots = tall ? [[0, -150, 0], [0, -48, 0], [-62, 72, 0], [48, 62, 1.5708], [-60, 176, 0], [52, 160, .04], [56, 236, -.05]] : [[-128, -66, 0], [54, -68, 0], [-168, 54, 0], [-40, 62, 0], [66, 48, 0], [168, 18, .06], [168, 94, -.05]];
    const L0 = b.lid.position.clone(), r0 = b.lid.rotation.x, G0 = b.g.position.clone(), back = tall ? [0, 0, -330] : [0, 0, -260];
    this.run(0, .8, t => { const e = ez(t); b.lid.position.set(mix(L0.x, tall ? 0 : 230, e), mix(L0.y, 0, e) + Math.sin(e * 3.14) * 40, mix(L0.z, tall ? -140 : 0, e)); b.lid.rotation.x = mix(r0, 0, e); });
    this.run(.1, .9, t => { const e = ez(t); b.g.position.set(mix(G0.x, back[0] - (tall ? 0 : 110), e), 0, mix(G0.z, back[2], e)); b.g.rotation.y = mix(-.16, 0, e); });
    this.view(tall ? { at: [0, 0, 36], dir: [0, 1, .34], w: 222, h: 462 } : { at: [14, 0, 4], dir: [0, 1, .46], w: 470, h: 268 });
    hold.forEach((h, i) => { this.run(.55 + i * .2, .75, (() => { let A, q0, k0; return t => { if (!A) { R.attach(h); A = h.position.clone(); q0 = h.rotation.y; k0 = h.scale.x; this.S.snd?.('pick'); } const e = out(t), [x, z, r] = spots[i]; h.position.set(mix(A.x, x, e), mix(A.y, 0, e) + Math.sin(Math.min(1, t) * 3.1416) * 60, mix(A.z, z, e)); h.rotation.y = mix(q0, r, e); h.scale.setScalar(mix(k0, 1, e)); }; })(), i === hold.length - 1 ? () => { this.free = true; this.on.done(items.map(q => q[0])); } : null); });
  }
  // ---- 袋 ----
  openPack(q, cfg, on) {
    this.clear(); this.kind = 'pack'; this.on = on; const P = packMesh(q, cfg), u = P.userData, R = this.root, T = new THREE.Group(); T.add(P); P.position.y = 42; T.rotation.x = -1.02; T.position.set(0, 40, 0); R.add(T); this.S.snd?.('bag');
    this.view({ at: [0, 40, 0], dir: [0, .86, .5], w: 128, h: 182 }, true);
    const iy = u.inner.position.y, pins = u.head.userData.pins, legs = pins.map(p => p.position.clone()), show = contents(q, cfg), box = new THREE.Box3().setFromObject(show), sz = box.getSize(new V()), ct = box.getCenter(new V()), big = Math.max(sz.x, sz.z), k = Math.min(3, 92 / big), H = new THREE.Group(); show.position.sub(new V(ct.x, box.min.y, ct.z)); H.add(show); H.visible = false; R.add(H); this.tilt = null;
    this.steps = [
      { hint: '台紙をはがす', way: [1, -.6], snd: 'staple', f: p => { const e = p * p; u.head.rotation.x = -e * 1.5; u.head.position.set(e * 46, -4 + e * 34, e * 40); u.head.rotation.z = -e * .5; pins.forEach((n, i) => { n.position.copy(legs[i]).add(new V((i ? -1 : 1) * p * 9, -p * 7, p * 22)); n.rotation.z = p * 5; }); }, end: () => { const s = u.head.position.clone(); this.run(0, .5, t => { u.head.position.set(s.x + t * 160, s.y + t * 60 - t * t * 80, s.z - t * 60); u.head.rotation.z = -.5 - t * 2; }, () => { u.head.visible = false; }); } },
      { hint: '袋から引き出す', way: [0, -1], snd: 'bag', f: p => { const e = ez(p); u.inner.position.y = iy + e * 128; u.inner.position.z = -4 + e * 12; u.sheet.position.y = -60 + e * 40; u.bag.scale.z = 1 + Math.sin(p * 3.14) * .35; }, end: () => {
        const w = u.inner; T.updateMatrixWorld(true); R.attach(w); const a = w.position.clone(), qa = w.quaternion.clone(); this.run(0, .55, t => { const e = ez(t); T.position.set(0, 40 - e * 36, -e * 260); T.rotation.x = -1.02 - e * .5; w.position.set(mix(a.x, 0, e), mix(a.y, 60, e), mix(a.z, 20, e)); w.scale.setScalar(1 - e * .35); }, () => { w.visible = false; H.visible = true; this.S.snd?.('pick'); this.run(0, .5, t => { const e = out(t), b2 = 1 + Math.sin(t * 3.14) * .1; H.scale.setScalar(k * (.6 + .4 * e) * b2); H.position.set(0, (1 - e) * 60 + 1, 10); }); this.spin = H; this.free = true; this.on.done(); });
        this.view({ at: [0, sz.y * k * .4, 6], dir: [0, .72, .7], w: 128, h: 128 }); } },
    ]; this.next();
  }
  // ---- 工具箱 ----
  showCase(have, cars, on, quick, skin = 0) {
    this.clear(); this.kind = 'case'; this.on = on; const c = this.box = toolCase(have, cars, skin); this.root.add(c); this.load = c.userData.load; this.wait = 0; const wide = () => this.view({ at: [0, 84, -6], dir: [0, 1, .78], w: 336, h: 300 }); this.home = wide; this.view({ at: [0, 46, 0], dir: [.25, .5, .85], w: 330, h: 210 }, true); this.focus = null;
    this.steps = [{ hint: '留め具をはずして開く', way: [0, -1], snd: 'latch', f: p => c.userData.pose(p), end: () => { wide(); this.free = true; this.on.done(); } }]; if (quick) { c.userData.pose(1); wide(); this.snap = true; this.step = 1; this.free = true; this.on.done(); } else this.next();
    // 皿のどこを押したか
    this.tap = (x, y) => { if (!this.free) return; const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.S.cam); let best = null; for (const q of c.userData.cells) { const b = new THREE.Box3(), w = q.C.getWorldPosition(new V()), hw = q.w / 2000, hd = q.d / 2000; b.set(new V(w.x - hw, w.y - .004, w.z - hd), new V(w.x + hw, w.y + .03, w.z + hd)); const p = r.ray.intersectBox(b, new V()); if (p) { const d = p.distanceTo(r.ray.origin); if (!best || d < best.d) best = { d, slot: q.slot }; } } if (best) this.on.cell(best.slot); };
  }
  zoomTo(slot) { const q = slot && this.box?.userData.cells.find(c => c.slot === slot); if (!q) return this.home?.(); const w = q.C.getWorldPosition(new V()).multiplyScalar(1000), low = slot === 'tire'; this.yaw = this.pit = 0; this.view({ at: [w.x, w.y + 8, w.z], dir: [0, low ? .97 : .9, low ? .3 : .5], w: q.w + 40, h: q.d + 34 }); }
  // ---- 進める ----
  next() { this.step++; this.p = 0; this.goal = null; this.made = false; const s = this.steps[this.step]; if (s) this.on.hint(s.hint); else this.on.hint(''); }
  drag(dx, dy) { if (this.free) { if (this.spin) this.spin.rotation.y += dx * .011; else this.yaw = clamp(this.yaw + dx * .005, -1.1, 1.1); this.pit = clamp(this.pit + dy * .004, -.5, .45); this.held = true; return; } const s = this.steps?.[this.step]; if (!s || this.goal === 1) return; const [a, b] = s.way, l = Math.hypot(a, b); this.goal = null; this.p = clamp(this.p + (dx * a + dy * b) / l / 230); if (this.p > .05 && !this.made) { this.made = true; this.S.snd?.(s.snd); } if (this.p >= 1) this.goal = 1; }
  release() { const s = this.steps?.[this.step]; if (!s || this.free || this.goal === 1) return; this.goal = this.p > .38 ? 1 : 0; }
  auto() { const s = this.steps?.[this.step]; if (!s || this.free || this.goal === 1) return; if (!this.made) { this.made = true; this.S.snd?.(s.snd); } this.goal = 1; }
  update(dt) { let mv = this.anim.length > 0 || this.goal !== null || !!(this.spin && !this.held) || this.snap || !!this.load?.length;
    if (this.kind === 'case' && this.load?.length && ++this.wait % 4 === 0) this.load.shift()(); // 車は重いので、箱が出てから1台ずつ入れる
    const s = this.steps?.[this.step]; if (s && !this.free) { if (this.goal !== null) this.p = this.goal ? Math.min(1, this.p + dt * 1.5) : Math.max(0, this.p - dt * 3); s.f(this.p); if (this.goal === 0 && !this.p) { this.goal = null; this.made = false; } if (this.p >= 1 && this.goal === 1) { s.end?.(); if (this.steps[this.step + 1]) this.next(); else { this.step++; this.on.hint(''); } } }
    for (const a of [...this.anim]) { a.t += dt; if (a.t < 0) continue; const t = clamp(a.t / a.dur); a.f(t); if (t >= 1) { this.anim.splice(this.anim.indexOf(a), 1); a.end?.(); } }
    if (this.spin && !this.held) this.spin.rotation.y += dt * .5;
    // 指定の広さがちょうど収まる距離にカメラを置く
    const C = this.S.cam, { at, dir, w, h } = this.cam, fov = 26, th = Math.tan(fov * Math.PI / 360), D = Math.max(h / 2 / th, w / 2 / th / C.aspect) * .001 * 1.04, d = new V(...dir).normalize(), el = clamp(Math.asin(d.y) + this.pit, .12, 1.52), az = Math.atan2(d.x, d.z) - this.yaw, k = this.snap ? 1 : 1 - Math.exp(-dt * 5), L = new V(...at).multiplyScalar(.001);
    this.look.lerp(L, k); this.eye.lerp(new V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(D).add(L), k); this.snap = false; C.up.set(0, 1, 0); C.fov = fov; C.position.copy(this.eye); C.lookAt(this.look); C.updateProjectionMatrix(); if (this.last && this.last.distanceToSquared(this.eye) > 1e-11) mv = true; (this.last ??= new V()).copy(this.eye); return mv;
  }
}
