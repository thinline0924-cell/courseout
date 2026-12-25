// 部品ひとつずつの立体。車にも、部品棚の写真にも同じものを使う。寸法は mm
import * as THREE from '../../vendor/three.module.min.js';
import { PAINTS } from '../data/parts.js';

const keep = t => { t.userData.keep = 1; return t; };
export const tex = (w, h, draw, srgb = true, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return keep(t); };
const memo = f => { let v; return () => v ??= f(); };
let sd = 7; export const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
export const weave = memo(() => tex(64, 64, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = (x + y) % 4 < 2, k = g.createLinearGradient(x * 8, y * 8, a ? x * 8 + 8 : x * 8, a ? y * 8 : y * 8 + 8); k.addColorStop(0, '#17181b'); k.addColorStop(.5, a ? '#4a4d53' : '#2f3136'); k.addColorStop(1, '#17181b'); g.fillStyle = k; g.fillRect(x * 8, y * 8, 8, 8); } }, true, .055, .055));
const foam = memo(() => tex(128, 128, g => { g.fillStyle = '#999'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { const v = rnd() * 150 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, .7 + rnd() * 1.8, 0, 7); g.fill(); } }, false, .06, .06));
const brushed = memo(() => tex(256, 64, g => { g.fillStyle = '#888'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 260; i++) { const v = 90 + rnd() * 90 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(0, rnd() * 64, 256, 1); } }, false));

export const paintMat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, ...o });
export const plastic = (color, r = .42, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: r, clearcoat: .25, clearcoatRoughness: .3, ...o });
export const metal = (color = '#d2d5da', r = .26) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 1, roughnessMap: null, bumpMap: brushed(), bumpScale: .15 });
export const rubber = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .82, ...o });
export const carbonMat = () => new THREE.MeshPhysicalMaterial({ map: weave(), roughness: .4, clearcoat: .9, clearcoatRoughness: .12 });

// 塗り替えた部品は、色を差し替えた写しを使う。pnt に塗った色が入る。ねじと支柱は数が多いので、組むあいだだけ BOLT に色を置く
let BOLT = ''; export const bolts = (c, f) => { const o = BOLT; BOLT = c || ''; try { return f(); } finally { BOLT = o; } }; const bolt = () => metal(BOLT || undefined);
export function dye(P, m) {
  const c = k => m[k] ? PAINTS[m[k] - 1][0] : '', o = { ...P }, put = (k, ...L) => { const v = c(k); if (v) for (const q of L) if (o[q]) o[q] = { ...o[q], col: v, pnt: v }; };
  put('kfr', 'fr', 'fu', 'ms'); put('krr', 'rr', 'ru'); put('kst', 'stay', 'euro'); put('kdp', 'damp', 'flap'); put('kti', 'comp'); put('kri', 'rim'); put('ksc', 'stab'); put('kbr', 'fb', 'rb');
  { const v = c('kch'); if (v) o.resin = { ...o.resin, col: [v, o.resin.col?.[1] || o.chassis.look[1] || '#1c1d20'], pnt: v }; } { const v = c('kge'); if (v) o.gear = { ...o.gear, col: [mixHex(v, '#ffffff', .45), v], pnt: v }; } o.bolt = c('ksc'); return o;
}
const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const idOf = p => p.id + (p.pnt || '');
// レース用は面を減らす
let LO = false; export const rough = (on, f) => { const o = LO; LO = on; try { return f(); } finally { LO = o; } };
const sg = n => LO ? Math.max(6, Math.ceil(n * .5)) : n, bv = () => LO ? 1 : 2;
export const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), sg(seg));
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
export const group = (...k) => { const g = new THREE.Group(); g.add(...k.filter(Boolean)); return g; };
// 角を落とした板。穴も開けられる: 板は XZ 面、厚み Y
export function slab(w, d, h, r = 1.5, holes = [], bev = .35) {
  const s = new THREE.Shape(), a = w / 2 - bev, b = d / 2 - bev; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  for (const [x, y, q] of holes) { const p = new THREE.Path(); p.absarc(x, y, q, 0, 7, true); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: bv(), curveSegments: sg(10) }); g.translate(0, 0, -(h - bev * 2) / 2); g.rotateX(-Math.PI / 2); return g;
}
export const hexNut = (r = 2.4, h = 2) => new THREE.CylinderGeometry(r, r, h, 6);
export function screw(len = 9, st = bolt()) { return group(mesh(new THREE.CylinderGeometry(1, 1, len, 10), st), mesh(lathe([[0, 0], [2.1, 0], [2.2, .5], [1.6, 1.3], [0, 1.5]], 18), st, 0, len / 2), mesh(hexNut(2, 1.6), st, 0, -len / 2 + .8)); }

