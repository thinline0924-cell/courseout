// 記録と投稿の置き場。3通りある
//  db    claude.ai のページで開いたとき。ページに付いた置き場
//  http  server/board.mjs で開いたとき。サーバーも同じ計算をして確かめる
//  local どちらもないとき。この端末の中だけ
import { COURSES } from '../data/courses.js';
import { decode } from '../data/parts.js';
import { ENDPOINT } from './config.js';
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n), KEY = 'courseout.board', CID = new Set(COURSES.map(c => c.id)), int = v => Number.isInteger(v) && v >= 0 && v < 1e9;
// 他人が書いた物なので、形の合う物だけを通す
export const cleanRun = (id, d) => { const r = {}; for (const [c, q] of Object.entries(d?.r || {})) if (CID.has(c) && q && typeof q === 'object') for (const k of 'tcvTCV') if (Array.isArray(q[k]) && int(q[k][0]) && typeof q[k][1] === 'string' && q[k][1].length <= 80 && decode(q[k][1])) (r[c] ??= {})[k] = [q[k][0], q[k][1]]; const p = d?.p; return { id: text(id, 80), n: text(d?.n, 12) || 'ななし', ver: d?.ver, r, p: p && typeof p === 'object' && typeof p.c === 'string' && p.c.length <= 80 && decode(p.c) ? { c: p.c, cn: text(p.cn, 14) || '名称未設定', w: text(p.w, 60), at: int(Math.floor(p.at / 1e4)) ? p.at : 0 } : null }; };
export const cleanCars = (id, d) => (Array.isArray(d?.l) ? d.l : []).slice(0, 5).filter(q => q && /^[a-z0-9]{4,16}$/.test(q.id) && typeof q.c === 'string' && q.c.length <= 80 && decode(q.c)).map(q => ({ key: text(id, 80) + '/' + q.id, by: text(id, 80), n: text(d.n, 12) || 'ななし', id: q.id, c: q.c, name: text(q.name, 14) || '名称未設定', w: text(q.w, 60), at: int(Math.floor(q.at / 1e4)) ? q.at : 0 }));
const tally = L => { const n = new Map(); for (const d of L) for (const k of Object.keys(d?.l || {}).slice(0, 500)) if (d.l[k]) n.set(k, (n.get(k) || 0) + 1); return n; };
const rid = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const local = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { } return { id: 'me', key: rid() + rid() + rid(), runs: {}, cars: [], likes: {}, ...d }; };
const keep = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } };
const within = (p, ms) => Promise.race([p, new Promise((_, f) => setTimeout(() => f(Object.assign(new Error('late'), { code: 'unavailable' })), ms))]);

