// デイリーチャレンジの紙面
import { DAILY, today, GOAL, goalText, MEDAL, PAY, okPart } from '../data/daily.js';
import { PACERS } from '../sim/pacer.js';
import { TABLES } from '../data/parts.js';
import { yen } from '../data/price.js';
const med = k => `<i class="med m${k}">${MEDAL[k] || 'まだ'}</i>`;
export function dailyHtml(st, key, { car, plan, purse, label, all, esc }) {
  const L = today(key), got = st.daily.key === key ? st.daily.got : {}, [, mo, da] = key.split('-').map(Number), ng = d => okPart(d, car, TABLES), gold = Object.values(st.hist).filter(v => v === 3).length;
  const card = d => { const bad = ng(d), g = got[d.id] || 0, b = st.dayBest[d.id]; return `<article class="chal"><div class="ct"><span>${d.tag}</span>${med(g)}</div><h2>${d.name}</h2><p>${d.note}</p>${d.pace ? `<ul>${d.pace.map(p => `<li><b>${PACERS[p].name}</b> ${PACERS[p].note}</li>`).join('')}</ul>` : ''}<div class="cp bp">${plan(d.code)}<small>${d.goal === 'laps' ? '止まるまで' : d.laps + '周'}</small></div><table>${[1, 2, 3].map(k => `<tr class="${g >= k ? 'ok' : ''}"><th>${MEDAL[k]}</th><td>${goalText(d, k)}</td><td class="n">${g >= k ? '受け取りずみ' : yen(PAY[k]) + (k === 1 ? '+チケット' : '')}</td></tr>`).join('')}</table>${b !== undefined ? `<p class="s">自分の記録 ${GOAL[d.goal][1](b)}${d.goal === 'beat' ? '着' : ''}</p>` : ''}${bad.length ? `<button class="btn" data-a="open" data-v="${bad[0]}">${label(bad[0])}を替える<small>決まりに合いません</small></button>` : `<button class="btn go" data-a="dayrun" data-v="${d.id}">チャレンジする</button>`}</article>`; };
  return `<div class="in day"><div class="head"><h1>デイリーチャレンジ</h1>${purse}</div><div class="head"><p>${mo}月${da}日の3つです。毎朝5時(日本時間)に入れかわり、何度でも挑戦できます。<br>同じ車なら、いつ走っても同じ記録になります。</p><button class="btn sub" data-a="go" data-v="garage">「${esc(car.name)}」を直す</button></div><div class="chals">${L.map(card).join('')}</div>
<h2>練習(賞金は出ません) ゴールド ${gold} / ${DAILY.length}</h2>${all ? `<div class="prac">${DAILY.map(d => { const bad = ng(d); return `<button data-a="${bad.length ? 'daybad' : 'dayrun'}" data-v="${d.id}"><span><small>${d.tag}</small><b>${d.name}</b></span>${med(st.hist[d.id] || 0)}</button>`; }).join('')}</div>` : `<button class="btn" data-a="dayall">これまでと、これからの${DAILY.length}種を見る</button>`}</div>`;
}
