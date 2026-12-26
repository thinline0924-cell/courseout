// 宣伝映像の割り付け。at と len は小節。曲は 158BPM の4拍子
const BAR = 240 / 158, S = n => +(n * BAR).toFixed(4);
const YEL = '#f6c915', INK = '#14171a';
module.exports = { BAR, SEC: 30, shots: [
  { at: 0, len: 2, o: { k: 'build', dur: S(2), speed: 1.75, cap: ['パーツを選んで、組み立てる'], capAt: .3 } },
  { at: 2, len: 3, o: { k: 'race', i: 5, grid: .01, go: S(2), lamp: [S(.5), S(1), S(1.5)], green: [S(2), S(2) + .6] } },
  { at: 5, len: 1, o: { k: 'race', i: 5, t: 1.7, slow: .36, fix: { p: 6, e: [.62, .2, .5], k: .9, f: 40 }, cap: ['コース 26種'] } },
  { at: 6, len: 1, o: { k: 'race', i: 12, t: 1.72, slow: .85, lane: { n: -26, h: .11, f: 66, roll: 1 } } },
  { at: 7, len: .5, o: { k: 'race', u: 4, t: 4.2, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'] } },
  { at: 7.5, len: .5, o: { k: 'race', u: 6, t: 4.6, lane: { n: 34, h: .1, f: 62, up: .05 }, cap: ['海の底から、宇宙まで'], capAt: -2 } },
  { at: 8, len: 4, o: { k: 'show', each: S(.5), cap: ['ボディ 53種'], list: [['mikoshi', '#e8b61c', '#c8352b'], ['yoiyami', '#efe9dc', '#5b2a9a'], ['tsuchigumo', '#d42a7c', INK], ['shiden', '#c8352b', '#f3ead2'], ['taiga', INK, '#f07a28'], ['ginmaku', '#e6d9b8', '#8c1420'], ['kozou', '#1c8a4c', '#f3ead2'], ['wadatsumi', '#0f3a4a', '#28c0c0']] } },
  { at: 12, len: 1.5, o: { k: 'paint', speed: 3.6, to: {}, cap: ['好きな色に塗る'] } },
  { at: 13.5, len: 1, o: { k: 'town', dur: S(1), t: 6 } },
  { at: 14.5, len: 1, o: { k: 'race', i: 5, t: 3.4, mode: 4, pins: 1, cap: ['最大5人でオンライン対戦'] } },
  { at: 15.5, len: 1.5, o: { k: 'race', i: 12, t: 1.44, x: { motor: 10 }, slow: .24, bare: 1, cam: { e: [.31, .025, .17], a: [0, .02, 0], f: 42 } } },
  { at: 17, len: 2.75, o: { k: 'card', bg: YEL, title: .0001 } },
] };
