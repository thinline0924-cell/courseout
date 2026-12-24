// 部品ひとつずつの立体。車にも、部品棚の写真にも同じものを使う。寸法は mm
import * as THREE from '../../vendor/three.module.min.js';

const keep = t => { t.userData.keep = 1; return t; };
const tex = (w, h, draw, srgb = true, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return keep(t); };
const memo = f => { let v; return () => v ??= f(); };
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const weave = memo(() => tex(64, 64, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = (x + y) % 4 < 2, k = g.createLinearGradient(x * 8, y * 8, a ? x * 8 + 8 : x * 8, a ? y * 8 : y * 8 + 8); k.addColorStop(0, '#17181b'); k.addColorStop(.5, a ? '#4a4d53' : '#2f3136'); k.addColorStop(1, '#17181b'); g.fillStyle = k; g.fillRect(x * 8, y * 8, 8, 8); } }, true, .055, .055));
const foam = memo(() => tex(128, 128, g => { g.fillStyle = '#999'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { const v = rnd() * 150 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, .7 + rnd() * 1.8, 0, 7); g.fill(); } }, false, .06, .06));
const brushed = memo(() => tex(256, 64, g => { g.fillStyle = '#888'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 260; i++) { const v = 90 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(0, rnd() * 64, 256, 1); } }, false));

export const paintMat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, ...o });
export const plastic = (color, r = .42, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: r, clearcoat: .25, clearcoatRoughness: .3, ...o });
export const metal = (color = '#d2d5da', r = .26) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 1, roughnessMap: null, bumpMap: brushed(), bumpScale: .15 });
export const rubber = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .82, ...o });
export const carbonMat = () => new THREE.MeshPhysicalMaterial({ map: weave(), roughness: .4, clearcoat: .9, clearcoatRoughness: .12 });