// 自分の印。鍵から作るので、サーバーに載る印と同じになる
const idOf = async key => { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)); return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return ''; } };
// オンライン対戦で相手に見せる分。1通に収まるように、周回時間の自己最速だけを送る
export async function calling(p) { const me = local(), id = await idOf(me.key); if (!id) return null; keep(me); return { id, r: Object.fromEntries(Object.entries(me.runs).filter(([, q]) => q.t).map(([c, q]) => [c, q.t])), p: { c: p.c, cn: p.cn, w: p.w } }; }
const MET = 'courseout.met', raw = () => { try { return localStorage.getItem(MET) || '{}'; } catch { return '{}'; } }, metAll = () => { try { return JSON.parse(raw()) || {}; } catch { return {}; } };
// 対戦した人の分を、この端末に残す。新しい60人まで
export const pick = (old, n, b, mine, now = Date.now()) => { if (!b || typeof b !== 'object' || !/^[0-9a-f]{16}$/.test(b.id) || b.id === mine) return old; const r = {}; for (const [c, q] of Object.entries(b.r || {}).slice(0, 60)) if (CID.has(c)) r[c] = { t: q }; const q = cleanRun(b.id, { n, r, p: b.p }); if (q.p) q.p.at = now; const all = Object.entries({ ...old, [b.id]: { n: q.n, r: q.r, p: q.p, at: now } }).sort((a, c) => c[1].at - a[1].at).slice(0, 60); return Object.fromEntries(all); };
export async function meet(n, b) { const old = metAll(), now = pick(old, n, b, await idOf(local().key)); if (now !== old) try { localStorage.setItem(MET, JSON.stringify(now)); } catch { } }
const metRuns = has => Object.entries(metAll()).filter(([id]) => /^[0-9a-f]{16}$/.test(id) && !has.has(id)).map(([id, d]) => cleanRun(id, d));
// live(): 画面に出しているあいだだけ、定期的に読み直す
export async function openBoard(change, live = () => true) {
  const me = local(), B = { kind: 'local', id: me.id, can: false, why: '', mine: me, runs: [], cars: [], likes: new Map(), liked: new Set(Object.keys(me.likes)) };
  let was = ''; const own = n => { B.runs = [{ ...cleanRun(me.id, { n: n ?? me.n, ver: me.ver, r: me.runs, p: me.p }), me: 1 }, ...metRuns(new Set())]; was = raw(); B.cars = cleanCars(me.id, { n: n ?? me.n, l: me.cars }); B.likes = tally([{ l: me.likes }]); }; const say = () => change?.();
  // 自分の物はいつも端末にも残す
  B.run = async (n, runs, ver, p) => { me.n = n; me.runs = runs; me.ver = ver; if (p) me.p = p; keep(me); await B.send?.runs(n, runs, ver, me.p); if (B.kind === 'local') own(); say(); };
  B.post = async (n, list) => { me.n = n; me.cars = list; keep(me); await B.send?.cars(n, list); if (B.kind === 'local') own(); say(); }; B.newId = rid;
  B.like = async key => { const l = { ...me.likes }; if (l[key]) delete l[key]; else l[key] = 1; me.likes = l; keep(me); B.liked = new Set(Object.keys(l)); await B.send?.likes(l); if (B.kind === 'local') own(); say(); }; B.close = () => { };
  own(); B.pull = () => { if (B.kind === 'local' && raw() !== was) own(); };
  if (window.claude?.use) try {
    const [db, user] = await within(Promise.all([window.claude.use('db'), window.claude.use('user')]), 70000); const uid = db && user && await user.id(); if (!db) { B.why = 'claude.ai にサインインすると、みんなの記録が見られます。'; return B; }
    B.kind = 'db'; B.id = uid || ''; B.can = !!uid && await user.can('data.write').catch(() => false); if (!B.can) B.why = '記録を送れるのは、このページの編集に加わっている人だけです。見るだけなら、だれでもできます。';
    const bad = e => { B.why = '記録を読めませんでした。少し待ってから開き直してください。'; B.err = e?.code; say(); };
    const off = [db.collection('runs').limit(300).onSnapshot(s => { B.runs = s.docs.map(d => ({ ...cleanRun(d.id, d.data()), me: d.id === uid })); say(); }, bad), db.collection('cars').limit(300).onSnapshot(s => { B.cars = s.docs.flatMap(d => cleanCars(d.id, d.data())); say(); }, bad), db.collection('likes').limit(500).onSnapshot(s => { B.likes = tally(s.docs.map(d => d.data())); const m = s.docs.find(d => d.id === uid); if (m) B.liked = new Set(Object.keys(m.data().l || {})); say(); }, bad)]; B.close = () => off.forEach(f => f?.());
    // 同じ文書への書き込みは1つずつ。混んでいるときだけ1回やり直す
    let q = Promise.resolve(); const put = (c, v) => q = q.catch(() => { }).then(async () => { if (!B.can) throw Object.assign(new Error('closed'), { code: 'invalid_argument' }); const d = db.collection(c).doc(uid); try { await d.set(v); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 1500)); await d.set(v); } });
    B.send = { runs: (n, r, ver, p) => put('runs', { n, r, ver, ...(p ? { p } : {}) }), cars: (n, l) => put('cars', { n, l }), likes: l => put('likes', { l }) }; return B;
  } catch (e) { B.kind = 'local'; B.why = 'みんなの記録につながりませんでした。この端末の記録だけを出しています。'; return B; }
  const url = ENDPOINT || new URL('board', location.href.split(/[?#]/)[0]).href; if (location.protocol.startsWith('http')) try {
    let last = 0; const get = async () => { last = Date.now(); const r = await within(fetch(url, { cache: 'no-store' }), ENDPOINT ? 25000 : 8000), d = r.ok && /json/.test(r.headers.get('content-type')) && await r.json(); if (d?.app !== 'courseout') throw new Error('none'); B.runs = d.runs.map(([id, q]) => ({ ...cleanRun(id, q), me: id === d.you || id === B.id })); B.runs.push(...metRuns(new Set([B.id, ...B.runs.map(q => q.id)]))); B.cars = d.cars.flatMap(([id, q]) => cleanCars(id, q)); B.likes = new Map(d.likes.filter(q => Array.isArray(q) && int(q[1]))); };
    const id = await idOf(me.key); B.id = id || ''; await get(); B.kind = 'http'; B.can = !!id; if (!id) B.why = '記録を送るには、https の場所で開いてください。';
    const send = async (k, v) => { const r = await within(fetch(url, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k, key: me.key, ...v }) }), 30000), d = await r.json().catch(() => null), c = d?.code || r.status; if (!r.ok || !d?.ok) throw Object.assign(new Error('no'), { code: c === 429 ? 'resource_exhausted' : c === 507 ? 'quota_exceeded' : 'invalid_argument' }); await get(); }; // text/plain なら、前もっての問い合わせなしで送れる
    B.send = { runs: (n, r, ver, p) => send('runs', { n, r, ver, p }), cars: (n, l) => send('cars', { n, l }), likes: l => send('likes', { l }) }; B.pull = () => { if (Date.now() - last > 45000) get().then(say, () => { }); }; const t = setInterval(() => document.hidden || !live() || get().then(say, () => { }), 45000); B.close = () => clearInterval(t);
  } catch { B.kind = 'local'; if (ENDPOINT) B.why = 'みんなの記録につながりませんでした。この端末の記録と、店の記録だけを出しています。'; }
  if (B.kind === 'local') B.why ||= 'この端末の記録、オンラインで対戦した人の記録、店の記録を出しています。'; return B;
}
