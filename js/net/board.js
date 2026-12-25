// 記録と投稿の置き場。3通りある
//  db    claude.ai のページで開いたとき。ページに付いた置き場
//  http  server/board.mjs で開いたとき。サーバーも同じ計算をして確かめる
//  local どちらもないとき。この端末の中だけ
import { COURSES } from '../data/courses.js';
import { decode } from '../data/parts.js';
import { ENDPOINT } from './config.js';
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n), KEY = 'courseout.board', CID = new Set(COURSES.map(c => c.id)), int = v => Number.isInteger(v) && v >= 0 && v < 1e9;
// 他人が書いた物なので、形の合う物だけを通す
export const cleanRun = (id, d) => { const r = {}; for (const [c, q] of Object.entries(d?.r || {})) if (CID.has(c) && q && typeof q === 'object') for (const k of 'tcvTCV') if (Array.isArray(q[k]) && int(q[k][0]) && typeof q[k][1] === 'string' && q[k][1].length <= 80 && decode(q[k][1])) (r[c] ??= {})[k] = [q[k][0], q[k][1]]; return { id: text(id, 80), n: text(d?.n, 12) || 'ななし', ver: d?.ver, r }; };
export const cleanCars = (id, d) => (Array.isArray(d?.l) ? d.l : []).slice(0, 5).filter(q => q && /^[a-z0-9]{4,16}$/.test(q.id) && typeof q.c === 'string' && q.c.length <= 80 && decode(q.c)).map(q => ({ key: text(id, 80) + '/' + q.id, by: text(id, 80), n: text(d.n, 12) || 'ななし', id: q.id, c: q.c, name: text(q.name, 14) || '名称未設定', w: text(q.w, 60), at: int(Math.floor(q.at / 1e4)) ? q.at : 0 }));
const tally = L => { const n = new Map(); for (const d of L) for (const k of Object.keys(d?.l || {}).slice(0, 500)) if (d.l[k]) n.set(k, (n.get(k) || 0) + 1); return n; };
const rid = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const local = () => { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { } return { id: 'me', key: rid() + rid() + rid(), runs: {}, cars: [], likes: {}, ...d }; };
const keep = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } };
const within = (p, ms) => Promise.race([p, new Promise((_, f) => setTimeout(() => f(Object.assign(new Error('late'), { code: 'unavailable' })), ms))]);

export async function openBoard(change) {
  const me = local(), B = { kind: 'local', id: me.id, can: false, why: '', mine: me, runs: [], cars: [], likes: new Map(), liked: new Set(Object.keys(me.likes)) };
  const own = n => { B.runs = [{ ...cleanRun(me.id, { n: n ?? me.n, ver: me.ver, r: me.runs }), me: 1 }]; B.cars = cleanCars(me.id, { n: n ?? me.n, l: me.cars }); B.likes = tally([{ l: me.likes }]); }; const say = () => change?.();
  // 自分の物はいつも端末にも残す
  B.run = async (n, runs, ver) => { me.n = n; me.runs = runs; me.ver = ver; keep(me); await B.send?.runs(n, runs, ver); if (B.kind === 'local') own(); say(); };
  B.post = async (n, list) => { me.n = n; me.cars = list; keep(me); await B.send?.cars(n, list); if (B.kind === 'local') own(); say(); }; B.newId = rid;
  B.like = async key => { const l = { ...me.likes }; if (l[key]) delete l[key]; else l[key] = 1; me.likes = l; keep(me); B.liked = new Set(Object.keys(l)); await B.send?.likes(l); if (B.kind === 'local') own(); say(); }; B.close = () => { };
  own();
  if (window.claude?.use) try {
    const [db, user] = await within(Promise.all([window.claude.use('db'), window.claude.use('user')]), 70000); const uid = db && user && await user.id(); if (!db) { B.why = 'claude.ai にサインインすると、みんなの記録が見られます。'; return B; }
    B.kind = 'db'; B.id = uid || ''; B.can = !!uid && await user.can('data.write').catch(() => false); if (!B.can) B.why = '記録を送れるのは、このページの編集に加わっている人だけです。見るだけなら、だれでもできます。';
    const bad = e => { B.why = '記録を読めませんでした。少し待ってから開き直してください。'; B.err = e?.code; say(); };
    const off = [db.collection('runs').limit(300).onSnapshot(s => { B.runs = s.docs.map(d => ({ ...cleanRun(d.id, d.data()), me: d.id === uid })); say(); }, bad), db.collection('cars').limit(300).onSnapshot(s => { B.cars = s.docs.flatMap(d => cleanCars(d.id, d.data())); say(); }, bad), db.collection('likes').limit(500).onSnapshot(s => { B.likes = tally(s.docs.map(d => d.data())); const m = s.docs.find(d => d.id === uid); if (m) B.liked = new Set(Object.keys(m.data().l || {})); say(); }, bad)]; B.close = () => off.forEach(f => f?.());
    // 同じ文書への書き込みは1つずつ。混んでいるときだけ1回やり直す
    let q = Promise.resolve(); const put = (c, v) => q = q.catch(() => { }).then(async () => { if (!B.can) throw Object.assign(new Error('closed'), { code: 'invalid_argument' }); const d = db.collection(c).doc(uid); try { await d.set(v); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 1500)); await d.set(v); } });
    B.send = { runs: (n, r, ver) => put('runs', { n, r, ver }), cars: (n, l) => put('cars', { n, l }), likes: l => put('likes', { l }) }; return B;
  } catch (e) { B.kind = 'local'; B.why = 'みんなの記録につながりませんでした。この端末の記録だけを出しています。'; return B; }
  const url = ENDPOINT || new URL('board', location.href.split(/[?#]/)[0]).href; if (location.protocol.startsWith('http')) try {
    const get = async () => { const r = await within(fetch(url, { cache: 'no-store' }), 8000), d = r.ok && /json/.test(r.headers.get('content-type')) && await r.json(); if (d?.app !== 'courseout') throw new Error('none'); B.runs = d.runs.map(([id, q]) => ({ ...cleanRun(id, q), me: id === d.you || id === B.id })); B.cars = d.cars.flatMap(([id, q]) => cleanCars(id, q)); B.likes = new Map(d.likes.filter(q => Array.isArray(q) && int(q[1]))); };
    const id = await crypto.subtle?.digest('SHA-256', new TextEncoder().encode(me.key)).then(b => [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('')); B.id = id || ''; await get(); B.kind = 'http'; B.can = !!id; if (!id) B.why = '記録を送るには、https の場所で開いてください。';
    const send = async (k, v) => { const r = await within(fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ k, key: me.key, ...v }) }), 20000); if (!r.ok) throw Object.assign(new Error('no'), { code: r.status === 429 ? 'resource_exhausted' : 'invalid_argument' }); await get(); };
    B.send = { runs: (n, r, ver) => send('runs', { n, r, ver }), cars: (n, l) => send('cars', { n, l }), likes: l => send('likes', { l }) }; const t = setInterval(() => document.hidden || get().then(say, () => { }), 30000); B.close = () => clearInterval(t);
  } catch { B.kind = 'local'; }
  if (B.kind === 'local') B.why = 'この場所には、みんなの記録を集めるサーバーがありません。この端末の記録と、店の記録だけを出しています。'; return B;
}