const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
const group = (...k) => { const g = new THREE.Group(); g.add(...k.filter(Boolean)); return g; };
// 角を落とした板。穴も開けられる: 板は XZ 面、厚み Y
export function slab(w, d, h, r = 1.5, holes = [], bev = .35) {
  const s = new THREE.Shape(), a = w / 2 - bev, b = d / 2 - bev; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  for (const [x, y, q] of holes) { const p = new THREE.Path(); p.absarc(x, y, q, 0, 7, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -(h - bev * 2) / 2); g.rotateX(-Math.PI / 2); return g;
}
export const hexNut = (r = 2.4, h = 2) => new THREE.CylinderGeometry(r, r, h, 6);
export function screw(len = 9, st = metal()) { return group(mesh(new THREE.CylinderGeometry(1, 1, len, 10), st), mesh(lathe([[0, 0], [2.1, 0], [2.2, .5], [1.6, 1.3], [0, 1.5]], 18), st, 0, len / 2), mesh(hexNut(2, 1.6), st, 0, -len / 2 + .8)); }

// ---- モーター。軸は Z ----
export function motor(p) {
  const g = new THREE.Group(), can = new THREE.MeshStandardMaterial({ color: '#cfd2d6', roughness: .24, metalness: 1, bumpMap: brushed(), bumpScale: .1 }), end = plastic(p.col, .4), L = 25;
  const R = 10, f = 7.6, o = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2, x = Math.cos(t) * R, y = Math.max(-f, Math.min(f, Math.sin(t) * R)); i ? o.lineTo(x, y) : o.moveTo(x, y); }
  const ex = (d, bev, z, sc = 1) => { const q = new THREE.ExtrudeGeometry(o, { depth: d - bev * 2, bevelEnabled: true, bevelSize: 0, bevelOffset: 0, bevelThickness: bev, bevelSegments: 2 }); q.scale(sc, sc, 1); q.translate(0, 0, z + bev); return q; };
  g.add(mesh(ex(L - 7, .6, -L / 2 + 7), can), mesh(ex(7, .5, -L / 2, 1.005), end));
  // 缶の帯(銘板)と通風孔
  const lab = tex(256, 144, (c, w, h) => { c.fillStyle = p.col; c.fillRect(0, 0, w, h); c.fillStyle = p.id === 'std' || p.id === 'ld' ? '#17181c' : '#fff'; c.fillRect(0, 6, w, 4); c.fillRect(0, h - 10, w, 4); c.font = '700 58px "BIZ UDPGothic",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.name, w / 2, h / 2 + 1, w * .9); });
  lab.userData.keep = 0; const band = mesh(ex(9, .1, -1, 1.012), new THREE.MeshStandardMaterial({ color: p.col, roughness: .3, metalness: .35 })); g.add(band);
  for (const y of [f + .12, -f - .12]) { const q = mesh(new THREE.PlaneGeometry(12.4, 7), new THREE.MeshStandardMaterial({ map: lab, roughness: .3 }), 0, y, 3.5); q.rotation.set(y > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0); q.castShadow = false; g.add(q); }
  const dk = rubber('#101113', { roughness: .95 }); for (const s1 of [1, -1]) g.add(mesh(new THREE.BoxGeometry(.4, 3.4, 4), dk, s1 * R * .985, 0, 9), mesh(new THREE.BoxGeometry(1.2, 2.6, .5), metal('#d8a24a', .3), s1 * 6, 0, -L / 2 - .1));
  const st = metal(); const ax = new THREE.CylinderGeometry(1, 1, L + 12, 12); ax.rotateX(Math.PI / 2); const bs = new THREE.CylinderGeometry(3, 3, 2, 24); bs.rotateX(Math.PI / 2); g.add(mesh(ax, st, 0, 0, 2), mesh(bs, st, 0, 0, L / 2 + .6), mesh(bs.clone(), st, 0, 0, -L / 2 - .4)); return g;
}
// 歯車。軸 Z
export function gear(n, col, th = 3, mod = .5) {
  const R = n * mod / 2, s = new THREE.Shape(); for (let i = 0; i < n; i++) for (const [f, r] of [[0, R - .5], [.22, R - .45], [.34, R + .5], [.62, R + .5], [.74, R - .45]]) { const a = (i + f) / n * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; i || f ? s.lineTo(x, y) : s.moveTo(x, y); }
  const h = new THREE.Path(); h.absarc(0, 0, .95, 0, 7, true); s.holes.push(h); if (R > 6) for (let i = 0; i < 5; i++) { const p = new THREE.Path(), a = i / 5 * 6.283; p.absarc(Math.cos(a) * R * .6, Math.sin(a) * R * .6, R * .16, 0, 7, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th - .4, bevelEnabled: true, bevelSize: .15, bevelThickness: .2, bevelSegments: 1, curveSegments: 14 }); g.translate(0, 0, -th / 2); const m = plastic(col, .38), hub = lathe([[1, -th / 2 - 1.5], [2.4, -th / 2 - 1.5], [2.6, -th / 2 - 1.2], [2.6, th / 2 + 1.2], [2.4, th / 2 + 1.5], [1, th / 2 + 1.5]], 20); hub.rotateX(Math.PI / 2); return group(mesh(g, m), mesh(hub, m));
}
// 単三電池。軸 X
export function battery(p, len = 50) {
  const r = 7, [a, b] = p.col, t = tex(512, 448, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(w * .7, 0, w * .3, h); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(w * .685, 0, 5, h); c.font = '700 74px "BIZ UDPGothic",sans-serif'; c.textBaseline = 'middle'; c.fillStyle = a[1] === 'f' ? b : '#fff'; const n = p.name.split('・')[0]; for (const y of [h * .27, h * .77]) c.fillText(n, 22, y, w * .6); c.fillStyle = a; c.font = '700 90px sans-serif'; for (const y of [h * .27, h * .77]) c.fillText('+', w * .84, y); }); t.userData.keep = 0;
  const body = new THREE.CylinderGeometry(r, r, len - 2, 32, 1, true); body.rotateZ(-Math.PI / 2); const uv = body.attributes.uv, ps = body.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / (len - 2) + .5, 1 - uv.getX(i));
  const st = metal('#dfe2e6', .2); st.side = THREE.DoubleSide; const cp = lathe([[0, 2.4], [2.6, 2.4], [2.9, 2.1], [2.9, .7], [5.8, .7], [6.7, .3], [7, -.6]], 28); cp.rotateZ(-Math.PI / 2); const bt = lathe([[7, 0], [6.6, -.7], [5.6, -.9], [0, -.9]], 28); bt.rotateZ(-Math.PI / 2); return group(mesh(body, new THREE.MeshPhysicalMaterial({ map: t, roughness: .3, metalness: .25, clearcoat: .6 })), mesh(cp, st, len / 2 - 1), mesh(bt, st, -len / 2 + 1));
}
// タイヤ+ホイール。軸 Z、外側が +Z*side
export function wheel(T, C, rimCol, side = 1) {
  const r = T.d / 2, w = T.w, ri = Math.max(7.2, r - 4.2), h = w / 2, sponge = C.id === 'spg', g = new THREE.Group();
  const pr = [[ri, -h], [ri + .5, -h - .15], [r - 1.2, -h + .1], [r - .35, -h + .5], [r, -h + 1.3]]; if (!sponge) for (const z of w > 11 ? [-.5, 0, .5] : [-.3, .3]) pr.push([r, z * w * .62 - .5], [r - .6, z * w * .62 - .35], [r - .6, z * w * .62 + .35], [r, z * w * .62 + .5]); pr.push([r, h - 1.3], [r - .35, h - .5], [r - 1.2, h - .1], [ri + .5, h + .15], [ri, h]);
  const tg = lathe(pr, 48); tg.rotateX(Math.PI / 2); g.add(mesh(tg, rubber(C.col, sponge ? { bumpMap: foam(), bumpScale: 1.4, roughness: 1 } : { roughness: C.id === 'shard' || C.id === 'hard' ? .55 : .78 })));
  const rm = paintMat(rimCol, { side: THREE.DoubleSide }), lip = lathe([[ri - 1.1, -h * .5], [ri - .9, h * .85], [ri - .5, h + .35], [ri + .1, h + .35], [ri + .1, -h], [ri - 1.1, -h]], 40); lip.rotateX(Math.PI / 2); if (side < 0) lip.rotateY(Math.PI); g.add(mesh(lip, rm));
  // 抜き穴のあるスポーク面
  const s = new THREE.Shape(); s.absarc(0, 0, ri - .9, 0, Math.PI * 2, false); const n = 6; for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832 + .17, a1 = (i + 1) / n * 6.2832 - .17, p = new THREE.Path(), R = ri - 2, q = 3.6; for (let k = 0; k <= 6; k++) { const a = a0 + (a1 - a0) * k / 6, x = Math.cos(a) * R, y = Math.sin(a) * R; k ? p.lineTo(x, y) : p.moveTo(x, y); } const m = (a0 + a1) / 2; p.lineTo(Math.cos(m + .22) * q, Math.sin(m + .22) * q); p.lineTo(Math.cos(m - .22) * q, Math.sin(m - .22) * q); s.holes.push(p); }
  const sg = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: .22, bevelThickness: .3, bevelSegments: 2, curveSegments: 24 }); sg.translate(0, 0, -.5); const sp = mesh(sg, rm, 0, 0, side * h * .35); if (side < 0) sp.rotation.y = Math.PI; g.add(sp);
  const cap = lathe([[0, 2.2], [1.6, 2], [2.6, 1.2], [2.8, 0]], 20); cap.rotateX(Math.PI / 2); if (side < 0) cap.rotateY(Math.PI); g.add(mesh(cap, metal(), 0, 0, side * (h * .35 + .5))); return g;
}
// ローラー。軸 Y。回る部分だけを返す
export function roller(p) {
  const R = p.d / 2, ring = p.id[0] === 'r' || p.id === 'a19', al = p.id[0] === 'a' || p.id === 'r13', g = new THREE.Group(), h = 1.7;
  const m = al ? metal(ring ? '#c9ccd1' : p.col, .2) : plastic(p.col, .34), ro = ring ? R - 1.4 : R, ib = al ? Math.min(3.4, R * .62) : 1.6;
  g.add(mesh(lathe([[ib, -h], [ro - .5, -h], [ro, -h + .45], [ro, h - .45], [ro - .5, h], [ro - 1, h], [ro - 1.3, h - .5], [ib + .7, h - .5], [ib + .5, h], [ib, h], [ib, -h]], 44), m));
  if (ring) g.add(mesh(new THREE.TorusGeometry(R - 1.25, 1.25, 10, 44).rotateX(Math.PI / 2).scale(1, 1.15, 1), rubber(p.id === 'a19' ? p.col : '#1c1d20')));
  if (al) { const st = metal('#eceef1', .12); g.add(mesh(lathe([[ib - .1, -h - .15], [ib - .1, h + .15], [ib - .8, h + .15], [ib - .8, -h - .15]], 32), st), mesh(new THREE.CylinderGeometry(ib - .8, ib - .8, h * 2 - .3, 28), rubber('#2a2c31', { roughness: .5 })), mesh(new THREE.CylinderGeometry(1.7, 1.7, h * 2 + .5, 20), st)); if (R > 6 && !ring) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, q = (ro - 1.2 + ib + .6) / 2; g.add(mesh(new THREE.CylinderGeometry(.75, .75, h * 2 - .8, 12), rubber('#141518'), Math.cos(a) * q, 0, Math.sin(a) * q)); } }
  else for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add(mesh(new THREE.CylinderGeometry(.8, .8, h * 2 - .7, 12), rubber(new THREE.Color(p.col).multiplyScalar(.35)), Math.cos(a) * R * .56, 0, Math.sin(a) * R * .56)); }
  return g;
}
export const sponge = (p, w = 52, d = 9) => group(mesh(slab(d, w, 3.4, .6, [], .3), rubber(p.col, { bumpMap: foam(), bumpScale: 2, roughness: 1 })), mesh(slab(d + 1, w - 4, 1.4, 1.5), carbonMat(), 0, 2.3));
export function weight(R, h) { return group(mesh(lathe([[1.2, -h / 2], [R - .8, -h / 2], [R, -h / 2 + .8], [R, -.5], [R - .45, 0], [R, .5], [R, h / 2 - .8], [R - .8, h / 2], [1.2, h / 2]], 44), metal('#dadde1', .16))); }
export function pole(len = 34) { const t = []; for (let y = -len / 2; y < len / 2; y += .8) t.push([1.15, y], [.9, y + .4]); return group(mesh(lathe(t, 10), metal()), mesh(new THREE.CylinderGeometry(2.3, 2.3, 2.4, 6), metal('#3b6fc0', .3), 0, len / 2 - 1)); }

