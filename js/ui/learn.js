// 基本の勉強の紙面。1項目ずつ: 説明 → どちらが勝つか予想 → 2台で走る → 結果と説明
import { LESSONS, lessonCars } from '../data/lessons.js';
const done = st => LESSONS.filter(l => st.learn?.[l.id]).length;
export const learnNext = l => LESSONS[LESSONS.indexOf(l) + 1];
export function learnHtml(st, { cur: l, part, snapCar, esc }) {
  const i = LESSONS.indexOf(l), C = l.drill ? null : lessonCars(l);
  return `<div class="in learn"><div class="head"><h1>基本の勉強</h1><button class="btn sub" data-a="go" data-v="home">終える</button></div>
<ol class="steps">${LESSONS.map((q, k) => `<li><button data-a="lesson" data-v="${q.id}" class="${q === l ? 'on' : ''} ${st.learn?.[q.id] ? 'ok' : ''}"><i>${k + 1}</i>${q.name}</button></li>`).join('')}</ol>
<section class="lesson"><small>${i + 1} / ${LESSONS.length}</small><h2>${l.name}</h2>${l.text.map(t => `<p>${t}</p>`).join('')}
${l.drill ? `<div class="go3"><button class="btn go" data-a="learngo" data-v="-1">練習する</button></div>` : `<h3>どちらが先にゴールするでしょう</h3><div class="pair">${C.map((m, k) => `<button data-a="learngo" data-v="${k}">${snapCar(m)}<span class="pt">${l.pic?.[k] ? part(...l.pic[k]) : ''}</span><b>${k ? '青' : '赤'}の車</b><span>${esc(l.name)}: ${esc(l.tag[k])}</span></button>`).join('')}</div><p class="s">違うのは「${esc(l.name)}」だけです。選ぶと、2台が走ります。</p>`}</section></div>`;
}
// 走り終えたあと
export function learnResult(st, l, { guess, cars, react, foul, sec }) {
  const nx = learnNext(l), end = done(st) === LESSONS.length, say = c => c.finished ? sec(c.finished) + '秒' : c.why === 'out' ? 'コースアウト' : c.why === 'flip' ? '横転' : '停止';
  const head = l.drill ? foul ? 'フライング' : `反応 ${react.toFixed(3)}秒` : guess === l.win ? '予想的中' : '予想はずれ';
  const main = nx ? `<button class="btn go" data-a="lesson" data-v="${nx.id}">次へ: ${nx.name}</button>` : `<button class="btn go" data-a="learnrace">最初のレースへ</button>`;
  return `<div class="in learn"><section class="lesson"><small>${l.name}</small><h2>${head}</h2>${l.drill ? '' : `<table><tr><th></th><th>${l.name}</th><th>結果</th></tr>${cars.map((c, k) => `<tr class="${k === l.win ? 'me' : ''}"><td>${k ? '青' : '赤'}</td><td>${l.tag[k]}</td><td class="n">${say(c)}</td></tr>`).join('')}</table>`}<p>${l.after}</p>${end && !nx ? '<p>基本はこれで終わりです。車は自宅で組みかえ、テスト走行で確かめられます。くわしい説明は「メニュー」の「ヘルプ」にあります。</p>' : ''}<div class="go3">${main}<button class="btn sub" data-a="learnagain">もう一回</button><button class="btn sub" data-a="go" data-v="home">終える</button></div></section></div>`;
}
export const learnSheet = () => `<div class="sheet" role="dialog" aria-label="基本の勉強"><header><h2>基本の勉強</h2><button data-a="shut">閉じる</button></header><div class="bd"><p>モーターやローラーの役割を、2台を走り比べながら覚えます。全${LESSONS.length}項目、5分ほどです。あとから「メニュー」でいつでも開けます。</p><div class="row"><button class="btn go" data-a="go" data-v="learn">始める</button><button class="btn sub" data-a="shut">あとで</button></div></div></div>`;
