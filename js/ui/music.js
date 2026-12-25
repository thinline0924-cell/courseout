// 音楽と、録音した操作音・環境音。曲は tools/music で作った輪で、頭に .1 秒の余白がある
import { UI } from '../data/ui-sound.js';
const PRE = .1, LEN = { main: 32 * 240 / 108, home: 40 * 180 / 112, race: 48 * 240 / 172, run: 48 * 240 / 158, net: 32 * 240 / 126, shop: 32 * 240 / 138, town: 48 };
export const STEP = [0, .3, .62, 1]; // オフ・小・中・大
export class Music {
  constructor() { this.file = {}; this.buf = new Map(); this.pos = {}; this.want = ''; this.vol = .62; this.soft = false; this.ambOn = false; }
  // 取りよせ。音を出す前から始められる
  get(n) { return this.file[n] ??= fetch(`snd/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).catch(e => { delete this.file[n]; throw e; }); }
  async load(n) {
    if (this.buf.has(n)) { const b = this.buf.get(n); this.buf.delete(n); this.buf.set(n, b); return b; } const d = await this.get(n), b = await new Promise((ok, ng) => this.ac.decodeAudioData(d.slice(0), ok, ng)); this.buf.set(n, b);
    const L = [...this.buf.keys()].filter(k => LEN[k] && k !== 'town' && k !== this.now?.n && k !== n); while (L.length > 1) this.buf.delete(L.shift()); return b; // 広げた曲は大きいので、使っていない物は1つだけ残す
  }
  // 前もって広げておき、すぐ鳴らせるようにする
  ready(n) { (this.ac ? this.load(n) : this.get(n)).catch(() => { }); }
  wire(a) {
    this.ac = a; const G = v => { const g = a.createGain(); g.gain.value = v; return g; }; this.out = G(this.vol); this.dip = G(1); this.lp = a.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = .5; this.lp.frequency.value = 2e4; this.dip.connect(this.lp).connect(this.out).connect(a.destination); this.amb = G(0);
    this.load('ui').then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && d[i] < .4) i++; this.uiAt = i < b.sampleRate ? i / b.sampleRate : .1; this.ui = b; }).catch(() => { }); if (this.want) this.swap(); if (this.ambOn) this.city(true);
  }
  level(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(v, this.ac.currentTime, .05); }
  // 曲を替える。soft: こもらせて控えめに。fresh: 頭から、すぐに
  play(n, { soft = false, fresh = false } = {}) { const same = n === this.want && !fresh; this.want = n; this.fresh = fresh; if (soft !== this.soft) { this.soft = soft; this.tone(); } if (!same && this.ac) this.swap(); }
  tone(tau = this.soft ? .25 : .03) { if (!this.ac) return; const t = this.ac.currentTime; this.lp.frequency.setTargetAtTime(this.soft ? 620 : 2e4, t, tau); this.dip.gain.setTargetAtTime(this.soft ? .8 : 1, t, tau); }
  drop(q, fade) { const t = this.ac.currentTime; this.pos[q.n] = q.at + (t - q.t) % LEN[q.n]; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, fade / 3); q.s.stop(t + fade * 1.8); q.s.onended = () => q.g.disconnect(); }
  async swap() {
    const n = this.want, fresh = this.fresh, id = this.id = (this.id || 0) + 1; if (this.now) { if (this.now.n === n && !fresh) return; if (!fresh || !this.buf.has(n)) { this.drop(this.now, .7); this.now = null; } } if (!n) return;
    let b; try { b = await this.load(n); } catch { return; } if (id !== this.id) return; if (this.now) { this.drop(this.now, .12); this.now = null; }
    const a = this.ac, t = a.currentTime + .01, s = a.createBufferSource(), g = a.createGain(), at = fresh ? 0 : (this.pos[n] || 0) % LEN[n]; s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + LEN[n]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (fresh ? .012 : at ? .8 : .25)); s.connect(g).connect(this.dip); s.start(t, PRE + at); this.now = { n, s, g, t, at };
  }
  // 勝ち負けの短い曲。鳴っているあいだ、後ろの曲を下げる
  async sting(n) { if (!this.ac) return; try { const b = await this.load(n), a = this.ac, t = a.currentTime + .02, s = a.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(t); this.dip.gain.cancelScheduledValues(t); this.dip.gain.setTargetAtTime(.06, t, .06); this.dip.gain.setTargetAtTime(this.soft ? .8 : 1, t + b.duration - 1.2, .5); } catch { } }
  // 操作音。まだ届いていなければ false を返し、合成した音に任せる
  tick(n, to, g = 1, rate = 1) { const q = UI[n]; if (!this.ui || !q) return false; const a = this.ac, s = a.createBufferSource(), k = a.createGain(); s.buffer = this.ui; s.playbackRate.value = rate; k.gain.value = g; s.connect(k).connect(to); s.start(a.currentTime, this.uiAt + q[0], q[1]); return { s, k }; }
  // 街の音。to は効果音の出口
  city(on, to = this.to) {
    this.ambOn = on; this.to = to; const a = this.ac; if (!a) return; if (!this.amb.wired && to) { this.amb.connect(to); this.amb.wired = 1; } this.amb.gain.setTargetAtTime(on ? 1 : 0, a.currentTime, on ? .5 : .18);
    if (on && !this.am) { this.am = 1; this.load('town').then(b => { const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + LEN.town; s.connect(this.amb); s.start(0, PRE + Math.random() * 40); this.am = s; if (!this.ambOn) this.hush(); }).catch(() => { this.am = null; }); } else if (!on) { clearTimeout(this.ht); this.ht = setTimeout(() => this.hush(), 1500); }
  }
  hush() { if (this.ambOn || !this.am?.stop) return; this.am.stop(); this.am = null; }
}