// 部品棚の写真に写すもの
export function display(slot, p, rim = '#d7261e') {
  if (slot === 'motor') { const m = motor(p); m.rotation.y = .5; return m; }
  if (slot === 'gear') { const a = gear(p.a[1], p.col[1]), b = gear(p.a[0], p.col[0], 4); b.position.set((p.a[0] + p.a[1]) * .25 + .2, 0, 0); return group(a, b); }
  if (slot === 'bat') { const a = battery(p), b = battery(p); a.position.z = -7.6; b.position.z = 7.6; b.rotation.y = Math.PI; b.rotation.x = .5; a.rotation.x = -.6; return group(a, b); }
  if (slot === 'tire') { const a = wheel(p, { id: 'norm', col: '#232428' }, rim), b = wheel(p, { id: 'norm', col: '#232428' }, rim); b.position.set(p.d * .85, 0, -p.d * .3); b.rotation.y = 1.1; return group(a, b); }
  if (slot === 'comp') return wheel({ d: 26, w: 12 }, p, '#f4f4f0');
  if (slot === 'fr' || slot === 'rr') { const a = roller(p), b = roller(p); b.position.set(p.d * 1.15, 0, -2); a.rotation.x = .5; b.rotation.x = .5; return group(a, b); }
  if (slot === 'fb' || slot === 'rb') return p.mu ? sponge(p) : null;
  if (slot === 'damp') { if (!p.g) return null; const R = 4 + p.g * .16; return group(pole(), weight(R, 11)); }
  return null;
}
