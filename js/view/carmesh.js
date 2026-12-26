// マシンの立体。寸法はすべて mm、前が +x。最後に 1/1000 に縮めて使う
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS, DAMP } from '../data/parts.js';
import { shell, roof, cover, dodge, hasBody } from './bodies.js';
import { metal, carbonMat, slab, screw, mesh, group, rough, chassisMesh, wheel, roller, sponge, weight, pole, damperSize, damperPlate, dye, bolts, idOf, bake, stayPlate, stabHead } from './partmesh.js';
import { euroRig, flapRig, armOf, armRest, PIVOT } from './mech.js';

const cylZ = (r, h, x, y, z, seg = 24) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };

// 一度作った部品はとっておき、次の車でも使い回す(部品を替えたとき、替えた所だけ作ればすむ)
const bins = new Map(), hold = g => { g.traverse(q => { if (q.isMesh) { q.geometry.userData.keep = 1; if (q.material.map) q.material.map.userData.keep = 1; } }); return g; };
const part = (key, lo, f) => { key += lo ? '|L' : ''; let g = bins.get(key); if (g) bins.delete(key); else g = hold(rough(lo, f)); bins.set(key, g); if (bins.size > 220) { const [k, o] = bins.entries().next().value; bins.delete(k); o.traverse(q => { if (q.isMesh) q.geometry.dispose(); }); } return g.clone(); };
// lo: レース用に面を減らす。2 は一覧の小さな写真用(ボディの陰も省く)
export const buildCar = (spec, bare = false, lo = false) => bolts(spec.cfg.ksc ? PAINTS[spec.cfg.ksc - 1][0] : '', () => build(spec, bare, lo));
function build(spec, bare, lo) {
  const m = spec.cfg, P = dye(spec.parts, m), d = spec.dim, root = new THREE.Group(), g = new THREE.Group();
  if (!bare) { g.scale.setScalar(0.001); g.position.set(-spec.cg[0] * .001, -spec.cg[1] * .001, 0); } root.add(g);
  const r = d.r, hw = d.hw, place = (q, x, y, z, ry = 0) => { q.position.set(x, y, z); q.rotation.y = ry; g.add(q); return q; };
  // ---- ボディ ----
  // 大きいタイヤは、当たらないだけボディを上げる
  let hull = null; const lift = Math.max(0, r - 13) + Math.max(0, r - 16.6), ready = !bare && lo !== 2 && hasBody(P.body.id); if (!bare) { const b = shell(m, P.body.id, P.body.name, r, hw); b.position.y = lift; if (spec.fl?.k === 'b') { const h = spec.fl; hull = group(b); b.position.set(-h.hx, lift - h.hy, 0); hull.position.set(h.hx, h.hy, 0); g.add(hull); } else g.add(b); }
  const ao = ready ? roof(P.body.id, lift, hw / 40) : null, lid = ready ? cover(P.body.id, lift, hw / 40) : null, D = [r, hw, d.fx, d.fy, d.rx, d.ry, d.frz, d.rrz, d.tzf, d.tzr, d.bot, d.mx, d.my, d.bx, d.by].map(v => v.toFixed(2)).join(), B = ready ? P.body.id : '-';
  // ---- シャーシ ----
  const eu = [P.euro.g ? 1 : 0, P.euro.r ? 1 : 0]; g.add(part(['ch', eu.join(''), P.chassis.id, idOf(P.gear), P.motor.id, P.bat.id, idOf(P.resin), P.axle.id, P.bolt, B, D].join(), lo, () => bake(group(chassisMesh(P.chassis, d, P.gear, P.motor, P.bat, P.resin, P.axle, eu)), [], ao, lid)));
  // ---- 車軸・板・支柱・ブレーキ ----
  const at = damperAt(P.body.id, spec.wts), DU = dodge(P.body.id, 'u'), DV = dodge(P.body.id, 'v');
  g.add(part(['bit', P.shaft.id, idOf(P.stay), P.chassis.stay, P.ru.id, P.fu.id, P.ms.id, idOf(P.stab), idOf(P.rstab), idOf(P.euro), idOf(P.fb), idOf(P.rb), P.bolt, m.gap, at.map(a => a[3] + a[0] + a[2]).join(), P.body.id, D, d.pf, d.pr, B].join(), lo, () => {
    const G = new THREE.Group(), put = (q, x = 0, y = 0, z = 0) => { q.position.set(x, y, z); G.add(q); return q; }, sh = metal(P.shaft.col, .22); put(mesh(cylZ(1, 2 * d.tzf, hw, r, 0, 8), sh)); put(mesh(cylZ(1, 2 * d.tzr, -hw, r, 0, 8), sh));
    if (P.stay.g) { if (!eu[0]) put(stayPlate(P.stay, 2 * d.frz + 9), d.fx - 1, 10.6); if (P.chassis.stay && !eu[1]) put(stayPlate(P.stay, 2 * d.rrz + 9), d.rx + 1, 10.6); }
    for (const s of [1, -1]) { if (P.ru.d && !eu[1]) put(pole(30 + DV[1]), d.rx + DV[0], 25 + DV[1] / 2, s * (d.ruz + DV[2])); if (P.fu.d && !eu[0]) put(pole(30 + DU[1]), d.fx + DU[0], 25 + DU[1] / 2, s * (d.fuz + DU[2])); if (P.ms.d || P.stab.id === 'sd') put(slabMesh(P.ms.d && P.stab.id === 'sd' ? 28 : 11, d.mz - 24, 1.8, 3), P.ms.d ? P.stab.id === 'sd' ? 8 : 0 : -4, 10.4, s * (d.mz + 28) / 2); }
    for (const [x, y, z, w, k] of spec.stabs) { if (w === 'f' && eu[0] || w === 'r' && eu[1]) continue; put(stabHead(P[k]), x, y, z); if (y > 20) put(pole(y - 9), x, (y + 9) / 2, z); } if (P.fb.mu) put(sponge(P.fb, 46), d.pf, m.gap + 1.7); if (P.rb.mu) put(sponge(P.rb, 46), d.pr, m.gap + 1.7);
    for (const k of DAMP) { const W = at.filter(a => a[3] === k); if (W.length) G.add(damperPlate(W, k, d, damperY(k, eu))); } for (const [x, y, z] of at) put(pole(32), x, y + 8, z); return bake(G, [], ao);
  }));
  // ---- ローラー ----
  // 動くローラー受けの前後は、ローラー・上段の柱・スタビ・補強板を、動く腕のほうに載せる
  const rigs = eu.map((on, i) => { if (!on) return null; const e = i ? -1 : 1, X = i ? d.rx : d.fx, w = i ? d.rrz : d.frz, sy = P.stay.g && (!i || P.chassis.stay) ? P.stay : null, top = lid ? Math.min(lid(X, 9), lid(X - 2, 9), lid(X + 2, 9)) : 99, R = part(['eu', P.euro.id, w.toFixed(1), e, idOf(sy || {}), top.toFixed(1), P.bolt].join(), lo, () => euroRig(P.euro, w, e, sy, top)); R.position.set(X, 0, 0); g.add(R);
    const one = P.euro.look !== 'eu', st = spec.stabs.filter(q => q[3] === (i ? 'r' : 'f')), up = i ? P.ru.d : P.fu.d, DX = i ? DV : DU, uz = i ? d.ruz : d.fuz;
    for (const s of one ? [0] : [1, -1]) { const [ax, ay, az] = armRest(R, s || 1), q = part(['up', one, s, i, up, uz.toFixed(1), DX.join(), st.map(v => v.join()).join(';'), idOf(P.stab), idOf(P.rstab), idOf(sy || {}), w.toFixed(1), P.bolt, X.toFixed(1)].join(), lo, () => { const G = new THREE.Group(), put = (o, x, y, z) => { o.position.set(x - X - ax, y - ay, z - az); G.add(o); }; for (const t of s ? [s] : [1, -1]) if (up) put(pole(30 + DX[1]), X + DX[0], 25 + DX[1] / 2, t * (uz + DX[2])); for (const [x, y, z, , k] of st) if (!s || z * s > 0) { put(stabHead(P[k]), x, y, z); if (y > 20) put(pole(y - 9), x, (y + 9) / 2, z); } if (sy && one) put(stayPlate(sy, 2 * w + 9), X - e, 9.2, 0); return bake(G, [], ao && ((x, y, z, a, b, c) => ao(x + X + ax, y + ay, z + az, a, b, c))); }); armOf(R, s || 1).add(q); }
    return { R, X, i: [] }; });
  const rollers = [], rol = (x, y, z, q, th, i) => { const h = part('rol' + idOf(q) + P.bolt, lo, () => bake(group(roller(q), screw(10)))); h.position.set(x, y, z); h.rotation.z = -th * Math.PI / 180; const G = rigs[x > 30 ? 0 : x < -30 ? 1 : 2]; if (G) { const [ax, ay, az] = armRest(G.R, z); h.position.set(x - G.X - ax, y - ay, z - az); armOf(G.R, z).add(h); G.i[z > 0 ? 0 : 1] ??= i + 4; } else g.add(h); const w = h.children; rollers.push(...w); };
  let ri = 0; for (const s of [1, -1]) { rol(d.fx, d.fy, s * d.frz, P.fr, m.fth, ri++); rol(d.rx, d.ry, s * d.rrz, P.rr, m.rth, ri++); if (P.ru.d) rol(d.rx + DV[0], 37 + DV[1], s * (d.ruz + DV[2]), P.ru, 0, ri++); if (P.fu.d) rol(d.fx + DU[0], 37 + DU[1], s * (d.fuz + DU[2]), P.fu, m.fth, ri++); if (P.ms.d) rol(0, 14, s * d.mz, P.ms, 0, ri++); }
  // ---- マスダンパー ----
  const weights = at.map(([x, y, z, k]) => { const p = P[k], [R, wh] = damperSize(p), w = place(part(['w', idOf(p), wh].join(), lo, () => bake(group(weight(R, wh, p.mat, p.pnt)))), x, y, z); w.userData = { y }; return w; });
  // ---- 丁番で動く板 ----
  if (spec.fl) { const f = spec.fl, [hy, foot] = flapSeat(f, lid, d), F = [14, -14].map(z => foot(0, z)), w = place(part(['fl', idOf(P.flap), f.len, F.map(v => v.toFixed(1)).join(), P.bolt].join(), lo, () => flapRig(P.flap, f, foot, true)), f.hx, hy, 0); if (hull) w.userData.hull = 1; weights.push(w); w.hull = hull; }
  // ---- 車輪 ----
  const wheels = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const w = part(['wh', P.tire.id, idOf(P.comp), idOf(P.rim), P.bolt, m.c3, sz].join(), lo, () => bake(group(wheel(P.tire, P.comp, PAINTS[m.c3][0], sz, P.rim)))); place(w, sx * hw, r, sz * (sx > 0 ? d.tzf : d.tzr)); wheels.push(w); }
  root.userData = { wheels, rollers, weights, rigs: rigs.filter(Boolean), spec, g }; return root;
}
// ダンパーを、ボディに当たらない所までずらした位置
export const damperAt = (id, wts) => wts.map(([x, y, z, k]) => { const D = dodge(id, { damp: 'r', dampm: 's', dampf: 'f' }[k]); return [x + D[0], y, z + Math.sign(z) * D[1], k]; });
// 前後の板の高さ。動くローラー受けがあるときは、その下に敷く
export const damperY = (k, eu) => k === 'dampf' && eu[0] || k === 'damp' && eu[1] ? 6.2 : 10.5;
// 提灯の丁番の高さ。ボディの屋根や鼻先に腕が当たらない所まで上げ、柱はボディの面から立てる。見た目だけ
export function flapSeat(f, lid, d) { if (f.k !== 'l') return [f.hy, () => -14]; let m = 0; if (lid) for (let x = f.hx - 4; x < f.hx + f.len + 10; x += 2) for (let z = -32; z <= 32; z += 4) { const v = lid(x, z); if (v < 200) m = Math.max(m, v + 1.8); } const hy = Math.max(f.hy - 4, m + 5); return [hy, (x, z) => { const v = lid ? lid(f.hx, z) : 14; return (v < 200 ? v + 1.6 : 14) - hy; }]; }
const slabMesh = (w, l, h, r) => mesh(slab(w, l, h, r), carbonMat());
// 材質は破棄しない。破棄するとシェーダーが消え、次の車で作り直しになって画面が止まる
export function disposeCar(c) { c.traverse(q => { if (q.isMesh) { if (!q.geometry.userData.keep) q.geometry.dispose(); for (const m of [].concat(q.material)) if (m.map && !m.map.userData.keep) m.map.dispose(); } }); c.removeFromParent(); }