// ---- モーター。軸は Z ----
export function motor(p, two = false) {
  const g = new THREE.Group(), can = new THREE.MeshStandardMaterial({ color: p.can || '#cfd2d6', roughness: .24, metalness: 1, bumpMap: brushed(), bumpScale: .1 }), end = plastic(p.col, .4), L = 25;
  const R = 10, f = 7.6, o = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const t = i / 48 * Math.PI * 2, x = Math.cos(t) * R, y = Math.max(-f, Math.min(f, Math.sin(t) * R)); i ? o.lineTo(x, y) : o.moveTo(x, y); }
  const ex = (d, bev, z, sc = 1) => { const q = new THREE.ExtrudeGeometry(o, { depth: d - bev * 2, bevelEnabled: true, bevelSize: 0, bevelOffset: 0, bevelThickness: bev, bevelSegments: bv() }); q.scale(sc, sc, 1); q.translate(0, 0, z + bev); return q; };
  g.add(mesh(ex(L - 7, .6, -L / 2 + 7), can), mesh(ex(7, .5, -L / 2, 1.005), end));
  // 缶の帯(銘板)と通風孔
  const ink = p.lab ? '#17181c' : p.col === '#17181c' || p.col === '#26272b' ? '#e9e5da' : p.col, lab = tex(256, 144, (c, w, h) => { c.fillStyle = p.lab || '#17181c'; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.fillRect(0, 10, w, 7); c.fillRect(0, h - 17, w, 7); for (let i = 0; i < 6; i++) c.fillRect(i * 13, h - 40, 7, 14); c.font = '58px "Reggae One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.name.split('・').pop(), w / 2, h / 2 - 8, w * .92); });
  lab.userData.keep = 0;
  for (const y of [f + .12, -f - .12]) { const q = mesh(new THREE.PlaneGeometry(12.4, 11), new THREE.MeshStandardMaterial({ map: lab, roughness: .3 }), 0, y, 3.5); q.rotation.set(y > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0); q.castShadow = false; g.add(q); }
  const dk = rubber('#101113', { roughness: .95 }); for (const s1 of [1, -1]) g.add(mesh(new THREE.BoxGeometry(.4, 3.4, 4), dk, s1 * R * .985, 0, 9), mesh(new THREE.BoxGeometry(1.2, 2.6, .5), metal('#d8a24a', .3), s1 * 6, 0, -L / 2 - .1));
  const st = metal(); const ax = new THREE.CylinderGeometry(1, 1, L + (two ? 20 : 12), 12); ax.rotateX(Math.PI / 2); const bs = new THREE.CylinderGeometry(3, 3, 2, 24); bs.rotateX(Math.PI / 2); g.add(mesh(ax, st, 0, 0, two ? 0 : 4), mesh(bs, st, 0, 0, L / 2 + .6), mesh(bs.clone(), st, 0, 0, -L / 2 - .4)); return g;
}
// ---- 歯車。軸 Z ----
// 歯の面は丸くふくらみ(インボリュートに近い)、先は少し細い。歯の輪、薄い肉抜きの円板、段つきの軸穴に分けて作る
const GEARM = { alu: c => metal(c, .2), brass: c => metal(c, .24), ti: c => metal(c, .18) }, gearMat = (c, mat) => GEARM[mat]?.(c) || new THREE.MeshPhysicalMaterial({ color: c, roughness: .34, clearcoat: .35, clearcoatRoughness: .25, sheen: .2, bumpMap: grainy(), bumpScale: .12 });
let grainT = null; const grainy = () => grainT ??= (() => { const t = tex(128, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 128 + (Math.sin(i * 91.7) * 43758.5 % 1) * 26; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.12, .12); t.colorSpace = THREE.NoColorSpace; return t; })();
const toothed = (n, R, m) => { const s = new THREE.Shape(), k = Math.PI / n, pr = LO ? [[-.98, -1.1], [-.56, -.2], [-.3, 1], [.3, 1], [.56, -.2]] : [[-.98, -1.22], [-.86, -1.12], [-.74, -.7], [-.56, -.05], [-.42, .55], [-.27, .95], [.27, .95], [.42, .55], [.56, -.05], [.74, -.7], [.86, -1.12]]; for (let i = 0; i < n; i++) pr.forEach(([a, d], j) => { const t = (i * 2 + a) * k, r = R + d * m; i || j ? s.lineTo(Math.cos(t) * r, Math.sin(t) * r) : s.moveTo(Math.cos(t) * r, Math.sin(t) * r); }); return s; };
const ext = (s, d, bv0 = .16) => { const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.1, d - bv0 * 2), bevelEnabled: true, bevelSize: bv0 * .7, bevelThickness: bv0, bevelSegments: bv(), curveSegments: sg(12) }); g.translate(0, 0, -(d - bv0 * 2) / 2); return g; };
const hexHole = r => { const p = new THREE.Path(); for (let i = 0; i <= 6; i++) { const a = -i / 6 * 6.2832, x = Math.cos(a) * r, y = Math.sin(a) * r; i ? p.lineTo(x, y) : p.moveTo(x, y); } return p; };
export function gear(n, col, th = 3, mat = '') {
  // 本物の歯は細かすぎて画面ではつぶれるので、直径はそのままで、歯を大きく、数を減らす
  const R = n * .25, md = Math.min(.86, R * .24), m = gearMat(col, mat), G = new THREE.Group(), s = toothed(Math.max(7, Math.round(n * .52 / md)), R, md), hub = (r, h) => { const g = lathe([[1.05, -h], [r - .35, -h], [r, -h + .35], [r, h - .35], [r - .35, h], [r * .72, h], [r * .7, h - .35], [1.35, h - .35], [1.05, h - .7], [1.05, -h]], 26); g.rotateX(Math.PI / 2); return mesh(g, m); };
  if (R < 3.4) { s.holes.push(hexHole(1)); G.add(mesh(ext(s, th, .22), m), hub(Math.min(2, R - .9), th / 2 + .7)); return G; }
  const ri = R - 2.1; { const h = new THREE.Path(); h.absarc(0, 0, ri, 0, 7, true); s.holes.push(h); G.add(mesh(ext(s, th), m)); } // 歯の輪
  const w = new THREE.Shape(); w.absarc(0, 0, ri + .25, 0, Math.PI * 2, false); w.holes.push(hexHole(1)); const k = R > 8 ? 6 : 5, q = (ri + 2.7) / 2, hr = Math.min(ri * .23, (ri - 2.7) / 2 - .35); if (hr > .5) for (let i = 0; i < k; i++) { const a = i / k * 6.2832, p = new THREE.Path(); if (mat) { const u = 2.2832 / k, r0 = q - hr, r1 = q + hr; p.absarc(0, 0, r1, a - u, a + u, false); p.absarc(0, 0, r0, a + u, a - u, true); } else p.absarc(Math.cos(a) * q, Math.sin(a) * q, hr, 0, 7, true); w.holes.push(p); }
  G.add(mesh(ext(w, th * .42, .14), m), hub(2.7, th / 2 + 1.3)); if (!mat && !LO) for (let i = 0; i < k; i++) { const a = (i + .5) / k * 6.2832, l = ri - 2.4, g = new THREE.BoxGeometry(l, .55, th * .74); g.rotateZ(a); G.add(mesh(g, m, Math.cos(a) * (2.4 + l / 2), Math.sin(a) * (2.4 + l / 2), 0)); }
  { const g = lathe([[ri - .1, th / 2 - .1], [ri + .5, th / 2 + .22], [R - .95, th / 2 + .22], [R - .75, th / 2 - .1]], 40), g2 = g.clone(); g.rotateX(Math.PI / 2); g2.rotateX(-Math.PI / 2); G.add(mesh(g, m), mesh(g2, m)); } return G;
}
// 冠歯車。平らな面から歯が立っていて、直角にかみ合う。歯は side(+1/-1)の向き
export function crown(n, col, side = 1, mat = '') {
  const R = n * .25, m = gearMat(col, mat), G = new THREE.Group(), z = side * .7, dk = new THREE.CylinderGeometry(R + .5, R + .5, 1.3, sg(36)); dk.rotateX(Math.PI / 2); G.add(mesh(dk, m)); const rg = lathe([[2.2, -.6], [2.7, -.6], [2.7, 2.4], [2.4, 2.7], [1.1, 2.7], [1.1, -.6]], 24); rg.rotateX(side * Math.PI / 2); G.add(mesh(rg, m)); const ln = lathe([[R - 2, .5], [R - 1.8, 1.5], [R - 1.5, 1.5], [R - 1.3, .5]], 36); ln.rotateX(side * Math.PI / 2); if (!LO) G.add(mesh(ln, m));
  const N = Math.round(n * .62); for (let i = 0; i < N; i++) { const a = i / N * 6.2832, g = new THREE.CylinderGeometry(.4, .9, 1.9, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, 1.5); g.rotateX(side * Math.PI / 2); if (side < 0) g.rotateZ(0); { const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j); p.setXY(j, x, y); } } g.rotateZ(a - Math.PI / 2 + Math.PI / 2 * 0); G.add(mesh(g, m, Math.cos(a) * (R - .5), Math.sin(a) * (R - .5), z + side * .75)); } return G;
}
// 単三電池。軸 X
export function battery(p, len = 50) {
  const r = 7, [a, b] = p.col, t = tex(512, 448, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(w * .7, 0, w * .3, h); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(w * .685, 0, 5, h); c.font = '700 74px "Noto",sans-serif'; c.textBaseline = 'middle'; c.fillStyle = a[1] === 'f' ? b : '#fff'; const n = p.name.split('・')[0]; for (const y of [h * .27, h * .77]) c.fillText(n, 22, y, w * .6); c.fillStyle = a; c.font = '700 90px sans-serif'; for (const y of [h * .27, h * .77]) c.fillText('+', w * .84, y); }); t.userData.keep = 0;
  const body = new THREE.CylinderGeometry(r, r, len - 2, 32, 1, true); body.rotateZ(-Math.PI / 2); const uv = body.attributes.uv, ps = body.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / (len - 2) + .5, 1 - uv.getX(i));
  const st = metal('#dfe2e6', .2); st.side = THREE.DoubleSide; const cp = lathe([[0, 2.4], [2.6, 2.4], [2.9, 2.1], [2.9, .7], [5.8, .7], [6.7, .3], [7, -.6]], 28); cp.rotateZ(-Math.PI / 2); const bt = lathe([[7, 0], [6.6, -.7], [5.6, -.9], [0, -.9]], 28); bt.rotateZ(-Math.PI / 2); return group(mesh(body, new THREE.MeshPhysicalMaterial({ map: t, roughness: .3, metalness: .25, clearcoat: .6 })), mesh(cp, st, len / 2 - 1), mesh(bt, st, -len / 2 + 1));
}
// タイヤ+ホイール。軸 Z、外側が +Z*side
const mixc = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
// 鍛造カーボン: 炭素のかけらが、ばらばらの向きに光る
let forgeT = null; export const forged = (r = [1, 1]) => { forgeT ??= tex(512, 512, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); let sd = 77; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 620; i++) { const v = 18 + R() * 74 | 0; g.save(); g.translate(R() * w, R() * h); g.rotate(R() * 6.3); g.fillStyle = `rgb(${v},${v + 2},${v + 6})`; g.fillRect(-22, -5, 26 + R() * 34, 6 + R() * 9); g.restore(); } }); forgeT.wrapS = forgeT.wrapT = THREE.RepeatWrapping; const t = forgeT.clone(); t.repeat.set(r[0] * .05, r[1] * .05); t.userData.keep = 1; return new THREE.MeshPhysicalMaterial({ map: t, roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .06 }); };
const rimMat = (col, R) => { const o = { side: THREE.DoubleSide }; if (R.pnt) col = R.pnt; return R.mat === 'alu' || R.mat === 'ti' || R.mat === 'mag' ? Object.assign(metal(R.pnt || { alu: '#d6d9dd', ti: '#8a93ad', mag: '#c4b8a8' }[R.mat], R.mat === 'mag' ? .42 : .2), o) : R.mat === 'iri' ? new THREE.MeshPhysicalMaterial({ color: R.pnt || '#dfe6ff', metalness: 1, roughness: .1, iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessRange: [250, 520], ...o }) : R.mat === 'glow' ? plastic(col, .3, { ...o, emissive: new THREE.Color(col), emissiveIntensity: 1.1 }) : R.mat === 'gold' ? Object.assign(metal(R.pnt || '#e3b23c', .12), o) : R.mat === 'chrome' ? Object.assign(metal(mixc('#ffffff', col, .28), .06), o) : R.mat === 'cfm' ? Object.assign(forged(), o) : R.mat === 'bkn' || R.mat === 'cub' || R.mat === 'bti' ? Object.assign(metal(R.pnt || { bkn: '#3c3f46', cub: '#c9805a', bti: '#4a6fd0' }[R.mat], .1), o) : R.mat === 'cfrp' ? plastic(mixc(col, '#141518', .72), .62, o) : R.mat === 'neon' ? plastic(col, .4, { ...o, emissive: new THREE.Color(col), emissiveIntensity: .38 }) : R.mat === 'pc' ? plastic(mixc(col, '#ffffff', .12), .16, { ...o, transparent: true, opacity: .82 }) : paintMat(col, o); };
const rimHoles = (t, ri) => {
  const L = [], c = (x, y, q) => { const p = new THREE.Path(); p.absarc(x, y, q, 0, 7, true); L.push(p); };
  if (t.endsWith('dish')) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; c(Math.cos(a) * ri * .66, Math.sin(a) * ri * .66, ri * .13); } return L; }
  if (t === 'mesh' || t === 'gold' || t === 'cmesh' || t === 'bkn') { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; c(Math.cos(a) * (ri - 2.1), Math.sin(a) * (ri - 2.1), ri * .125); } for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 6.2832; c(Math.cos(a) * ri * .5, Math.sin(a) * ri * .5, ri * .105); } return L; }
  const [n, w, q, iw] = { six: [6, .17, 3.6, .22], fin: [10, .1, 3.7, .12], tri: [3, .3, 3.9, .5], alu: [5, .24, 4, .24], star: [5, .3, 4.3, .06], neon: [8, .13, 3.7, .14], spin: [12, .14, 3.5, .07], fan: [7, .2, 4.2, .4], cstar: [4, .34, 4.1, .3], ti: [6, .2, 3.9, .1], mag: [5, .2, 4.2, .34], irid: [10, .1, 3.7, .12], glow: [8, .13, 3.7, .14], cfw: [5, .26, 4.1, .2], cub: [8, .15, 3.8, .1], bti: [12, .15, 3.4, .06] }[t] || [6, .17, 3.6, .22];
  for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832 + w, a1 = (i + 1) / n * 6.2832 - w, p = new THREE.Path(), R = ri - 2; for (let k = 0; k <= 5; k++) { const a = a0 + (a1 - a0) * k / 5, x = Math.cos(a) * R, y = Math.sin(a) * R; k ? p.lineTo(x, y) : p.moveTo(x, y); } const m = (a0 + a1) / 2; p.lineTo(Math.cos(m + iw) * q, Math.sin(m + iw) * q); p.lineTo(Math.cos(m - iw) * q, Math.sin(m - iw) * q); L.push(p); } return L;
};
// only: 'tire' ならゴムだけ、'rim' ならホイールだけ
export function wheel(T, C, rimCol, side = 1, RM = { id: 'six', mat: 'abs' }, only = '') {
  const r = T.d / 2, w = T.w, ri = Math.max(7.2, r - 4.2), h = w / 2, sponge = /sp/.test(C.id), g = new THREE.Group();
  const sp0 = T.tr === 'round', pr = [[ri, -h], [ri + .5, -h - .15], [r - 1.2, -h + .1], [r - .35, -h + .5], [r, -h + 1.3]]; if (sp0) pr.splice(2, 9, [r - 2.4, -h + .3], [r - 1.1, -h * .72], [r - .3, -h * .4], [r, -h * .12], [r, h * .12], [r - .3, h * .4], [r - 1.1, h * .72], [r - 2.4, h - .3]); else if (!sponge) for (const z of w > 11 ? [-.5, 0, .5] : [-.3, .3]) pr.push([r, z * w * .62 - .5], [r - .6, z * w * .62 - .35], [r - .6, z * w * .62 + .35], [r, z * w * .62 + .5]); if (!sp0) pr.push([r, h - 1.3], [r - .35, h - .5], [r - 1.2, h - .1]); pr.push([ri + .5, h + .15], [ri, h]);
  const blk = T.tr === 'block', tg = blk ? knob(r, ri, w) : lathe(pr, 48); if (!blk) tg.rotateX(Math.PI / 2); if (only !== 'rim') g.add(mesh(tg, C.id === 'sil' ? plastic(C.col, .3, { transparent: true, opacity: .78 }) : rubber(C.col, sponge ? { bumpMap: foam(), bumpScale: 1.4, roughness: 1 } : { roughness: C.id === 'shard' || C.id === 'hard' ? .55 : .78 })));
  if (only === 'tire') return g;
  const rm = rimMat(rimCol, RM), lip = lathe([[ri - 1.1, -h * .5], [ri - .9, h * .85], [ri - .5, h + .35], [ri + .1, h + .35], [ri + .1, -h], [ri - 1.1, -h]], 40); lip.rotateX(Math.PI / 2); if (side < 0) lip.rotateY(Math.PI); g.add(mesh(lip, rm));
  // 抜き穴のあるスポーク面
  const s = new THREE.Shape(); s.absarc(0, 0, ri - .9, 0, Math.PI * 2, false); s.holes.push(...rimHoles(RM.id, ri));
  const sgm = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: true, bevelSize: .22, bevelThickness: .3, bevelSegments: bv(), curveSegments: sg(24) }); sgm.translate(0, 0, -.5); const sp = mesh(sgm, rm, 0, 0, side * h * .35); if (side < 0) sp.rotation.y = Math.PI; g.add(sp);
  const cap = lathe([[0, 2.2], [1.6, 2], [2.6, 1.2], [2.8, 0]], 20); cap.rotateX(Math.PI / 2); if (side < 0) cap.rotateY(Math.PI); g.add(mesh(cap, RM.mat === 'gold' ? metal('#e3b23c', .12) : bolt(), 0, 0, side * (h * .35 + .5))); return g;
}
// ブロックの付いたタイヤ。側面の輪郭に歯を立てて、少しずつねじる
function knob(r, ri, w) {
  const s = new THREE.Shape(), n = 22; for (let i = 0; i < n; i++) for (const [f, q] of [[0, r - 1.5], [.4, r - 1.5], [.5, r], [.9, r]]) { const a = (i + f) / n * 6.2832; i || f ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } const p = new THREE.Path(); p.absarc(0, 0, ri, 0, 7, true); s.holes.push(p);
  const L = [0, 1, 2].map(k => { const g = new THREE.ExtrudeGeometry(s, { depth: w / 3 - .3, bevelEnabled: false, curveSegments: sg(24) }); g.rotateZ(k % 2 * Math.PI / n); g.translate(0, 0, -w / 2 + k * w / 3 + .15); return g; }), P = [], N = [], U = []; for (const g of L) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); g.dispose(); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return G;
}
// ローラー。軸 Y。回る部分だけを返す
export function roller(p) {
  const R = p.d / 2, ring = p.id[0] === 'r' || p.id === 'a19', tp = p.id === 'a13t' ? 1.3 : 0, al = p.id[0] === 'a' || p.id === 'r13', two = p.id === 'a13d' || p.id === 'p13s' || p.id === 'ah13', g = new THREE.Group(), h = 1.7;
  const m = p.id === 'ak17' ? Object.assign(carbonMat(), p.pnt ? { color: new THREE.Color(p.pnt).multiplyScalar(3) } : {}) : p.id === 'pj13' ? new THREE.MeshPhysicalMaterial({ color: p.col, roughness: .06, clearcoat: 1, ior: 1.76, transparent: true, opacity: .84, specularIntensity: 1 }) : p.id === 'ac13' ? paintMat(p.col, { roughness: .16 }) : al ? metal(ring && !p.pnt ? '#c9ccd1' : p.col, .2) : plastic(p.col, p.id === 'pk13' ? .7 : .34), ro = ring ? R - 1.4 : R, ib = al ? Math.min(3.4, R * .62) : 1.6;
  g.add(mesh(lathe([[ib, -h], [ro - .5, -h], [ro, -h + .45], ...(two ? [[ro, -.5], [ro - 1.1, -.3], [ro - 1.1, .3], [ro, .5]] : []), [ro - tp, h - .45], [ro - .5 - tp, h], [ro - 1 - tp, h], [ro - 1.3 - tp, h - .5], [ib + .7, h - .5], [ib + .5, h], [ib, h], [ib, -h]], 44), m));
  if (ring) g.add(mesh(new THREE.TorusGeometry(R - 1.25, 1.25, 10, 44).rotateX(Math.PI / 2).scale(1, 1.15, 1), rubber(p.id === 'a19' ? p.pnt ? '#2a2b30' : p.col : '#1c1d20')));
  if (al) { const st = metal('#eceef1', .12); g.add(mesh(lathe([[ib - .1, -h - .15], [ib - .1, h + .15], [ib - .8, h + .15], [ib - .8, -h - .15]], 32), st), mesh(new THREE.CylinderGeometry(ib - .8, ib - .8, h * 2 - .3, 28), rubber('#2a2c31', { roughness: .5 })), mesh(new THREE.CylinderGeometry(1.7, 1.7, h * 2 + .5, 20), st)); if (R > 6 && !ring) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, q = (ro - 1.2 + ib + .6) / 2; g.add(mesh(new THREE.CylinderGeometry(.75, .75, h * 2 - .8, 12), rubber('#141518'), Math.cos(a) * q, 0, Math.sin(a) * q)); } }
  else for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; g.add(mesh(new THREE.CylinderGeometry(.8, .8, h * 2 - .7, 12), rubber(new THREE.Color(p.col).multiplyScalar(.35)), Math.cos(a) * R * .56, 0, Math.sin(a) * R * .56)); }
  return g;
}
export const sponge = (p, w = 52, d = 9) => p.look === 'plain' ? group(mesh(slab(d, w, 1.6, .6, [], .3), p.id === 'cop' ? metal(p.pnt || '#c07a48', .3) : p.id === 'rub' ? rubber(p.col, { roughness: .6 }) : rubber(p.col, { bumpMap: foam(), bumpScale: .5, roughness: .75 }), 0, -.9), mesh(slab(d + 1, w - 4, 1.4, 1.5), carbonMat(), 0, .8)) : group(mesh(slab(d, w, 3.4, .6, [], .3), rubber(p.col, { bumpMap: foam(), bumpScale: 2, roughness: 1 })), mesh(slab(d + 1, w - 4, 1.4, 1.5), carbonMat(), 0, 2.3));
let gwT = null; const goldWeave = () => { gwT ??= tex(128, 128, (g, w, h) => { for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { const a = (x + y) % 4 < 2, v = 24 + (a ? 22 : 0); g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(x * 16, y * 16, 16, 16); if (x % 4 === 1 || y % 4 === 2) { g.fillStyle = a ? '#e0b048' : '#8a6420'; x % 4 === 1 ? g.fillRect(x * 16 + 5, y * 16, 4, 16) : g.fillRect(x * 16, y * 16 + 5, 16, 4); } } }); gwT.wrapS = gwT.wrapT = THREE.RepeatWrapping; gwT.repeat.set(.13, .13); gwT.userData.keep = 1; return new THREE.MeshPhysicalMaterial({ map: gwT, roughness: .35, metalness: .4, clearcoat: 1 }); };
// 補強板の材質
export const stayMat = p => p.pnt ? /^cf/.test(p.id) ? Object.assign(carbonMat(), { color: new THREE.Color(p.pnt).multiplyScalar(3.2) }) : /^(alu|sus|tis|brs|dur)$/.test(p.id) ? metal(p.pnt, .24) : plastic(p.pnt, p.id === 'pc' ? .12 : .5, p.id === 'pc' ? { transparent: true, opacity: .55 } : {}) : p.id === 'cff' ? forged() : p.id === 'cfg' ? goldWeave() : p.id === 'dur' ? metal('#2f62c8', .2) : p.id === 'tis' ? metal('#7f89a8', .22) : p.id === 'brs' ? metal('#d2a545', .26) : p.id === 'colb' ? plastic('#1f5fc0', .5) : /^cf/.test(p.id) ? carbonMat() : p.id === 'alu' ? metal('#cfd3d8', .24) : p.id === 'sus' ? metal('#b9bfc6', .1) : p.id === 'pc' ? plastic('#e8f0f4', .12, { transparent: true, opacity: .45 }) : p.id === 'col' ? plastic('#c5281f', .5) : plastic('#cfd4a6', .5);
export const stayPlate = (p, w) => { const H = []; for (let z = 8; z < w / 2 - 6; z += /^(alu|cfs|cff|dur)$/.test(p.id) ? 6 : 8) for (const s of [1, -1]) H.push([0, s * z, /^(alu|cfs|cff|dur)$/.test(p.id) ? 2.3 : 1.4]); for (const s of [1, -1]) H.push([0, s * (w / 2 - 4), 1.2]); return mesh(slab(9, w, p.id === 'pc' ? 2 : 1.6, 4, H, .25), stayMat(p)); };
export const shaftMesh = (p, len = 72) => { const g = new THREE.CylinderGeometry(1, 1, len, 6); g.rotateX(Math.PI / 2); return mesh(g, metal(p.col, .22)); };
// 軸受け。軸 Z
export const bearing = p => { const o = lathe([[1.1, -1.5], [3, -1.5], [3.2, -1.3], [3.2, 1.3], [3, 1.5], [1.1, 1.5], [1.1, -1.5]], p.id === 'hx' ? 28 : 28); o.rotateX(Math.PI / 2); const m = p.id === 'sic' ? paintMat(p.col, { roughness: .12 }) : p.id === 'pl' || p.id === 'pom' ? plastic(p.col, .4) : metal(p.col, .28), g = group(mesh(o, m)); if (p.id === 'bb' || p.id === 'hx' || p.id === 'cer' || p.id === 'sic') { const s = new THREE.TorusGeometry(2.1, .42, 8, 24), k = rubber('#202227', { roughness: .4 }); g.add(mesh(s, k, 0, 0, 1.45), mesh(s.clone(), k, 0, 0, -1.45)); } if (p.id === 'pl' || p.id === 'cu' || p.id === 'pom') { const f = new THREE.CylinderGeometry(4, 4, .8, 24); f.rotateX(Math.PI / 2); g.add(mesh(f, m, 0, 0, 1.4)); } return g; };
export const resinMat = p => c => p.met ? metal(p.pnt || (c === '#1c1d20' ? c : p.col[0]), p.rough) : p.id === 'mgc' ? metal(p.pnt || c, .4) : plastic(p.col ? p.col[0] : c, p.rough || (p.op ? .14 : .5), { ...(p.op ? { transparent: true, opacity: p.op } : {}), ...(p.glow ? { emissive: new THREE.Color(p.col[0]), emissiveIntensity: p.glow } : {}) });
// 重りの削り出し。胴の中ほどに、すべり止めの綾目(ローレット)
let knurlT = null; const knurl = () => knurlT ??= (() => { const t = tex(256, 64, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (const [c, o] of [['#1a1a1a', 0], ['#e6e6e6', 2]]) { g.strokeStyle = c; g.lineWidth = 1.7; for (let i = -h; i < w + h; i += 8) { g.beginPath(); g.moveTo(i + o, 0); g.lineTo(i + h + o, h); g.stroke(); g.beginPath(); g.moveTo(i + h + o, 0); g.lineTo(i + o, h); g.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.NoColorSpace; return t; })();
const WC = { brass: '#d2a545', cop: '#c07a48', dark: '#5b6068', alu: '#e4e8ec', gold: '#f0b93a', mgn: '#3a4468', hex: '#8f959c', sq: '#9aa1a8', duo: '#4a6fd0' };
export function weight(R, h, mat = '', col = '') {
  const c = col || WC[mat] || '#cfd4d9', k = metal(c, .15), sat = metal(c, .34), H = h / 2, G = new THREE.Group(), bush = metal('#caa04a', .28), add = (g, m, y = 0) => { G.add(mesh(g, m, 0, y, 0)); };
  // 両端の皿ざぐりと、真ちゅうの軸受け筒
  const cup = r => [1.15, 2, 2.35, 2.6].map(x => Math.min(x, r - 1)), ends = (r, b = .75) => { const [a, q, w, e] = cup(r); return [[a, -H + .9], [q, -H + .9], [w, -H + .35], [e, -H], [r - b, -H], [r, -H + b]]; };
  const [b0, b1] = cup(R); add(lathe([[b0, -H + .55], [b1, -H + .55], [b1, H - .55], [b0, H - .55], [b0, -H + .55]], 20), bush);
  if (mat === 'hex' || mat === 'sq') { const n = mat === 'sq' ? 4 : 6, r = R * (n === 4 ? 1.22 : 1.1), s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832; for (const d of [-.09, .09]) { const t = a + d, q = r * (n === 4 ? .97 : .985); i || d > 0 ? s.lineTo(Math.cos(t) * q, Math.sin(t) * q) : s.moveTo(Math.cos(t) * q, Math.sin(t) * q); } } const o = new THREE.Path(); o.absarc(0, 0, 2.3, 0, 7, true); s.holes.push(o); const g = ext(s, h, .55); g.rotateX(Math.PI / 2); add(g, k); return G; }
  if (mat === 'cft') { add(lathe([...ends(R - .2), [R - .2, -H + 1.6], [R - .5, -H + 1.7], [R - .5, H - 1.7], [R - .2, H - 1.6], [R - .2, H - .75], [R - .95, H], [2.6, H], [2.3, H - .4], [1.2, H - .9]], 40), metal('#6a7078', .2)); add(lathe([[R + .1, -H + 1.75], [R + .1, H - 1.75]], 40), Object.assign(carbonMat(), {})); return G; }
  if (mat === 'ball') { for (const s of [1, -1]) add(lathe([[1.2, s * H], [R - .5, s * H], [R + .1, s * (H - .5)], [R + .1, s * (H - 1.5)], [1.2, s * (H - 1.6)]].sort((x, y) => s > 0 ? 0 : 0), 36), Object.assign(metal('#c9ced4', .16), { side: THREE.DoubleSide })); const bm = metal('#e8ebee', .08), g = new THREE.SphereGeometry(1.15, sg(14), sg(10)); for (let y = 0; y < 2; y++) for (let i = 0; i < 7; i++) { const a = (i + y * .5) / 7 * 6.2832; G.add(mesh(g.clone(), bm, Math.cos(a) * (R - 1.5), -H + 2.8 + y * 2.3, Math.sin(a) * (R - 1.5))); } add(new THREE.CylinderGeometry(R - .1, R - .1, h - 2.6, sg(36), 1, true), plastic(col || '#dff0f6', .05, { transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false })); return G; }
  if (mat === 'duo') { const half = (y0, y1, m) => add(lathe([[1.2, y0], [R - .7, y0], [R, y0 + .7], [R, y1 - .7], [R - .7, y1], [1.2, y1]], 40), m); half(-H, -.55, k); half(.55, H, metal('#8f97a4', .2)); add(new THREE.CylinderGeometry(R - 1, R - 1, 1.1, 28), rubber('#c5281f', { roughness: .7 })); return G; }
  // ふつうの丸い重り: 上下に細い溝、真ん中に綾目
  const z = h * .23, gr = y => [[R, y - .42], [R - .42, y - .3], [R - .42, y + .3], [R, y + .42]], pr = [...ends(R), ...gr(-z - .75), [R, -z], [R - .16, -z + .12], [R - .16, z - .12], [R, z], ...gr(z + .75), [R, H - .75], [R - .75, H], [cup(R)[3], H], [cup(R)[2], H - .35], [cup(R)[1], H - .9], [1.15, H - .9]];
  add(lathe(pr, 48), k); if (mat !== 'gold' && !LO) { sat.bumpMap = knurl(); sat.bumpScale = 1.5; } add(new THREE.CylinderGeometry(R - .02, R - .02, z * 2 - .3, sg(48), 1, true), sat); if (mat === 'mgn') for (const s of [1, -1]) add(new THREE.CylinderGeometry(R - 1.4, R - 1.4, .5, 28), rubber('#17181c', { roughness: .5 }), s * (H + .1)); return G;
}
// マスダンパー1組ぶん。wts は支柱の位置。[重りの半径, 高さ], 台の板 [長さ, 幅, x]
export const damperSize = p => [(p.mat === 'brass' || p.mat === 'dark' || p.mat === 'gold' ? 3 : p.mat === 'ball' ? 4.4 : 4) + p.g * .09, 8.6];
export const damperPlate = (wts, dpos, d) => { if (dpos === 1) return at3(mesh(slab(9, Math.max(102, 2 * Math.abs(wts[0][2]) + 9), 1.8, 3.5), carbonMat()), wts[0][0], 10.4, 0); const x = wts[0][0], s = Math.sign(x), q = s > 0 ? d.fx - 5 : d.rx + 5, e = x + s * 6; return at3(mesh(slab(Math.abs(e - q), Math.max(73, 2 * Math.abs(wts[0][2]) + 13), 1.6, 4, [1, -1].flatMap(k => [[0, k * 12, 2.4], [0, k * 21, 1.6]]), .25), carbonMat()), (e + q) / 2, 10.5, 0); };
// 支柱。ねじ山、座金、樹脂入りのゆるみ止めナット。長い物(重り用)には、下に受けのゴム
export function pole(len = 34) {
  const t = [], st = bolt(), n = metal(BOLT || '#3b6fc0', .26), y1 = len / 2; for (let y = -y1; y < y1 - .4; y += .7) t.push([1.16, y], [.92, y + .35]); t.push([1.05, y1 - .3], [.7, y1], [0, y1]);
  const G = group(mesh(lathe(t, 12), st), mesh(lathe([[1, 0], [2.7, 0], [2.7, .45], [1, .45]], 24), st, 0, y1 - 3.2)); { const g = new THREE.CylinderGeometry(2.25, 2.25, 1.9, 6), q = lathe([[1, 0], [1.95, 0], [1.95, .5], [1.6, .9], [1, .9]], 20); G.add(mesh(g, n, 0, y1 - 1.8), mesh(q, plastic('#f2f0e8', .4), 0, y1 - .85)); }
  if (len === 32) G.add(mesh(lathe([[1.2, -.35], [2.9, -.35], [3.1, 0], [2.9, .35], [1.2, .35]], 24), rubber('#c5281f', { roughness: .6 }), 0, -12.65), mesh(new THREE.CylinderGeometry(2.3, 2.3, 1.9, 6), n, 0, -15.4)); return G;
}

// ばね。軸 Y
export function spring(r = 2.4, len = 12, n = 6, col = '#c9ccd0') { const P = []; for (let i = 0; i <= n * 10; i++) { const a = i / 10 * 6.2832; P.push(new THREE.Vector3(Math.cos(a) * r, (i / (n * 10) - .5) * len, Math.sin(a) * r)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), n * 10, .38, 5), metal(col, .25)); }
// スタビライザーの頭。軸 Y
export function stabHead(p) { if (p.id === 'bh') return roller({ id: 'a9', d: p.d, col: p.col }); const r = p.d / 2, m = p.id === 'cfs' ? carbonMat() : p.id === 'fp' || p.id === 'tia' ? metal(p.col, .16) : plastic(p.col, .32); return mesh(lathe([[1, -3], [r - .8, -3], [r, -2.2], [r, 1.2], [r - .5, 2.4], [r - 1.6, 3.1], [1, 3.3]], 32), m); }
// 丁番で動く板。原点が丁番で、前後(dir)へ伸びる
const clearPlate = (c, o = .5) => plastic(c, .12, { transparent: true, opacity: o, side: THREE.DoubleSide });
export function flapMesh(p, f) {
  const g = new THREE.Group(), D = f.dir, L = f.len, W = p.wt ? metal(p.pnt || '#d2a545', .2) : null, cyl = (r, h, x, y, z) => { g.add(mesh(new THREE.CylinderGeometry(r, r, h, 26), W, x, y, z)); }, k = f.k, hinge = w => { g.add(mesh(rod([0, 0, -w], [0, 0, w], 1.6), metal())); for (const s of [1, -1]) g.add(mesh(slab(9, 7, 3, 1), plastic('#17181c', .5), 0, -1.6, s * (w - 6))); };
  if (k === 'l') { hinge(12); for (const s of [1, -1]) g.add(mesh(slab(L, 5, 1.6, 2), carbonMat(), D * L / 2, 1.2, s * 9)); g.add(mesh(slab(20, 46, 1.4, 4), p.id === 'lanc' ? carbonMat() : clearPlate(p.col, .6), D * (L - 4), 2.8, 0)); if (W) for (const s of [1, -1]) cyl(5, 5, D * (L - 4), 6, s * 13); }
  if (k === 'h') { hinge(13); g.add(mesh(slab(L, 20, 1.6, 4, [[-4, 0, 3]]), carbonMat(), D * L / 2, 1.2, 0), mesh(slab(10, 52, 1.8, 4), p.ks ? plastic(p.col, .4) : carbonMat(), D * L * .82, 2.6, 0)); if (W) for (const s of [1, -1]) cyl(5.4, 7, D * L * .82, 7, s * 17); if (p.ks) for (const s of [1, -1]) { const q = spring(2.2, 10); q.position.set(D * 9, 7, s * 7); g.add(q); } }
  if (k === 'b') hinge(16); return g;
}
// 可動式のローラー受け。原点は板の中心、w はローラー軸までの半幅。e: 前 1 / 後ろ -1
export function euroMesh(p, w, e = 1) {
  const g = new THREE.Group(), c = p.col, st = metal(), sp = (x, y, z, rot) => { const q = spring(2, 11, 6, p.id === 'sls' ? '#3b78c9' : '#d9dcdf'); if (rot) q.rotation.x = Math.PI / 2; q.position.set(x, y, z); g.add(q); };
  if (p.look === 'at') { g.add(mesh(slab(10, w * 2 + 9, 1.6, 4, [[0, w, 1.2], [0, -w, 1.2], [0, 16, 2], [0, -16, 2]], .25), carbonMat(), 0, 1.5), mesh(slab(12, 24, 1.6, 4), carbonMat(), -e * 5, -1.6), mesh(new THREE.CylinderGeometry(4, 4, 3, 24), metal('#3b6fc0', .3), -e * 3, 3.6)); for (const s of [1, -1]) sp(-e * 4, 5.4, s * 9); }
  if (p.look === 'sl') { g.add(mesh(slab(9, w * 2 + 9, 2, 4, [[0, w, 1.2], [0, -w, 1.2], [0, 20, 2.2], [0, 27, 2.2], [0, -20, 2.2], [0, -27, 2.2]], .25), metal(c, .24), 0, 1.6), mesh(slab(12, 46, 3.4, 2), plastic('#1b1c1f', .5), -e * 2, -1)); for (const s of [1, -1]) sp(-e * 2, 3.6, s * 12, 1); }
  if (p.look === 'eu') { g.add(mesh(slab(12, 30, 2, 4, [[0, 0, 2]], .25), carbonMat(), -e * 5, 0)); for (const s of [1, -1]) { const q = [[-e * 5 - 4, s * 7], [-e * 5 + 4, s * 7], [4, s * (w + 4)], [-4, s * (w + 4)]]; if (s > 0 ? true : false) q.reverse(); g.add(mesh(poly(s > 0 ? q.slice().reverse() : q, 2, [[0, s * w, 1.2]]), p.id === 'euc' ? carbonMat() : metal(c, .3), 0, 1.4), mesh(new THREE.CylinderGeometry(3, 3, 4, 20), st, -e * 5, 2.6, s * 11)); sp(-e * 9, 3, s * 21, 1); } }
  return g;
}

// 部品棚の写真に写すもの
export function display(slot, p, rim = '#d7261e') {
  if (slot === 'motor') { const m = motor(p); m.rotation.y = .75; return m; }
  if (slot === 'gear') { const a = gear(p.a[1], p.col[1], 3, p.mat), b = gear(p.a[0], p.col[0], 4.6, p.mat), c = gear(18, p.col[0], 3, p.mat); b.position.set((p.a[0] + p.a[1]) * .25 + .1, 0, .6); b.rotation.z = Math.PI / p.a[0]; c.position.set((p.a[0] + p.a[1]) * .25 + .1, 0, -3.4); return group(a, b, c); }
  if (slot === 'bat') { const a = battery(p), b = battery(p); a.position.z = -7.6; b.position.z = 7.6; b.rotation.y = Math.PI; b.rotation.x = .5; a.rotation.x = -.6; return group(a, b); }
  if (slot === 'tire') { const a = wheel(p, { id: 'norm', col: '#232428' }, rim), b = wheel(p, { id: 'norm', col: '#232428' }, rim); b.position.set(p.d * .85, 0, -p.d * .3); b.rotation.y = 1.1; return group(a, b); }
  if (slot === 'comp') return wheel({ d: 26, w: 12 }, p, '#f4f4f0');
  if (slot === 'stab') { if (!p.g) return null; const g = group(); [...new Set(p.at.map(a => a[1] > 30 ? 1 : a[1] > 20 ? 2 : 0))].slice(0, 2).forEach((h, i) => { for (const s of [0, 1]) { const x = i * 24 + s * 11, z = s * -9, l = [9, 30, 18][h]; g.add(at3(stabHead(p), x, l, z), h ? at3(pole(l), x, l / 2 - 2, z) : at3(screw(9, metal()), x, l + 3, z)); } }); return g; }
  if (slot === 'flap') { if (!p.k) return null; if (p.k === 'b') { const a = mesh(rod([0, 0, -16], [0, 0, 16], 1.6), metal()), b = mesh(slab(12, 34, 2, 3, [[0, 10, 1.4], [0, -10, 1.4]]), carbonMat(), 7, -2, 0), c = mesh(slab(12, 34, 2, 3, [[0, 10, 1.4], [0, -10, 1.4]]), carbonMat(), 6, 5, 0); c.rotation.z = .7; return group(a, b, c, at3(spring(2.2, 9), 18, 3, 0)); } const o = flapMesh(p, { k: p.k, dir: 1, len: 34, z: 0 }); return o; }
  if (slot === 'euro') { if (!p.g) return null; const a = euroMesh(p, 38, 1); a.rotation.y = .9; if (!p.r) return a; const b = euroMesh(p, 38, 1); b.rotation.y = .9; b.position.set(-22, 0, -16); return group(a, b); }
  if (slot === 'fr' || slot === 'rr') { const a = roller(p), b = roller(p); b.position.set(p.d * 1.15, 0, -2); a.rotation.x = .5; b.rotation.x = .5; return group(a, b); }
  if (slot === 'rim') { const T = { d: 26, w: 11 }, C = { id: 'norm', col: '#232428' }, a = wheel(T, C, rim, 1, p), b = wheel(T, C, rim, 1, p); b.position.set(22, 0, -8); b.rotation.y = 1.1; return group(a, b); }
  if (slot === 'stay') { if (!p.g) return null; const a = stayPlate(p, 70), b = stayPlate(p, 70); a.rotation.y = b.rotation.y = Math.PI / 2; b.position.set(4, -3, 14); return group(a, b); }
  if (slot === 'resin') { const m = resinMat(p)(p.col ? p.col[0] : '#2c2e32'), t = mesh(slab(54, 30, 3, 3, [[-20, 0, 2.4]], .6), m), u = mesh(slab(30, 20, 9, 3, [], .8), m, 6, 5.6, 0); return group(t, u, mesh(slab(4, 34, 4, 1), m, 26, 1, 0)); }
  if (slot === 'shaft') { const a = shaftMesh(p, 60), b = shaftMesh(p, 60); a.rotation.y = b.rotation.y = 1.2; b.position.set(3, 0, 8); return group(a, b); }
  if (slot === 'axle') { const g = group(...[0, 1, 2].map(i => { const b = bearing(p); b.position.set(i * 9 - 9, 0, i % 2 * 5); b.rotation.y = .4; return b; })); return g; }
  if (slot === 'fb' || slot === 'rb') return p.mu ? sponge(p) : null;
  if (slot === 'damp') { if (!p.g) return null; const [R] = damperSize(p), W = weight(R + .8, 9.6, p.mat, p.pnt), g = group(pole(32), at3(W, 0, -6.5, 0)); if (p.ks) g.add(at3(spring(2.9, 10), 0, 4.2, 0)); if (/^bl/.test(p.id)) g.add(mesh(new THREE.SphereGeometry(3.4, 24, 16), metal('#c9ccd0', .12), 0, 1.6, 0)); return g; }
  return null;
}

// ---- シャーシ。床板・ギヤ箱・腕(バンパー)・横の張り出し・プロペラシャフト・歯車まで。X が前、Y=0 が床 ----
// d は assemble() の dim。棚の写真では標準の寸法を渡す
export const poly = (pts, th, holes = [], bev = .5) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); for (const [x, z, a, b] of holes) { const p = new THREE.Path(); if (b) { p.moveTo(x - a, z - b); p.lineTo(x - a, z + b); p.lineTo(x + a, z + b); p.lineTo(x + a, z - b); } else p.absarc(x, z, a, 0, 7, true); s.holes.push(p); } const g = new THREE.ExtrudeGeometry(s, { depth: th - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: bv(), curveSegments: sg(10) }); g.translate(0, 0, -(th - bev * 2) / 2); g.rotateX(-Math.PI / 2); return g; };
export const rod = (a, b, r = 1.3) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); return g; };
// 腕: 中央の板から左右のローラー座まで。dir=1 前, -1 後ろ
function bumper(x, half, dir, back, old) {
  const e = half + 3.5, X = q => x + dir * q, P = [[X(-back), 11], [X(-back + 3), 15], [X(-10), 17], [X(-9), half - 12], [X(-5), half - 5], [X(-4), e], [X(3), e], [X(4), half - 6], [X(old ? 1 : -1), half - 14], [X(old ? 2 : -3), 0]];
  const all = [...P, ...P.slice(0, -1).reverse().map(([a, b]) => [a, -b])]; const H = []; for (let z = 0; z < half - 16; z += 8) for (const s of z ? [1, -1] : [1]) H.push([X(-5.2), s * z, 1.3]); if (back > 20) for (const s of [1, -1]) H.push([X(-15), s * 7, 2.4, 4.5]);
  return poly(all, 2.4, H);
}
export function chassisMesh(c, d, gearP, motorP, batP, resin, axle) {
  const G = new THREE.Group(), put = (g, m, x = 0, y = 0, z = 0) => { const q = mesh(g, m, x, y, z); G.add(q); return q; }, [A, B = A, C = B] = resin?.col || c.look, mk = resin?.col ? resinMat(resin) : 0, main = mk ? mk(A) : plastic(A, .5), sub = mk ? (resin.op ? main : plastic(B, .45)) : plastic(B, .45), arm = mk ? main : plastic(C === B ? A : C, .5), st = bolt(), dk = plastic('#15161a', .6);
  const mid = c.pos === 'mid', b = d.bot, hw = d.hw, r = d.r, w = Math.min(21, Math.min(c.trf, c.trr) / 2 - 8.5), old = !c.stay, L = 2 * hw - 16;
  // 床板(軽め穴・ダクト)と側板
  const H = []; if (old) for (const s of [1, -1]) for (const x of [-15, 0, 15]) H.push([x, s * 8, 4.2, 0]); else for (const s of [1, -1]) for (const x of [-16, -5.5, 5.5, 16]) H.push([x, s * 8, 3.4, 4.6]);
  put(poly([[-L / 2, -w], [L / 2, -w], [L / 2, w], [-L / 2, w]], 1.6, H), main, 0, b + .8);
  const bz = mid ? 27.5 : 16.2; for (const s of [1, -1]) { put(slab(L - 14, 1.6, 8, .6), main, 0, b + 4.8, s * bz); if (mid) put(slab(L - 14, 1.6, 8, .6), main, 0, b + 4.8, s * 11.4); for (let i = -2; i <= 2; i++) put(slab(1.4, 2.2, 7, .3), main, i * 10, b + 4.4, s * (bz + 1.2)); }
  // 前後の軸受け箱
  for (const e of [1, -1]) { const drive = !mid && (c.pos === 'front' ? 1 : -1) === e, bw = drive ? 20 : 16, h = Math.min(r + 5 - b, 19); put(slab(17, 2 * w, 3, 2), main, e * hw, b + 1.6);
    for (const s of [1, -1]) { // ベアリングのはまる座。奥の板には軸の穴、手前には丸いくぼみと、それを囲む縁
      const seat = (hole, th, z) => { const q = new THREE.Shape(), y1 = h / 2, cy = r - b - h / 2; q.moveTo(-6, -y1); q.lineTo(6, -y1); q.lineTo(6, y1 - 2); q.lineTo(4, y1); q.lineTo(-4, y1); q.lineTo(-6, y1 - 2); q.closePath(); const o = new THREE.Path(); o.absarc(0, cy, hole, 0, Math.PI * 2, true); q.holes.push(o); const g = new THREE.ExtrudeGeometry(q, { depth: th, bevelEnabled: false, curveSegments: sg(16) }); g.translate(0, 0, -th / 2); return put(g, main, e * hw, b + h / 2, s * z); };
      seat(1.5, 1.9, w - 2.25); seat(3.55, 1.5, w - .55); const ring = lathe([[3.5, -.9], [4.9, -.9], [4.9, .55], [4.6, .9], [3.8, .9], [3.5, .6], [3.5, -.9]], sg(28)); ring.rotateX(Math.PI / 2); if (s < 0) ring.rotateY(Math.PI); put(ring, main, e * hw, r, s * (w + 1));
      if (axle === false) continue; const j = bearing(axle || { id: 'cu', col: '#c79a4b' }); j.position.set(e * hw, r, s * (w + .6)); if (s < 0) j.rotation.y = Math.PI; G.add(j); }
    if (!mid) { put(slab(15, bw, 1.6, 2, [[0, 0, 2]]), drive ? sub : main, e * hw, r + 6.4, drive ? -s0(c) * 6 : 0); for (const s of [1, -1]) put(new THREE.SphereGeometry(1.2, 10, 8), dk, e * (hw + 5), r + 7.2, s * 5); }
    else put(slab(12, 14, 1.6, 2), sub, e * (hw + 1), r + 6.6); }
  // モーター・電池・押さえ
  if (motorP) G.add(fitMotor(c, d, motorP)); if (batP) G.add(...fitBats(c, d, batP));
  if (!mid) { put(slab(9, 36, 1.6, 1.5, [[0, 0, 2]]), sub, d.bx + 2, d.by + 8, 0); for (const s of [1, -1]) put(slab(9, 1.6, 12, .6), sub, d.bx + 2, d.by + 2, s * 17.6); }
  else { put(slab(20, 24, 1.6, 3, [[-5, 0, 2.6], [5, 0, 2.6]]), sub, 0, d.my + 9.4, 0); for (const s of [1, -1]) put(slab(12, 17, 1.4, 2), sub, 0, d.by + 7.8, s * 19); }
  // 歯車とプロペラシャフト
  if (gearP) G.add(...fitGears(c, d, gearP));
  // 金具とスイッチ
  for (const e of [1, -1]) put(slab(1, 24, 7, .3), metal('#d9a63f', .28), d.bx + e * 26, d.by); put(slab(7, 5, 3, .8), plastic('#d7261e', .4), -hw - 12, b + 4, 0);
  // 前後の腕
  put(bumper(d.fx, d.frz, 1, d.fx - hw - 2, old), arm, 0, 8.6); put(slab(9, 30, 5, 2), main, hw + 9, Math.max(b + 2.5, 7), 0);
  if (c.stay) { put(bumper(d.rx, d.rrz, -1, -d.rx - hw - 2, false), C === B && B !== A ? sub : arm, 0, 8.6); put(slab(9, 26, 5, 2), main, -hw - 9, Math.max(b + 2.5, 7), 0); }
  else { put(slab(11, 26, 5, 2), main, -hw - 8, Math.max(b + 3, 8), 0); const HH = []; for (let z = 10; z < d.rrz - 6; z += 7) HH.push([0, z, 1.5], [0, -z, 1.5]); put(slab(9, 2 * d.rrz + 8, 2, 4, HH), carbonMat(), d.rx + 1, 9.6, 0); for (const s of [1, -1]) { const q = screw(8, st); q.position.set(d.rx + 2, 10.5, s * 4.5); G.add(q); } }
  // 横の張り出し
  const sy = b + 6; for (const s of [1, -1]) {
    if (c.side === 'rod') { put(rod([-22, sy, s * bz], [-8, sy, s * 43]), arm); put(rod([12, sy, s * bz], [-8, sy, s * 43]), arm); put(new THREE.CylinderGeometry(3, 3, 4, 16), arm, -8, sy, s * 43); }
    if (c.side === 'tri') put(poly([[-20, s * bz], [14, s * bz], [-2, s * 42], [-9, s * 45], [-14, s * 41]].slice()[s > 0 ? 'slice' : 'reverse'](), 2.4, [[-8, s * 27, 4], [-8, s * 36.5, 2]]), C !== B && !mk ? plastic(C, .5) : arm, 0, sy);
    if (c.side === 'plate') { const y0 = bz, p = [[-24, y0], [24, y0], [20, y0 + 8], [12, y0 + 9], [8, y0 + 5], [-8, y0 + 5], [-12, y0 + 9], [-20, y0 + 8]].map(([x, z]) => [x, s * z]); if (s < 0) p.reverse(); put(poly(p, 2.4, [[-16, s * (y0 + 5), 1.5], [16, s * (y0 + 5), 1.5], [-9, s * (y0 + 2.6), 1.1], [0, s * (y0 + 2.6), 1.1], [9, s * (y0 + 2.6), 1.1]]), arm, 0, sy); }
    if (c.side === 'box') put(slab(34, 7, 8, 2), main, 0, sy - 1, s * (bz + 3));
  }
  return G;
}
const at3 = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const s0 = c => c.pos === 'front' ? -1 : 1;
// 車に組んだときの位置に置いた部品。分解の画面では、これだけを取り出して動かす
export const fitMotor = (c, d, p) => { const mid = c.pos === 'mid', ml = mid ? 1 : .86, m = motor(p, mid && p.two); m.scale.set(ml, ml, .95); m.position.set(d.mx, d.my, mid ? 0 : -s0(c) * -2); m.rotation.y = mid ? Math.PI / 2 : 0; return m; };
export const fitBats = (c, d, p) => [1, -1].map(s => { const q = battery(p, 49); q.position.set(d.bx, d.by, s * (c.pos === 'mid' ? 19 : 8)); q.rotation.y = s > 0 ? 0 : Math.PI; return q; });
export function fitGears(c, d, gearP) {
  const w = Math.min(21, Math.min(c.trf, c.trr) / 2 - 8.5), hw = d.hw, r = d.r, mid = c.pos === 'mid', L = [], gz = s0(c) * (w - 4), gg = (n, col, th, x, y, z, k = 1, ax = 0) => { const q = gear(n, col, th, n === 8 ? 'brass' : gearP.mat); q.scale.setScalar(k); q.position.set(x, y, z); if (ax) q.rotation.y = Math.PI / 2; L.push(q); };
  if (mid) for (const e of [1, -1]) { gg(18, gearP.col[0], 3, e * (hw - 11), r + .5, 6, 1); gg(24, gearP.col[1], 3, e * hw, r, 6, 1); gg(8, '#d9b24a', 5, e * 19, d.my, 0, 1, 1); }
  else { const e = c.pos === 'front' ? 1 : -1; gg(24, gearP.col[1], 3, e * hw, r, gz, 1); gg(18, gearP.col[0], 5, e * (hw - 11), r + 1.5, gz, 1); gg(8, '#d9b24a', 5, d.mx, d.my, gz + 0, 1);
    for (const q of [1, -1]) { { const k = crown(20, c.id === 'T1' || c.kit > 112 ? '#ee7d2d' : '#ef97b8', -s0(c)); k.position.set(q * hw, r - .2, -s0(c) * (w - 6.4)); L.push(k); } { const k = gear(10, '#c9ced4', 4, 'alu'); k.scale.setScalar(.8); k.position.set(q * (hw - 5.4), r - .2, -s0(c) * (w - 3)); k.rotation.y = Math.PI / 2; L.push(k); } }
    L.push(mesh(rod([-hw + 8, r - .2, -s0(c) * (w - 3)], [hw - 8, r - .2, -s0(c) * (w - 3)], .95), metal())); }
  return L;
}
export const axleAt = (c, d) => { const w = Math.min(21, Math.min(c.trf, c.trr) / 2 - 8.5); return [1, -1].flatMap(e => [1, -1].map(s => [e * d.hw, d.r, s * (w + .6)])); };

