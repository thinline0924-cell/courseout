// ライバル。say は出走前の一言
export const PEOPLE = {
  kazu: { name: 'カズ坊', who: '小四。説明書は読まない', body: 2, c1: 2, c2: 4, c3: 0, pat: 3, num: 4, say: 'モーターだけ替えた。あとは気合い。' },
  iin: { name: '委員長', who: '全パーツを量りに載せる', body: 6, c1: 3, c2: 1, c3: 1, pat: 1, num: 11, say: '0.1グラム単位で合わせてあります。' },
  tetsu: { name: '鉄さん', who: '溶接工。頑丈さが信条', body: 1, c1: 10, c2: 0, c3: 4, pat: 6, num: 88, say: '落ちない車が一番速いんだよ。' },
  yoko: { name: 'ヨーコ', who: '美大生。塗装に三週間', body: 4, c1: 7, c2: 9, c3: 3, pat: 4, num: 45, say: '傷がついたら泣くからね。' },
  gen: { name: 'ゲン爺', who: '初代ブームからの生き残り', body: 8, c1: 5, c2: 3, c3: 0, pat: 2, num: 1, say: '昔はコースなんぞ段ボールだった。' },
  futago: { name: '双子のサト', who: '双子の片割れ。回転型の信者', body: 0, c1: 1, c2: 2, c3: 3, pat: 3, num: 22, say: '回せば勝つ。飛んだら負け。それだけ。' },
  tencho: { name: '店長', who: '模型店の主。手加減なし', body: 5, c1: 6, c2: 4, c3: 3, pat: 5, num: 63, say: 'うちで買ったパーツで負けないでくれよ。' },
  champ: { name: '九条', who: '全国三連覇。口数は少ない', body: 9, c1: 4, c2: 11, c3: 11, pat: 1, num: 99, say: '……どうぞ、先に並べてください。' },
};
export const LINEUP = [['kazu', 'gen'], ['kazu', 'gen'], ['kazu', 'iin'], ['kazu', 'yoko'], ['yoko', 'gen'], ['iin', 'kazu'], ['gen', 'tetsu'], ['kazu', 'tencho'], ['yoko', 'futago'], ['futago', 'iin'], ['tetsu', 'yoko'], ['gen', 'tencho'], ['iin', 'futago'], ['tetsu', 'champ'], ['futago', 'tencho'], ['iin', 'champ'], ['tencho', 'champ']];
