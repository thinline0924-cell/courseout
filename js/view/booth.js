// 塗装ブース。ボディだけを台に立て、下地 → マスキング → 柄の塗装 → テープをはがす、の順に仕上げる
import * as THREE from '../../vendor/three.module.min.js';
import { shell } from './bodies.js';
import { PAINTS, FINISH } from '../data/parts.js';
import { META } from '../shape/index.js';

// スプレーでは出せない質感は、塗ったあとに別の加工をかぶせる
const FILM = { カーボン: 'カーボンフィルムを貼る', ウッド: '木目フィルムを貼る', メッキ: 'メッキ加工', メタルプレート: '金属シートを貼る', レザー: 'レザーを貼る', レインボーメッキ: 'メッキ加工', シェル: 'シェルシートを貼る', パティナ: 'さび加工', フォージドカーボン: 'カーボンフィルムを貼る', 焼きチタン: '金属シートを貼る', ゴールドリーフ: '金箔を貼る', リキッドメタル: 'メッキ加工' };
const TAPE = '#dfc06a', hex = i => PAINTS[i][0];
// a の塗装から b の塗装にする手順。[説明, 種類, 手前の状態, 後ろの状態, 塗る所, 塗る色, 塗る前の色]
export function steps(a, b) {
  const base = a.c1 !== b.c1 || a.pat !== b.pat || a.fin !== b.fin || a.body !== b.body, film = FILM[FINISH[b.fin]], L = [], two = base || a.c2 !== b.c2, acc = base || a.c3 !== b.c3; let st = 9;
  if (base) { L.push(['ベースカラーを塗装', 'spray', 9, 0, 1, hex(b.c1)]); st = 0; }
  if (two) { const p = base ? b.c1 : a.c2; L.push(['マスキング', 'tape', st, 1, 1, hex(b.c2), hex(p)], [b.pat ? 'パターンカラーを塗装' : '2色目を塗装', 'spray', 1, 2, 1, hex(b.c2), hex(p)], ['マスキングテープをはがす', 'peel', 2, 3, 1, hex(b.c2), hex(p)]); st = 3; }
  if (acc) { const p = base ? b.c1 : a.c3; L.push(['マスキング', 'tape', st, 1, 2, hex(b.c3), hex(p)], ['アクセントカラーを塗装', 'spray', 1, 2, 2, hex(b.c3), hex(p)], ['マスキングテープをはがす', 'peel', 2, 3, 2, hex(b.c3), hex(p)]); st = 3; }
  if (!L.length) return L; L.push([film || (FINISH[b.fin] === 'マット' ? 'つや消しクリヤーを吹く' : 'クリヤーを吹く'), film ? 'film' : 'spray', st, 9, 3, film ? '#ffffff' : '#f4f8fa', hex(b.c3)]); return L;
}
const TIME = { spray: 1.35, tape: .95, peel: .8, film: 1.4 };
export class Booth {
  constructor(stage) {
    this.st = stage; const S = this.scene = new THREE.Scene(); S.background = new THREE.Color('#d9dddf'); S.environment = stage.env('studio'); S.environmentIntensity = .55; S.add(new THREE.HemisphereLight('#ffffff', '#b9bdbf', 1.3)); const l = this.sun = new THREE.DirectionalLight('#ffffff', 2.2); l.position.set(-.18, .62, .3); S.add(l, l.target); stage.selfShade(l, .24); l.shadow.mapSize.setScalar(1536);
    const g = this.g = new THREE.Group(); g.scale.setScalar(.001); S.add(g); const M = (c, r = .7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }), box = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; }, wall = M('#eef0f0', .75);
    // ひだの付いた吸い込みフィルター
    const f = new THREE.PlaneGeometry(500, 250, 200, 1), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (i % 201) % 4 < 2 ? 0 : 7); f.computeVertexNormals(); const F = new THREE.Mesh(f, M('#dcdccf', .95)); F.position.set(0, 142, -188); F.receiveShadow = true; g.add(F);
    for (const [w, h, x, y] of [[560, 26, 0, 272], [560, 22, 0, 8], [30, 290, -265, 140], [30, 290, 265, 140]]) box(w, h, 18, wall, x, y, -176); for (let i = -2; i < 3; i++) box(3, 250, 4, M('#9aa1a5', .4, { metalness: .7 }), i * 90, 142, -176);
    box(700, 8, 560, M('#c3c7c8', .8), 0, -4, 40); for (const s of [-1, 1]) box(10, 300, 330, wall, s * 280, 146, -30); const top = box(570, 10, 200, wall, 0, 292, -100); top.castShadow = false; const lamp = box(420, 5, 30, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, 285, -60); lamp.castShadow = false;
    // 台の下に敷いた紙
    const c = document.createElement('canvas'); c.width = 1024; c.height = 720; const q = c.getContext('2d'); q.fillStyle = '#c9b48d'; q.fillRect(0, 0, 1024, 720); for (let i = 0; i < 1800; i++) { q.fillStyle = i % 2 ? 'rgba(80,60,30,.06)' : 'rgba(255,250,230,.08)'; q.fillRect(Math.random() * 1024, Math.random() * 720, 3 + Math.random() * 34, 1); } this.paper = q; this.ptex = new THREE.CanvasTexture(c); this.ptex.colorSpace = THREE.SRGBColorSpace; const P = new THREE.Mesh(new THREE.PlaneGeometry(400, 281).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: this.ptex, roughness: .95 })); P.position.set(0, .6, 8); P.receiveShadow = true; g.add(P);
    const cy = (r, h, m, y, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 48), m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); }; cy(52, 8, M('#3a3f43', .5), 5); cy(48, 3, M('#8f969a', .35, { metalness: .8 }), 10.5); cy(5, 30, M('#aab0b4', .3, { metalness: .9 }), 26); box(64, 3, 26, M('#aab0b4', .3, { metalness: .9 }), 0, 41, 0);
    // スプレー缶
    const can = this.can = new THREE.Group(), add = (geo, m, y, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(0, y, z); o.castShadow = true; can.add(o); return o; }; this.canM = M('#ffffff', .4); add(new THREE.CylinderGeometry(15, 15, 66, 32), M('#f3f4f4', .35), -45); add(new THREE.CylinderGeometry(15.2, 15.2, 30, 32), this.canM, -42); add(new THREE.CylinderGeometry(9, 15, 7, 32), M('#b9bfc3', .3, { metalness: .9 }), -8.5); add(new THREE.CylinderGeometry(4.6, 4.6, 8, 20), M('#f3f4f4', .5), -1); add(new THREE.CylinderGeometry(15, 15, 2, 32), M('#b9bfc3', .3, { metalness: .9 }), -79); g.add(can);
    const mc = document.createElement('canvas'); mc.width = mc.height = 64; { const x = mc.getContext('2d'), z = x.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, 'rgba(255,255,255,.55)'); z.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = z; x.fillRect(0, 0, 64, 64); } const n = this.n = 150, geo = new THREE.BufferGeometry(); this.mp = new Float32Array(n * 3).fill(-9e3); geo.setAttribute('position', new THREE.BufferAttribute(this.mp, 3)); this.mist = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(mc), size: .03, transparent: true, opacity: .3, depthWrite: false })); this.mist.frustumCulled = false; g.add(this.mist); this.pv = Array.from({ length: n }, () => ({ t: 0 }));
    // はがしかけのテープ
    this.curl = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 13, 28, 1, true, 0, 4.4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: TAPE, roughness: .85, side: THREE.DoubleSide })); this.curl.castShadow = true; g.add(this.curl); this.i = 0;
  }
  // a から b へ塗る。onStep(説明, 何番目, 全部で) / done()
  start(a, b, id, { onStep, done, snd }) {
    this.clear(); this.L = steps(a, b); this.onStep = onStep; this.done = done; this.snd = snd; const mk = m => { const q = shell(m, id, '', 13, 40, false, 1); q.position.y = 26; q.castShadow = true; this.g.add(q); return q; }; this.old = mk(a); this.now = mk(b); this.len = META[id]?.len || 78; this.accent = hex(a.c3); this.n0 = -1; this.t = 0; this.yaw = .7; this.next(); return this.L.length;
  }
  next() {
    this.n0++; this.t = 0; const q = this.L[this.n0]; if (!q) { const d = this.done; this.done = null; this.can.visible = this.curl.visible = false; return d?.(); } const [text, kind, A, B, E, col, prev] = q, U = this.now.material.userData.U, O = this.old.material.userData.U, first = !this.n0; this.old.visible = first; O.uA.value = 9; O.uB.value = -1; U.uA.value = first ? -1 : A; U.uB.value = B; for (const u of [U, O]) { u.uSoft.value = kind === 'spray' ? 1 : kind === 'film' ? 2 : 0; u.uFront.value = -130; u.uE.value = E; } U.uNew.value.set(col); if (prev) U.uPrev.value.set(prev); if (E === 1) U.uAcc.value.set(this.L[0][3] === 0 ? this.L[0][5] : this.accent ?? '#fff'); else U.uAcc.value.set(E === 2 ? col : prev); this.kind = kind; this.can.visible = kind === 'spray'; this.curl.visible = kind === 'tape' || kind === 'peel'; this.canM.color.set(col); this.mist.material.color.set(col); this.stain = col; this.snd?.(kind); this.onStep?.(text, this.n0, this.L.length);
  }
  skip() { if (this.done) { this.n0 = this.L.length; this.next(); } }
  update(dt) {
    const C = this.st.cam, q = this.L?.[this.n0]; if (q) {
      const T = TIME[this.kind]; this.t += dt; const k = Math.min(1, this.t / T), x = -118 + 236 * k; for (const m of [this.now, this.old]) m.material.userData.U.uFront.value = x; const w = Math.sin(this.t * 15), z = w * 34;
      if (this.kind === 'spray') { this.can.position.set(x - 6, 142, z - 88); this.can.rotation.set(.32 + w * .05, 0, .08); for (let n = 0; n < 5; n++) { const p = this.pv[this.i = (this.i + 1) % this.n], s = Math.random(); Object.assign(p, { t: .34, x: x - 6 + (Math.random() - .5) * 6, y: 140 - s * 52, z: z - 80 + s * 62, vx: (Math.random() - .5) * 90, vy: -170, vz: 190 + (Math.random() - .5) * 90 }); } if (Math.random() < dt * 30) { const g = this.paper; g.globalAlpha = .1; g.fillStyle = this.stain; g.beginPath(); g.arc(512 + x * 2.56 + (Math.random() - .5) * 200, 360 + (Math.random() - .5) * 420, 6 + Math.random() * 30, 0, 7); g.fill(); g.globalAlpha = 1; this.ptex.needsUpdate = true; } }
      else if (this.curl.visible) { const s = Math.floor((k * 6 % 1) * 6) - 3; this.curl.position.set(x, 70 + (this.kind === 'peel' ? 8 : 0), s * 12); this.curl.rotation.z = this.kind === 'peel' ? .6 : -.5; }
      if (k >= 1) this.next();
    }
    for (let n = 0; n < this.n; n++) { const p = this.pv[n], j = n * 3; if (p.t <= 0) { this.mp[j + 1] = -9e3; continue; } p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.mp[j] = p.x; this.mp[j + 1] = p.y; this.mp[j + 2] = p.z; } this.mist.geometry.attributes.position.needsUpdate = true;
    this.yaw += dt * .1; const a = C.aspect, D = .5 * Math.max(1, 1.25 / a), e = .5; C.fov = 26; C.up.set(0, 1, 0); C.position.set(Math.sin(this.yaw * .6 - .1) * Math.cos(e) * D, .062 + Math.sin(e) * D, Math.cos(this.yaw * .6 - .1) * Math.cos(e) * D); C.lookAt(0, .062, 0); C.updateProjectionMatrix(); this.sun.shadow.needsUpdate = true; return true;
  }
  clear() { for (const m of [this.old, this.now]) if (m) { m.material.dispose(); m.removeFromParent(); } this.old = this.now = null; }
}
