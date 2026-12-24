// 描画の土台。車庫とレースの2つの場面を1つのキャンバスで切り替える
import * as THREE from '../../vendor/three.module.min.js';
import { buildCar, disposeCar } from './carmesh.js';
import { display } from './partmesh.js';
import { polish } from './bodies.js';
import { buildVenue } from './venue.js';
import { Desk } from './desk.js';
import { boxArt, kitBox, packMesh } from './boxes.js';
import { TABLES, DEFAULT, assemble, sanitize } from '../data/parts.js';
import { trackMesh, startGate, lights, envMap, workbench, VENUES, LANE_COLORS } from './world.js';

const V3 = THREE.Vector3, tmp = new V3(), tmp2 = new V3(), tmp3 = new V3(), Q = new THREE.Quaternion();
export const CAMS = ['俯瞰', '俯瞰で追う', '追走', '中継', '車載'];

export class Stage {
  constructor(canvas) {
    this.cv = canvas; this.small = Math.min(innerWidth, innerHeight) < 600;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1;
    this.dpr = Math.min(devicePixelRatio || 1, this.small ? 2 : 2); this.r.setPixelRatio(this.dpr);
    this.cam = new THREE.PerspectiveCamera(32, 1, .01, 60); this.envs = {}; this.mode = ''; this.camMode = 0; this.slow = 0;
    this.garage = new THREE.Scene(); this.garage.background = new THREE.Color('#1f6b52'); this.garage.add(workbench(), lights(null, null, false)); this.yaw = .75; this.pitch = .42; this.spin = true;
    this.look = new V3(); this.eye = new V3();
    const pt = new Map(); let gap = 0; const zoom = k => { if (this.mode === 'garage') this.near = Math.max(.55, Math.min(1.5, (this.near || 1) / k)); else this.zoom = Math.max(1, Math.min(6, this.zoom * k)); };
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014)); }, { passive: false });
    canvas.addEventListener('pointerdown', e => { pt.set(e.pointerId, e); gap = 0; });
    canvas.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, e); if (pt.size === 2) { const [p, q] = [...pt.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (gap) zoom(d / gap); gap = d; drag = null; } });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { pt.delete(e.pointerId); gap = 0; });
    let drag = null; let moved = 0; canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; moved = 0; this.spin = false; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (this.mode === 'desk') this.desk.drag(dx, dy); else if (this.mode === 'garage') { this.yaw += dx * .009; this.pitch = Math.max(.08, Math.min(1.35, this.pitch + dy * .006)); } else { this.oy = (this.oy || 0) + dx * .008; this.op = Math.max(-.3, Math.min(.5, (this.op || 0) + dy * .003)); } });
    const up = e => { if (this.mode === 'desk' && drag) { if (moved < 8) { if (this.desk.free) this.desk.tap?.(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2); else this.desk.auto(); } else this.desk.release(); } drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  // 机の場面(開封・工具箱)へ切り替える
  toDesk() { this.desk ??= new Desk(this); this.mode = 'desk'; return this.desk; }
  // 立体を2次元の絵(箱絵や側面の図)に写し込む。背景は、いまそこに描いてある絵
  stamp(g, obj, x, y, w, h, { eye, at, fov, key, bg }) {
    const s = new THREE.Scene(), k = g.getTransform().a, [X, Y, W, H] = [x, y, w, h].map(v => Math.round(v * k)); let t = null; if (bg) s.background = new THREE.Color(bg); else { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(g.canvas, X, Y, W, H, 0, 0, W, H); t = s.background = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; }
    s.environment = this.env('studio'); s.environmentIntensity = .75; s.add(new THREE.HemisphereLight('#fff', '#b9a08a', .8)); const l = new THREE.DirectionalLight('#fff3dc', 3); l.position.set(...key); s.add(l, obj); this.selfShade(l, .13); const c = new THREE.PerspectiveCamera(fov, w / h, .01, 5); c.position.set(...eye); c.lookAt(...at);
    this.shoot(W, H, s, c); g.drawImage(this.cv, 0, 0, W, H, x, y, w, h); this.unshoot(); t?.dispose(); l.shadow.map?.dispose(); s.remove(obj);
  }
  selfShade(l, r) { l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = .01; c.far = 2; l.shadow.mapSize.setScalar(1024); l.shadow.bias = -.0005; l.shadow.normalBias = .0008; }
  shoot(w, h, s, c) { this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, c); }
  unshoot() { this.r.setPixelRatio(this.dpr); this.r.setSize(this.w || 300, this.h || 200, false); }
  // 店の棚に並べる写真
  shelfShot(q, cfg, w = q.kind === 'kit' ? 380 : 220, h = q.kind === 'kit' ? 250 : 380) {
    this.shots ??= new Map(); const key = 'shelf' + q.id + (q.slot === 'fin' || q.slot === 'tire' ? [cfg.body, cfg.c1, cfg.c3].join() : ''); if (this.shots.has(key)) return this.shots.get(key);
    const kit = q.kind === 'kit', o = kit ? kitBox(boxArt(this, q)).g : packMesh(q, cfg), s = new THREE.Scene(); s.background = kit ? new THREE.Color('#fff') : this.peg ??= (() => { const c = document.createElement('canvas'); c.width = 220; c.height = 380; const g = c.getContext('2d'); g.fillStyle = '#c3cbc6'; g.fillRect(0, 0, 220, 380); for (let y = 0; y < 9; y++) for (let x = 0; x < 5; x++) { const X = 22 + x * 44, Y = 21 + y * 42.2; g.fillStyle = '#eef2ef'; g.beginPath(); g.arc(X + 1, Y + 1.4, 4.4, 0, 7); g.fill(); g.fillStyle = '#5d6863'; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); s.environment = this.env('studio'); s.environmentIntensity = kit ? .8 : .95; s.add(new THREE.HemisphereLight('#fff', '#ccc', kit ? 1.2 : 1.6)); const l = new THREE.DirectionalLight('#fff', kit ? 1.6 : 1.9); l.position.set(-60, 160, 170); s.add(l, o); this.selfShade(l, 130); l.shadow.camera.far = 500; l.shadow.bias = -.002; l.shadow.normalBias = .5;
    const c = new THREE.PerspectiveCamera(kit ? 13.5 : 15, w / h, 10, 4000); if (kit) { o.rotation.y = -.3; c.position.set(0, 560, 520); c.lookAt(0, 14, 4); } else { o.rotation.y = -.16; c.position.set(0, 0, 640); c.lookAt(0, -36, 0); const hk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 46, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e8eaec', metalness: 1, roughness: .2 })); hk.position.set(0, 27.4, 6); hk.castShadow = true; s.add(hk); const wl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .3 })); wl.position.z = -16; wl.receiveShadow = true; s.add(wl); }
    this.shoot(w, h, s, c); const u = this.cv.toDataURL('image/jpeg', .88); this.unshoot(); l.shadow.map?.dispose(); disposeCar(o); this.shots.set(key, u); return u;
  }
  env(v) { return this.envs[v] ??= envMap(this.r, v); }
  // 見せる範囲(シートに隠れない部分)に合わせる
  size(w, h, inset = {}) { this.w = w; this.h = h; this.inset = inset; this.r.setSize(w, h, false); this.fit(); }
  fit() {
    const { w, h, inset: { r = 0, b = 0, t = 0 } } = this; if (!w || !h) return;
    const vw = Math.max(50, w - r), vh = Math.max(50, h - b - t); this.cam.aspect = vw / vh;
    this.cam.setViewOffset(vw, vh, 0, -t, w, h); this.vis = [vw, vh]; this.cam.updateProjectionMatrix();
  }
  showCar(spec) { this.mode = 'garage'; if (this.car) disposeCar(this.car); this.car = buildCar(spec); this.car.position.y = spec.cg[1] * .001; this.car.position.x = spec.cg[0] * .001; this.garage.add(this.car); this.garage.environment = this.env('studio'); this.garage.environmentIntensity = .6; }
  openRace(track, race, course) {
    this.closeRace(); const S = this.scene = new THREE.Scene(), v = course.venue || 'gym'; this.track = track; this.race = race; this.mode = 'race';
    S.background = new THREE.Color(VENUES[v].sky);  S.environmentIntensity = v === 'night' ? .7 : .55; S.fog = new THREE.Fog(VENUES[v].sky, 13, 34);
    this.venue = buildVenue(v, track.box, track); this.zoom = 1; this.over = null; S.add(trackMesh(track, v), this.venue, lights(v, track.box, this.small)); this.gate = startGate(course.name); S.add(this.gate);
    // 映り込みは、いま組んだ会場をコースの中から撮ったものを使う
    { const b = track.box, p = new THREE.PMREMGenerator(this.r), sh = this.r.shadowMap.enabled; this.refl?.dispose(); S.environment = this.env(v); this.r.shadowMap.enabled = false; this.refl = p.fromScene(S, .015, .05, 40, { position: new V3((b.x0 + b.x1) / 2, .5, (b.z0 + b.z1) / 2) }); this.r.shadowMap.enabled = sh; S.environment = this.refl.texture; p.dispose(); }
    this.cars = race.cars.map(c => { const m = buildCar(c.spec, false, false); S.add(m); m.userData.roll = 0; return m; });
    // 俯瞰で車を見つけるための目印
    this.pins = race.cars.map(c => { const p = new THREE.Mesh(new THREE.ConeGeometry(.02, .045, 4), new THREE.MeshBasicMaterial({ color: LANE_COLORS[c.lane], toneMapped: false, depthTest: false, transparent: true })); p.rotation.x = Math.PI; p.renderOrder = 9; p.visible = false; S.add(p); return p; });
    // 中継カメラの置き場所: コース沿いに約 2.2m おき
    this.spots = []; const n = track.n, k = Math.max(5, Math.round(track.length / 2.2)), bx = track.box, cx = (bx.x0 + bx.x1) / 2, cz = (bx.z0 + bx.z1) / 2;
    for (let i = 0; i < k; i++) { const c = track.cen[Math.floor(i / k * n)]; let dx = c.x - cx, dz = c.z - cz; const l = Math.hypot(dx, dz) || 1; const out = i % 3 === 1 ? .5 : .68; this.spots.push(new V3(c.x + dx / l * out, .5 + (i % 3) * .16 + c.y, c.z + dz / l * out)); }
    this.spot = -1; this.spotT = 0; this.snap = true; this.focus = 0; this.follow = null; this.oy = this.op = 0;
  }
  closeRace() { if (!this.scene) return; this.scene.traverse(o => { if (o.isMesh) { if (!o.geometry.userData.keep) o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map && !m.map.userData.keep) m.map.dispose(); } if (o.dispose) o.dispose(); } if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); }); this.scene = null; this.cars = null; this.race = null; this.wasOver = undefined; this.inset = {}; }
  syncCars(dt) {
    this.race.cars.forEach((c, i) => {
      const m = this.cars[i], u = m.userData; m.position.set(c.x[0], c.x[1], c.x[2]); m.quaternion.set(c.q[0], c.q[1], c.q[2], c.q[3]);
      u.roll -= c.om * dt; for (const w of u.wheels) w.rotation.z = u.roll; for (const r of u.rollers) r.rotation.y += c.speed * dt * 60;
      c.damp.forEach((d, j) => { if (u.weights[j]) u.weights[j].position.y = u.weights[j].userData.y + d.z * 1000; });
    });
  }
  camera(dt, target) {
    const C = this.cam, c = this.race.cars[target], X = tmp.set(c.x[0], c.x[1], c.x[2]), R = c.R; let fov = 32; const portrait = C.aspect < .9;
    const fwd = tmp2.set(R[0], 0, R[6]); if (fwd.lengthSq() < .01) fwd.set(1, 0, 0); fwd.normalize();
    if (!this.dir || this.snap) this.dir = fwd.clone(); this.dir.lerp(fwd, 1 - Math.exp(-dt * 5)).normalize();
    const sel = this.camMode, mode = c.out && sel > 1 ? 9 : [3, 4, 1, 0, 2][sel]; let eye, look, rate = 12; const over = sel < 2;
    if (over !== this.wasOver) { this.wasOver = over; this.inset = over && this.hudInset ? this.hudInset : {}; this.fit(); }
    this.pins.forEach((p, i) => { const q = this.race.cars[i]; p.visible = over && !q.parked; if (!p.visible) return; const d = this.eye.distanceTo(tmp3.set(q.x[0], q.x[1], q.x[2])); p.scale.setScalar(d * (portrait ? .5 : .36)); p.position.set(q.x[0], q.x[1] + .05 + d * (portrait ? .012 : .009), q.x[2]); });
    if (mode === 1) { const a = this.oy || 0, dx = this.dir.x * Math.cos(a) - this.dir.z * Math.sin(a), dz = this.dir.x * Math.sin(a) + this.dir.z * Math.cos(a), D = portrait ? .72 : .56; eye = new V3(X.x - dx * D, X.y + .3 + (this.op || 0), X.z - dz * D); if (!a && !c.out) { // 走ってきたレーンの上にカメラを置く。真後ろだとコーナーで壁の裏に入る
        const t = this.race.track; let i = c.ci, flat = true; for (let n = 0; n < D / .01 && t.prev[i] !== i; n++) { i = t.prev[i]; if (t.U[i * 3 + 1] < .8) flat = false; }
        if (flat) eye.set(t.P[i * 3], Math.max(t.P[i * 3 + 1], X.y - .02) + .3 + (this.op || 0), t.P[i * 3 + 2]); else eye.y += .25; }
      look = new V3(X.x + this.dir.x * .18, X.y + .02, X.z + this.dir.z * .18); fov = 48; rate = 40; }
    else if (mode === 2) { eye = new V3(X.x + R[1] * .055 - R[0] * .06, X.y + R[4] * .055 - R[3] * .06, X.z + R[7] * .055 - R[6] * .06); look = eye.clone().add(new V3(R[0], R[3] - .06, R[6])); fov = 74; rate = 60; C.up.set(R[1], R[4], R[7]); }
    else if (mode === 3) { // コースの脇に立って見下ろす。引き具合は全体がちょうど収まるように計算
      const el = Math.max(.5, Math.min(1.45, .98 + (this.op || 0) * 1.6)), a = this.oy || 0; fov = 36; rate = 9;
      const key = [el.toFixed(2), a.toFixed(2), C.aspect.toFixed(2)].join(); if (this.over?.key !== key) this.over = { key, ...this.frameAll(el, a, fov, this.over?.turn) };
      const O = this.over, z = 1 / this.zoom, k = 1 - z; look = new V3(O.c.x * z + X.x * k, X.y * k, O.c.z * z + X.z * k); eye = look.clone().addScaledVector(O.dir, O.d * z);
    } else if (mode === 4) { const a = this.oy || 0, el = Math.max(.5, Math.min(1.5, 1.02 + (this.op || 0) * 1.6)), D = (portrait ? 2.5 : 1.9) / this.zoom; look = new V3(X.x + this.dir.x * .2, X.y, X.z + this.dir.z * .2); eye = look.clone().add(new V3(Math.sin(a) * Math.cos(el) * D, Math.sin(el) * D, Math.cos(a) * Math.cos(el) * D)); fov = 36; rate = 14; }
    else if (mode === 9) { this.crash ??= { p: new V3(X.x - this.dir.x * .55, X.y + .3, X.z - this.dir.z * .55) }; eye = this.crash.p; look = X.clone(); fov = 40; }
    else { this.spotT -= dt; let bi = this.spot, bd = 1e9; const ahead = new V3(X.x + this.dir.x * .5, X.y, X.z + this.dir.z * .5); this.spots.forEach((s, i) => { const d = s.distanceTo(ahead); if (d < bd) { bd = d; bi = i; } }); if (bi !== this.spot && (this.spotT <= 0 || this.spot < 0) && (this.spot < 0 || this.spots[this.spot].distanceTo(X) > 1.5)) { this.spot = bi; this.spotT = .9; this.snap = true; } eye = this.spots[this.spot]; look = X.clone(); const d = eye.distanceTo(X); fov = Math.max(20, Math.min(56, 2 * Math.atan((portrait ? .52 : .36) / d) * 180 / Math.PI)); }
    if (mode !== 9) this.crash = null; if (mode !== 2) C.up.set(0, 1, 0);
    if (mode !== this.lastMode) { this.snap = true; this.lastMode = mode; }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * rate), kl = this.snap ? 1 : 1 - Math.exp(-dt * (mode === 9 ? 8 : 45)); this.eye.lerp(eye, k); this.look.lerp(look, kl); if (this.eye.y < .03) this.eye.y = .03;
    this.fov = this.snap ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 6)); this.snap = false;
    this.cull(); C.position.copy(this.eye); C.lookAt(this.look); if (C.fov !== this.fov) { C.fov = this.fov; C.updateProjectionMatrix(); }
  }
  // 部品棚や表に出す小さな写真
  thumb(spec, w = 300, h = 190) {
    this.shots ??= new Map(); const key = [spec.cfg.body, spec.cfg.c1, spec.cfg.c2, spec.cfg.c3, spec.cfg.pat, spec.cfg.fin, spec.cfg.num, spec.cfg.tire, spec.cfg.comp, spec.cfg.fr, spec.cfg.rr, spec.cfg.rh, spec.cfg.chassis].join(); if (this.shots.has(key)) return this.shots.get(key);
    const s = new THREE.Scene(); s.background = new THREE.Color('#ffffff'); s.environment = this.env('studio'); s.environmentIntensity = .6; s.add(new THREE.HemisphereLight('#fff', '#999', 1.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(.2, .5, .3); s.add(l); const c = buildCar(spec, false, w > 400); c.position.set(spec.cg[0] * .001, spec.cg[1] * .001, 0); s.add(c);
    const cam = new THREE.PerspectiveCamera(20, w / h, .01, 5); cam.position.set(.3, .2, .3); cam.lookAt(0, .02, 0); this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, cam); const u = this.cv.toDataURL('image/jpeg', .85); disposeCar(c); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w || w, this.h || h, false); this.shots.set(key, u); return u;
  }
  chassisShot(p) { // 車輪だけ付けた素のシャーシ
    const i = TABLES.chassis.indexOf(p), a = assemble(sanitize({ ...DEFAULT, chassis: i, tire: p.kit && p.gh < 3 ? 1 : 4, fr: 0, rr: 0 })), c = buildCar(a, true); return c;
  }
  partShot(slot, p, w = 192, h = 138) {
    this.shots ??= new Map(); const key = slot + p.id; if (this.shots.has(key)) return this.shots.get(key); const o = slot === 'chassis' ? this.chassisShot(p) : display(slot, p); if (!o) { this.shots.set(key, ''); return ''; }
    const s = new THREE.Scene(); s.background = new THREE.Color('#ffffff'); s.environment = this.env('studio'); s.environmentIntensity = .75; s.add(new THREE.HemisphereLight('#fff', '#aaa', 1.1)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(20, 60, 40); s.add(l, o);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new V3()), z = { motor: 44, gear: 40, bat: 62, tire: 74, comp: 42, fr: 46, rr: 46, fb: 60, rb: 60, damp: 50, chassis: 172 }[slot], cam = new THREE.PerspectiveCamera(12, w / h, 1, 2000), D = z / (2 * Math.tan(Math.PI / 30)) / 1.25;
    cam.position.copy(c).add((slot === 'chassis' ? new V3(.25, 1, .55) : new V3(.42, .5, .76)).normalize().multiplyScalar(D)); cam.lookAt(c); this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, cam); const u = this.cv.toDataURL('image/jpeg', .9); disposeCar(o); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w || w, this.h || h, false); this.shots.set(key, u); return u;
  }
  // 会場の箱がちょうど収まる距離と向き
  frameAll(el, a, fov, turn) {
    const b = this.track.box, m = .32, asp = this.cam.aspect, th = Math.tan(fov * Math.PI / 360), c = new V3((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2), pts = []; for (const x of [b.x0 - m, b.x1 + m]) for (const z of [b.z0 - m, b.z1 + m]) for (const y of [0, .12]) pts.push(new V3(x, y, z).sub(c));
    const need = az => { const dir = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), r = new V3(Math.cos(az), 0, -Math.sin(az)), u = dir.clone().cross(r); let d = 0; for (const p of pts) d = Math.max(d, p.dot(dir) + Math.max(Math.abs(p.dot(r)) / asp, Math.abs(p.dot(u))) / th); return { dir, d, c }; };
    const A = need(a), B = need(a + Math.PI / 2); turn ??= B.d < A.d * .93; return { ...(turn ? B : A), turn };
  }
  // カメラより手前の壁や棚は描かない
  cull() { const h = this.camMode < 2, d = this.eye, o = this.venue.position, b = this.track.box; for (const q of this.venue.children) { if (q.userData.top) { q.visible = !h; continue; } const at = q.userData.at, x = at ? at[0] : q.position.x, z = at ? at[1] : q.position.z; if (Math.abs(x) + Math.abs(z) < .01) continue; const ex = d.x - o.x, ez = d.z - o.z, near = (ex * x + ez * z) / (Math.hypot(ex, ez) || 1); q.visible = !(h && near > Math.min(b.x1 - b.x0, b.z1 - b.z0) / 2 + .7); } }
  // スタート前: ゲートを斜め前から
  grid(t) { const C = this.cam, a = Math.sin(t * .25) * .25 + (C.aspect < .9 ? 2.35 : 2.2), D = C.aspect < .9 ? 1.35 : 1.08; C.up.set(0, 1, 0); if (this.pins) for (const p of this.pins) p.visible = false; C.position.set(.34 + -Math.cos(a) * D, .4, Math.sin(a) * D * .8); C.lookAt(.34, .05, 0); C.fov = 40; C.updateProjectionMatrix(); this.snap = true; }
  render(dt) {
    if (this.mode !== 'race') polish(); if (this.mode === 'desk') { this.desk.update(Math.min(dt, .05)); this.r.render(this.desk.scene, this.cam); }
    else if (this.mode === 'garage') { if (!this.car) return; if (this.spin) this.yaw += dt * .22; const [vw, vh] = this.vis || [1, 1], a = vw / vh, D = (.5 * Math.max(1, 1.28 / a) + .02) * (this.near || 1), C = this.cam; C.fov = 26; C.up.set(0, 1, 0); C.position.set(Math.cos(this.yaw) * Math.cos(this.pitch) * D, Math.sin(this.pitch) * D + .02, Math.sin(this.yaw) * Math.cos(this.pitch) * D); C.lookAt(0, .018, 0); C.updateProjectionMatrix(); this.r.render(this.garage, C); }
    else if (this.scene) this.r.render(this.scene, this.cam);
    // 重い端末では解像度を下げる
    if (dt > .034) this.slow++; else if (this.slow > 0) this.slow -= .5; if (this.slow > 50 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .4); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); this.slow = 0; } else if (this.slow > 50 && this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.slow = 0; for (const s of [this.scene, this.garage]) s?.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
  }
}
