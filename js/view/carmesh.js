// マシンの立体。寸法はすべて mm、前が +x。最後に 1/1000 に縮めて使う
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS } from '../data/parts.js';
import { shell } from './bodies.js';
import { metal, carbonMat, slab, screw, chassisMesh, wheel, roller, sponge, weight, pole, bake } from './partmesh.js';

const cylZ = (r, h, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

export function buildCar(spec, bare = false, fine = true) {
  const m = spec.cfg, P = spec.parts, d = spec.dim, root = new THREE.Group(), g = new THREE.Group();
  if (!bare) { g.scale.setScalar(0.001); g.position.set(-spec.cg[0] * .001, -spec.cg[1] * .001, 0); } root.add(g);
  const steel = metal(), carbon = carbonMat();
  const put = (geo, mt, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mt); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
  // ---- シャーシ ----
  const r = d.r, hw = d.hw;
  const place = (q, x, y, z, ry = 0) => { q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  g.add(chassisMesh(P.chassis, d, P.gear, P.motor, P.bat));
  put(cylZ(1, 2 * d.tzf, hw, r, 0, 8), steel); put(cylZ(1, 2 * d.tzr, -hw, r, 0, 8), steel);
  // ---- ステーとローラー ----
  const rollers = [], rol = (x, y, z, q, th) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.z = -th * Math.PI / 180; const w = roller(q); h.add(w, screw(10, steel)); g.add(h); rollers.push(w); };
  for (const s of [1, -1]) { rol(d.fx, d.fy, s * d.frz, P.fr, m.fth); rol(d.rx, d.ry, s * d.rrz, P.rr, 0); if (m.rh) { rol(d.rx, 37, s * d.rrz, P.rr, 0); place(pole(30), d.rx, 25, s * d.rrz); } }
  if (P.fb.mu) place(sponge(P.fb, 46), d.pf, m.gap + 1.7, 0); if (P.rb.mu) place(sponge(P.rb, 46), d.pr, m.gap + 1.7, 0);
  // ---- マスダンパー ----
  const weights = [];
  if (P.damp.g) { const y = r + 12, R = 4 + P.damp.g * .16, at = m.dpos === 0 ? [[d.rx + 4, y + 6, 0]] : m.dpos === 1 ? [[0, y - 4, 46], [0, y - 4, -46]] : [[d.fx - 10, y, 0]];
    if (m.dpos === 1) put(slab(8, 102, 1.8, 3.5), carbon, 0, y - 13, 0);
    for (const [x, yy, z] of at) { place(pole(), x, yy + 2, z); weights.push(place(weight(R, m.dpos === 1 ? 7 : 11), x, yy, z)); weights.at(-1).userData.y = yy; } }
  // ---- 車輪 ----
  const wheels = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = wheel(P.tire, P.comp, PAINTS[m.c3][0], sz); w.position.set(sx * hw, r, sz * (sx > 0 ? d.tzf : d.tzr)); g.add(w); wheels.push(w); }
  // ---- ボディ ----
  const lift = r - 13; let body = null, f = null;
  if (!bare) { body = shell(m, P.body.id, P.body.name, r, hw, fine); body.position.y = Math.max(0, lift); g.add(body); f = body.geometry.userData.f; }
  // ボディの下に入る所ほど暗くする
  const ao = f && ((x, y, z, nx, ny, nz) => { const Y = y - Math.max(0, lift); let o = 0; for (const [h, w] of [[4, .34], [10, .33], [20, .33]]) o += w * Math.min(1, Math.max(0, f(x + nx * h * .6, Y + (ny * .6 + .5) * h, z + nz * h * .8) + 1) / (h * .55)); return .22 + .78 * o; });
  for (const q of [...wheels, ...rollers, ...weights]) bake(q); bake(g, [...wheels, ...rollers, ...weights, ...(body ? [body] : [])], ao);
  root.userData = { wheels, rollers, weights, spec, g };
  return root;
}
// 材質は破棄しない。破棄するとシェーダーが消え、次の車で作り直しになって画面が止まる
export function disposeCar(c) { c.traverse(q => { if (q.isMesh) { if (!q.geometry.userData.keep) q.geometry.dispose(); if (q.material.map && !q.material.map.userData.keep) q.material.map.dispose(); } }); c.removeFromParent(); }
