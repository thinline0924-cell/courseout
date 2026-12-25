// パーツとコースの線画(SVG)。パーツどうしの大きさの比は実寸どおり
import { buildTrack, DIRS } from '../sim/track.js';
import { pieceColors } from '../view/world.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (w, h, b) => `<svg class="part" viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">${b}</svg>`;
const teeth = (x, n, col) => { const r = n * .36, p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r : r + 1.5; p.push((x + Math.cos(a) * q).toFixed(1) + ',' + (Math.sin(a) * q).toFixed(1)); } return `<polygon points="${p.join(' ')}" fill="${col}"/><circle cx="${x}" r="1.6" fill="#fff"/>`; };
export function partSvg(slot, p) {
  if (p.id === 'none') return svg(56, 40, `<path d="M-12-10l24 20M12-10l-24 20" stroke-width="2"/>`);
  if (slot === 'motor') return svg(56, 40, `<rect x="-26" y="-3" width="50" height="6" fill="#8d9196"/><rect x="-16" y="-12" width="30" height="24" fill="${p.col}"/><rect x="14" y="-8" width="5" height="16" fill="#fff"/><path d="M-10-12v24M-6-12v24" stroke-width="1"/>`);
  if (slot === 'gear') return svg(56, 40, teeth(-12, p.a[1] * .82, p.col[1]) + teeth(-12 + (p.a[0] + p.a[1] * .82) * .36 + 1, p.a[0], p.col[0]));
  if (slot === 'bat') return svg(56, 40, [-9, 9].map(y => `<rect x="-24" y="${y - 7}" width="46" height="14" fill="${p.col[0]}"/><rect x="8" y="${y - 7}" width="14" height="14" fill="${p.col[1]}"/><rect x="22" y="${y - 2.5}" width="3" height="5" fill="#ccc"/>`).join(''));
  if (slot === 'tire') return svg(56, 40, `<circle cx="-7" r="${p.d / 2}" fill="#26262a"/><circle cx="-7" r="${Math.max(7.5, p.d / 2 - 4)}" fill="#fff"/><circle cx="-7" r="3" fill="#26262a"/><rect x="13" y="${-p.d / 2}" width="${p.w}" height="${p.d}" fill="#26262a"/>`);
  if (slot === 'comp') return svg(56, 40, `<circle r="15" fill="${p.col}"/><circle r="10" fill="#fff"/><circle r="3" fill="#26262a"/>`);
  if (slot === 'fr' || slot === 'rr') return svg(56, 40, `<circle r="${p.d * .85}" fill="${p.col}"/>${p.id[0] === 'r' || p.id === 'a19' ? `<circle r="${p.d * .62}" fill="#d9dbdd"/>` : ''}<circle r="${p.d * .4}" fill="#eee"/><circle r="1.6" fill="#111"/>`);
  if (slot === 'fb' || slot === 'rb') return svg(56, 40, p.mu ? `<path d="M-22 5l8-10h36l-8 10z" fill="${p.col}"/><path d="M-22 5h36v5h-36zM14 5l8-10v5l-8 10z" fill="${p.col}"/>` : `<path d="M-12-10l24 20M12-10l-24 20" stroke-width="2"/>`);
  if (/^damp/.test(slot)) return svg(56, 40, p.g ? `<rect x="-1.5" y="-18" width="3" height="36" fill="#8d9196"/><rect x="${-5 - p.g * .4}" y="-4" width="${10 + p.g * .8}" height="${10 + p.g * .3}" fill="#c9ccd0"/>` : `<path d="M-12-10l24 20M12-10l-24 20" stroke-width="2"/>`);
  if (slot === 'stay') return svg(56, 40, `<path d="M-12-10l24 20M12-10l-24 20" stroke-width="2"/>`);
  if (slot === 'chassis') { const w = p.wb * .22, z = { rear: -w - 3, mid: 0, front: w + 3 }[p.pos]; return svg(56, 40, `<rect x="-25" y="-8" width="50" height="16" fill="#e4e5e3"/><rect x="-26" y="-17" width="3" height="34" fill="#26262a"/><rect x="23" y="-17" width="3" height="34" fill="#26262a"/>` + [1, -1].map(a => [1, -1].map(b => `<rect x="${a * w - 5}" y="${b * p.tr * .21 - 2.5}" width="10" height="5" fill="#26262a"/>`).join('')).join('') + `<rect x="${z - 4}" y="-5" width="8" height="10" fill="#d7261e"/>`); }
  return '';
}
const COL = { G: '#4a9b45', J: '#f6c915', K: '#f6c915', H: '#f6c915' };
export function planSvg(code, o = {}) {
  const t = buildTrack(code, o.lanes || 3), k = 100, ed = Math.round(t.half * 200) + 8, // 幅は、外の縁・路面・レーンの仕切り
    band = c => `<path d="${c.d}" stroke="${fill(c)}" stroke-width="${ed - 8}"/>`, rail = c => Array.from({ length: t.lanes >> 1 }, (_, i) => { const w = ed - 30 - i * 24; return `<path d="${c.d}" stroke="#17181c" stroke-width="${w}"/><path d="${c.d}" stroke="${fill(c)}" stroke-width="${w - 4}"/>`; }).join(''), seg = [], pc = pieceColors(t.seq), fill = g => o.hot === g.i ? '#e66f9c' : COL[g.k] || (pc[g.i] === '#eef0ef' ? '#fff' : pc[g.i]);
  t.pieces.forEach((p, i) => { const pts = []; let y = 0; for (let j = 0; j <= p.n; j += 4) { const c = t.cen[Math.min(p.i0 + j, t.n - 1)]; pts.push([c.x * k, c.z * k]); y = Math.max(y, 'oO'.includes(p.k) ? .05 : c.y); } const nx = t.cen[p.i0 + p.n] || (t.closed ? t.cen[0] : null); if (nx) pts.push([nx.x * k, nx.z * k]); seg.push({ d: 'M' + pts.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L'), y, k: p.k, i }); });
  // レーンチェンジ: 車線を、低い方から順に重ねる
  const weave = g => { const p = t.pieces[g.i]; return t.laneLen.map((_, q) => { let d = '', y = 0; for (let j = 0; j <= p.n; j += 4) { const a = (q * t.n + Math.min(p.i0 + j, t.n - 1)) * 3; d += (d ? 'L' : 'M') + (t.P[a] * k).toFixed(1) + ' ' + (t.P[a + 2] * k).toFixed(1); y += t.P[a + 1]; } return { d, y }; }).sort((a, b) => a.y - b.y).map(l => `<path d="${l.d}" stroke="#17181c" stroke-width="14"/><path d="${l.d}" stroke="${fill(g)}" stroke-width="10"/>`).join(''); };
  seg.sort((a, b) => a.y - b.y); const b = t.box, pad = ed / 2 + 11; let x0 = b.x0 * k - pad, z0 = b.z0 * k - pad, w = (b.x1 - b.x0) * k + pad * 2, h = (b.z1 - b.z0) * k + pad * 2;
  if (o.min) { const W = Math.max(w, 420), H = Math.max(h, 280); x0 -= (W - w) / 2; z0 -= (H - h) / 2; w = W; h = H; }
  // 高さ順に、縁→路面→仕切りの順で重ねる
  let s = ''; const lv = [...new Set(seg.map(g => g.y > .12 ? 1 : 0))]; for (const l of lv) { const gs = seg.filter(g => (g.y > .12 ? 1 : 0) === l); s += gs.map(g => `<path d="${g.d}" stroke="#17181c" stroke-width="${ed}"/>`).join('') + gs.map(band).join('') + gs.map(g => g.k === 'C' ? weave(g) : rail(g)).join(''); }
  s += `<path d="M44 ${15 - ed / 2}V${ed / 2 - 15}" stroke="#d7261e" stroke-width="9"/><path d="M58 0l-16-0" stroke="none"/>`;
  if (o.end && !t.closed) { const e = t.end, d = DIRS[e.d]; s += `<g transform="translate(${e.x * t.cell * k} ${e.z * t.cell * k}) rotate(${Math.atan2(d[1], d[0]) * 180 / Math.PI})"><path d="M6-24L40 0L6 24z" fill="#1749a0" stroke="none"/></g>`; }
  return { html: `<svg class="plan" viewBox="${x0.toFixed(0)} ${z0.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" fill="none" stroke-linejoin="round" role="img" aria-label="コース図">${s}${o.extra || ''}</svg>`, t, k };
}
