// 音の窓口。曲と操作音は録音した物(music.js)、それ以外は、すべてその場で合成する。
import { Music } from './music.js';
// 走行音は、モーターの整流子・ギヤ・路面を別々に鳴らし、高さも大きさも計算中の回転数や荷重から決める。
// ぶつかる音や組み立ての音は、材料ごとの響き(減衰する正弦波の束)と雑音を重ねて、最初に鳴らすときに波形へ焼いておく。

// 材料の響き。m: [周波数Hz, 減衰の速さ秒, 大きさ] n: 雑音 [中心Hz, 減衰秒, 大きさ]
const MAT = {
  chip: { m: [[1270, .016, .5], [2140, .012, .9], [3420, .008, .6]], n: [3200, .004, 1.1] }, // 小さな樹脂パーツ
  shell: { m: [[520, .034, .7], [940, .026, 1], [1690, .017, .7], [2710, .01, .4]], n: [1900, .011, .9] }, // 薄いボディやシャーシ
  course: { m: [[176, .06, .8], [312, .05, 1], [585, .034, .8], [1180, .018, .5], [2240, .01, .3]], n: [1300, .012, 1] }, // コースの板。中が空洞で低く響く
  metal: { m: [[2930, .07, .6], [4170, .1, 1], [5960, .07, .7], [8230, .04, .4]], n: [6400, .003, .7] },
  desk: { m: [[96, .05, 1], [168, .04, .8], [285, .02, .4]], n: [420, .014, .8] }, // 机と、下のマット
  sheet: { m: [[214, .045, .5], [388, .06, .9], [702, .05, .7], [1310, .034, .5], [2460, .02, .3], [4080, .01, .16]], n: [2300, .007, .7] }, // 工具箱の鋼板。薄く、少しだけ鳴る
  key: { m: [[860, .007, .8], [1720, .006, .7], [3180, .004, .5]], n: [2500, .003, 1] }, // 押しボタンの底づき
  card: { m: [[330, .012, .35], [610, .008, .25]], n: [3800, .012, .9] }, // 厚紙
  rubber: { m: [[142, .03, .9], [236, .022, .6]], n: [760, .016, .9] },
};
// 音の組み立て。[材料, 何秒後, 大きさ, 高さの倍率]。'~' は擦れる雑音 [~, 始まり, 長さ, Hz, 終わりのHz, 大きさ]、'^' はきしみ(同じ並び)
const FX = {
  // 画面の押し心地。押し込む音と戻る音を、別々に置く
  key: [['key', 0, .62, .95], ['key', .046, .26, 1.22]], // ふつうの押しボタン
  push: [['desk', 0, .5, 1.5], ['key', 0, .8, .72], ['sheet', .003, .28, 1.05], ['key', .07, .34, .98], ['metal', .072, .035, .8]], // 大きなスイッチ
  drawer: [['~', 0, .075, 620, 1500, .13], ['key', 0, .34, .8], ['sheet', .07, .5, .92], ['desk', .072, .34, 1.3]], // 引き出し
  tab: [['~', 0, .035, 3000, 5200, .1], ['card', .026, .8, 1.05]], // 見出しの札をめくる
  paper: [['~', 0, .09, 2600, 5400, .13], ['card', .078, .5, .9]],
  shut: [['~', 0, .06, 4200, 2000, .09], ['card', .05, .5, .8], ['sheet', .056, .18, .8]],
  set: [['desk', 0, .9, 1.05], ['rubber', 0, .8, 1.1], ['shell', .004, .5, 1.05], ['chip', .012, .3, .95], ['metal', .006, .05, .8]], // 車を机に置く
  start: [['desk', 0, .9, .9], ['key', 0, .9, .6], ['sheet', .004, .5, .8], ['key', .09, .5, .9], ['^', .1, .34, 60, 210, .07], ['~', .1, .34, 500, 1500, .05]], // 電源を入れる
  stamp: [['desk', 0, 1.1, .95], ['card', 0, .9, .7], ['rubber', .002, .7, .9], ['key', .1, .2, .8]],
  // 走行
  wall: [['course', 0, .8, 1.25], ['chip', 0, .55, .9], ['shell', .003, .4, 1.1], ['metal', 0, .1, .9]],
  seam: [['course', 0, .7, 1.55], ['chip', 0, .22, .7]],
  land: [['course', 0, 1, .8], ['desk', 0, 1, 1], ['shell', .005, .7, .9], ['chip', .03, .45, .9], ['chip', .058, .3, 1.1], ['metal', .008, .09, .8]],
  tumble: [['shell', 0, .9, 1], ['desk', 0, .9, 1.2], ['chip', .012, .6, .8], ['metal', .004, .16, .8], ['chip', .05, .25, 1.1]],
  crash: [['course', 0, 1.2, .9], ['shell', 0, 1, .8], ['desk', 0, 1, .9], ['metal', .004, .3, .7], ['~', 0, .22, 2600, 900, .4], ['chip', .07, .5, 1], ['shell', .11, .5, 1.2], ['chip', .16, .35, .8]],
  // 組み立て
  pick: [['chip', 0, .5, .85], ['shell', .012, .22, 1.3]],
  put: [['desk', 0, .9, 1], ['chip', .002, .22, .8]],
  snap: [['chip', 0, .8, 1], ['chip', .02, .65, .8]],
  body: [['~', 0, .1, 900, 1600, .14], ['shell', .1, .9, 1], ['desk', .1, .6, 1.1], ['chip', .112, .9, .9], ['shell', .168, .5, 1.2], ['chip', .176, .9, 1.12]],
  motor: [['~', 0, .13, 2700, 1900, .2], ['metal', .13, .18, .62], ['shell', .13, .8, .82], ['desk', .13, .7, 1], ['chip', .146, 1, .85]],
  bat: [['~', 0, .09, 2200, 1500, .16], ['metal', .08, .14, .8], ['shell', .095, .6, .9], ['desk', .095, .9, .9], ['metal', .112, .2, .5], ['metal', .14, .09, .56]],
  gear: [0, 1, 2, 3, 4, 5].map(i => ['chip', i * .026, .26 + i * .03, 1.35 - i * .03]).concat([['chip', .19, 1, .95], ['shell', .192, .35, 1.3]]),
  tire: [['^', 0, .17, 430, 300, .3], ['~', 0, .16, 900, 600, .16], ['rubber', .17, 1.1, 1], ['chip', .172, .25, .7]],
  rim: [['~', 0, .1, 1500, 1100, .16], ['chip', .1, .95, .75], ['desk', .1, .5, 1.3], ['shell', .102, .4, 1.2]],
  shaft: [['~', 0, .2, 4200, 6400, .16], ['metal', .2, .26, 1], ['chip', .202, .5, .9]],
  axle: [['metal', 0, .22, 1.25], ['chip', .008, .5, 1.2]],
  roller: [['metal', 0, .14, 1.1], ['chip', .004, .75, .9], ['shell', .01, .3, 1.3]],
  screw: Array.from({ length: 9 }, (_, i) => ['^', i * .044, .03, 560 + i * 34, 700 + i * 40, .15 + i * .008]).concat(Array.from({ length: 9 }, (_, i) => ['chip', i * .044, .1, 1.3]), [['^', .4, .07, 1050, 1420, .3], ['chip', .47, .5, .8]]),
  plate: [['shell', 0, .85, 1.5], ['metal', 0, .1, .6], ['desk', 0, .4, 1.4], ['chip', .018, .4, 1]],
  sponge: [['~', 0, .1, 700, 500, .2], ['rubber', .08, .7, 1.2]],
  damp: [['metal', 0, .42, .43], ['desk', 0, .9, 1], ['metal', .055, .14, .47], ['chip', .06, .3, .8]],
  dial: [['chip', 0, .4, 1.25]],
  tape: Array.from({ length: 5 }, (_, i) => ['~', i * .15, .09, 3200 + i % 2 * 900, 2200, .22]), peel: Array.from({ length: 4 }, (_, i) => ['~', i * .17, .13, 1900, 5200, .26]),
  spray: [['~', 0, .42, 6800, 5600, .26], ['~', 0, .36, 3400, 3000, .1]],
  // カプセル
  tick: [['chip', 0, .35, 1.6], ['~', 0, .05, 5200, 4200, .1]],
  rattle: [['shell', 0, .5, 1.5], ['chip', .012, .6, .75], ['shell', .034, .34, 1.8], ['chip', .05, .4, .9], ['shell', .07, .24, 1.6]],
  roll: [['shell', 0, .8, 1.35], ['desk', 0, .5, 1.4], ['chip', .09, .6, .85], ['shell', .17, .4, 1.4], ['chip', .23, .3, .9], ['chip', .28, .18, .95]],
  charge: [['~', 0, .85, 300, 5200, .34], ['^', 0, .8, 180, 940, .16], ...Array.from({ length: 12 }, (_, i) => ['metal', .1 + i * .058, .05 + i * .014, .8 + i * .09])],
  pop: [['shell', 0, 1, 1.1], ['chip', 0, .9, .8], ['~', 0, .13, 1800, 3600, .3], ['metal', .05, .1, 1.3]],
  pop2: [['shell', 0, 1.1, .95], ['desk', 0, .9, 1], ['~', 0, .2, 1200, 5200, .42], ...[1, 1.26, 1.5].map((p, i) => ['metal', .04 + i * .07, .34, p])],
  pop3: [['desk', 0, 1.4, .7], ['course', 0, 1.2, .7], ['shell', 0, 1.1, .8], ['~', 0, .5, 700, 6200, .55], ...[.8, 1, 1.2, 1.6, 2, 1.6, 2, 2.4].map((p, i) => ['metal', .05 + i * .08, .5, p])],
  // 箱と袋
  whoosh: [['~', 0, .4, 700, 1900, .3]],
  staple: [['metal', 0, .3, 1.1], ['chip', 0, .5, 1.2], ['metal', .09, .24, 1.25], ['chip', .09, .5, 1.3], ['~', .13, .3, 1500, 1000, .2]],
  latch: [['chip', 0, 1, .8], ['shell', .004, .7, .8], ['chip', .055, .9, .7], ['course', .06, .5, 1.2], ['~', .1, .4, 600, 420, .11]],
  box: [['~', 0, .5, 480, 330, .24], ['~', .02, .45, 1500, 1200, .12], ['desk', .02, .3, 1.5]],
};
// 小さなパーツの音は、そのままでは走行音より弱いので持ち上げる
const LV = { key: .85, push: 1.05, drawer: .95, tab: .9, paper: .85, shut: .8, pick: 1.5, snap: 1.8, axle: 1.9, roller: 2, plate: 1.7, body: 1.15, shaft: 1.2, damp: 1.3, put: .9, sponge: .8 };
const SLOT = { fr: 'roller', rr: 'roller', fu: 'roller', ru: 'roller', ms: 'roller', fb: 'sponge', rb: 'sponge', stay: 'plate', euro: 'plate', flap: 'plate', stab: 'snap', rstab: 'snap', dampm: 'damp', dampf: 'damp', chassis: 'plate' };
export const fitSound = slot => SLOT[slot] || (FX[slot] ? slot : 'snap');

