// 裏ステージの紙面。racePage と同じ並び(左に面の一覧、右に中身)
import { URA, uraStep } from '../data/ura.js';
import { PIECES } from '../sim/track.js';
export function uraHtml(st, { cur: c, plan, esc, yen, foes, snapCar, bad, exam, sec }) {
  const step = uraStep(st), P = plan(c.code), n = {}; for (const k of c.code) n[k] = (n[k] || 0) + 1; const best = st.best[c.id];
  return `<div class="in racep urap"><div class="head"><h1>裏ステージ</h1><button class="btn sub" data-a="go" data-v="race">レースへ戻る</button></div><p>全${URA.length}面。1つ優勝すると次へ進めます。路面・重力・水などの条件は、相手の車にも同じようにかかります。</p>
<div class="two"><div class="list">${URA.map((q, i) => i > step ? `<button class="crs lock" disabled><span class="noplan">${i + 1}</span><span><b>？？？</b><small>前の面で優勝すると開きます</small></span></button>` : `<button class="crs ${q === c ? 'on' : ''}" data-a="uragoto" data-v="${q.id}">${plan(q.code).html}<span><b>${i + 1}. ${esc(q.name)}</b><small>${q.cond[0]}${st.best[q.id] ? `<br>最速 ${sec(st.best[q.id])}秒` : ''}</small></span><i class="${st.won[q.id] ? 'won' : ''}">優勝</i></button>`).join('')}</div>
<div class="det"><div class="big">${P.html}</div><div class="t"><h2>${esc(c.name)}</h2><ul class="cond">${c.cond.map(t => `<li>${t}</li>`).join('')}</ul><p>${c.note}</p><div class="facts"><span>${P.t.length.toFixed(1)}m を ${c.laps}周</span>${Object.entries(n).filter(([k]) => !'SsLR'.includes(k)).map(([k, v]) => `<span>${PIECES[k].name} ${v}</span>`).join('')}</div><p>${st.won[c.id] ? '優勝ずみ' : `初優勝の賞金 <b>${yen(c.yen)}</b> とチケット2枚`}${best ? `。最速 ${sec(best)}秒` : ''}</p></div>
<div class="riv">${foes(c).map(r => `<div>${snapCar(r.m)}<b>${r.p.name}</b><p>${r.p.who}</p></div>`).join('')}</div>${bad ? exam : ''}<div class="go3"><button class="btn go" data-a="uragorun" ${bad ? 'disabled' : ''}>レース開始</button><button class="btn sub" data-a="go" data-v="garage">車を直す</button></div></div></div></div>`;
}
