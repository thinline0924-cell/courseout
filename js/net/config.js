// claude.ai に置いたときの、このゲームのアドレス。招待のURLを作るのに使う(ページの中からは自分のアドレスが分からないため)
export const HOME = 'https://claude.ai/artifact/LXGae9fgLzpvBb63d5BVRu';
// 自分の場所(GitHub Pages など)に置いたときの、引き合わせの中継サーバー。
// 空なら PeerJS の公開サーバーを使う。自分で立てたなら { host: 'example.com', port: 443, path: '/', secure: true } のように書く
const OWN = {};
// 手元での確認用: http://localhost/?sig=9000 で、手元の中継サーバーにつなぐ
export const SIGNAL = () => { const m = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && location.search.match(/[?&]sig=(\d+)/); return m ? { host: 'localhost', port: +m[1], path: '/', secure: false, config: { iceServers: [] } } : OWN; };
export const STALE = 25000; // これだけ便りがなければ、いなくなったとみなす(ミリ秒)
export const invite = code => (window.claude?.use ? HOME : location.origin + location.pathname + (/[?&](net|sig)=/.test(location.search) ? location.search : '')) + '#r-' + code;
// みんなの記録を集める場所の住所。server/gas.gs を置いたなら 'https://script.google.com/macros/s/…/exec'、server/board.mjs なら 'https://example.com/board'。同じ場所で動かすなら空のまま
const BOARD = '';
export const ENDPOINT = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && +location.search.match(/[?&]board=(\d+)/)?.[1] ? `http://localhost:${location.search.match(/[?&]board=(\d+)/)[1]}/exec` : BOARD; // 手元での確認用: http://localhost/?board=9100
