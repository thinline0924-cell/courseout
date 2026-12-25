// 火花・ほこり・風の筋・紙吹雪。粒の数は決め打ちで、使い回す
import * as THREE from '../../vendor/three.module.min.js';
const r = Math.random, V3 = THREE.Vector3;
export class Fx {
  constructor(scene, small) {
    this.n = small ? 90 : 200; this.m = small ? 40 : 90; this.q = small ? 90 : 220; this.i = this.j = 0; this.st = []; this.party = 0;
    const line = new THREE.BufferGeometry(); this.lp = new Float32Array(this.n * 6); this.lc = new Float32Array(this.n * 8); line.setAttribute('position', new THREE.BufferAttribute(this.lp, 3)); line.setAttribute('color', new THREE.BufferAttribute(this.lc, 4)); this.L = Array.from({ length: this.n }, () => ({ t: 0 }));
    this.lines = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); this.lines.frustumCulled = false;
    const dot = document.createElement('canvas'); dot.width = dot.height = 64; const g = dot.getContext('2d'), z = g.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, 'rgba(255,255,255,.9)'); z.addColorStop(.5, 'rgba(255,255,255,.35)'); z.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = z; g.fillRect(0, 0, 64, 64);
    const pt = new THREE.BufferGeometry(); this.pp = new Float32Array(this.m * 3); this.pc = new Float32Array(this.m * 4); pt.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pt.setAttribute('color', new THREE.BufferAttribute(this.pc, 4)); this.P = Array.from({ length: this.m }, () => ({ t: 0 }));
    this.puffs = new THREE.Points(pt, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: .075, vertexColors: true, transparent: true, depthWrite: false })); this.puffs.frustumCulled = false; scene.add(this.lines, this.puffs); this.scene = scene; this.pp.fill(-9); this.lp.fill(-9);
  }
  // 火花。at から dir へ散る
  spark(at, dir, n, hot = 1) { for (let k = 0; k < n; k++) { const p = this.L[this.i = (this.i + 1) % this.n]; p.x = at.x; p.y = at.y; p.z = at.z; const v = .5 + r() * 1.5; p.vx = dir.x * v + (r() - .5) * .9; p.vy = .25 + r() * 1.1; p.vz = dir.z * v + (r() - .5) * .9; p.g = 5; p.t = p.T = .14 + r() * .26; p.l = .016; p.c = hot ? [1, .62 + r() * .3, .2] : [.8, .85, 1]; p.a = 1; } }
  // 風の筋。その場に置くので、カメラが進むと流れて見える
  wind(at, dir, len, a) { const p = this.L[this.i = (this.i + 1) % this.n]; p.x = at.x; p.y = at.y; p.z = at.z; p.vx = dir.x * .001; p.vy = 0; p.vz = dir.z * .001; p.g = 0; p.t = p.T = .3; p.l = 0; p.dx = dir.x * len; p.dy = dir.y * len; p.dz = dir.z * len; p.c = [1, 1, 1]; p.a = a; }
  puff(at, n, a = .4) { for (let k = 0; k < n; k++) { const p = this.P[this.j = (this.j + 1) % this.m]; p.x = at.x + (r() - .5) * .05; p.y = at.y; p.z = at.z + (r() - .5) * .05; const q = r() * 6.28, v = .1 + r() * .35; p.vx = Math.cos(q) * v; p.vz = Math.sin(q) * v; p.vy = .06 + r() * .16; p.t = p.T = .3 + r() * .4; p.a = a; } }
  // 紙吹雪
  cheer(at, dir) {
    if (!this.conf) { this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.016, .011), new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), this.q); this.conf.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < this.q; i++) this.conf.setColorAt(i, c.set(['#d7261e', '#f6c915', '#1749a0', '#ffffff', '#138a4b', '#e2679b'][i % 6])); this.scene.add(this.conf); this.o = new THREE.Object3D(); }
    this.C = Array.from({ length: this.q }, (_, i) => { const s = i % 2 ? 1 : -1, v = 1 + r() * 1.5; return { x: at.x - dir.z * s * .24, y: .04, z: at.z + dir.x * s * .24, vx: dir.z * s * r() * .75 + (r() - .5) * .8, vy: 1.6 + v * .9, vz: -dir.x * s * r() * .75 + (r() - .5) * .8, a: r() * 6, w: 4 + r() * 12 }; }); this.party = 7;
  }
  step(dt) {
    let on = false; for (let i = 0; i < this.n; i++) { const p = this.L[i], k = i * 6, c = i * 8; if (p.t <= 0) { if (p.off) continue; p.off = 1; this.lp.fill(-9, k, k + 6); on = true; continue; } on = true; p.off = 0; p.t -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .004 && p.g) { p.y = .004; p.vy *= -.4; } const f = Math.max(0, p.t / p.T) * p.a, d = p.l; this.lp[k] = p.x; this.lp[k + 1] = p.y; this.lp[k + 2] = p.z; this.lp[k + 3] = d ? p.x - p.vx * d : p.x + p.dx; this.lp[k + 4] = d ? p.y - p.vy * d : p.y + p.dy; this.lp[k + 5] = d ? p.z - p.vz * d : p.z + p.dz; for (const o of [0, 4]) { this.lc[c + o] = p.c[0]; this.lc[c + o + 1] = p.c[1]; this.lc[c + o + 2] = p.c[2]; this.lc[c + o + 3] = o ? 0 : f; } }
    if (on) this.lines.geometry.attributes.position.needsUpdate = this.lines.geometry.attributes.color.needsUpdate = true; this.lines.visible = on; on = false;
    for (let i = 0; i < this.m; i++) { const p = this.P[i], k = i * 3, c = i * 4; if (p.t <= 0) { this.pc[c + 3] = 0; continue; } on = true; p.t -= dt; const f = Math.exp(-dt * 4); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; this.pp[k] = p.x; this.pp[k + 1] = p.y; this.pp[k + 2] = p.z; this.pc.set([.93, .9, .84, Math.max(0, p.t / p.T) * p.a], c); }
    this.puffs.geometry.attributes.position.needsUpdate = this.puffs.geometry.attributes.color.needsUpdate = on || this.pon; this.puffs.visible = on; this.pon = on;
    if (this.party > 0) { this.party -= dt; const o = this.o; this.C.forEach((p, i) => { const f = Math.exp(-dt * 1.6); p.vx *= f; p.vz *= f; p.vy = Math.max(-.42, p.vy - 3.6 * dt); p.x += (p.vx + Math.sin(p.a) * .06) * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .002) p.y = .002; else p.a += p.w * dt; o.position.set(p.x, p.y, p.z); o.rotation.set(p.a, p.a * .7, p.a * .4); if (p.y <= .002) o.rotation.set(-Math.PI / 2, 0, p.a); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); }); this.conf.instanceMatrix.needsUpdate = true; }
  }
  free() { for (const q of [this.lines, this.puffs]) { q.geometry.dispose(); q.material.map?.dispose(); q.material.dispose(); } }
}