function synth(sr, L) {
  let end = .02; for (const q of L) end = Math.max(end, MAT[q[0]] ? q[1] + .42 : q[1] + q[2] + .03); const N = Math.ceil(end * sr), o = new Float32Array(N), T = 2 * Math.PI / sr;
  // 帯域を通した雑音。2次の共振で作る
  const band = (i0, n, f0, f1, Q, env) => { let y1 = 0, y2 = 0; for (let i = 0; i < n && i0 + i < N; i++) { const f = f0 + (f1 - f0) * i / n, r = Math.exp(-T * f / Q / 2), y = (Math.random() * 2 - 1) * (1 - r) * 2.2 + 2 * r * Math.cos(T * f) * y1 - r * r * y2; y2 = y1; y1 = y; o[i0 + i] += y * env(i); } };
  for (const q of L) {
    const i0 = Math.max(0, q[1] * sr | 0), M = MAT[q[0]];
    if (M) { const [, , g, p] = q; for (const [f, d, a] of M.m) { const w = T * f * p * (1 + (Math.random() - .5) * .02), D = d * sr, n = Math.min(N - i0, D * 7 | 0); for (let i = 0; i < n; i++) o[i0 + i] += Math.sin(w * i * (1 + .03 * Math.exp(-i / (sr * .004)))) * Math.exp(-i / D) * Math.min(1, i / (sr * .0004)) * a * g * .3; } const [f, d, a] = M.n, D = d * sr; band(i0, D * 6 | 0, f * p, f * p, 1.1, i => Math.exp(-i / D) * a * g * .8); }
    else { const [k, , d, f0, f1, g] = q, n = d * sr | 0, sh = i => Math.min(1, i / (n * .18)) * Math.min(1, (n - i) / (n * .35)); if (k === '~') band(i0, n, f0, f1, 1.6, i => sh(i) * g); else { let ph = 0; for (let i = 0; i < n && i0 + i < N; i++) { ph += (f0 + (f1 - f0) * i / n) * (1 + (Math.random() - .5) * .3) / sr; const s = ph % 1; o[i0 + i] += ((s < .2 ? s * 5 : 1 - (s - .2) * 1.25) * 2 - 1) * sh(i) * g * .5; } } }
  } return o;
}

