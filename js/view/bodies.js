// ボディ。形は tools/shape/ で作って js/shape/ に置いてある1枚の殻(実物と同じ一体成形)。ここでは読み込んで塗装する。寸法 mm、前が +x
import * as THREE from '../../vendor/three.module.min.js';
import { BODIES, PAINTS, PATTERNS } from '../data/parts.js';
import { META } from '../shape/index.js';

const skins = new Map(), wait = new Map(), EMPTY = new THREE.BufferGeometry(); EMPTY.userData.keep = 1; EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); EMPTY.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2)); EMPTY.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3)); EMPTY.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(3), 1)); EMPTY.setAttribute('aO', new THREE.BufferAttribute(new Uint8Array(3), 1, true));
function unpack(t) {
  const q = atob(t), b = new Uint8Array(q.length); for (let i = 0; i < b.length; i++) b[i] = q.charCodeAt(i); const [n, m] = new Uint32Array(b.buffer, 0, 2); let o = 8;
  const S = new Int16Array(b.buffer, o, n * 3), P = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n * 3; i++) P[i] = S[i] / 200; for (let i = 0; i < n; i++) { uv[i * 2] = (P[i * 3] + 100) / 200; uv[i * 2 + 1] = .5 - P[i * 3 + 2] / 90; } o += n * 6;
  const G = new THREE.BufferGeometry(), at = (k, a, c, z) => G.setAttribute(k, new THREE.BufferAttribute(a, c, z)); at('position', P, 3); at('uv', uv, 2); at('normal', new Int8Array(b.buffer, o, n * 3).slice(), 3, true); o += n * 3; at('aT', b.slice(o, o + n), 1); o += n; at('aO', b.slice(o, o + n), 1, true); o += n; const H = b.slice(o, o + 533); o += 533; if (o % 2) o++; G.setIndex(new THREE.BufferAttribute(new Uint16Array(b.buffer, o, m).slice(), 1)); G.computeBoundingSphere(); G.userData = { keep: 1, H }; return G;
}
// 1台ぶんの形を読む。読めたら skins に入り、以後はすぐ使える
export const loadBody = id => { let p = wait.get(id); if (!p) { p = import(`../shape/${id}.js`).then(m => { const g = unpack(m.data); skins.set(id, g); return g; }); p.catch(() => wait.delete(id)); wait.set(id, p); } return p; };
export const hasBody = id => skins.has(id);
export const loadAll = () => BODIES.reduce((p, b) => p.then(() => loadBody(b.id)).catch(() => {}), Promise.resolve());
export const bodySkin = id => skins.get(id);
// 腹の下: その場所の真上にボディの天井があるか。シャーシの陰に使う。lift = ボディを持ち上げた高さ
export const roof = (id, lift, k = 1) => { const H = skins.get(id)?.userData.H; if (!H) return null; const at = (x, z) => { const i = Math.round((x / k + 80) / 4), j = Math.round(Math.abs(z) / 4); if (i < 0 || i > 40 || j > 12) return 1e3; const h = H[j * 41 + i]; return h === 255 ? 1e3 : h / 3 + lift; };
  return (x, y, z, nx, ny, nz) => { let o = 0; for (const [dx, dz, w] of [[0, 0, .3], [9, 0, .15], [-9, 0, .15], [0, 9, .2], [0, -9, .2]]) { const h = at(x + dx + nx * 6, z + dz + nz * 6); if (h > 900 || h < y - 1) o += w; else o += w * Math.min(.5, Math.max(0, h - y) / 40); } return .2 + .8 * o * (ny < -.5 ? .7 : 1); }; };

