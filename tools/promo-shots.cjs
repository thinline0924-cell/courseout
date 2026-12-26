// 宣伝映像の割り付け。at と len は小節。曲は 158BPM の4拍子
const BAR = 240 / 158, S = n => +(n * BAR).toFixed(4);
const YEL = '#f6c915', INK = '#14171a';
module.exports = { BAR, SEC: 30, shots: [
  // 1. 暗い所から明けて、並んだ部品だけを見せる
  { at: 0, len: 1.25, o: { k: 'build', m: { c1: 3, c2: 3, pat: 0 }, dur: S(1.25), hold: 99, fade: 1.2 } },
  // 2. 1つずつ組む。曲は静かなまま、音が少しずつ増える
  { at: 1.25, len: .75, o: { k: 'fit', m: { c1: 3, c2: 3, pat: 0 }, dur: S(.75), slot: 'motor', i: 0, t: .22, e: [-70, 78, 105], e2: [-58, 66, 92], a: [0, 6, 0], cap: ['パーツを選んで、組み立てる'], capAt: .2 } },
  { at: 2, len: .75, o: { k: 'fit', m: { c1: 3, c2: 3, pat: 0 }, dur: S(.75), on: ['motor'], slot: 'gear', i: 0, t: .2, gap: .12, speed: 1.2, e: [-55, 62, 92], e2: [-38, 56, 88], a: [0, 6, 0], cap: ['パーツを選んで、組み立てる'], capAt: -2 } },
  { at: 2.75, len: .75, o: { k: 'fit', m: { c1: 3, c2: 3, pat: 0 }, dur: S(.75), on: ['motor', 'gear', 'bat', 'axle', 'shaft'], slot: 'stay', i: 0, t: .3, speed: 1.1, e: [95, 62, 95], e2: [84, 56, 88], a: [-6, 8, 0], cap: ['パーツを選んで、組み立てる'], capAt: -2 } },
  { at: 3.5, len: .75, o: { k: 'fit', m: { c1: 3, c2: 3, pat: 0 }, dur: S(.75), on: ['motor', 'gear', 'bat', 'axle', 'shaft', 'stay'], slot: 'fr', i: 0, t: .42, speed: 1.1, e: [80, 34, 62], e2: [70, 30, 56], a: [0, 6, 0] } },
  { at: 4.25, len: .75, o: { k: 'fit', m: { c1: 3, c2: 3, pat: 0 }, dur: S(.75), on: ['motor', 'gear', 'bat', 'axle', 'shaft', 'stay', 'fr', 'rr', 'rim'], slot: 'tire', i: 0, gap: .1, t: .15, e: [70, 48, 150], e2: [55, 42, 138], a: [-28, 2, 0] } },
  { at: 5, len: 1.25, o: { k: 'paint', speed: 3, to: {}, cap: ['好きな色に塗る'] } },
  { at: 6.25, len: 1.25, o: { k: 'fit', dur: S(1.25), on: ['motor', 'gear', 'bat', 'axle', 'shaft', 'stay', 'fr', 'rr', 'rim', 'tire', 'stab', 'fu', 'ru', 'rb', 'fb', 'damp', 'euro'], slot: 'body', e: [215, 105, 190], e2: [200, 74, 178], a: [0, 24, 0], a2: [0, 16, 0], f: 30 } },
  // 3. 信号を待ち、青で走り出す。レースの曲はここから
  { at: 7.5, len: 2.5, o: { k: 'race', i: 5, grid: .01, go: S(1.5), lamp: [S(.5), S(.75), S(1)], green: [S(1.5), S(1.5) + .6] } },
  { at: 10, len: 1, o: { k: 'race', i: 5, t: 1.7, slow: .36, fix: { p: 6, e: [.62, .2, .5], k: .9, f: 40 }, cap: ['コース 26種'] } },
  { at: 11, len: .5, o: { k: 'race', i: 12, t: 1.72, slow: .85, lane: { n: -26, h: .11, f: 66, roll: 1 } } },
  { at: 11.5, len: .5, o: { k: 'race', u: 4, t: 4.2, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'] } },
  { at: 12, len: .5, o: { k: 'race', u: 6, t: 4.6, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'], capAt: -2 } },
  { at: 12.5, len: 2, o: { k: 'show', each: S(.5), cap: ['ボディ 53種'], list: [['mikoshi', '#e8b61c', '#c8352b'], ['yoiyami', '#efe9dc', '#5b2a9a'], ['taiga', INK, '#f07a28'], ['wadatsumi', '#0f3a4a', '#28c0c0']] } },
  { at: 14.5, len: 1, o: { k: 'race', i: 5, t: 3.4, mode: 4, pins: 1, cap: ['最大5人でオンライン対戦'] } },
  { at: 15.5, len: 1.5, o: { k: 'race', i: 15, t: 2.04, xm: { motor: 8, fth: 0 }, slow: [[0, .9], [.32, .26], [1.75, .26], [2.28, .75]], bare: 1, spot: { e: [4.1, .42, -7.2], r: .24, up: .02 } } },
  { at: 17, len: 2.75, o: { k: 'card', bg: YEL, title: .0001 } },
] };
