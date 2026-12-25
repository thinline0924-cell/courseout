// グランプリの紙面。申し込み、途中経過、表彰
import { GP, GPT, gpOf, gpOpen, gpRank } from '../data/money.js';
import { PEOPLE } from '../data/people.js';
import { yen } from '../data/price.js';
const cname = (cs, id) => cs.find(c => c.id === id);
export const standings = (g, names, last) => `<table class="stand"><tr><th></th><th>名前</th><th>この回</th><th>合計</th></tr>${gpRank(g).map((s, p) => `<tr class="${s ? '' : 'me'}"><td class="big">${p + 1}</td><td>${names[s]}</td><td class="n">${last ? '+' + (last.find(q => q[0] === s)?.[1] ?? 0) : '―'}</td><td class="n"><b>${g.pts[s]}</b>点</td></tr>`).join('')}</table>`;
export function gpHtml(st, { plan, courses, esc, name, bad, ph, exam }) {
  const now = gpOf(st), names = now && [esc(name), ...now.foes.map(w => PEOPLE[w].name)];
  const legs = (g, k = -1) => `<ol class="legs">${g.L.map((id, i) => { const c = cname(courses, id); return `<li class="${i === k ? 'on' : i < k ? 'past' : ''}">${plan(c.code).html}<span><small>第${i + 1}戦${i < k ? ' 済み' : ''}</small><b>${esc(c.name)}</b><small>${c.laps}周</small></span></li>`; }).join('')}</ol>`;
  return `<div class="in"><div class="head"><h1>グランプリ</h1><button class="btn sub" data-a="go" data-v="race">コース別のレースへ</button></div><p>3つの会場を続けて走り、着順の点(${GPT.join('・')})の合計で決まります。途中でセッティングや電池を変更できます。</p>
${now ? `<section class="gpnow"><header><h2>${now.name}</h2><b>第${st.gp.leg + 1}戦</b></header>${legs(now, st.gp.leg)}${standings(st.gp, names, st.gp.last)}${bad ? exam : ''}<div class="row"><button class="btn go" data-a="gprun" ${bad ? 'disabled' : ''}>第${st.gp.leg + 1}戦を走る</button><button class="btn sub" data-a="go" data-v="garage">車を直す</button><button class="btn" data-a="gpquit">リタイアする</button></div></section>` : ''}
<div class="gps">${GP.map((g, i) => { const open = gpOpen(st, i), got = st.got['deco:' + g.cup]; return `<section class="gpx ${got ? 'got' : ''} ${open ? '' : 'shutg'}">${ph('deco-' + g.cup, 300, 220)}<div><h2>${g.name}</h2><p>${g.note}</p>${legs(g)}<table><tr><th>参加費</th><td class="n">${yen(g.fee)}</td></tr>${g.pay.map((y, k) => `<tr><th>${k + 1}位</th><td class="n">${yen(y)}${k ? '' : `とチケット${g.tix}枚${got ? '' : 'とカップ'}`}</td></tr>`).join('')}</table>${open ? `<button class="btn ${now ? '' : 'go'}" data-a="gpin" data-v="${g.id}" ${now || st.yen < g.fee ? 'disabled' : ''}>${st.gp?.id === g.id ? '出場中' : st.yen < g.fee ? '参加費が足りません' : '申し込む'}</button>` : `<button class="btn" disabled>${GP[i - 1].name}で優勝すると出られます</button>`}</div></section>`; }).join('')}</div></div>`;
}