// ---- 塗装。真上から柄を、横からシールを投影する ----
const LINE = '"Reggae One","Hiragino Kaku Gothic StdN","Yu Gothic",sans-serif', texCache = new Map();
const T = (key, w, h, draw) => { if (texCache.has(key)) return texCache.get(key); const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = 1; texCache.set(key, t); return t; };
export function paintTop(m, name, plain) {
  return T(['t', m.c1, m.c2, m.pat, m.num, m.body, plain ? 1 : 0].join(), 2048, 928, g => {
    g.scale(4, 4); const A = PAINTS[m.c1][0], B2 = PAINTS[m.c2][0], W2 = 512, H = 232, M2 = H / 2, p = plain ? '無地' : PATTERNS[m.pat]; g.fillStyle = A; g.fillRect(0, 0, W2, H); g.fillStyle = B2;
    const thin = (d, w) => { for (const s of [1, -1]) g.fillRect(0, M2 + s * d - w / 2, W2, w); };
    if (p === '一本線') { g.fillRect(0, M2 - 14, W2, 28); thin(18, 2); }
    if (p === '二本線') { for (const s of [1, -1]) g.fillRect(0, M2 + s * 15 - 7, W2, 14); thin(26, 1.6); }
    if (p === '稲妻') for (const s of [1, -1]) { g.beginPath(); [[40, 12], [246, 46], [220, 62], [410, 84], [500, 78], [330, 52], [354, 37], [150, 6]].forEach(([x, y]) => g.lineTo(x, M2 + s * y)); g.fill(); g.strokeStyle = B2; g.lineWidth = 1.4; g.beginPath(); [[40, 20], [236, 53], [212, 68], [410, 91], [500, 84]].forEach(([x, y]) => g.lineTo(x, M2 + s * y)); g.stroke(); }
    if (p === '炎') for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = q => M2 + s * q, o = 8 + i * 29, tip = 190 - (i % 2) * 74; g.beginPath(); g.moveTo(512, y(o - 9)); g.bezierCurveTo(420, y(o - 15), 380, y(o + 8), 330, y(o - 4)); g.bezierCurveTo(290, y(o - 10), 260, y(o + 6), tip, y(o + 7)); g.bezierCurveTo(260, y(o + 15), 290, y(o + 3), 336, y(o + 9)); g.bezierCurveTo(390, y(o + 18), 420, y(o + 6), 512, y(o + 16)); g.fill(); }
    if (p === '市松') for (let x = 0; x < 11; x++) for (let y = 0; y < 5; y++) for (const s of [1, -1]) if ((x + y + (s > 0 ? 0 : 1)) % 2) g.fillRect(x * 23.3, M2 + (s > 0 ? y : -y - 1) * 23.3, 23.3, 23.3);
    if (p === '斜め割り') { g.beginPath(); [[0, 0], [280, 0], [190, H], [0, H]].forEach(q => g.lineTo(...q)); g.fill(); for (const o of [16, 36]) { g.beginPath(); [[280 + o, 0], [290 + o + (o < 20 ? 6 : 0), 0], [200 + o + (o < 20 ? 6 : 0), H], [190 + o, H]].forEach(q => g.lineTo(...q)); g.fill(); } }
    if (p === '迷彩') { let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (const [c, n] of [[B2, 46], [PAINTS[m.c3][0], 26]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = R() * W2, y = R() * H; g.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, q = 10 + R() * 20; g.lineTo(x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q); } g.fill(); } } g.fillStyle = B2; }
    if (p === '水玉') for (let x = 0; x < 18; x++) for (let y = -4; y < 5; y++) { g.beginPath(); g.arc(x * 30 + (y & 1 ? 15 : 0), M2 + y * 26, 8, 0, 7); g.fill(); }
    if (p === '日の出') for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .3, w = .075; g.beginPath(); g.moveTo(500, M2); g.lineTo(500 + Math.cos(a - w) * 700, M2 + Math.sin(a - w) * 700); g.lineTo(500 + Math.cos(a + w) * 700, M2 + Math.sin(a + w) * 700); g.fill(); }
    if (p === 'うろこ') { g.strokeStyle = B2; g.lineWidth = 3.4; for (let x = -1; x < 20; x++) for (let y = -5; y < 6; y++) { g.beginPath(); g.arc(x * 28 + (y & 1 ? 14 : 0), M2 + y * 24, 14, Math.PI * .5, Math.PI * 1.5); g.stroke(); } }
    if (p === '三本爪') for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const o = 14 + i * 27; g.beginPath(); g.moveTo(470 - i * 40, M2 + s * (o - 3)); g.quadraticCurveTo(290 - i * 26, M2 + s * (o + 2), 130 - i * 10, M2 + s * (o + 30)); g.quadraticCurveTo(290 - i * 26, M2 + s * (o + 24), 470 - i * 40, M2 + s * (o - 3)); g.fill(); }
    if (p === '網目') { g.strokeStyle = B2; g.lineWidth = 2.6; for (const s of [1, -1]) for (let i = -12; i < 34; i++) { g.beginPath(); g.moveTo(i * 20, 0); g.lineTo(i * 20 + s * H * .6, H); g.stroke(); } }
    if (p === '前後塗り分け') { g.beginPath(); [[0, 0], [210, 0], [250, M2], [210, H], [0, H]].forEach(q => g.lineTo(...q)); g.fill(); g.beginPath(); [[222, 0], [230, 0], [270, M2], [230, H], [222, H], [262, M2]].forEach(q => g.lineTo(...q)); g.fill(); }
    if (p === '走り線') for (const s of [1, -1]) for (const [o, a, b, w] of [[8, 60, 500, 5], [20, 10, 420, 9], [36, 90, 460, 4], [50, 0, 350, 11], [68, 60, 400, 5], [84, 20, 300, 8]]) { g.beginPath(); g.moveTo(a, M2 + s * (o - w / 2)); g.lineTo(b - 14, M2 + s * (o - w / 2)); g.lineTo(b, M2 + s * o); g.lineTo(b - 14, M2 + s * (o + w / 2)); g.lineTo(a, M2 + s * (o + w / 2)); g.fill(); }
    if (plain) return;
    const { num: [nx, nr], name: tx } = META[BODIES[m.body].id]; if (nr) { g.save(); g.translate((nx + 100) * 2.56, M2); g.rotate(-Math.PI / 2); g.scale(nr / 7.8, nr / 7.8); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = '700 26px "BIZ UDPGothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.num, 0, 1.5); g.restore(); }
    if (tx < -90) return; g.save(); g.translate(tx * 2.56 + 256, M2); g.rotate(Math.PI / 2); g.font = `22px ${LINE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.strokeText(name, 0, 0); g.fillStyle = '#fff'; g.fillText(name, 0, 0); g.restore();
  });
}
// 横のシール。x -100〜100mm, y 8〜68mm
const sideTex = (m, name) => T(['s', m.num, m.body, m.c3].join(), 1600, 480, g => {
  g.clearRect(0, 0, 1600, 480); const X = x => (x + 100) * 8, Y = y => (68 - y) * 8; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tag = (t, x, y, w, h, bg, fg, sk = -.18) => { g.save(); g.translate(X(x), Y(y)); g.transform(1, 0, sk, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(-w * 4 - 4, -h * 4 - 4, w * 8 + 8, h * 8 + 8); g.fillStyle = bg; g.fillRect(-w * 4, -h * 4, w * 8, h * 8); g.fillStyle = fg; g.font = `${h * 6}px ${LINE}`; g.fillText(t, 0, h * .3, w * 7.4); g.restore(); };
  tag('ツルヤ模型', -2, 14.6, 17, 3.8, '#d7261e', '#fff'); 
});
export function flushPaint() { for (const t of texCache.values()) t.dispose(); texCache.clear(); }

// 仕上げ: FINISH の順
export function paintShell(m, name, plain = false) {
  const fin = plain ? 0 : m.fin | 0, mt = new THREE.MeshPhysicalMaterial({ map: paintTop(m, name, plain), color: '#fff', roughness: [.3, .34, .07, .12, .82, .34, .42, .48, .5, .3, .34, .74][fin], metalness: [0, .55, 1, 0, 0, .15, .1, 0, 0, .5, 1, 0][fin], clearcoat: fin === 2 ? .3 : [4, 8, 10, 11].includes(fin) ? 0 : plain ? .55 : 1, clearcoatRoughness: plain ? .16 : .035, envMapIntensity: fin === 2 ? 2 : 1.15, ...(fin === 8 ? { emissive: new THREE.Color(PAINTS[m.c1][0]), emissiveIntensity: .22 } : {}), side: fin === 3 ? THREE.DoubleSide : THREE.FrontSide, ...(fin === 3 ? { transparent: true, opacity: .5 } : {}) });
  const col = q => new THREE.Color(plain ? PAINTS[m.c1][0] : q), U = { uPal: { value: ['#fff', '#05070b', PAINTS[m.c3][0], '#17181b', '#f6f2dc', PAINTS[m.c2][0], '#d9dce0', '#f4f3ee', '#1c1d20', '#c99a63', '#c8201c'].map(col) }, uSide: { value: sideTex(m, name) }, uFin: { value: fin }, uPl: { value: plain ? 1 : 0 } };
  mt.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); const v = 'attribute float aT; attribute float aO; varying float vT; varying float vO; varying vec3 vOP, vON;\n', f = 'varying float vT; varying float vO; varying vec3 vOP, vON; uniform vec3 uPal[11]; uniform sampler2D uSide; uniform float uFin, uPl; float gW, gD, gM; float hs(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n';
    s.vertexShader = v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vO = aO; vOP = position; vON = normal;');
    s.fragmentShader = f + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      int T = int(vT + .5); float on = 1. - uPl; gW = T == 1 ? on : 0.; gD = T == 3 || T == 8 ? on : 0.; gM = T == 6 ? on : 0.; vec3 bN = normalize(vON);
      if (T != 0) diffuseColor.rgb = uPal[T];
      if (uPl < .5 && T == 0) { vec4 sd = texture2D(uSide, vec2(bN.z > 0. ? (vOP.x + 100.) / 200. : (100. - vOP.x) / 200., (vOP.y - 8.) / 60.)); diffuseColor.rgb = mix(diffuseColor.rgb, sd.rgb / max(sd.a, .01), sd.a * smoothstep(.72, .8, abs(bN.z))); }
      if (uFin > 2.5 && uFin < 3.5) diffuseColor.a = T == 0 ? diffuseColor.a : T == 1 ? .75 : .95;
      if (T == 0 || T == 5 || T == 2) {
        if (uFin > 4.5 && uFin < 5.5) { float fr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .93, .97), vec3(.82, .93, 1.), .5 + .5 * sin(vOP.x * .05 + vOP.y * .1)), .18 + fr * .55); }
        if (uFin > 5.5 && uFin < 6.5) { vec2 cp = (abs(bN.y) > .5 ? vOP.xz : vOP.xy) / 2.2; vec2 ci = floor(cp); float tw = mod(ci.x + ci.y, 4.) < 2. ? sin(fract(cp.x) * 3.14) : sin(fract(cp.y) * 3.14); float fd = clamp(1.3 - fwidth(cp.x + cp.y) * 1.4, 0., 1.); diffuseColor.rgb = mix(vec3(.018), diffuseColor.rgb, .16) * mix(1.5, .8 + tw * 1.8, fd) + diffuseColor.rgb * .05; }
        if (uFin > 6.5 && uFin < 7.5) { float gr = sin(vOP.z * 1.5 + sin(vOP.x * .06) * 2.4 + sin(vOP.x * .021 + vOP.z * .2) * 4. + vOP.y * .9); float fi = sin(vOP.z * 9. + sin(vOP.x * .2) * 1.2 + vOP.y * 6.); diffuseColor.rgb = mix(vec3(.42, .23, .1), diffuseColor.rgb, .38) * (.8 + .22 * gr + .07 * fi); }
        if (uFin > 8.5 && uFin < 9.5) { float fv = abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.brg * 1.1 + .03, smoothstep(.85, .35, fv)); }
        if (uFin > 9.5 && uFin < 10.5) diffuseColor.rgb = mix(vec3(.62, .64, .67), diffuseColor.rgb, .35) * (.86 + .2 * hs(vec3(floor(vOP.y * 5. + vOP.z * 7.), 1., 1.)));
        if (uFin > 10.5) { vec3 lc = floor(vOP * 1.3); diffuseColor.rgb = mix(vec3(.2, .1, .05), diffuseColor.rgb, .55) * (.82 + .3 * hs(lc)); }
      }
      diffuseColor.rgb *= mix(.2, 1., vO);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .7, gD); roughnessFactor = mix(roughnessFactor, .05, gW); roughnessFactor = mix(roughnessFactor, .2, gM);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= (1. - gD) * (1. - gW); metalnessFactor = max(metalnessFactor, gM);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uFin > .5 && uFin < 1.5) { vec3 cl = floor(vOP * 3.2); float fd = clamp(1.2 - fwidth(vOP.x + vOP.y) * 3., 0., 1.); normal = normalize(normal + (vec3(hs(cl), hs(cl + 7.), hs(cl + 13.)) - .5) * .5 * fd * (1. - gW)); }')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= vO * (1. - gD * .85);\n#endif\nmaterial.specularF90 *= vO;');
  };
  mt.customProgramCacheKey = () => 'shell'; return mt;
}
// 1枚もののボディ。まだ読めていなければ、読めしだい差し替わる
export function shell(m, id, name, r = 13, hw = 40, plain = false) { const g = skins.get(id), q = new THREE.Mesh(g || EMPTY, paintShell(m, name, plain)); q.castShadow = q.receiveShadow = true; q.scale.x = hw / 40; if (!g) loadBody(id).then(g => { q.geometry = g; }).catch(() => {}); return q; }
