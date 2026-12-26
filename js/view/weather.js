// 天気と会場の変わりよう。雨・雪・砂・風の筋は、カメラのまわりだけに降らせる
import * as THREE from '../../vendor/three.module.min.js';
const r = Math.random, KIND = {
  rain: { n: 1500, len: .2, v: [.4, -7, .2], c: '#dbe8f2', a: .8, haze: '#8f9ba6', near: 5, far: 17, dim: .55, wet: 1, sky: '#7d8894' }, storm: { n: 2000, len: .26, v: [-4.4, -7, 2.2], c: '#dbe8f2', a: .85, haze: '#6f7a86', near: 4, far: 14, dim: .42, wet: 1, sky: '#4d5863' },
  snow: { n: 1100, dot: .03, v: [.35, -.75, .2], c: '#ffffff', a: .95, haze: '#dbe4ea', near: 4, far: 15, dim: .8, ice: 1 }, sand: { n: 900, dot: .032, v: [2.6, -.1, .7], c: '#d9bd86', a: .5, haze: '#cdb283', near: 2.6, far: 11, dim: .8 },
  wind: { n: 90, len: .7, v: [-7, 0, .2], c: '#ffffff', a: .28 }, heat: { haze: '#f2dfb8', near: 7, far: 24, dim: 1.18 }, moon: { haze: '#07080d', near: 14, far: 40, dim: .8, stars: 1 }, heavy: { haze: '#3a1420', near: 5, far: 20, dim: .7, stars: 1 }, ember: { n: 700, dot: .012, v: [.25, .55, .1], c: '#ff9a3c', a: .95, haze: '#54180c', near: 5, far: 24, glow: 1 }, sea: { n: 420, dot: .014, v: [.05, .32, .02], c: '#e6fbff', a: .6, haze: '#1b87ad', near: 3.2, far: 15 }, deep: { n: 700, dot: .007, v: [-.1, -.03, .05], c: '#a8e6ff', a: .7, haze: '#041421', near: 1.8, far: 9.5, beam: 1 }, orbit: { haze: '#04060c', near: 30, far: 60 }, hole: { n: 420, dot: .008, v: [-1.1, .1, -.7], c: '#ffcf96', a: .8, haze: '#050308', near: 16, far: 40 },
  dark: { haze: '#040507', near: 1.5, far: 8, dim: .07, beam: 1 },
};
export class Weather {
  constructor(S, kind, small, cars = [], track) {
    const k = this.k = KIND[kind]; this.on = !!k; if (!k) return; this.cars = cars; if (k.haze) { S.background = new THREE.Color(k.haze); S.fog = new THREE.Fog(k.haze, k.near, k.far); } S.environmentIntensity *= k.dim ?? 1; S.traverse(o => { if (o.isLight) o.intensity *= k.dim ?? 1; });
    if (kind === 'dark') { const seen = new Set(); S.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) if (!seen.has(m) && seen.add(m) && m.isMeshBasicMaterial && !m.toneMapped) m.color.multiplyScalar(.04); }); }
    if (k.sky) S.traverse(o => { const m = o.material; if (o.isMesh && m.isMeshBasicMaterial && m.side === THREE.BackSide) m.color.set(k.sky); }); // 青空を雨雲の色に沈める
    // ぬれた床と、凍った床
    const seen = new Set(); if (k.wet || k.ice) S.traverse(o => { for (const m of o.isMesh ? [].concat(o.material) : []) if (!seen.has(m) && seen.add(m) && m.isMeshStandardMaterial && !m.userData.keep && o.receiveShadow) { if (k.wet) { m.roughness *= .42; m.color?.multiplyScalar(.8); m.envMapIntensity = 1.6; } else { m.roughness = Math.min(m.roughness, .3); m.color?.lerp(new THREE.Color('#eef6fb'), .35); } } });
    if (k.beam) this.lamps = cars.map(() => { const l = new THREE.SpotLight('#fff0cf', 14, 4.5, .5, .55, 1.4); S.add(l, l.target); return l; });
    if (k.stars) { const n = 600, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.28, h = Math.asin(r()), d = 24; P.set([Math.cos(a) * Math.cos(h) * d, Math.sin(h) * d, Math.sin(a) * Math.cos(h) * d], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const s = new THREE.Points(g, new THREE.PointsMaterial({ color: kind === 'moon' ? '#fff' : '#ffb0a0', size: .07, fog: false })); s.frustumCulled = false; S.add(s); }
    if (!k.n) return; const n = this.n = small ? k.n * .55 | 0 : k.n; this.R = 1.6; this.p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) this.p[i] = (r() - .5) * 2 * this.R; this.s = Float32Array.from({ length: n }, () => .7 + r() * .6);
    const g = new THREE.BufferGeometry(); this.b = k.len ? new Float32Array(n * 6) : new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.b, 3)); this.o = k.len ? new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: k.c, transparent: true, opacity: k.a, depthWrite: false })) : new THREE.Points(g, new THREE.PointsMaterial({ color: k.c, size: k.dot, transparent: true, opacity: k.a, depthWrite: false })); this.o.frustumCulled = false; S.add(this.o);
  }
  step(dt, cam) {
    if (!this.on) return; this.lamps?.forEach((l, i) => { const c = this.cars[i], m = c.position, d = this.d ??= new THREE.Vector3(); d.set(1, 0, 0).applyQuaternion(c.quaternion); l.position.copy(m).addScaledVector(d, .05); l.position.y += .05; l.target.position.copy(m).addScaledVector(d, 1); });
    if (!this.n) return; const { k, p, b, s, R } = this, C = [cam.position.x, cam.position.y, cam.position.z], L = Math.hypot(...k.v); this.t = (this.t || 0) + dt;
    for (let i = 0; i < this.n; i++) { const w = k.dot ? Math.sin(this.t * 1.7 + i) * .25 : 0; for (let a = 0; a < 3; a++) { const j = i * 3 + a; let q = p[j] + (k.v[a] * s[i] + (a === 1 ? 0 : w)) * dt; const o = q - C[a]; if (o > R || o < -R) q = C[a] + ((o + R) % (2 * R) + 2 * R) % (2 * R) - R; p[j] = q; if (k.len) { b[i * 6 + a] = q; b[i * 6 + 3 + a] = q - k.v[a] / L * k.len * s[i]; } else b[j] = q; } } this.o.geometry.attributes.position.needsUpdate = true;
  }
}
