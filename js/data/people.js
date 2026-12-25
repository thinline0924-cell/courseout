// ライバル。say は出走前の一言
export const PEOPLE = {
  kazu: { name: 'カズ坊', who: '小学4年生', body: 2, c1: 2, c2: 4, c3: 0, pat: 3, num: 4, say: 'モーターだけ替えた。調子はいいです。' },
  iin: { name: '委員長', who: '軽量化にこだわる', body: 6, c1: 3, c2: 1, c3: 1, pat: 1, num: 11, say: '0.1グラム単位で合わせてあります。' },
  tetsu: { name: '鉄さん', who: '溶接工。重量級の車が得意', body: 1, c1: 10, c2: 0, c3: 4, pat: 6, num: 88, say: '完走重視のセッティングだ。' },
  yoko: { name: 'ヨーコ', who: '美大生。塗装が得意', body: 4, c1: 7, c2: 9, c3: 3, pat: 4, num: 45, say: '今回の塗装は自信作。' },
  gen: { name: 'ゲン爺', who: '初代ブームからのファン', body: 8, c1: 5, c2: 3, c3: 0, pat: 2, num: 1, say: '昔から同じシャーシを使ってる。' },
  futago: { name: '双子のサト', who: 'スピードスペックの信者', body: 0, c1: 1, c2: 2, c3: 3, pat: 3, num: 22, say: '最高速なら負けない。' },
  tencho: { name: '店長', who: 'ツルヤ模型の店長', body: 5, c1: 6, c2: 4, c3: 3, pat: 5, num: 63, say: 'よろしくお願いします。' },
  champ: { name: '九条', who: '全国大会3連覇', body: 9, c1: 4, c2: 11, c3: 11, pat: 1, num: 99, say: 'よろしく。' },
};
export const LINEUP = [['kazu', 'gen'], ['kazu', 'gen'], ['kazu', 'iin'], ['kazu', 'yoko'], ['yoko', 'gen'], ['iin', 'kazu'], ['gen', 'tetsu'], ['kazu', 'tencho'], ['yoko', 'futago'], ['futago', 'iin'], ['tetsu', 'yoko'], ['gen', 'tencho'], ['iin', 'futago'], ['tetsu', 'champ'], ['futago', 'tencho'], ['iin', 'champ'], ['tencho', 'champ']];
