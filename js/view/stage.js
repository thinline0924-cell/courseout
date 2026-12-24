// 描画の土台。車庫とレースの2つの場面を1つのキャンバスで切り替える
import * as THREE from '../../vendor/three.module.min.js';
import { buildCar, disposeCar } from './carmesh.js';
import { trackMesh, buildVenue, startGate, lights, envMap, workbench, VENUES } from './world.js';

const V3 = THREE.Vector3, tmp = new V3(), tmp2 = new V3(), Q = new THREE.Quaternion();
export const CAMS = ['中継', '追走', '車載', '全景'];

export class Stage {
  constructor(canvas) {
    this.cv = canvas; this.small = Math.min(innerWidth, innerHeight) < 600;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NoToneMapping;
    this.dpr = Math.min(devicePixelRatio || 1, this.small ? 2 : 2); this.r.setPixelRatio(this.dpr);
    this.cam = new THREE.PerspectiveCamera(32, 1, .01, 60); this.envs = {}; this.mode = ''; this.camMode = 0; this.slow = 0;
    this.garage = new THREE.Scene(); this.garage.background = new THREE.Color('#1f6b52'); this.garage.add(workbench(), lights(null, null, false)); this.yaw = .75; this.pitch = .42; this.spin = true;
    this.look = new V3(); this.eye = new V3();
    let drag = null; canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; this.spin = false; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; if (this.mode === 'garage') { this.yaw += dx * .009; this.pitch = Math.max(.08, Math.min(1.35, this.pitch + dy * .006)); } else { this.oy = (this.oy || 0) + dx * .008; this.op = Math.max(-.3, Math.min(.5, (this.op || 0) + dy * .004)); } });
    const up = () => { drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  env(v) { return this.envs[v] ??= envMap(this.r, v); }
  // 見せる範囲(シートに隠れない部分)に合わせる
  size(w, h, inset = {}) { this.w = w; this.h = h; this.inset = inset; this.r.setSize(w, h, false); this.fit(); }
  fit() {
    const { w, h, inset: { r = 0, b = 0, t = 0 } } = this; if (!w || !h) return;
    const vw = Math.max(50, w - r), vh = Math.max(50, h - b - t); this.cam.aspect = vw / vh;
    this.cam.setViewOffset(vw, vh, 0, -t, w, h); this.vis = [vw, vh]; this.cam.updateProjectionMatrix();
  }
  showCar(spec) { this.mode = 'garage'; if (this.car) disposeCar(this.car); this.car = buildCar(spec); this.car.position.y = spec.cg[1] * .001; this.car.position.x = spec.cg[0] * .001; this.garage.add(this.car); this.garage.environment = this.env('shop'); this.garage.environmentIntensity = .6; }
  openRace(track, race, course) {
    this.closeRace(); const S = this.scene = new THREE.Scene(), v = course.venue || 'gym'; this.track = track; this.race = race; this.mode = 'race';
    S.background = new THREE.Color(VENUES[v].sky); S.environment = this.env(v); S.environmentIntensity = v === 'night' ? .7 : .55; S.fog = new THREE.Fog(VENUES[v].sky, 9, 26);
    S.add(trackMesh(track, v), buildVenue(v, track.box), lights(v, track.box, this.small)); this.gate = startGate(course.name); S.add(this.gate);
    this.cars = race.cars.map(c => { const m = buildCar(c.spec); S.add(m); m.userData.roll = 0; return m; });
    // 中継カメラの置き場所: コース沿いに約 2.2m おき
    this.spots = []; const n = track.n, k = Math.max(5, Math.round(track.length / 2.2)), bx = track.box, cx = (bx.x0 + bx.x1) / 2, cz = (bx.z0 + bx.z1) / 2;
    for (let i = 0; i < k; i++) { const c = track.cen[Math.floor(i / k * n)]; let dx = c.x - cx, dz = c.z - cz; const l = Math.hypot(dx, dz) || 1; const out = i % 3 === 1 ? .5 : .68; this.spots.push(new V3(c.x + dx / l * out, .5 + (i % 3) * .16 + c.y, c.z + dz / l * out)); }
    this.spot = -1; this.spotT = 0; this.snap = true; this.focus = 0; this.follow = null; this.oy = this.op = 0;
  }
  closeRace() { if (!this.scene) return; this.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map && !m.map.isShared) m.map = null; m.dispose(); } if (o.dispose) o.dispose(); } if (o.isLight && o.shadow?.map) o.shadow.map.dispose(); }); this.scene = null; this.cars = null; this.race = null; }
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
    const mode = c.out && this.camMode !== 3 ? 9 : this.camMode; let eye, look, rate = 12;
    if (mode === 1) { const a = this.oy || 0, dx = this.dir.x * Math.cos(a) - this.dir.z * Math.sin(a), dz = this.dir.x * Math.sin(a) + this.dir.z * Math.cos(a), D = portrait ? .72 : .56; eye = new V3(X.x - dx * D, X.y + .3 + (this.op || 0), X.z - dz * D); look = new V3(X.x + this.dir.x * .18, X.y + .02, X.z + this.dir.z * .18); fov = 48; rate = 40; }
    else if (mode === 2) { eye = new V3(X.x + R[1] * .055 - R[0] * .06, X.y + R[4] * .055 - R[3] * .06, X.z + R[7] * .055 - R[6] * .06); look = eye.clone().add(new V3(R[0], R[3] - .06, R[6])); fov = 74; rate = 60; C.up.set(R[1], R[4], R[7]); }
    else if (mode === 3) { const b = this.track.box, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0 + 1, h = b.z1 - b.z0 + 1; const turn = portrait && w > h; const need = Math.max((turn ? h : w) / C.aspect, turn ? w : h) / (2 * Math.tan(19 * Math.PI / 180)); const el = 1.05, a = (turn ? Math.PI / 2 : 0) + (this.oy || 0); eye = new V3(cx + Math.sin(a) * need * Math.cos(el), need * Math.sin(el), cz + Math.cos(a) * need * Math.cos(el)); look = new V3(cx, 0, cz); fov = 38; rate = 6; }
    else if (mode === 9) { this.crash ??= { p: new V3(X.x - this.dir.x * .55, X.y + .3, X.z - this.dir.z * .55) }; eye = this.crash.p; look = X.clone(); fov = 40; }
    else { this.spotT -= dt; let bi = this.spot, bd = 1e9; const ahead = new V3(X.x + this.dir.x * .5, X.y, X.z + this.dir.z * .5); this.spots.forEach((s, i) => { const d = s.distanceTo(ahead); if (d < bd) { bd = d; bi = i; } }); if (bi !== this.spot && (this.spotT <= 0 || this.spot < 0) && (this.spot < 0 || this.spots[this.spot].distanceTo(X) > 1.5)) { this.spot = bi; this.spotT = .9; this.snap = true; } eye = this.spots[this.spot]; look = X.clone(); const d = eye.distanceTo(X); fov = Math.max(20, Math.min(56, 2 * Math.atan((portrait ? .52 : .36) / d) * 180 / Math.PI)); }
    if (mode !== 9) this.crash = null; if (mode !== 2) C.up.set(0, 1, 0);
    if (mode !== this.lastMode) { this.snap = true; this.lastMode = mode; }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * rate), kl = this.snap ? 1 : 1 - Math.exp(-dt * (mode === 9 ? 8 : 45)); this.eye.lerp(eye, k); this.look.lerp(look, kl); if (this.eye.y < .03) this.eye.y = .03;
    this.fov = this.snap ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 6)); this.snap = false;
    C.position.copy(this.eye); C.lookAt(this.look); if (C.fov !== this.fov) { C.fov = this.fov; C.updateProjectionMatrix(); }
  }
  // 部品棚や表に出す小さな写真
  thumb(spec, w = 300, h = 190) {
    this.shots ??= new Map(); const key = [spec.cfg.body, spec.cfg.c1, spec.cfg.c2, spec.cfg.c3, spec.cfg.pat, spec.cfg.num, spec.cfg.tire, spec.cfg.comp, spec.cfg.fr, spec.cfg.rr, spec.cfg.rh, spec.cfg.chassis].join(); if (this.shots.has(key)) return this.shots.get(key);
    const s = new THREE.Scene(); s.background = new THREE.Color('#ffffff'); s.environment = this.env('shop'); s.environmentIntensity = .6; s.add(new THREE.HemisphereLight('#fff', '#999', 1.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(.2, .5, .3); s.add(l); const c = buildCar(spec); c.position.set(spec.cg[0] * .001, spec.cg[1] * .001, 0); s.add(c);
    const cam = new THREE.PerspectiveCamera(20, w / h, .01, 5); cam.position.set(.3, .2, .3); cam.lookAt(0, .02, 0); this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.r.render(s, cam); const u = this.cv.toDataURL('image/jpeg', .85); disposeCar(c); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w || w, this.h || h, false); this.shots.set(key, u); return u;
  }
  // スタート前: ゲートを斜め前から
  grid(t) { const C = this.cam, a = Math.sin(t * .25) * .25 + (C.aspect < .9 ? 2.35 : 2.2), D = C.aspect < .9 ? 1.35 : 1.08; C.up.set(0, 1, 0); C.position.set(.34 + -Math.cos(a) * D, .34, Math.sin(a) * D * .8); C.lookAt(.34, .05, 0); C.fov = 40; C.updateProjectionMatrix(); this.snap = true; }
  render(dt) {
    if (this.mode === 'garage') { if (!this.car) return; if (this.spin) this.yaw += dt * .22; const [vw, vh] = this.vis || [1, 1], a = vw / vh, D = .5 * Math.max(1, 1.28 / a) + .02, C = this.cam; C.fov = 26; C.up.set(0, 1, 0); C.position.set(Math.cos(this.yaw) * Math.cos(this.pitch) * D, Math.sin(this.pitch) * D + .02, Math.sin(this.yaw) * Math.cos(this.pitch) * D); C.lookAt(0, .018, 0); C.updateProjectionMatrix(); this.r.render(this.garage, C); }
    else if (this.scene) this.r.render(this.scene, this.cam);
    // 重い端末では解像度を下げる
    if (dt > .034) this.slow++; else if (this.slow > 0) this.slow -= .5; if (this.slow > 50 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - .4); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); this.slow = 0; }
  }
}
