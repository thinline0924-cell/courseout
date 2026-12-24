// マシンの立体。寸法はすべて mm、前が +x。最後に 1/1000 に縮めて使う
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS } from '../data/parts.js';
import { shell, roof, hasBody } from './bodies.js';
import { metal, carbonMat, slab, screw, mesh, group, rough, chassisMesh, wheel, roller, sponge, weight, pole, bake, stayPlate } from './partmesh.js';

const cylZ = (r, h, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

// 一度作った部品はとっておき、次の車でも使い回す(部品を替えたとき、替えた所だけ作ればすむ)
const bins = new Map(), hold = g => { g.traverse(q => { if (q.isMesh) { q.geometry.userData.keep = 1; if (q.material.map) q.material.map.userData.keep = 1; } }); return g; };
const part = (key, lo, f) => { key += lo ? '|L' : ''; let g = bins.get(key); if (g) bins.delete(key); else g = hold(rough(lo, f)); bins.set(key, g); if (bins.size > 220) { const [k, o] = bins.entries().next().value; bins.delete(k); o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); } return g.clone(); };
// lo: レース用に面を減らす。2 は一覧の小さな写真用(ボディの陰も省く)
export function buildCar(spec, bare = false, lo = false) {
  const m = spec.cfg, P = spec.parts, d = spec.dim, root = new THREE.Group(), g = new THREE.Group();
  if (!bare) { g.scale.setScalar(0.001); g.position.set(-spec.cg[0] * .001, -spec.cg[1] * .001, 0); } root.add(g);
  const r = d.r, hw = d.hw, place = (q, x, y, z, ry = 0) => { q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  // ---- ボディ ----
  // 大きいタイヤは、当たらないだけボディを上げる
  const lift = Math.max(0, r - 13) + Math.max(0, r - 16.6), ready = !bare && lo !== 2 && hasBody(P.body.id); if (!bare) { const b = shell(m, P.body.id, P.body.name, r, hw); b.position.y = lift; g.add(b); }
  const ao = ready ? roof(P.body.id, lift, hw / 40) : null, D = [r, hw, d.fx, d.fy, d.rx, d.ry, d.frz, d.rrz, d.tzf, d.tzr, d.bot, d.mx, d.my, d.bx, d.by].map(v => v.toFixed(2)).join(), B = ready ? P.body.id : '-';
  // ---- シャーシ ----
  g.add(part(['ch', P.chassis.id, P.gear.id, P.motor.id, P.bat.id, P.resin.id, P.axle.id, B, D].join(), lo, () => bake(group(chassisMesh(P.chassis, d, P.gear, P.motor, P.bat, P.resin, P.axle)), [], ao)));
  // ---- 車軸・板・支柱・ブレーキ ----
  const R = P.damp.g ? (P.damp.mat === 'brass' || P.damp.mat === 'dark' ? 3 : 4) + P.damp.g * .16 : 0, dy = r + 12, at = !R ? [] : m.dpos === 0 ? [[d.rx + 4, dy + 6, 0]] : m.dpos === 1 ? [[0, dy - 4, 46], [0, dy - 4, -46]] : [[d.fx - 10, dy, 0]];
  g.add(part(['bit', P.shaft.id, P.stay.id, P.chassis.stay, m.rh, P.fb.id, P.rb.id, m.gap, P.damp.id, m.dpos, D, d.pf, d.pr, B].join(), lo, () => {
    const G = new THREE.Group(), put = (q, x = 0, y = 0, z = 0) => { q.position.set(x, y, z); G.add(q); return q; }, sh = metal(P.shaft.col, .22); put(mesh(cylZ(1, 2 * d.tzf, hw, r, 0, 8), sh)); put(mesh(cylZ(1, 2 * d.tzr, -hw, r, 0, 8), sh));
    if (P.stay.g) { put(stayPlate(P.stay, 2 * d.frz + 9), d.fx - 1, 10.6); if (P.chassis.stay) put(stayPlate(P.stay, 2 * d.rrz + 9), d.rx + 1, 10.6); }
    if (m.rh) for (const s of [1, -1]) put(pole(30), d.rx, 25, s * d.rrz); if (P.fb.mu) put(sponge(P.fb, 46), d.pf, m.gap + 1.7); if (P.rb.mu) put(sponge(P.rb, 46), d.pr, m.gap + 1.7);
    if (m.dpos === 1 && R) put(slabMesh(8, 102, 1.8, 3.5), 0, dy - 17); for (const [x, y, z] of at) put(pole(), x, y + 2, z); return bake(G, [], ao);
  }));
  // ---- ローラー ----
  const rollers = [], rol = (x, y, z, q, th) => { const h = part('rol' + q.id, lo, () => bake(group(roller(q), screw(10, metal())))); h.position.set(x, y, z); h.rotation.z = -th * Math.PI / 180; g.add(h); const w = h.children; rollers.push(...w); };
  for (const s of [1, -1]) { rol(d.fx, d.fy, s * d.frz, P.fr, m.fth); rol(d.rx, d.ry, s * d.rrz, P.rr, 0); if (m.rh) rol(d.rx, 37, s * d.rrz, P.rr, 0); }
  // ---- マスダンパー ----
  const wh = m.dpos === 1 ? 7 : 11, weights = at.map(([x, y, z]) => { const w = place(part(['w', P.damp.id, wh].join(), lo, () => bake(group(weight(R, wh, P.damp.mat)))), x, y, z); w.userData = { y }; return w; });
  // ---- 車輪 ----
  const wheels = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = part(['wh', P.tire.id, P.comp.id, P.rim.id, m.c3, sz].join(), lo, () => bake(group(wheel(P.tire, P.comp, PAINTS[m.c3][0], sz, P.rim)))); place(w, sx * hw, r, sz * (sx > 0 ? d.tzf : d.tzr)); wheels.push(w); }
  root.userData = { wheels, rollers, weights, spec, g }; return root;
}
const slabMesh = (w, l, h, r) => mesh(slab(w, l, h, r), carbonMat());
// 材質は破棄しない。破棄するとシェーダーが消え、次の車で作り直しになって画面が止まる
export function disposeCar(c) { c.traverse(q => { if (q.isMesh) { if (!q.geometry.userData.keep) q.geometry.dispose(); if (q.material.map && !q.material.map.userData.keep) q.material.map.dispose(); } }); c.removeFromParent(); }
