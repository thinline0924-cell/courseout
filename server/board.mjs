// ゲーム本体と、みんなの記録を1つで配るサーバー。Node だけで動く。使い方: node server/board.mjs [ポート] [記録の置き場.json]
// 送られた記録は信じず、同じ計算をして合う物だけを残す
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { verify, REC } from '../js/sim/record.js'; import { cleanRun, cleanCars } from '../js/net/board.js';
const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url))), PORT = +process.argv[2] || 8123, FILE = path.resolve(process.argv[3] || path.join(ROOT, 'server', 'data.json')), TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', md: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml' };
const D = { runs: {}, cars: {}, likes: {} }; try { Object.assign(D, JSON.parse(fs.readFileSync(FILE))); } catch { } let timer; const save = () => { clearTimeout(timer); timer = setTimeout(() => { fs.writeFileSync(FILE + '.new', JSON.stringify(D)); fs.renameSync(FILE + '.new', FILE); }, 300); };
const memo = new Map(), test = (c, code) => { const k = c + code; if (!memo.has(k)) { if (memo.size > 5000) memo.clear(); memo.set(k, verify(c, code)); } return memo.get(k); }, idOf = key => crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
const hits = new Map(), busy = ip => { const n = Date.now(), L = (hits.get(ip) || []).filter(t => n - t < 60000); L.push(n); hits.set(ip, L); if (hits.size > 5000) hits.clear(); return L.length > 40; };
const out = (res, code, d) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' }); res.end(JSON.stringify(d)); };
async function post(b) {
  if (typeof b.key !== 'string' || !/^[a-z0-9]{16,64}$/.test(b.key) || !['runs', 'cars', 'likes'].includes(b.k)) return 400; const id = idOf(b.key), T = D[b.k]; if (!T[id] && Object.keys(T).length >= 20000) return 507;
  if (b.k === 'runs') { const q = cleanRun(id, b), old = T[id]?.r || {}, r = {}; for (const [c, s] of Object.entries(q.r)) for (const k of 'tcvTCV') { if (!s[k]) continue; if (old[c]?.[k]?.join() === s[k].join()) { (r[c] ??= {})[k] = s[k]; continue; } const w = test(c, s[k][1]); await new Promise(f => setImmediate(f)); if (w && w[k.toLowerCase()] === s[k][0] && (k > 'Z' || w.f)) (r[c] ??= {})[k] = s[k]; } T[id] = { n: q.n, ver: REC.ver, r, ...(q.p ? { p: { ...q.p, at: Date.now() } } : {}) }; }
  else if (b.k === 'cars') T[id] = { n: cleanRun(id, b).n, l: cleanCars(id, b).map(({ id, c, name, w, at }) => ({ id, c, name, w, at: Math.min(at, Date.now()) })) };
  else T[id] = { l: Object.fromEntries(Object.keys(b.l || {}).filter(k => /^[0-9a-f]{16}\/[a-z0-9]{4,16}$/.test(k)).slice(0, 500).map(k => [k, 1])) }; save(); return 200;
}
const all = () => { const n = {}; for (const q of Object.values(D.likes)) for (const k of Object.keys(q.l)) n[k] = (n[k] || 0) + 1; return { app: 'courseout', runs: Object.entries(D.runs), cars: Object.entries(D.cars), likes: Object.entries(n) }; };
http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]).replace(/\0/g, ''); if (u.endsWith('/board') || u === '/board') {
    if (req.method === 'OPTIONS') return out(res, 200, {}); if (req.method === 'GET') return out(res, 200, all()); if (req.method !== 'POST') return out(res, 405, {}); if (busy(req.socket.remoteAddress)) return out(res, 429, {});
    let s = ''; req.on('data', d => { s += d; if (s.length > 65536) { out(res, 413, {}); req.destroy(); } }); req.on('end', async () => { let c = 400; try { c = await post(JSON.parse(s)); } catch { } if (!res.headersSent) out(res, c, { ok: c === 200 }); }); return;
  }
  const f = path.join(ROOT, path.normalize(u === '/' ? '/index.html' : u)); if (!/^\/(index\.html|app\.webmanifest|sw\.js|sw-list\.js|css|fonts|img|js|vendor|photo)(\/|$)/.test(f.slice(ROOT.length)) || !f.startsWith(ROOT + path.sep)) { res.writeHead(404); return res.end(); } fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream' }); res.end(d); });
}).listen(PORT, () => console.log(`http://localhost:${PORT}/ 記録は ${FILE}`));
