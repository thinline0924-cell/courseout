// 部屋どうしのつなぎ方。どれも同じ形にそろえてある。
//   me             自分の番号
//   set(patch)     自分の状態を書きかえて、全員に知らせる
//   peers()        [{ id, st }] 自分もふくむ全員の、いまの状態
//   leave()        部屋を出る
//   on.change()    だれかの状態が変わった   on.end(理由)  つながりが切れた
// 送るのは「できごと」ではなく「いまの状態」。途中の1通が届かなくても、次の1通で追いつく。
import { SIGNAL, STALE } from './config.js';
export const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz', LIMIT = 3800; // まぎらわしい 0 1 i l o は使わない
export const newCode = () => { const a = crypto.getRandomValues(new Uint8Array(5)); return [...a].map(v => LETTERS[v % LETTERS.length]).join(''); };
export const readCode = s => { const m = (s || '').normalize('NFKC').toLowerCase().match(/(?:#r-)?([2-9a-hj-km-np-z]{5})\s*$/); return m && [...m[1]].every(c => LETTERS.includes(c)) ? m[1] : ''; };
const wait = ms => new Promise(r => setTimeout(r, ms)), late = (p, ms) => Promise.race([p, wait(ms).then(() => { throw new Error('late'); })]);
const fits = o => { try { return o && typeof o === 'object' && !Array.isArray(o) && JSON.stringify(o).length <= LIMIT; } catch { return false; } };

// claude.ai に置いたとき。そのページを開いている人どうしを、ページの仕組みがつなぐ
let hall; const getHall = () => hall ??= late(window.claude.use('room'), 20000).then(r => { if (!r) throw new Error('closed'); return r; });
async function roomLink(code, host, on) {
  let hallRoom; try { hallRoom = await getHall(); } catch (e) { hall = null; throw e; } for (let i = 0; i < 40 && !hallRoom.connected(); i++) await wait(200); if (!hallRoom.connected()) throw new Error('closed');
  const r = await late(hallRoom.join('co-' + code), 12000), mine = {}, me = () => r.peers().find(p => p.sameTab)?.peer; let open = true;
  const L = { set: p => { Object.assign(mine, p); r.presence(p).catch(() => { }); }, peers: () => r.peers().filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, st: p.sameTab ? mine : p.presence })), leave: () => { open = false; if (host) hallRoom.presence({ open: null }).catch(() => { }); r.leave().catch(() => { }); }, sign: o => hallRoom.presence({ open: o }).catch(() => { }), on };
  r.onPeers(() => open && L.on.change?.(), () => open && L.on.end?.('lost')); let off; r.onConnection(c => { clearTimeout(off); if (!c) off = setTimeout(() => open && L.on.end?.('lost'), 15000); }); for (let i = 0; i < 50 && !me(); i++) await wait(100); L.me = me(); if (!L.me) throw new Error('closed'); return L;
}
// いま開いている部屋の一覧。同じページを開いている人の中から探す(claude.ai に置いたときだけ)
export async function watchHall(f) { if (!window.claude?.use) return; try { const r = await getHall(); r.onPeers(({ peers }) => f(peers.filter(p => !p.sameTab && p.presence.open && readCode(String(p.presence.open.c))).map(p => ({ code: readCode(String(p.presence.open.c)), n: String(p.presence.open.n || '').slice(0, 12), k: Math.min(5, p.presence.open.k | 0) }))), () => f([])); } catch { hall = null; } }

