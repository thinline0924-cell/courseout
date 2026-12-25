// 通信対戦の進行。部屋を作った人(親)が、コース・レーン・合図の長さ・乱数の種を決める。
// レースそのものは送らない。全員の反応時間がそろったら、同じ条件から全員の端末が同じレースを計算する(sim/num.js)
import { decode } from '../data/parts.js';
import { check, cleanReg } from '../data/regs.js';
import { inspect } from '../sim/track.js';
import { VENUES } from '../data/venues.js';
export const MAX = 5, VER = 2, POINTS = [5, 3, 2, 1, 0], LATE = 1.6;
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n), num = (v, a, b, d) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
const okCourse = new Map(); export const course5 = c => { if (!c || !/^S[sLRlrCUDJKHWGoO]{3,70}$/.test(c.code)) return null; if (!okCourse.has(c.code)) okCourse.set(c.code, inspect(c.code, 5).ok); return okCourse.get(c.code) ? { code: c.code, name: text(c.name, 16) || '自作コース', venue: Object.hasOwn(VENUES, c.venue) ? c.venue : 'gym' } : null; };

export class Party {
  // hook: change() 画面を直す / grid(レースの条件) / go(合図の長さ) / run(反応時間) / end(理由)
  constructor(link, code, host, me, hook, now = () => Date.now()) {
    this.link = link; this.code = code; this.host = host; this.hook = hook; this.now = now; this.no = 0; this.at = ''; link.on.change = () => this.look(); link.on.end = r => this.close(r);
    link.set({ v: VER, t: now(), n: text(me.n, 12) || 'ななし', c: me.c, ok: host, no: 0, ...(host ? { h: { who: [link.me], c: null, laps: 5, reg: 'std', cpu: true, pt: {}, no: 0, ph: 'lobby' } } : {}) }); this.timer = setInterval(() => this.look(), 300);
  }
  get mine() { return this.link.peers().find(p => p.id === this.link.me)?.st || {}; }
  get head() { return this.link.peers().filter(p => p.st.h && p.st.v).sort((a, b) => a.st.t - b.st.t)[0]; }
  get h() { return this.head?.st.h; }
  put(p) { this.link.set({ h: { ...this.mine.h, ...p } }); }
  // 画面に出す形
  view() {
    const h = this.h, L = this.link.peers(); if (!h) return { code: this.code, host: this.host, wait: true, list: [] }; const reg = cleanReg(h.reg), who = (Array.isArray(h.who) ? h.who : []).slice(0, MAX);
    const list = who.map(id => { const p = L.find(q => q.id === id); const m = p && decode(text(p.st.c, 60)); return p && { id, m, bad: m ? this.exam(p.st.c, m, reg) : [], me: id === this.link.me, host: id === this.head.id, n: text(p.st.n, 12) || 'ななし', ok: !!p.st.ok, busy: h.ph !== 'lobby' && !!h.grid?.some(g => g.i === id), pt: num(h.pt?.[id], 0, 9999, 0) }; }).filter(Boolean);
    return { code: this.code, host: this.host, list, me: list.find(q => q.me), full: !who.includes(this.link.me), old: this.head.st.v !== VER, course: course5(h.c), laps: h.laps === 10 ? 10 : 5, reg, cpu: !!h.cpu, ph: h.ph, ready: list.filter(q => q.ok && q.m && !q.bad.length).length };
  }
  // 車検は毎秒何度も呼ばれるので、結果をとっておく
  exam(c, m, reg) { const k = c + JSON.stringify(reg); this.seen ??= new Map(); if (this.seen.size > 60) this.seen.clear(); if (!this.seen.has(k)) this.seen.set(k, check(m, reg)); return this.seen.get(k); }
  // 自分のこと
  car(c) { if (this.mine.c !== c) this.link.set({ c, ...(this.host ? {} : { ok: false }) }); }
  name(n) { this.link.set({ n: text(n, 12) || 'ななし' }); }
  ready(ok) { this.link.set({ ok }); }
  loaded() { this.link.set({ up: this.no }); this.look(); }
  react(t) { this.link.set({ rt: [this.no, num(t, .03, LATE, LATE)] }); this.look(); }
  done(order, times) { this.link.set({ fin: [this.no, order.join(), times.join()] }); if (this.host && this.h.ph === 'run' && this.paid !== this.no) { this.paid = this.no; const pt = { ...this.h.pt }; order.forEach((i, k) => { const g = this.grid[i]; if (g.i) pt[g.i] = (pt[g.i] || 0) + (times[i] ? POINTS[k] || 0 : 0); }); this.put({ pt }); } }
  // 親の答えと自分の答えが同じか(null: 親がまだ走り終えていない)
  same() { const a = this.mine.fin, b = this.head?.st.fin; return !a || !b || a[0] !== b[0] ? null : a[1] === b[1] && a[2] === b[2]; }
  // 親だけの操作
  rule(p) { this.put(p); }
  start(cpus, rnd = Math.random) {
    const v = this.view(); if (!this.host || v.ph !== 'lobby' || !v.course) return false; const run = v.list.filter(q => q.ok && q.m && !q.bad.length); if (!run.some(q => q.me)) return false; const fill = v.cpu ? cpus(MAX - run.length, v.reg) : []; if (run.length + fill.length < 2) return false;
    const lanes = [0, 1, 2, 3, 4]; for (let i = 4; i > 0; i--) { const j = rnd() * (i + 1) | 0; [lanes[i], lanes[j]] = [lanes[j], lanes[i]]; } const st = this.link.peers();
    const grid = [...run.map(q => ({ i: q.id, n: q.n, c: st.find(p => p.id === q.id).st.c })), ...fill.map(q => ({ i: '', n: q.n, c: q.c, r: +(.16 + rnd() * .16).toFixed(3) }))].map((g, i) => ({ ...g, l: lanes[i] }));
    this.t0 = this.now(); this.put({ ph: 'grid', no: this.no + 1, seed: rnd() * 1e6 | 0, hold: +(2.9 + rnd() * 1.3).toFixed(2), grid, rt: null, course: v.course, dist: v.laps }); this.look(); return true;
  }
  back() { if (this.host && this.h.ph === 'run') this.put({ ph: 'lobby' }); }
  // だれかの状態が変わるたびに、次へ進めるか調べる
  look() {
    if (this.dead) return; const h = this.h, L = this.link.peers(); if (!h) { if (this.met && !this.host) { this.gone ??= this.now(); if (this.now() - this.gone > 6000) this.close('host'); } this.hook.change?.(); return; } this.met = true; this.gone = null;
    if (this.host) this.drive(h, L); const g = this.h, inIt = Array.isArray(g.grid) && g.grid.some(q => q.i === this.link.me);
    if (inIt && g.no > this.no && g.ph === 'grid') { const c = course5(g.course), grid = g.grid.slice(0, MAX).map(q => ({ i: text(q.i, 64), n: text(q.n, 12) || 'ななし', m: decode(text(q.c, 60)), l: num(q.l, 0, 4, 0) | 0, r: num(q.r, 0, LATE, .2) })); this.no = g.no; if (c && grid.every(q => q.m) && new Set(grid.map(q => q.l)).size === grid.length) { this.grid = grid; this.at = 'grid'; if (!this.host) this.link.set({ ok: false }); this.hook.grid({ grid, course: { ...c, id: 'net', laps: g.dist === 10 ? 10 : 5 }, seed: num(g.seed, 0, 1e6, 1) | 0, no: g.no }); } else this.at = ''; }
    if (this.at && g.no === this.no) { if (this.at === 'grid' && (g.ph === 'go' || g.ph === 'run')) { this.at = 'go'; this.hook.go(num(g.hold, 2.4, 6, 3)); } if (this.at === 'go' && g.ph === 'run' && Array.isArray(g.rt)) { this.at = 'run'; this.hook.run(this.grid.map((q, i) => num(g.rt[i], 0, LATE, LATE))); } }
    this.hook.change?.();
  }
  drive(h, L) {
    const now = this.now(), ids = new Set(L.map(p => p.id)), keep = h.who.filter(id => ids.has(id)), add = L.filter(p => !keep.includes(p.id) && p.st.v).sort((a, b) => a.st.t - b.st.t).map(p => p.id), who = [...keep, ...add].slice(0, MAX); if (who.join() !== h.who.join()) this.put({ who });
    const of = g => L.find(p => p.id === g.i)?.st, here = (h.grid || []).filter(g => g.i && of(g));
    if (h.ph === 'grid' && (here.every(g => of(g).up === h.no) || now - this.t0 > 30000)) { this.t1 = now; this.put({ ph: 'go' }); }
    else if (h.ph === 'go') { const got = g => { const r = of(g)?.rt; return r && r[0] === h.no ? r[1] : null; }; if (here.every(g => got(g) !== null) || now - this.t1 > (h.hold + LATE + 6) * 1000) this.put({ ph: 'run', rt: h.grid.map(g => g.i ? num(got(g), .03, LATE, LATE) : g.r) }); }
  }
  // 反応が届いた人(合図のあと、待つ間に出す)
  reacted() { const L = this.link.peers(); return (this.grid || []).map(g => { const r = g.i && L.find(p => p.id === g.i)?.st.rt; return g.i ? r && r[0] === this.no ? num(r[1], 0, LATE, LATE) : null : g.r; }); }
  close(r) { if (this.dead) return; this.dead = true; clearInterval(this.timer); this.link.leave(); if (r) this.hook.end?.(r); }
}