// 柄のない不透明な材質は、色・粗さ・金属感を頂点に書きこんで、1つの材質にまとめて描く
const uber = memo(() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 aRM; varying vec2 vRM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;'); s.fragmentShader = 'varying vec2 vRM;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor * vColor;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;'); }; m.customProgramCacheKey = () => 'uber'; return m; });
const plainMat = m => m.isMeshStandardMaterial && !m.map && !m.alphaTest && !m.transparent && !m.vertexColors && !m.wireframe && !m.roughnessMap && (!m.bumpMap || m.bumpMap === brushed()) && !(m.emissive.r + m.emissive.g + m.emissive.b) && m.userData.solo !== 1 && !m.color.userData;
// 動かない部品を材質ごとに1つの形へまとめる(描画回数を減らす)。skip の中は別にまとめる
const enc = v => Math.sqrt(v); // 8ビットに入れるので、暗い色が荒れないよう平方根にする。描くときに二乗して戻す
export function bake(root, skip = [], ao = null, lid = null) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), M = new THREE.Matrix4(), V = new THREE.Vector3(), N3 = new THREE.Matrix3(), dead = [];
  const walk = o => { if (o !== root && skip.includes(o)) return; if (o.isMesh) { const m = o.material, key = plainMat(m) ? 'uber' : [m.type, m.color.toArray().join(), m.roughness, m.metalness, m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.clearcoat, m.side, m.emissive?.getHex(), m.emissiveIntensity, m.opacity, m.roughness, m.wireframe, m.alphaTest].join(); if (!bins.has(key)) bins.set(key, { m, l: [] }); bins.get(key).l.push(o); dead.push(o); } o.children.forEach(walk); }; walk(root);
  for (const [key, { m: m0, l }] of bins) {
    const ub = key === 'uber', m = ub ? uber() : m0;
    let nv = 0, ni = 0; for (const o of l) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = (ao || ub) && new Uint8Array(nv * 3), RM = ub && new Uint8Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
    for (const o of l) {
      const mt = o.material, cr = mt.color, g = o.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = p.count; M.multiplyMatrices(inv, o.matrixWorld); N3.getNormalMatrix(M); const flip = M.determinant() < 0;
      for (let i = 0; i < c; i++) { V.fromBufferAttribute(p, i).applyMatrix4(M); if (lid) { const top = lid(V.x, V.z); if (V.y > top) V.y = top; } V.toArray(P, (v + i) * 3); V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize().toArray(N, (v + i) * 3); if (u) { U[(v + i) * 2] = u.getX(i); U[(v + i) * 2 + 1] = u.getY(i); } if (C) { const o = (v + i) * 3, a = (ao ? ao(P[o], P[o + 1], P[o + 2], N[o], N[o + 1], N[o + 2]) : 1) * 255; if (ub) { const q = Math.sqrt(a / 255) * 255; C[o] = enc(cr.r) * q; C[o + 1] = enc(cr.g) * q; C[o + 2] = enc(cr.b) * q; RM[(v + i) * 2] = Math.min(1, mt.roughness * (mt.clearcoat > .5 ? .7 : 1)) * 255; RM[(v + i) * 2 + 1] = mt.metalness * 255; } else C.fill(a, o, o + 3); } }
      const q = g.index ? g.index.count : c; for (let i = 0; i < q; i++) { const j = flip && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; I[k + i] = v + (g.index ? g.index.getX(j) : j); } v += c; k += q; g.dispose();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); if (RM) g.setAttribute('aRM', new THREE.BufferAttribute(RM, 2, true)); if (C) { g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); if (!ub) m.vertexColors = true; } root.add(mesh(g, m));
  }
  dead.forEach(o => o.removeFromParent()); return root;
}

