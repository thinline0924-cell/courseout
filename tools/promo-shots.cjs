// 宣伝映像の割り付け。at と len は小節。曲は 158BPM の4拍子
const BAR = 240 / 158, S = n => +(n * BAR).toFixed(4);
const YEL = '#f6c915', INK = '#14171a';
module.exports = { BAR, SEC: 30, shots: [
  { at: 0, len: 3, o: { k: 'build', dur: S(3), hold: S(1), fade: 1.1, speed: 1.2, cap: ['パーツを選んで、組み立てる'], capAt: S(1) + .3 } }, // はじめの1小節は暗い所から明けて、並んだ部品だけを見せる
  { at: 3, len: 3, o: { k: 'race', i: 5, grid: .01, go: S(2), lamp: [S(.5), S(1), S(1.5)], green: [S(2), S(2) + .6] } },
  { at: 6, len: 1, o: { k: 'race', i: 5, t: 1.7, slow: .36, fix: { p: 6, e: [.62, .2, .5], k: .9, f: 40 }, cap: ['コース 26種'] } },
  { at: 7, len: 1, o: { k: 'race', i: 12, t: 1.72, slow: .85, lane: { n: -26, h: .11, f: 66, roll: 1 } } },
  { at: 8, len: .5, o: { k: 'race', u: 4, t: 4.2, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'] } },
  { at: 8.5, len: .5, o: { k: 'race', u: 6, t: 4.6, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'], capAt: -2 } },
  { at: 9, len: 3, o: { k: 'show', each: S(.5), cap: ['ボディ 53種'], list: [['mikoshi', '#e8b61c', '#c8352b'], ['yoiyami', '#efe9dc', '#5b2a9a'], ['shiden', '#c8352b', '#f3ead2'], ['taiga', INK, '#f07a28'], ['ginmaku', '#e6d9b8', '#8c1420'], ['wadatsumi', '#0f3a4a', '#28c0c0']] } },
  { at: 12, len: 1.5, o: { k: 'paint', speed: 3.6, to: {}, cap: ['好きな色に塗る'] } },
  { at: 13.5, len: 1, o: { k: 'town', dur: S(1), t: 6 } },
  { at: 14.5, len: 1, o: { k: 'race', i: 5, t: 3.4, mode: 4, pins: 1, cap: ['最大5人でオンライン対戦'] } },
  { at: 15.5, len: 1.5, o: { k: 'race', i: 15, t: 2.04, xm: { motor: 8, fth: 0 }, slow: [[0, .9], [.32, .26], [1.75, .26], [2.28, .75]], bare: 1, spot: { e: [4.1, .42, -7.2], r: .24, up: .02 } } },
  { at: 17, len: 2.75, o: { k: 'card', bg: YEL, title: .0001 } },
] };