// 自分の場所に置いたとき。はじめの引き合わせだけ中継サーバーに頼み、あとは端末どうしで直接やりとりする。部屋を作った人が中心
async function peerLink(code, host, on) {
  if (!window.RTCPeerConnection) throw new Error('nortc'); if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../../vendor/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = no; document.head.append(s); });
  const P = new window.Peer(...(host ? ['courseout-' + code] : []), { ...SIGNAL(), debug: 0 }), all = new Map(), wires = new Map(), mine = {}; let open = true, queued = 0;
  await late(new Promise((ok, no) => { P.on('open', ok); P.on('error', e => no(new Error(e.type === 'unavailable-id' ? 'taken' : 'signal'))); }), 15000).catch(e => { P.destroy(); throw e; });
  const L = { me: P.id, on, peers: () => host ? [{ id: P.id, st: mine }, ...all].map(q => Array.isArray(q) ? { id: q[0], st: q[1] } : q) : [...all].map(([id, st]) => ({ id, st: id === P.id ? mine : st })), leave: () => { open = false; P.destroy(); } }, change = () => L.on.change?.();
  const flush = () => { if (queued) return; queued = setTimeout(() => { queued = 0; const m = host ? { all: L.peers().map(q => [q.id, q.st]) } : { st: mine }; for (const w of wires.values()) if (w.open) try { w.send(m); } catch { } }, 40); };
  L.set = p => { Object.assign(mine, p); for (const k in mine) if (mine[k] === null) delete mine[k]; flush(); change(); };
  const seen = new Map(), beat = setInterval(() => { if (!open) return clearInterval(beat); flush(); const now = Date.now(); for (const [id, t] of seen) if (now - t > STALE) { wires.get(id)?.close(); gone(id); } }, 2500), gone = id => { if (!wires.delete(id)) return; seen.delete(id); all.delete(id); if (host) { flush(); change(); } else if (open) L.on.end?.('host'); };
  const hook = c => { c.on('data', m => { seen.set(c.peer, Date.now()); if (host) { if (!fits(m?.st)) return; const n = JSON.stringify(m.st); if (JSON.stringify(all.get(c.peer)) === n) return; all.set(c.peer, m.st); flush(); change(); } else if (Array.isArray(m?.all) && m.all.length < 40) { const n = JSON.stringify(m.all); if (L.was === n) return; L.was = n; all.clear(); for (const [id, st] of m.all) if (typeof id === 'string' && fits(st)) all.set(id, st); change(); } }); c.on('close', () => gone(c.peer)); c.on('error', () => gone(c.peer)); };
  P.on('disconnected', () => { if (open) setTimeout(() => { try { open && !P.destroyed && P.reconnect(); } catch { } }, 2000); });
  if (host) P.on('connection', c => { if (wires.size > 11) return c.close(); c.on('open', () => { wires.set(c.peer, c); seen.set(c.peer, Date.now()); flush(); }); hook(c); });
  else { const c = P.connect('courseout-' + code, { reliable: true, serialization: 'json' }); let no; hook(c); await late(new Promise((ok, x) => { no = x; c.on('open', ok); P.on('error', e => x(new Error(e.type === 'peer-unavailable' ? 'none' : 'signal'))); }), 20000).catch(e => { P.destroy(); throw e.message === 'late' ? new Error('blocked') : e; }); wires.set(c.peer, c); seen.set(c.peer, Date.now()); }
  P.on('error', () => { }); return L;
}
// 確認用。同じブラウザの別のタブどうし(アドレスに ?net=tab)
async function tabLink(code, host, on) {
  const ch = new BroadcastChannel('courseout-' + code), me = Math.random().toString(36).slice(2, 10), all = new Map(), mine = {}; let open = true; const say = x => ch.postMessage({ id: me, st: mine, ...x }), L = { me, on, set: p => { Object.assign(mine, p); say(); L.on.change?.(); }, peers: () => [{ id: me, st: mine }, ...[...all].map(([id, st]) => ({ id, st }))], leave: () => { say({ bye: 1 }); open = false; ch.close(); } };
  ch.onmessage = ({ data: m }) => { if (!open) return; if (m.bye) all.delete(m.id); else { if (!all.has(m.id)) say(); if (JSON.stringify(all.get(m.id)) === JSON.stringify(m.st)) return; all.set(m.id, m.st); } L.on.change?.(); }; addEventListener('pagehide', () => open && L.leave()); say(); await wait(300); return L;
}
export const kind = () => /[?&]net=tab/.test(location.search) ? 'tab' : window.claude?.use ? 'room' : 'peer';
export const openLink = (code, host, on = {}) => ({ tab: tabLink, room: roomLink, peer: peerLink })[kind()](code, host, on);