// 遠くに小さく見える物を間引く。q mm の升目に入る、向きと色の近い頂点を1つにし、つぶれた三角形を捨てる
export function thin(root, q = 1.4) {
  root.traverse(o => { if (!o.isMesh || !o.geometry.index || o.geometry.index.count < 900 || o.material.map || o.isInstancedMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index, at = new Map(), to = new Uint32Array(P.count), h = v => v > .5 ? 2 : v < -.5 ? 0 : 1;
    for (let i = 0; i < P.count; i++) { const k = Math.round(P.getX(i) / q) + ',' + Math.round(P.getY(i) / q) + ',' + Math.round(P.getZ(i) / q) + ',' + (h(N.getX(i)) * 9 + h(N.getY(i)) * 3 + h(N.getZ(i))) + (C ? ',' + C.array[i * 3] + ',' + C.array[i * 3 + 1] + ',' + C.array[i * 3 + 2] : ''); let j = at.get(k); if (j === undefined) at.set(k, j = i); to[i] = j; }
    const L = [], seen = new Set(), pk = i => Math.round(P.getX(i) / q) * 1e8 + Math.round(P.getY(i) / q) * 1e4 + Math.round(P.getZ(i) / q); for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], b = to[I.getX(i + 1)], c = to[I.getX(i + 2)], x = pk(a), y = pk(b), z = pk(c); if (x === y || y === z || x === z) continue; const k = a + '_' + b + '_' + c; if (seen.has(k)) continue; seen.add(k); L.push(a, b, c); } g.setIndex(L); });
  return root;
}

// 影をつくる物の置き方を1つの数にする。前と同じなら、影は描き直さなくてよい
export function stance(scene) { let h = 0; scene.updateMatrixWorld(); scene.traverseVisible(o => { if (!o.isMesh && !o.isLight || o.isMesh && !o.castShadow) return; const e = o.matrixWorld.elements; h = h * 1.0000001 + o.id * 1e-3 + e[0] * 3.1 + e[1] * 5.3 + e[2] * 7.7 + e[5] * 9.1 + e[6] * 11.9 + e[8] * 13.3 + e[12] * 1701 + e[13] * 2311 + e[14] * 3137 + (o.geometry?.id || 0) * 1e-3; }); return h; }
