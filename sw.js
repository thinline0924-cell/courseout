// 端末に入れたゲームを、電波がなくても開けるようにする。ファイルは中身の印(sw-list.js)と組で置くので、古い物と新しい物が混ざらない
const NO = 'f5cccc'; // 部品表の印。node tools/app.mjs が書き替える。ここが変わると、どのブラウザも新しい版に気づく
importScripts('sw-list.js');
const BOX = 'courseout2', LIST = { ...CORE, ...REST }, at = p => new URL(p, registration.scope).href, key = p => at(p) + '?' + LIST[p];
// 届いた中身を印と照らす。配り始めの数分は古い物が届くことがあり、そのまま置くと次の更新まで直らない
const mark = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await r.arrayBuffer()))].slice(0, 4).map(v => v.toString(16).padStart(2, '0')).join('');
const bring = async (box, p) => { const k = key(p), had = await box.match(k); if (had) return had; let r = await fetch(at(p), { cache: 'no-cache' }); if (r.ok && await mark(r.clone()) !== LIST[p]) r = await fetch(k, { cache: 'no-store' }); if (!r.ok || await mark(r.clone()) !== LIST[p]) throw new Error(p); await box.put(k, r.clone()); return r; };
const all = async (ps, n) => { const box = await caches.open(BOX), q = [...ps]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await bring(box, q.shift()); })); };
// 新しい版は、画面(js/ui/renew.js)から 'now' と言われたら、すぐ使われはじめる
addEventListener('install', e => e.waitUntil(all(Object.keys(CORE), 6)));
addEventListener('activate', e => e.waitUntil((async () => { const box = await caches.open(BOX), ok = new Set(Object.keys(LIST).map(key)); for (const q of await box.keys()) if (!ok.has(q.url)) await box.delete(q); await caches.delete('courseout'); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'now') skipWaiting(); if (e.data === 'no') e.source?.postMessage({ no: NO }); if (e.data === 'all') e.waitUntil(all(Object.keys(REST), 3).catch(() => { })); });
addEventListener('fetch', e => { const u = new URL(e.request.url), S = registration.scope; if (e.request.method !== 'GET' || !u.href.startsWith(S)) return; const p = decodeURIComponent(u.href.slice(S.length).replace(/[?#].*/, '')) || 'index.html'; if (LIST[p]) e.respondWith(caches.open(BOX).then(b => bring(b, p)).catch(() => fetch(e.request))); });