export class Sound {
  constructor() { this.vol = .62; this.cars = []; this.bank = {}; this.music = new Music(); this.nth = 0; }
  boot() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume?.(); return; } try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } this.wire(this.ac); this.music.to = this.out; this.music.wire(this.ac);
    for (const k of ['key', 'drawer', 'push', 'tab']) this.wave(k); const L = Object.keys(FX), next = () => { const n = L.shift(); if (!n) return; this.wave(n); setTimeout(next, 90); }; setTimeout(next, 400); // 手が空いたときに、少しずつ焼いておく
  }
  wire(a) {
    this.ac = a; const c = a.createDynamicsCompressor(); c.threshold.value = -16; c.knee.value = 10; c.ratio.value = 5; c.attack.value = .003; c.release.value = .14; this.mix = a.createGain(); this.mix.gain.value = .9; this.out = a.createGain(); this.out.gain.value = this.gain(); // 重なっても割れないように、山の先だけを丸める
    const w = a.createWaveShaper(), k = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 3, v = Math.abs(x); k[i] = Math.sign(x) * (v < .6 ? v : .6 + .32 * Math.tanh((v - .6) / .32)); } w.curve = k; w.oversample = '2x'; const pre = a.createGain(); pre.gain.value = 1 / 3; this.mix.connect(c).connect(pre).connect(w).connect(this.out).connect(a.destination);
    const n = this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ルームの響き。短い残響をひとつだけ作り、みんなで使う
    const len = a.sampleRate * .8 | 0, r = a.createBuffer(2, len, a.sampleRate); for (let k = 0; k < 2; k++) { const e = r.getChannelData(k); let y = 0; for (let i = 0; i < len; i++) { y += (Math.random() * 2 - 1 - y) * .42; e[i] = y * Math.exp(-i / (a.sampleRate * .16)); } } this.room = a.createGain(); this.room.gain.value = .16; const v = a.createConvolver(); v.buffer = r; this.room.connect(v).connect(this.mix);
    // 三極モーターは1回転で6回、火花が切り替わる。ギヤは8枚歯の小さい方がかみ合う
    const wave = h => { const R = new Float32Array(33), I = new Float32Array(33); for (const k in h) { const p = k * 2.4; R[k] = Math.cos(p) * h[k]; I[k] = Math.sin(p) * h[k]; } return a.createPeriodicWave(R, I); }; this.wMotor = wave({ 1: .5, 2: .22, 3: .5, 6: 1, 9: .22, 12: .5, 18: .24, 24: .12, 30: .06 }); this.wGear = wave({ 1: 1, 2: .42, 3: .24, 4: .08 });
  }
  gain() { return this.vol * 1.25; }
  level(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(this.gain(), this.ac.currentTime, .03); }
  // 画面を離れたら止め、戻ったら続きから
  sleep(off) { const a = this.ac; if (!a) return; if (off) a.suspend?.(); else a.resume?.(); }
  ui(n, g = 1) { if (!this.ac) return; const k = n === 'tap' ? 'tap' + (this.nth = (this.nth + 1) % 3) : n; if (!this.music.tick(k, this.out, g, .985 + Math.random() * .03)) this.play({ ok: 'push', go: 'start', back: 'shut', open: 'paper', tab: 'tab' }[n] || 'key', .8); }
  start(n) {
    this.stop(); const a = this.ac; if (!a) return; const G = (v = 0) => { const g = a.createGain(); g.gain.value = v; return g; }, B = (t, f, q) => { const b = a.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
    for (let i = 0; i < n; i++) {
      const m = a.createOscillator(), w = a.createOscillator(), l = a.createOscillator(), s = a.createBufferSource(), bus = G(1.15), pan = a.createStereoPanner?.() || G(1), q = { m, w, l, s, bus, pan, mf: B('lowpass', 900, .9), mg: G(), wg: G(), lg: G(), lo: B('bandpass', 260, 1.1), lg2: G(), hi: B('bandpass', 1800, .8), hg: G(), hit: 0, det: (i * 37 % 11 - 5) * .0026, on: false };
      m.setPeriodicWave(this.wMotor); w.setPeriodicWave(this.wGear); s.buffer = this.noise; s.loop = true; m.connect(q.mf).connect(q.mg).connect(bus); w.connect(q.wg).connect(bus); l.connect(q.lg).connect(q.wg.gain); s.connect(q.lo).connect(q.lg2).connect(bus); s.connect(q.hi).connect(q.hg).connect(bus); bus.connect(pan); pan.connect(this.mix); pan.connect(this.room); m.start(); w.start(); l.start(); s.start(0, i * .31); this.cars.push(q);
    }
    for (const k of ['wall', 'seam', 'land', 'tumble', 'crash']) this.wave(k);
  }
  // slow: 時間の進み(1 = ふつう)。近づく車は高く、遠ざかる車は低く聞こえる。wait: スイッチを入れて手で押さえている
  update(race, cam, slow = 1, dt = .016, wait = false) {
    const a = this.ac; if (!a) return; const t = a.currentTime, eye = cam.position, X = cam.matrixWorld.elements, tr = race.track || race.cars[0]?.tr;
    race.cars.forEach((c, i) => {
      const q = this.cars[i]; if (!q) return; const S = c.spec, dx = c.x[0] - eye.x, dy = c.x[1] - eye.y, dz = c.x[2] - eye.z, d = Math.hypot(dx, dy, dz), v = Math.min(1, .5 / (d + .2)), dv = q.d === undefined ? 0 : (d - q.d) / Math.max(.004, dt); q.d = d;
      q.dop = (q.dop ?? 1) + ((Math.abs(dv) > 12 ? 1 : 1 / (1 + dv * .035)) - (q.dop ?? 1)) * .25; const set = (p, x, k = .03) => p.setTargetAtTime(x, t, k), free = wait && !c.power;
      if (q.pan.pan) set(q.pan.pan, Math.max(-.8, Math.min(.8, (dx * X[0] + dy * X[1] + dz * X[2]) / (d + .3))), .05);
      // スイッチを入れた直後は、空回りで一気に吹け上がる
      q.spool = free ? (q.spool || 0) + (1 - (q.spool || 0)) * Math.min(1, dt * 5) : 0; const om = free ? q.spool * S.vmax * 1.06 / S.r : c.om, live = !c.parked && (c.power || free), k = q.dop * (.4 + .6 * slow) * (1 + q.det), wheel = om / 6.283, rev = wheel * S.gear, load = free ? .5 : Math.min(3, c.amp || 0), n = Math.min(1, rev / 260);
      set(q.m.frequency, 8 + rev * k, .02); set(q.w.frequency, 20 + rev * 8 * k, .02); set(q.l.frequency, Math.max(1, wheel * k), .04); set(q.mf.frequency, 380 + rev * 7 + load * 420); set(q.mg.gain, live ? v * (.045 + .075 * n + load * .035) : 0, .035); const wg = c.parked ? 0 : v * n * (c.power || free ? .05 : .03) * (c.air ? 1.25 : 1); set(q.wg.gain, wg, .035); set(q.lg.gain, wg * .32, .04);
      const sp = c.parked ? 0 : c.speed, grass = tr?.surf?.[c.ci] && !c.out, touch = c.air ? .12 : 1, scr = Math.min(.16, (c.scrape || 0) * .05), rub = Math.min(.1, (c.rub || 0) * .012); set(q.lo.frequency, 190 + sp * 46); set(q.lg2.gain, v * touch * Math.min(.34, sp * (grass ? .06 : .045))); set(q.hi.frequency, 1100 + sp * 330 + (scr > .03 ? 900 : 0)); set(q.hg.gain, sp ? v * (touch * Math.min(.2, sp * (grass ? .008 : .02)) + scr + rub) : 0);
      // つなぎ目。前輪と後輪で2回鳴る
      const p = tr?.pid?.[c.ci]; if (p !== q.p) { if (q.p !== undefined && !c.out && !c.air && sp > .8 && v > .12) { const g = v * Math.min(.5, .12 + sp * .05); this.play('seam', g, 1, q.pan); this.play('seam', g * .8, .94, q.pan, .08 / sp / Math.max(.3, slow)); } q.p = p; }
      // 当たった瞬間だけを拾う。車の hit は少しずつ減るので、増えたときが新しい衝突
      const h = c.hit || 0; if (h > .45 && h > (q.h || 0) * 1.06 + .05 && t - q.hit > .055) { q.hit = t; const g = v * Math.min(1, .18 + h * .3); this.play(c.out ? 'tumble' : 'wall', g, .9 + Math.random() * .22 - Math.min(.12, h * .03), q.pan); } q.h = h;
      if (c.air) q.fly = Math.max(q.fly || 0, c.airT); else { if (q.fly > .06 && !c.out) { this.play('land', v * Math.min(1.1, .3 + q.fly * 2.6), 1.08 - Math.min(.2, q.fly * .5), q.pan); q.hit = t; } q.fly = 0; }
      if (c.out && !q.out) { q.out = 1; q.hit = t; this.play('crash', Math.max(.35, v) * 1.05, 1, q.pan); }
    });
  }
  wave(n) { const b = this.bank[n]; if (b) return b; const a = this.ac, d = synth(a.sampleRate, FX[n]); let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); if (top > .95) for (let i = 0; i < d.length; i++) d[i] *= .95 / top; const u = a.createBuffer(1, d.length, a.sampleRate); u.getChannelData(0).set(d); return this.bank[n] = u; }
  play(n, g = 1, rate = 1, to = this.mix, at = 0) { const a = this.ac; if (!a || !FX[n]) return; const s = a.createBufferSource(), k = a.createGain(); s.buffer = this.wave(n); s.playbackRate.value = rate; k.gain.value = g; s.connect(k).connect(to); if (to === this.mix) { const r = a.createGain(); r.gain.value = .45; k.connect(r).connect(this.room); } s.start(a.currentTime + at); }
  // 組み立てや開封の音
  // 押した物に合った音を鳴らす。押した結果の音(パーツがはまる音など)がすぐ鳴るときは、そちらに譲る
  tap(b) {
    const a = b.dataset.a || '', L = b.classList, n = /^(cup|dayrun|gprun|vsgo|again|netstart|tourrun|booth|ready|usego|recrun|labgo)$/.test(a) || L.contains('race1') ? 'go' : a === 'spot' ? 'spot' : /^(shut|leave|quit|labclose|back|undo|unpaint|boothskip|pickback)$/.test(a) || a === 'go' && b.dataset.v === 'home' ? 'back' : a === 'locked' ? 'no' : L.contains('go') || L.contains('spin') ? 'ok' : b.closest('#nav,.gtabs,.tabs,.stab') ? 'tab' : /^(more|cellsheet|savesheet|regopen|install|part|open)$/.test(a) || L.contains('crs') || b.closest('.hints,.chals,.list,summary') ? 'open' : /^(setvol|qual|cmp|brush|turncar|dial)$/.test(a) ? 'tog' : 'tap';
    this.pend = n; queueMicrotask(() => { if (this.pend) { this.ui(n); this.pend = null; } });
  }
  fx(n, g = 1) { this.pend = null; if (n === 'spin') return this.spin(); if (/^(tap|ok|go|back|no|open|tab|tog|spot)$/.test(n)) return this.ui(n, g); if (n === 'start') return this.ui('go', g); if (n === 'coin' || n === 'bag' || n === 'rip') { if (!this.music.tick(n === 'coin' ? 'buy' : n, this.out, g)) this.play(n === 'rip' ? 'whoosh' : 'key', .5 * g); return; } this.play(n, .85 * g * (LV[n] || 1), .95 + Math.random() * .1); }
  // 組み上がった車のスイッチを一瞬入れて、回るのを確かめる
  spin(rev = 235, len = .62) {
    const a = this.ac; if (!a) return; const t = a.currentTime, m = a.createOscillator(), w = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), h = a.createGain(); m.setPeriodicWave(this.wMotor); w.setPeriodicWave(this.wGear); f.type = 'lowpass'; f.frequency.value = 2100; m.connect(f).connect(g); w.connect(h).connect(g); h.gain.value = .5; g.connect(this.mix); g.connect(this.room);
    for (const [o, k] of [[m, 1], [w, 8]]) { o.frequency.setValueAtTime(12 * k, t); o.frequency.setTargetAtTime(rev * k, t, len > 1 ? .3 : .09); o.frequency.setTargetAtTime(10 * k, t + len, len > 1 ? .3 : .16); o.start(t); o.stop(t + len + 1.4); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .05); g.gain.setTargetAtTime(0, t + len, len > 1 ? .4 : .15); this.play('snap', .4, 1.2);
  }
  // 街を走る自分の車。x は画面の左右(-1..1)、k は大きさ
  toy(x, k) {
    const a = this.ac; if (!a) return; let q = this.car1; if (!q) { if (!k) return; q = this.car1 = { m: a.createOscillator(), w: a.createOscillator(), h: a.createGain(), f: a.createBiquadFilter(), g: a.createGain(), p: a.createStereoPanner?.() || a.createGain() }; q.m.setPeriodicWave(this.wMotor); q.w.setPeriodicWave(this.wGear); q.m.frequency.value = 148; q.w.frequency.value = 1184; q.h.gain.value = .3; q.f.type = 'lowpass'; q.f.frequency.value = 1500; q.g.gain.value = 0; q.m.connect(q.f); q.w.connect(q.h).connect(q.f); q.f.connect(q.g).connect(q.p).connect(this.out); q.m.start(); q.w.start(); }
    const t = a.currentTime; if (k !== q.k) { q.k = k; q.g.gain.setTargetAtTime(k * .02, t, .2); } if (!k) return; if (q.p.pan) q.p.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, x)), t, .08);
  }
  train() { const q = this.music.tick('train', this.music.amb || this.out, .55); this.tr = q; }
  go() { for (const f of [659, 880, 1319]) this.beep(f, .5); }
  bell() { for (const i of [0, .17, .34]) setTimeout(() => this.beep(1568, .09), i * 1000); }
  beep(f, d = .16) { const a = this.ac; if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.06, t); g.gain.setValueAtTime(.06, t + d); g.gain.linearRampToValueAtTime(0, t + d + .02); o.connect(g).connect(this.mix); o.start(); o.stop(t + d + .03); }
  stop() { for (const q of this.cars) { for (const k of ['m', 'w', 'l', 's']) try { q[k].stop(); } catch { } q.pan.disconnect(); } this.cars = []; }
}
