// 裏ステージ。全国大会を走り終えると現れる。1つ勝つごとに、次が開く。COURSES とは別の並びにして、記録会やデイリーの番号をずらさない
import { URA_FOES } from './ura-foes.js';
export const URA = [
  { id: 'u1', name: '砂嵐の採石場', code: 'SsRRGsCHKLssLWsGLsRssssssLsssLsssLL', laps: 6, venue: 'quarry', sky: 'sand', env: { mu: .62, roll: .016, rough: .0008 }, cond: ['砂でタイヤがすべる', '路面が荒れている', '転がり抵抗が大きい'], note: '砂が路面に積もったコース。芝が2つあり、こぶとジャンプが続きます。', yen: 3000 },
  { id: 'u2', name: '台風の屋上', code: 'SsLLJrrCRLWsLsssLLRssssssLsssLss', laps: 6, venue: 'roof', sky: 'storm', env: { mu: .5, roll: .01, wx: -6, wz: 4, gust: 1 }, cond: ['路面がぬれている', '突風'], note: '風の向きと強さが変わり続けます。飛んでいるあいだに流されます。', yen: 4000 },
  { id: 'u3', name: '吹雪の尾根', code: 'SslLRlssWLURrCRHDssRLRsssRsssRR', laps: 6, venue: 'peak', sky: 'snow', env: { mu: .24, wz: -4, gust: .6 }, cond: ['路面が凍っている', '横風'], note: 'タイヤはほとんど食いつきません。のぼり坂の先に、こぶがあります。', yen: 5000 },
  { id: 'u4', name: '火口のふち', code: 'SsLssLClKRURrLJRDsWssRssssssRsssRR', laps: 6, venue: 'crater', sky: 'ember', env: { heat: .0024, drain: 9, rough: .0006 }, cond: ['モーターが熱でたれる', '電池の減りが9倍'], note: 'ジャンプのあとに立体交差とテーブルトップ。後半は熱で力が落ちます。', yen: 6000 },
  { id: 'u5', name: '海底 10m', code: 'SsWRsRHsssGWLLCsssssLsssssLssssLL', laps: 6, venue: 'reef', sky: 'sea', env: { air: 9, g: .72, wx: -.8, gust: .5 }, cond: ['水の抵抗が9倍', '浮力で軽くなる', '潮の流れ'], note: 'さんごの海の底。最高速が伸びないので、力の強さが物を言います。', yen: 8000 },
  { id: 'u6', name: '深海 6500m', code: 'SssWJLsUWsLsDLLCWsRsssRLRsssssssRR', laps: 6, venue: 'abyss', sky: 'deep', env: { air: 14, g: .6, wx: -1.2, wz: .8, gust: 1, volt: 1.12 }, cond: ['水の抵抗が14倍', '強い潮の流れ', '光が届かない'], note: '見えるのはライトの先だけ。テーブルトップのあとに立体交差があります。', yen: 10000 },
  { id: 'u7', name: '月の裏側', code: 'SsLsCrsrWLsWRsLLWsLsssRsLsssLsssRsLL', laps: 3, venue: 'lunar', sky: 'moon', env: { g: .3, air: 0 }, cond: ['重力が3分の1', '空気がない'], note: '月の重力は6分の1。足りないぶんをコースの磁石で補っても、一度浮くとなかなか下りてきません。空気がないので、ダウンフォースも効きません。', yen: 12000 },
  { id: 'u8', name: '軌道ステーション', code: 'SslCrGWrRlsLsLWWsRLRRssRLsRLRsssssssRR', laps: 3, venue: 'station', sky: 'orbit', env: { g: .2, air: .6, mu: .9, rough: .0002 }, cond: ['重力が5分の1', '床が細かくゆれる'], note: 'わずかな重力だけで走ります。ウェーブのたびに車が浮きます。', yen: 15000 },
  { id: 'u9', name: '事象の地平面', code: 'SsWsUJlGRRHLLCKlRLLWsDLCRsRsssssssLRsssssRR', laps: 3, venue: 'void', sky: 'hole', env: { g: 2.3, wx: 5, wz: -5, gust: 1, heat: .0012, drain: 6, rough: .0006 }, cond: ['重力が2.3倍', '向きの変わる力', '熱と電池の消耗', '路面のゆがみ'], note: '裏ステージの最終戦。全長30mをこえるコースに、すべての仕掛けがあります。', yen: 30000 },
];
export const URA_CUP = 'cup4';
// 全国大会を最後まで走ると現れる(順位は問わない)。勝った数だけ先へ進める
export const uraOpen = st => !!st && (st.gpWon?.zen !== undefined || !!st.got?.['deco:cup3']);
export const uraStep = st => { let n = 0; while (n < URA.length && st.won?.[URA[n].id]) n++; return n; };
export const uraCan = (st, id) => uraOpen(st) && URA.findIndex(c => c.id === id) <= uraStep(st);
export const foesAt = id => URA_FOES[id] || [];
