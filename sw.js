// 端末に入れたゲームを、電波がなくても開けるようにする。ファイルは中身の印(sw-list.js)と組で置くので、古い物と新しい物が混ざらない
importScripts('sw-list.js');
const BOX = 'courseout', LIST = { ...CORE, ...REST }, at = p => new URL(p, registration.scope).href, key = p => at(p) + '?' + LIST[p];
const bring = async (box, p) => { const k = key(p), had = await box.match(k); if (had) return had; const r = await fetch(at(p), { cache: 'no-cache' }); if (!r.ok) throw new Error(p); await box.put(k, r.clone()); return r; };
const all = async (ps, n) => { const box = await caches.open(BOX), q = [...ps]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await bring(box, q.shift()); })); };
// 新しい版は、いま開いている画面が全部閉じてから使われはじめる。スタート画面にいるあいだに届いたときは、その場で切り替える('now')
addEventListener('install', e => e.waitUntil(all(Object.keys(CORE), 6)));
addEventListener('activate', e => e.waitUntil((async () => { const box = await caches.open(BOX), ok = new Set(Object.keys(LIST).map(key)); for (const q of await box.keys()) if (!ok.has(q.url)) await box.delete(q); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'now') skipWaiting(); if (e.data === 'all') e.waitUntil(all(Object.keys(REST), 3).catch(() => { })); });
addEventListener('fetch', e => { const u = new URL(e.request.url), S = registration.scope; if (e.request.method !== 'GET' || !u.href.startsWith(S)) return; const p = decodeURIComponent(u.href.slice(S.length).replace(/[?#].*/, '')) || 'index.html'; if (LIST[p]) e.respondWith(caches.open(BOX).then(b => bring(b, p)).catch(() => fetch(e.request))); });
