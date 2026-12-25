import { buildTrack, inspect, autoClose, randomCourse, PIECES } from './sim/track.js';
import { Race } from './sim/race.js';
import { TABLES, DIALS, DEFAULT, PAINTS, PATTERNS, DYES, FINISH, assemble, sanitize, encode, decode, misfit } from './data/parts.js';
import { KITS, SHELF, CATS, PACKS, gives, has, grant, grantCar, sourceOf, slotKey } from './data/shop.js';
import { CAPS, TIER, SURE, TICKET, TEN, GOODS, SEATS, PURSE, isRare, capHas, plain, draw, cupPrize } from './data/prize.js';
import { shopHtml, purse, swatches } from './ui/goods.js';
import { look, cards, cardHtml } from './ui/hint.js';
import { REGS, PICK, SAY, terms, check, barred, fit, cleanReg } from './data/regs.js';
import { priceOf, total, yen } from './data/price.js';
import { FITS } from './data/fits.js';
import { tame } from './sim/tune.js';
import { COURSES } from './data/courses.js';
import { RIVALS } from './data/rivals.js';
import { PEOPLE } from './data/people.js';
import { Stage, CAMS } from './view/stage.js';
import { loadArt } from './view/boxes.js';
import { flushPaint, loadBody, loadAll } from './view/bodies.js';
import { morph } from './ui/morph.js';
import { LANE_COLORS, LANE_INK } from './view/world.js';
import { SLOTS } from './view/bench.js';
import { Party, course5, LATE, POINTS } from './net/party.js';
import { openLink, watchHall, newCode, readCode, kind } from './net/link.js';
import { invite } from './net/config.js';
import { door, lobby, WHY } from './ui/net.js';
import { Sound } from './ui/sound.js';
import { esc, partSvg, planSvg } from './ui/draw.js';

const $ = s => document.querySelector(s), main = $('#main'), hud = $('#hud');
const KEY = 'courseout.v1', snd = new Sound();
const START = [
  { name: '一号車', c1: 3, c2: 0, c3: 0 },
  { name: '黒縞', body: 2, chassis: 5, motor: 1, bat: 2, tire: 0, fr: 3, rr: 3, fth: 3, c1: 2, c2: 4, c3: 4, pat: 2, num: 8 },
  { name: '配達便', body: 5, chassis: 1, motor: 3, bat: 2, tire: 2, fr: 5, rr: 3, fth: 5, rh: 1, rb: 2, gap: 2, damp: 2, dpos: 1, c1: 3, c2: 0, c3: 1, pat: 5, num: 24 },
  { name: '夜行便', body: 9, chassis: 0, motor: 2, bat: 0, tire: 3, comp: 1, fr: 3, rr: 1, fth: 4, rh: 1, gear: 2, c1: 4, c2: 11, c3: 0, pat: 2, num: 3 },
];
const st = { cars: START.map(sanitize), cur: 0, own: [], won: {}, best: {}, course: 'c0', edit: 'Ss', cpu: true, p2: 1, p2code: '', got: {}, q: 'auto', qs: 0, nick: '', net: 'c0', reg: 'std', my: null, yen: 1500, tix: 3, miss: 0, free: '', look: { bench: 0, mat: 0, case: 0, deco: [] } };
// v2: コースを実寸(1マス540mm)に直した。前の自作コースは部品を足して同じ形に保つ
try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { Object.assign(st, d); if (!d.v) { const f = k => k.replace(/C/g, 'Cs').replace(/W/g, 'WW'); st.own = (d.own || []).map(c => ({ ...c, code: f(c.code) })); st.edit = f(d.edit || 'Ss'); st.best = {}; } st.cars = d.cars.map(c => c && sanitize(c)); } } catch { }
if (!st.cars[st.cur]) st.cur = st.cars.findIndex(Boolean);
st.v = 2; for (const c of st.cars) if (c) grantCar(st.got, c); // 組んである車の部品は開封ずみ
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
const car = () => st.cars[st.cur];
let view = 'home', pick = null, party = null, stage, run = null, tt;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); };
// ---- 賞金 ----
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pay = (n, t = 0) => { st.yen += n; st.tix += t; return `<p class="pay">賞金<b>${yen(n)}</b>${t ? `カプセル券<b>${t}枚</b>` : ''}<small>財布は${yen(st.yen)}${st.tix ? `、券は${st.tix}枚` : ''}</small></p>`; };
const kmh = v => (v * 3.6).toFixed(1), sec = t => t.toFixed(2);

// ---- 車庫 ----
const ROWS = [['body', 'ボディ'], ['chassis', 'シャーシ'], ['resin', 'シャーシの樹脂'], ['motor', 'モーター'], ['gear', 'ギヤ'], ['bat', '電池'], ['tire', 'タイヤ'], ['comp', 'ゴムの硬さ'], ['rim', 'ホイール'], ['shaft', '車軸'], ['axle', '軸受け'], ['fr', '前ローラー', 'fth', 'fw'], ['fu', '前の上段ローラー'], ['rr', '後ろローラー', 'rw', 'rth'], ['ru', '後ろの上段ローラー'], ['ms', '側面ローラー'], ['stab', 'スタビライザー'], ['euro', '可動バンパー'], ['stay', '補強板'], ['fb', '前ブレーキ'], ['rb', '後ろブレーキ', 'gap'], ['damp', 'マスダンパー', 'dpos'], ['flap', '振り子ダンパー']];
const LABEL = Object.fromEntries(ROWS);
const grams = p => () => p.g ? `${p.g}g` : '', roll = p => () => p.d ? `${p.g}g<br>回転抵抗 ${p.crr}` : '', cost = (k, i) => { const y = priceOf(k, i); return y ? `<b class="yen">${yen(y)}</b>` : ''; };
const figure = (k, p) => ({ body: () => `${p.g}g`, chassis: () => `軸間${p.wb}mm<br>${p.kit}g`, motor: () => { const q = TABLES.chassis[car().chassis].pos === 'mid' && p.two || [p.n, p.lt]; return `${(q[0] / 1000).toFixed(1)}千回転<br>${q[1].toFixed(1)}mN·m`; }, gear: () => `${p.r} : 1`, bat: () => `${p.v.toFixed(2)}V<br>内部抵抗 ${p.ri}Ω`, tire: () => `${p.g}g ×4`, comp: () => `摩擦 ${p.mu.toFixed(2)}`, rim: () => `1本 ${p.g > 0 ? '+' : ''}${p.g}g<br>固さ ${p.k.toFixed(2)}倍`, stay: () => p.g ? `${p.g}g<br>固さ ${p.k.toFixed(2)}倍` : '', resin: () => `重さ ${p.m.toFixed(2)}倍<br>駆動効率 ${p.e > 0 ? '+' : ''}${(p.e * 100).toFixed(1)}%`, shaft: () => `${p.g > 0 ? '+' : ''}${p.g}g<br>抵抗 ${p.l.toFixed(2)}倍`, axle: () => `${p.g > 0 ? '+' : ''}${p.g}g<br>抵抗 ${p.l.toFixed(2)}倍`, fr: roll(p), rr: roll(p), fu: roll(p), ru: roll(p), ms: roll(p), stab: grams(p), flap: grams(p), euro: grams(p), fb: () => p.mu ? `摩擦 ${p.mu}` : '', rb: () => p.mu ? `摩擦 ${p.mu}` : '', damp: () => p.g ? `${p.g}g` : '', }[k]?.() ?? '');
// 部品の写真は tools/photos.cjs で先に撮ってある。車の写真だけ、色が変わるのでその場で撮る
const PH = new Map(), ph = (n, w, h) => `<img alt="" decoding="async" width="${w}" height="${h}" ${PH.has(n) ? `src="${PH.get(n)}"` : `data-ph="${n}"`}>`;
const album = async f => { const { data } = await import(`../photo/${f}.js`); for (const [n, v] of Object.entries(data)) PH.set(n, 'data:image/webp;base64,' + v); for (const q of document.querySelectorAll('img[data-ph]')) if (PH.has(q.dataset.ph)) { q.src = PH.get(q.dataset.ph); q.removeAttribute('data-ph'); } };
const FILE = { fr: 'roller', rr: 'roller', fu: 'roller', ru: 'roller', ms: 'roller', fb: 'brake', rb: 'brake' }, photo = (k, p) => ph(`${FILE[k] || k}-${p.id}`, 76, 55);
const shots = new Map(), wants = new Map(), snapCar = m => { const s = assemble(m), k = Stage.key(s), u = shots.get(k); if (u) return `<img alt="" src="${u}">`; wants.set(k, s); return `<img alt="" data-car="${k}">`; };
const pic = (k, p, i) => k === 'body' ? snapCar({ ...car(), body: i }) : !p.g && /^(fb|rb|damp|stay|fu|ru|ms|stab|flap|euro)$/.test(k) ? partSvg(k, p) : photo(k, p);
let quiet = 0, busy = false; // 指が触れている間と、スクロールの直後は撮らない
const calm = () => { quiet = performance.now() + 220; }; for (const n of ['pointerdown', 'pointermove', 'wheel', 'touchmove']) addEventListener(n, calm, { passive: true, capture: true }); addEventListener('scroll', calm, { passive: true, capture: true });
const develop = async () => {
  if (busy || performance.now() < quiet) return; const L = [...main.querySelectorAll('img[data-car]')]; if (!L.length) return; const e = L.find(q => { const r = q.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }) || L[0], k = e.dataset.car, spec = wants.get(k);
  busy = true; try { if (!shots.has(k)) { shots.set(k, await stage.thumb(spec)); wants.delete(k); if (shots.size > 160) shots.delete(shots.keys().next().value); } for (const q of main.querySelectorAll('img[data-car]')) if (q.dataset.car === k) { q.src = shots.get(k); q.removeAttribute('data-car'); } } finally { busy = false; }
};
const put = (h, keep) => { if (keep) morph(main, h); else main.innerHTML = h; };
const goods = id => KITS.find(k => k.id === id) || PACKS.find(p => p.id === id), own = (slot, i) => slot === 'paint' || slot === 'pat' ? capHas(st.got, slot, i) : has(st.got, slot, i);
// カプセルの部品を持っていなければ、近い普通の部品へ替えて受け取る
const mineOnly = m => { const q = plain(m, st.got); return { m: { ...q.m, name: m.name }, n: q.n }; };
// 部品の枠(ランナー)。箱に入っている部品表と同じ、記号と番号で並べる
const RUNNERS = [['A', '外装', '#d7261e', ['body', 'paint']], ['B', '車台', '#3a3d43', ['chassis', 'resin', 'stay']], ['C', '動力', '#f6c915', ['motor', 'gear', 'bat', 'shaft', 'axle']], ['D', '足まわり', '#1749a0', ['tire', 'comp', 'rim']], ['E', 'ローラー', '#138a4b', ['fr', 'fu', 'rr', 'ru', 'ms']], ['F', '安定', '#6a3a96', ['stab', 'euro', 'fb', 'rb', 'damp', 'flap']]];
const runnerOf = k => RUNNERS.find(r => r[3].includes(k)), TAG = { ...LABEL, paint: '塗装', resin: '樹脂', rr: '後ローラー', fu: '前の上段', ru: '後の上段', ms: '側面', stab: 'スタビ', euro: '可動バンパー', flap: '振り子', rb: '後ブレーキ', damp: 'ダンパー', comp: 'ゴム' };
const BODYOF = { comp: 'tire', resin: 'chassis', paint: '' }, real = k => BODYOF[k] ?? k; // 一覧の項目 → 手に取れる部品
let grp = 'A', came = 'race'; // grp: 車庫で開いている分類。came: 走り終えたら戻る画面
let base = null, lent = false; // base: 替える前の数値。lent: 部品を替えるために一時的に外した
const stat = s => [['平地の最高速', s.vmax * 3.6, 1, 'km/h', 12, 42, 1], ['出だし', s.pull / 9.81, 2, 'G', 0, 1.6, 1], ['重さ', s.mass * 1000, 0, 'g', 80, 190, -1], ['重心の高さ', s.cg[1], 1, 'mm', 8, 24, -1]];
function gauges(s) { const B = base && pick ? stat(base) : null; return `<dl class="gauge">${stat(s).map(([n, v, d, u, a, b, good], i) => { const w = q => Math.max(3, Math.min(100, (q - a) / (b - a) * 100)).toFixed(1), o = B?.[i][1], df = B ? +(v - o).toFixed(d) : 0; return `<div><dt>${n}</dt><dd>${v.toFixed(d)}<small>${u}</small>${df ? `<em class="${df * good > 0 ? 'up' : 'dn'}">${df > 0 ? '+' : '−'}${Math.abs(df).toFixed(d)}</em>` : ''}</dd><i><b style="width:${w(v)}%"></b>${df ? `<u style="left:${w(o)}%"></u>` : ''}</i></div>`; }).join('')}</dl>`; }
// 部品代と、いま選んでいる規定に出られるか
const bill = m => { const r = rule(), L = check(m, r); return `<div class="bill"><span><small>部品代</small><b>${yen(total(m))}</b></span><button data-a="go" data-v="race" class="${L.length ? 'ng' : 'ok'}"><small>${esc(r.name)}</small><b>${L.length ? L[0][1] : '出られます'}</b></button></div>`; };
const foot = s => pick ? `<div class="foot">${gauges(s)}</div>` : `<div class="foot"><div class="row"><button class="btn" data-a="test">試しに走らせる</button><button class="btn go" data-a="go" data-v="race">レースへ</button></div></div>`;
const dial = k => { const [a, b, , u, n, t] = DIALS[k], v = car()[k]; return `<div class="line" style="grid-template-columns:1fr auto"><span><b>${n}</b><small>${t}</small></span><span class="step"><button data-a="dial" data-v="${k}" data-d="-1" aria-label="${n}を下げる">−</button><output>${v + u}</output><button data-a="dial" data-v="${k}" data-d="1" aria-label="${n}を上げる">＋</button></span></div>`; };
function garage(keep) {
  const m = car(), s = assemble(m), y = main.scrollTop; stage.showCar(s); if (stage.bench?.open) stage.bench.load(s);
  bay(); if (pick === 'paint') put(`${head('塗装')}<div class="block"><b>どこを塗るか</b><div class="chips where">${[['c1', '地の色'], ['c2', '柄の色'], ['c3', '差し色'], ...DYES].map(([k, n]) => `<button data-a="brush" data-v="${k}" class="${brush === k ? 'on' : ''}">${n}</button>`).join('')}</div>${swatches(brush, m[brush], own, brush[0] === 'k')}<p class="s" style="margin-top:6px">${brush[0] === 'k' ? m[brush] ? PAINTS[m[brush] - 1][1] : '元の色のまま' : PAINTS[m[brush]][1]}</p></div><div class="block"><b>仕上げ</b><div class="chips">${FINISH.map((p, i) => `<button data-a="equip" data-v="fin" data-i="${i}" class="${m.fin === i ? 'on' : ''}">${p}${own('fin', i) ? '' : `<small>${isRare('fin', i) ? 'カプセル' : '袋のまま'}</small>`}</button>`).join('')}</div></div><div class="block"><b>柄</b><div class="chips">${PATTERNS.map((p, i) => `<button data-a="${own('pat', i) ? 'paint' : 'locked'}" data-v="pat" data-i="${i}" class="${m.pat === i ? 'on' : ''}">${p}${own('pat', i) ? '' : '<small>カプセル</small>'}</button>`).join('')}</div></div><div class="line" style="grid-template-columns:1fr auto"><b>ゼッケン</b><span class="step"><button data-a="num" data-d="-1" aria-label="減らす">−</button><output>${m.num}</output><button data-a="num" data-d="1" aria-label="増やす">＋</button></span></div>`, keep);
  else if (pick) {
    const extra = ROWS.find(r => r[0] === pick).slice(2).filter(k => DIALS[k]);
    const dy = DYES.find(d => d[2].includes(pick)); put(`${head(LABEL[pick])}${extra.map(dial).join('')}${pick === 'fb' ? dial('gap') : ''}${pick === 'damp' ? `<div class="block"><b>付ける場所</b><div class="chips">${TABLES.dpos.map((p, i) => `<button data-a="equip" data-v="dpos" data-i="${i}" class="${m.dpos === i ? 'on' : ''}">${p.name}</button>`).join('')}</div></div>` : ''}${dy ? `<details class="block dye" ${dyeOpen ? 'open' : ''}><summary data-a="dyeopen"><b>${dy[1]}の色</b><i style="background:${m[dy[0]] ? PAINTS[m[dy[0]] - 1][0] : '#fff'}"></i>${m[dy[0]] ? PAINTS[m[dy[0]] - 1][1] : '元の色'}</summary>${swatches(dy[0], m[dy[0]], own, 1)}</details>` : ''}${pick === 'chassis' ? '<p class="block s">数値は、完成重量・軸間・トレッド・床からの高さ。大きいタイヤを付けると床から離れます。</p>' : pick === 'motor' ? '<p class="block s">数値は2.4Vで負荷をかけたときの回転数とトルク。</p>' : ''}${groups(pick).map(([h, l]) => (h ? `<h3 class="grp">${h}</h3>` : '') + l.map(i => { const p = TABLES[pick][i], no = misfit(m, pick, i), my = own(pick, i), bar = barred(rule(), pick, i); return `<button class="pick ${m[pick] === i ? 'on' : ''} ${my ? '' : 'shut'}" data-a="equip" data-v="${pick}" data-i="${i}" ${no ? 'disabled' : ''}>${pic(pick, p, i)}<span><b>${p.name}</b>${my ? '' : isRare(pick, i) ? '<i class="tag cp">カプセルから出ます</i>' : `<i class="tag">${pick === 'body' || sourceOf(pick, i).kind === 'kit' ? '箱' : '袋'}のまま。押すと開ける</i>`}${bar ? `<i class="tag bar">${rule().name}では、${bar}</i>` : ''}${p.trf ? `<small>トレッド 前${p.trf} 後${p.trr}mm / 床から${p.gh}mm / 全長${p.len}mm</small>` : ''}<p>${no || p.note}</p></span><em>${figure(pick, p)}${cost(pick, i)}</em></button>`; }).join('')).join('')}${foot(s)}`, keep);
  } else put(`<div class="cars">${Array.from({ length: 8 }, (_, i) => st.cars[i] ? `<button data-a="slot" data-i="${i}" class="${i === st.cur ? 'on' : ''}" aria-label="${i + 1}台目 ${esc(st.cars[i].name)}">${snapCar(st.cars[i])}<b>${esc(st.cars[i].name)}</b></button>` : `<button data-a="slot" data-i="${i}" class="none" aria-label="${i + 1}台目(空き。箱を開けて組む)"><span>＋</span><b>箱を開ける</b></button>`).filter((q, i) => st.cars[i] || i === st.cars.findIndex(c => !c) || i === st.cars.length).join('')}</div>
<div class="gtabs" role="tablist">${RUNNERS.map(([a, n, c]) => `<button role="tab" aria-selected="${a === grp}" data-a="grp" data-v="${a}" class="${a === grp ? 'on' : ''}" style="--c:${c}">${n}</button>`).join('')}</div>
${RUNNERS.filter(r => r[0] === grp).map(([a, , c, l]) => `<section class="runner n${l.length}" style="--c:${c}"><div>${l.map((k, i) => `<button class="tile ${l.length === 2 ? 'big' : ''}" data-a="open" data-v="${k}"><i>${a}${i + 1}</i>${k === 'paint' ? `<span class="cans">${[m.c1, m.c2, m.c3].map(c => `<u style="background:${PAINTS[c][0]}"></u>`).join('')}</span>` : pic(k, TABLES[k][m[k]], m[k])}<small>${k === 'paint' ? '塗装' : LABEL[k]}</small><b>${k === 'paint' ? `${PAINTS[m.c1][1]} ${m.fin ? FINISH[m.fin] : PATTERNS[m.pat]}` : TABLES[k][m[k]].name}</b></button>`).join('')}</div></section>`).join('')}
<div class="plate"><b class="no">${m.num}</b><label><small>車の名前</small><input id="carname" type="text" maxlength="12" value="${esc(m.name)}"></label><button data-a="code" class="${codeOpen ? 'on' : ''}">コード</button></div>${codeOpen ? codeBox(m) : ''}${gauges(s)}${bill(m)}${foot(s)}`, keep);
  main.scrollTop = keep ? y : 0;
  const on = main.querySelector('.cars .on'); if (on && !keep) on.parentNode.scrollLeft = on.offsetLeft - 90;
}
const head = n => { const r = runnerOf(pick), off = stage.bench?.off.has(real(pick)); return `<div class="ph" style="--c:${r[2]}"><button data-a="back">${off && lent && !stage.bench.act?.set.has(real(pick)) ? '取り付ける' : lent ? '完成' : '戻る'}</button><h2><i>${r[0]}${r[3].indexOf(pick) + 1}</i>${n}</h2></div>${r[3].length > 1 ? `<div class="sib">${r[3].map(k => `<button data-a="open" data-v="${k}" class="${k === pick ? 'on' : ''}">${TAG[k]}</button>`).join('')}</div>` : ''}`; };
// ---- 3Dの上に重ねる札とボタン ----
let laid = false; const bayEl = $('#bay'), tagEl = $('#tags');
function bay() {
  const m = car(), b = stage.bench; if (b) b.stay = !!pick && lent; const open = !!b?.open, thin = innerWidth <= 820 && innerHeight > innerWidth; const was = laid; laid = open && !pick; document.body.classList.toggle('laid', laid); if (was !== laid) layout(); if (b) { b.shape(thin); stage.aim(open && pick && (thin || !b.off.has(real(pick))) ? real(pick) : ''); } bayEl.hidden = tagEl.hidden = false; bayEl.classList.toggle('apart', open);
  bayEl.innerHTML = `<p class="ttl"><b>${esc(m.name || '名なし')}</b><span>${TABLES.body[m.body].name} / ${TABLES.chassis[m.chassis].name}</span></p><div class="tool"><button class="btn ${open ? 'go' : 'sub'}" data-a="${open ? 'close2' : 'apart'}">${open ? '組み立てる' : '分解する'}</button><small>${open ? '部品を押すと、替えられます' : '車の部品を押しても、外れます'}</small></div>`;
  const L = st.cars.filter(Boolean); if (view === 'home') bayEl.innerHTML = `<p class="ttl"><b>${esc(m.name || '名なし')}</b><span>${TABLES.body[m.body].name} / ${TABLES.chassis[m.chassis].name}</span></p>${L.length > 1 ? `<div class="swap"><button data-a="turncar" data-d="-1" aria-label="前の車">‹</button><span>${L.indexOf(m) + 1} / ${L.length}台目</span><button data-a="turncar" data-d="1" aria-label="次の車">›</button></div>` : ''}`;
  if (!open) bayEl.innerHTML += `<button id="casetag" data-a="case">部品箱<small>${kinds()} / ${PACKS.length}</small></button>`; room(); tagEl.innerHTML = open ? ['chassis', ...SLOTS].filter(k => k === 'chassis' || b.off.has(k)).filter(k => !(slim.matches && pick) || runnerOf(k) === runnerOf(pick)).map(k => { const r = runnerOf(k), no = k !== 'chassis' && !b.has(k); return `<button data-a="part" data-v="${k}" class="${real(pick || '') === k ? 'on' : ''} ${no ? 'no' : ''}" style="--c:${r[2]}">${no ? '＋' : ''}${TAG[k]}</button>`; }).join('') : ''; seatTags();
}
// 札どうしが重ならないように、近い物を少しずつ押し離してから置く
function seatTags() {
  if (tagEl.hidden || !tagEl.firstChild) return; const on = stage.bench?.wide > .9 && !stage.bench.act; tagEl.classList.toggle('on', on); if (!on) return; const [vw, vh] = stage.vis, t = stage.inset.t || 0, G = 3, B = [...tagEl.children].map(e => { const [x, y] = stage.where(e.dataset.v), w = e.tw ||= e.offsetWidth, h = e.th ||= e.offsetHeight; return { e, x: x - w / 2, y, w, h, m: 1 }; });
  const q = bayEl.querySelector('.tool')?.getBoundingClientRect(); if (q?.width) B.push({ x: q.left, y: q.top, w: q.width, h: q.height, m: 0 });
  for (let n = 0, hit = true; n < 40 && hit; n++) { hit = false; for (const a of B) if (a.m) { a.x = Math.max(5, Math.min(vw - a.w - 5, a.x)); a.y = Math.max(t + 16, Math.min(t + vh - a.h - 5, a.y)); }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + G, oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + G; if (ox <= .1 || oy <= .1) continue; hit = true; const s = a.m + b.m; if (oy < ox * 1.4) { const d = (a.y + a.h / 2 <= b.y + b.h / 2 ? 1 : -1) * oy / s; a.y -= d * a.m; b.y += d * b.m; } else { const d = (a.x + a.w / 2 <= b.x + b.w / 2 ? 1 : -1) * ox / s; a.x -= d * a.m; b.x += d * b.m; } } }
  for (const a of B) if (a.e) a.e.style.transform = `translate(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px)`;
}
// 作業机の部品箱に付ける札
const slim = matchMedia('(max-width:820px),(max-height:500px)'); // せまい画面では、部品箱の札は決まった隅に置く(CSS)
function seatCase() { const e = $('#casetag'); if (!e) return; if (slim.matches) { e.style.transform = e.style.visibility = ''; return; } const p = stage.caseAt(); e.style.visibility = p ? 'visible' : 'hidden'; if (p) e.style.transform = `translate(${Math.max(p[0], e.offsetWidth / 2 + 8).toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; }
const kinds = () => PACKS.filter(q => st.got[slotKey(q.slot, q.i)]).length;
let artFor = -1; function room() { const m = car(), k = KITS[m.body]; stage.room.fill(own, Object.keys(st.got).length, st.look.case); stage.room.style(st.look.bench, st.look.mat, st.look.deco); if (artFor === m.body) return; artFor = m.body; loadArt(stage, k).then(() => { if (artFor === m.body) stage.room.kit(k.id, stage.arts.get(k.id)); }); }
const work = f => { stage.work(f); if (view === 'garage') bay(); };
// 外した部品を戻してから次へ進む
const atCar = () => view === 'garage' || view === 'home';
const settle = async () => { if (!stage.bench?.open && !stage.bench?.busy) return; if (view === 'garage') { work(b => b.fitAll()); for (let i = 0; i < 40 && stage.bench.busy; i++, stage.bench.fast = 4) await new Promise(r => setTimeout(r, 70)); } else stage.bench.fitAll(); lent = false; };
function openPart(k) { const r = real(k), b = stage.bench; if (r && !b?.off.has(r)) { if (!b?.open) lent = true; work(q => q.take(r)); } base = assemble(car()); pick = k; grp = runnerOf(k)[0]; garage(); }
const groups = k => { const all = TABLES[k].map((_, i) => i); if (k !== 'chassis') return [['', all]]; const at = q => all.filter(i => TABLES.chassis[i].pos === q); return [['両軸モーターを真ん中に', at('mid')], ['モーターが前', at('front')], ['モーターが後ろ', at('rear')]]; };
let codeOpen = false, brush = 'c1', dyeOpen = false;
const codeBox = m => `<div class="block"><b>この車のコード</b><div class="row" style="flex-wrap:nowrap"><input id="mycode" type="text" readonly value="${encode(m)}"><button class="btn" data-a="copy" data-v="mycode">写す</button></div><p class="s" style="margin:8px 0">友だちに送ると、同じ車を組んで対戦できます。</p><div class="row" style="flex-wrap:nowrap"><input id="incode" type="text" placeholder="もらったコード" aria-label="もらったコード"><button class="btn sub" data-a="load">組む</button></div>${st.cars.filter(Boolean).length > 1 ? '<button class="btn" data-a="scrap" style="margin-top:12px">この車をばらす</button>' : ''}</div>`;

// ---- 最初の画面 ----
function home(keep) {
  const m = car(), R = rule(), c = course(), bad = check(m, R), rec = st.best[kase(c, R)], won = st.won[kase(c, R)], row = (a, v, cls, h, t) => `<button class="way ${cls}" data-a="${a}" ${v ? `data-v="${v}"` : ''}><b>${h}</b><small>${t}</small></button>`; stage.showCar(assemble(m)); bay();
  put(`<button class="next" data-a="quick"><span class="map">${plan(c.code).html}</span><span class="nx"><small>${won ? '優勝ずみのコース' : '次のレース'}</small><b>${esc(c.name)}</b><small>${esc(R.name)}・${c.laps}周${rec ? `・自己最速 ${sec(rec)}秒` : ''}</small></span><strong>${bad.length ? '車検に落ちています。直しに行く' : 'この車でレースする'}</strong></button>
<div class="ways">${row('go', 'race', '', 'コースを選ぶ', `${courses().length}会場、規定も変えられる`)}${row('go', 'garage', 'yel', '車をいじる', '部品、色、分解')}${row('go', 'net', 'blu', '通信対戦', '番号かURLで5人まで')}${row('go', 'shop', '', '店', '箱と袋を開けて部品を増やす')}</div>
<div class="less"><button data-a="test">試走</button><button data-a="go" data-v="vs">1台の端末で二人対戦</button><button data-a="go" data-v="edit">コース作り</button><button data-a="go" data-v="guide">手引き</button></div>`, keep);
}
// ---- レース選び ----
const courses = () => [...COURSES, ...st.own], course = () => courses().find(c => c.id === st.course) || COURSES[0];
const plans5 = new Map(), plan5 = code => { if (!plans5.has(code)) plans5.set(code, planSvg(code, { lanes: 5 })); return plans5.get(code); };
const plans = new Map(), plan = code => { if (!plans.has(code)) plans.set(code, planSvg(code)); return plans.get(code); };
// ---- 規定 ----
const rule = () => cleanReg(st.reg === 'own' ? { ...st.my, id: 'own' } : st.reg), kase = (c, r) => c.id + (r.id === 'std' ? '' : r.id === 'own' ? '@own' + Object.keys(PICK).filter(k => k !== 'rare' || r[k]).map(k => r[k]).join('.') : '@' + r.id);
const tuned = new Map(), tuneKey = (c, r, k) => c.code + kase(c, r) + '/' + k;
// 規定に合わせた相手の車。作りつけのコースと規定の組は先に計算してある。それ以外は、走らせる直前に試走して決める
function suit(c, r, k, m) { if (/^(std|open|hira)$/.test(r.id)) return m; const i = COURSES.indexOf(c), f = i >= 0 && FITS[r.id]?.[i]?.[k], u = tuned.get(tuneKey(c, r, k)); return f ? { ...decode(f), name: m.name } : u ? { ...u, name: m.name } : { ...(fit(m, r) || m), name: m.name }; }
async function tune(c, r) { if (/^(std|open|hira)$/.test(r.id) || (COURSES.includes(c) && FITS[r.id])) return; const t = buildTrack(c.code, 3); for (const [k, x] of base2(c).entries()) { const key = tuneKey(c, r, k); if (tuned.has(key)) continue; await new Promise(q => setTimeout(q, 0)); const y = tame(t, x.m, r, Math.min(3, c.laps), [[1, 9]], 1, 8); if (y) tuned.set(key, y.m); } }
const rivals = (c, r = rule()) => base2(c).map((x, k) => ({ ...x, m: suit(c, r, k, x.m) }));
const regBox = (sel, a) => `<div class="chips regs">${REGS.map(q => `<button data-a="${a}" data-v="${q.id}" class="${sel === q.id ? 'on' : ''}">${q.name}</button>`).join('')}<button data-a="${a}" data-v="own" class="${sel === 'own' ? 'on' : ''}">自分で決める</button></div>`;
const regEdit = r => `<div class="redit">${Object.keys(PICK).map(k => `<div><span>${SAY[k][0]}</span><span class="step"><button data-a="regn" data-v="${k}" data-d="-1" aria-label="${SAY[k][0]}を前へ">−</button><output>${SAY[k][1](r[k])}</output><button data-a="regn" data-v="${k}" data-d="1" aria-label="${SAY[k][0]}を次へ">＋</button></span></div>`).join('')}</div>`;
const exam = (m, r, v) => { const L = check(m, r); return `<div class="exam ${L.length ? 'ng' : 'ok'}"><b>車検 ${L.length ? '不合格' : '合格'}</b><span>${esc(m.name)} ${yen(total(m))}・${(assemble(m).mass * 1000).toFixed(0)}g・ローラー${4 + [m.fu, m.ru, m.ms].filter(Boolean).length * 2}個</span>${L.length ? `<ul>${L.map(([k, t]) => `<li>${t}${k && v !== 'p2' ? `<button data-a="mend" data-v="${k}">${LABEL[k]}を替える</button>` : ''}</li>`).join('')}</ul>${v === 'p2' ? '' : fit(m, r) ? `<button class="btn sub" data-a="fitcar" data-v="${v}">規定に合わせた車を組む</button>` : '<p>この規定の組み合わせに合う車は、組めません。規定をゆるめてください。</p>'}` : ''}</div>`; };
const base2 = c => { const i = COURSES.indexOf(c), r = i >= 0 ? RIVALS[i] : RIVALS[5]; return r.map(([w, code]) => ({ p: PEOPLE[w], w, m: { ...decode(code), name: PEOPLE[w].name } })); };
function racePage(keep) {
  const R = rule(), rec = q => st.best[kase(q, R)], c = course(), P = plan(c.code), n = {}; for (const k of c.code) n[k] = (n[k] || 0) + 1;
  put(`<div class="in"><div class="head"><h1>レース</h1><div class="row"><button class="btn" data-a="go" data-v="edit">コース作り</button><button class="btn sub" data-a="go" data-v="vs">1台の端末で二人対戦</button><button class="btn blu" data-a="go" data-v="net">通信対戦 5人まで</button></div></div><section class="rules"><h2>規定を選ぶ</h2>${regBox(st.reg, 'reg')}<div class="rbody"><div><h3>${esc(R.name)}</h3><p>${R.note || '下の＋と−で、項目ごとに決めてください。通信対戦でも同じ規定が使えます。'}</p>${R.id === 'own' ? '' : `<div class="facts">${terms(R).map(t => `<span>${t}</span>`).join('')}</div>`}</div>${exam(car(), R, 'race')}</div>${R.id === 'own' ? regEdit(R) : ''}</section><div class="two"><div class="list">${courses().map(q => `<button class="crs ${q === c ? 'on' : ''}" data-a="course" data-v="${q.id}">${plan(q.code).html}<span><b>${esc(q.name)}</b><small>1周 ${plan(q.code).t.length.toFixed(1)}m を ${q.laps}周${rec(q) ? `<br>自己最速 ${sec(rec(q))}秒` : ''}</small></span>${COURSES.includes(q) ? `<i class="${st.won[kase(q, R)] ? 'won' : ''}">優勝</i>` : ''}</button>`).join('')}</div>
<div class="det"><div class="big">${P.html}</div><div class="t"><h2>${esc(c.name)}</h2><div class="facts"><span>全長 ${(P.t.length * c.laps).toFixed(0)}m</span>${Object.entries(n).filter(([k]) => !'SsLR'.includes(k)).map(([k, v]) => `<span>${PIECES[k].name} ${v}</span>`).join('')}</div><p>${esc(c.note || '自作コース。')}${P.t.lcs % 3 ? '' : ' レーンが入れ替わらないので、内側が有利です。'}</p></div>
<div class="riv">${rivals(c).map(r => `<div>${snapCar(r.m)}<b>${r.p.name}</b><p>${r.p.who}</p></div>`).join('')}</div><div class="go3"><button class="btn go" data-a="cup" ${check(car(), R).length ? 'disabled' : ''}>この二人と勝負</button><button class="btn" data-a="test2">試走</button></div></div></div></div>`, keep);
}
const p2car = () => { const d = st.p2code && decode(st.p2code); return d ? { ...d, name: '挑戦者' } : st.cars[st.p2] || car(); };
function vsPage(keep) {
  const R = rule(), out = check(car(), R).length || check(p2car(), R).length;
  const side = (n, sel, m, a) => `<section><h2>${n}</h2><div class="c">${snapCar(m)}<b>${esc(m.name)}</b>${exam(m, R, a === 'p2' ? 'p2' : 'vs')}<div class="chips" style="margin-top:8px">${st.cars.map((c, i) => c ? `<button data-a="${a}" data-i="${i}" class="${sel === i ? 'on' : ''}">${esc(c.name)}</button>` : '').join('')}</div>${a === 'p2' ? `<p class="s" style="margin:12px 0 4px">車のコードで呼ぶ</p><div class="row" style="flex-wrap:nowrap"><input id="p2code" type="text" value="${esc(st.p2code)}" aria-label="相手の車のコード"><button class="btn sub" data-a="p2load" style="padding:0 12px">呼ぶ</button></div>` : ''}</div></section>`;
  put(`<div class="in"><h1>二人で対戦</h1><p style="margin-top:8px">${esc(course().name)}を${course().laps}周。スタートは青信号で早押し。左の人は画面左かFキー、右の人は画面右かJキー。</p><section class="rules"><h2>規定を選ぶ</h2>${regBox(st.reg, 'reg')}<p>${esc(R.name)}: ${terms(R).join('、')}</p></section><div class="vs">${side('左の人', st.cur, car(), 'p1')}${side('右の人', decode(st.p2code) ? -1 : st.p2, p2car(), 'p2')}</div><div class="row" style="margin-top:18px"><div class="chips"><button data-a="cpu" class="${st.cpu ? 'on' : ''}">${esc(rivals(course())[1].p.name)}も混ぜる</button></div><button class="btn go" data-a="vsgo" ${out ? 'disabled' : ''}>コースに並べる</button><button class="btn" data-a="go" data-v="race">コースを選び直す</button></div></div>`, keep);
}

// ---- 走らせる ----
let arming = false;
async function launch(mode, net) {
  if (atCar() || view === 'race' || view === 'vs' || view === 'net') came = view;
  if (arming) return; arming = true; await settle(); if (net) show('net'); toast('コースを組み立てています'); try { if (mode === 'cup' || (mode === 'vs' && st.cpu)) await tune(course(), rule()); await Promise.all((net ? net.grid.map(g => g.m) : [car(), p2car(), ...rivals(course()).map(r => r.m)]).map(m => loadBody(TABLES.body[m.body].id))); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); await start(mode, net); } finally { arming = false; }
}
async function start(mode, net) {
  const c = net ? net.course : course(), t = buildTrack(c.code, net ? 5 : 3), rv = net ? [] : rivals(c); let e;
  if (net) e = net.grid.map(g => ({ m: { ...g.m, name: g.n }, by: !g.i ? 'cpu' : g.i === party.link.me ? 'p1' : 'net', lane: g.l }));
  else if (mode === 'test') e = [{ m: car(), by: 'auto', lane: 1 }];
  else if (mode === 'vs') { e = [{ m: car(), by: 'p1' }, { m: p2car(), by: 'p2' }]; if (st.cpu) e.push({ m: rv[1].m, by: 'cpu' }); }
  else e = [{ m: car(), by: 'p1' }, ...rv.map(r => ({ m: r.m, by: 'cpu'}))];
  const lanes = [0, 1, 2].sort(() => Math.random() - .5); e.forEach((x, i) => { x.lane ??= mode === 'cup' && c.id === 'c0' ? i : lanes[i]; });
  const race = new Race(t, e.map(x => ({ spec: assemble(x.m), lane: x.lane })), c.laps, net ? net.seed : (Math.random() * 1e6) | 0); for (let i = 0; i < 400; i++) race.step();
  run = { mode, net, reg: net ? null : rule(), c, t, e, race, phase: 'grid', clock: 0, speed: 1, lit: 0, hudT: 0, wait: true }; const me = run; view = 'run';
  $('#top').hidden = main.hidden = bayEl.hidden = tagEl.hidden = true; hud.hidden = false; const built = stage.openRace(t, race, c); stage.hudInset = innerWidth < 700 ? { t: Math.max(205, 24 + e.length * 34), b: 64 } : { t: 60, b: 50 }; stage.gridInset = mode === 'test' ? {} : innerHeight > innerWidth ? { b: Math.min(330, innerHeight * .4), t: 40 } : innerHeight < 500 ? {} : { b: 210 }; layout(); snd.start(e.length); for (const m of stage.cars) m.visible = true;
  const mp = planSvg(c.code, { lanes: t.lanes, extra: e.map((x, i) => `<circle id="dot${i}" r="22" fill="${LANE_COLORS[x.lane]}"/>`).join('') }); run.k = mp.k;
  hud.innerHTML = `<div id="names">${e.map((x, i) => `<span id="nm${i}" class="${x.by === 'p1' || x.by === 'auto' ? 'me' : ''}" style="--c:${LANE_COLORS[x.lane]};--i:${LANE_INK[x.lane]}">${x.by === 'p1' && mode !== 'vs' ? 'あなた' : esc(x.m.name)}</span>`).join('')}</div><div id="lanes" style="height:${e.length * 34}px">${e.map((x, i) => `<div id="ln${i}" class="${x.by === 'p1' || x.by === 'auto' ? 'me' : ''}"><em></em><i style="background:${LANE_COLORS[x.lane]};color:${LANE_INK[x.lane]}">${x.lane + 1}</i><b>${esc(x.m.name)}</b><span></span></div>`).join('')}</div><div id="clock"><b></b><span>0.00</span></div><div id="mini">${mp.html}</div><div id="kmh"><b>0.0</b><small>km/h</small><p></p></div><p id="call"></p><div id="sig" hidden><div>${'<i></i>'.repeat(3)}<i class="g"></i></div></div><div id="push"></div><div id="flash"></div><div id="ctl"><button data-a="quit">やめる</button><button data-a="cam">カメラ:${CAMS[stage.camMode]}</button>${net ? '' : '<button data-a="fast">1倍速</button>'}<button data-a="snd">音:${snd.on ? 'あり' : 'なし'}</button></div>`;
  hud.className = 'n' + e.length + ' ' + mode; const mi = e.find(x => x.by === 'p1'); if (mode === 'test') { green(); } else $('#push').innerHTML = net ? '<p>全員がそろうのを待っています</p>' : `<div class="brief"><p>${mode === 'vs' ? '二人とも、自分の側のボタンを使います' : `あなたの車は<b style="background:${LANE_COLORS[mi.lane]};color:${LANE_INK[mi.lane]}">${mi.lane + 1}レーン</b>`}</p><ol><li>${lampSvg(3)}<b>赤のあいだは待つ</b></li><li>${lampSvg(4)}<b>青ですぐ押す</b></li></ol><button data-a="ready">スタート位置につく</button></div>`;
  await built; me.wait = false;
}
const lampSvg = n => `<svg viewBox="0 0 132 36" aria-hidden="true"><rect width="132" height="36" fill="#17181c"/>${[0, 1, 2, 3].map(i => `<circle cx="${18 + i * 32}" cy="18" r="12" fill="${n === 4 ? i === 3 ? '#1fd04a' : '#3a2222' : i < n ? '#ff2a1c' : i === 3 ? '#1d3322' : '#3a2222'}"/>`).join('')}</svg>`;
// 信号: 立体の信号と、画面の大きな信号を同時に点ける。n = 0〜3 が赤、4 が青
function lamps(n) { stage.gate.userData.set(n); const e = $('#sig'); if (!e) return; e.hidden = false; e.className = n === 4 ? 'go' : ''; [...e.firstChild.children].forEach((q, i) => { q.classList.toggle('on', n === 4 ? i === 3 : i < n && i < 3); }); }
function signal(hold) { run.phase = 'signal'; run.clock = 0; run.go = hold || 2.4 + .5 + Math.random() * 1.3; lamps(0); $('#push').innerHTML = run.e.map((x, i) => x.by[0] === 'p' ? `<button class="wait ${x.by}" data-p="${i}">まだ押さない<small>${run.mode === 'vs' ? esc(x.m.name) + (x.by === 'p1' ? '(F)' : '(J)') : '青になるまで待つ'}</small></button>` : '').join(''); }
const goNow = () => { lamps(4); $('#flash').className = 'on'; snd.go(); document.querySelectorAll('#push button').forEach((b, i) => { if (b.disabled) return; b.classList.remove('wait'); b.classList.add('lit'); b.innerHTML = `今だ、押せ！<small>${run.mode === 'vs' ? (b.classList.contains('p1') ? '左の人(F)' : '右の人(J)') : '画面のどこでも'}</small>`; }); };
// 反応の速さに札を付ける
const RANK = [[.17, '神業'], [.25, '好スタート'], [.38, 'まずまず'], [.7, '出おくれ'], [9, '大出おくれ']], rankOf = t => RANK.find(r => t < r[0])[1];
let downAt = 0; for (const n of ['pointerdown', 'keydown']) addEventListener(n, e => { downAt = e.timeStamp; }, true); // 押した時刻は、処理が遅れてもずれないように出来事の側から取る
// 通信対戦: 青になってから押すまでを自分の端末で測って送り、全員ぶんそろったところで一斉に走り出す
function netGreen() { const R = run; R.phase = 'react'; R.clock = 0; R.gt = 0; goNow(); const x = R.e.find(q => q.by === 'p1'); if (x.foul) return netPress(.45); }
function netPress(t) { const R = run, x = R.e.find(q => q.by === 'p1'); if (x.react) return; x.react = t; party.react(t); netWait(); }
function netWait() { if (run?.phase !== 'react' || !run.e.find(q => q.by === 'p1').react) return; const r = party.reacted(); $('#push').innerHTML = `<div class="rts"><b>反応</b>${run.e.map((x, i) => ({ x, t: r[i] })).sort((a, b) => (a.t ?? 9) - (b.t ?? 9)).map(({ x, t }) => `<span class="${x.by === 'p1' ? 'me' : ''}"><i style="background:${LANE_COLORS[x.lane]}"></i>${esc(x.m.name)}<em>${t === null ? '待っています' : x.foul ? 'フライング' : t >= LATE ? '出遅れ' : t.toFixed(3) + '秒'}</em></span>`).join('')}</div>`; }
function netRun(delays) { const R = run; if (!R?.net || R.phase === 'race') return; R.phase = 'race'; R.clock = 0; lamps(4); R.race.start(delays); R.e.forEach((x, i) => { x.react = delays[i]; }); }
function green() { if (run.net) return netGreen(); run.phase = 'race'; run.clock = 0; if (run.mode === 'test') stage.gate.userData.set(4); else goNow(); run.race.start(run.e.map(x => x.by === 'cpu' ? .16 + Math.random() * .16 : x.by === 'auto' ? 0 : x.foul ? .45 : 1.6)); }
function press(i) {
  const x = run?.e[i], b = document.querySelector(`#push [data-p="${i}"]`); if (!x || !b || b.disabled) return;
  if (run.phase === 'signal') { x.foul = true; b.disabled = true; b.className += ' bad'; b.innerHTML = '早すぎた！<small>フライング。0.45秒おくれて発進</small>'; snd.beep(160, .3); }
  else if (run.phase === 'react') netPress(run.gt ? Math.max(.1, (Math.min(downAt, performance.now()) - run.gt) / 1000) : .15);
  else if (run.phase === 'race') { const r = run.race.t; if (r < run.race.cars[i].release) run.race.cars[i].release = r; x.react = r; b.disabled = true; b.classList.remove('lit'); b.innerHTML = rankOf(r) + `<small>反応 ${sec(r)}秒</small>`; }
}
const byKey = p => run?.e.findIndex(x => x.by === p);
let last = 0, avg = 1 / 60, sim = 0;
// コマの間隔はばらつくので、ならした時間で動かす(ずれは少しずつ戻す)
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; let dt = raw / 1000; if (!(dt > 0) || dt > .25) { dt = avg; sim = 0; } avg += (Math.min(dt, .05) - avg) * .12; sim += dt - avg; const c = Math.max(-avg * .4, Math.min(avg * .4, sim * .1)); sim -= c; dt = Math.min(.05, avg + c); if (Math.abs(sim) > .1) sim = 0;
  if (run && view === 'run') { if (!run.wait) tick(dt, raw); } else { if (atCar() || view === 'open' || view === 'case' || view === 'fit') stage.render(dt, raw); if (view !== 'open') develop(); }
}
function tick(dt, raw) {
  const R = run, race = R.race; R.clock += dt; R.sk ??= 1; const mine = R.e.findIndex(x => x.by === 'p1' || x.by === 'auto');
  if (R.phase === 'signal') { const n = Math.min(3, Math.floor(R.clock / .8)); if (n > R.lit) { R.lit = n; lamps(n); snd.beep(440); } if (R.clock >= R.go) green(); }
  if (R.net && R.phase === 'grid') { R.shown = (R.shown || 0) + 1; if (R.shown === 5) party?.loaded(); } // 数コマ描けてから「並べ終わった」と知らせる(最初の1枚は時間がかかる)
  if (R.phase === 'react') { if (!R.gt) R.gt = performance.now(); /* 青が画面に出たあとの最初のコマから数える */ else if (!R.late && performance.now() - R.gt > LATE * 1000) { R.late = true; setTimeout(() => { if (run === R && R.phase === 'react') netPress(LATE); }, 60); } }
  if (!R.net || R.phase === 'race') race.advance(dt * (R.phase === 'grid' || R.phase === 'signal' ? .2 : R.speed * slow(dt))); stage.syncCars(dt * R.speed * R.sk);
  if (R.phase !== 'race' || (R.mode !== 'test' && race.t < .25)) { stage.grid(R.clock, R.phase !== 'grid', mine, dt); stage.fx.step(dt); } else {
    // 自分の車を追い、終わったら残っている先頭へ
    let t = R.mode === 'vs' ? race.ranking()[0] : mine; const c = race.cars[t];
    if ((c.dead && race.t - c.t0 > c.outT + 2.6) || (c.finished && race.t > c.finished + 1)) { const l = race.cars.findIndex(q => !q.dead && !q.finished); if (l >= 0) t = l; else t = R.tgt ?? t; }
    if (t !== R.tgt) { stage.snap = R.tgt !== undefined || stage.top2; stage.crash = null; R.tgt = t; } stage.play(dt * R.speed * R.sk, t); stage.camera(dt * R.sk ** .5, t);
  }
  stage.render(dt, raw); snd.update(race, stage.cam, R.sk, dt, R.phase === 'signal' || R.phase === 'react'); nameTags(R); R.hudT -= dt;
  if (R.phase === 'race') {
    $('#clock span').textContent = sec(R.end ?? race.t); if (race.t > (R.net ? .8 : 1.9) && !R.clean) { R.clean = 1; $('#push').innerHTML = ''; } if (race.t > .8) $('#sig').hidden = true;
    race.cars.forEach((c, i) => { const x = R.e[i], me = i === mine; if (c.dead && !x.told) { x.told = 1; if (me || R.mode === 'vs') call(c.why === 'out' ? 'コースアウト' : c.why === 'flip' ? '横転' : '停止'); } if (c.finished && !x.told) { x.told = 1; if (race.order[0] === i) { snd.beep(1320, .3); if (me) stage.fx.cheer(stage.cars[i].position, { x: 1, z: 0 }); } if (me) call(R.mode === 'test' ? 'ゴール' : `${race.order.indexOf(i) + 1}着`); } });
    if (race.over) { R.end ??= Math.max(0, ...race.cars.map(c => c.finished || 0)) || race.t; R.after = (R.after || 0) + dt; if (R.after > 3) return result(); }
  }
  if (R.callT > 0 && (R.callT -= dt) <= 0) $('#call').textContent = '';
  if (R.hudT <= 0) {
    R.hudT = .1; const rk = race.ranking(), L = race.cars[rk[0]], lapOf = c => Math.min(R.c.laps, Math.max(1, Math.floor((c.dist - c.sp) / R.t.n) + 1)); race.cars.forEach((c, i) => {
      const d = $('#dot' + i); d.setAttribute('cx', (c.x[0] * R.k).toFixed(0)); d.setAttribute('cy', (c.x[2] * R.k).toFixed(0)); const l = $('#ln' + i), s = l.children, p = rk.indexOf(i);
      l.classList.toggle('out', c.dead); l.style.transform = `translateY(${p * 34}px)`; s[0].textContent = R.phase === 'race' ? p + 1 : ''; s[3].textContent = c.dead ? 'リタイア' : c.finished ? sec(c.finished) : R.phase !== 'race' ? '' : i === rk[0] ? '先頭' : L.finished ? '' : '+' + ((L.dist - c.dist) * .01 / Math.max(1.6, c.speed)).toFixed(2);
    });
    if (R.phase !== 'race') return; if (race.t > 1.9 || R.mode === 'test') hud.classList.add('go'); const f = race.cars[R.tgt ?? mine], lap = lapOf(f); if (lap !== R.lap) { R.lap = lap; $('#clock b').textContent = lap === R.c.laps ? '最終周' : `${lap}/${R.c.laps}周`; $('#clock').classList.toggle('last', lap === R.c.laps); if (lap === R.c.laps && R.c.laps > 1 && !f.dead) snd.bell(); }
    $('#kmh b').textContent = kmh(f.speed); $('#kmh p').textContent = `実車の大きさなら ${Math.round(f.speed * 3.6 * 32)}km/h`; $('#kmh').style.setProperty('--v', Math.min(1, f.speed / (f.spec.vmax || 7)));
    if ((R.bdT = (R.bdT || 0) - .1) <= 0) { R.bdT = stage.small ? 1 : .5; stage.set.userData.draw({ lap: lap === R.c.laps ? '最終周' : `${lap}/${R.c.laps}周`, rows: rk.map(i => ({ lane: R.e[i].lane, name: R.e[i].m.name, out: race.cars[i].dead, gap: $('#ln' + i).children[3].textContent })) }); }
  }
}
// 見せ場だけ時間をゆっくりにする。通信対戦では、全員の画面をそろえるために使わない
function slow(dt) {
  const R = run, c = R.race.cars[R.tgt ?? 0]; if (R.phase !== 'race' || R.net || R.speed > 1 || stage.top2 || R.mode === 'vs' || !c) return R.sk = 1; const tv = stage.tv, hit = (n, t, k) => { if (R['sl' + n] && n !== 'j') return; R['sl' + n] = 1; R.slT = t; R.slK = k; R.slL = R.clock; };
  if (c.out) hit('o', 1.5, .2); else if (tv.kind === 'goal' && R.race.goal - c.dist < 60 && !c.finished) hit('g', 1.4, .24); else if (tv.kind === 'jump' && c.air && c.airT > .035 && R.clock - (R.slL ?? -9) > 6) hit('j', 1.1, .24);
  const on = (R.slT = (R.slT || 0) - dt) > 0; R.sk += ((on ? R.slK : 1) - R.sk) * (1 - Math.exp(-dt * (on ? 16 : 5))); hud.classList.toggle('slow', on); return R.sk;
}
const PV = { x: 0, y: 0, z: 0 };
function nameTags(R) {
  const off = stage.top2 && R.phase === 'race'; if (R.nmOff && off) return; R.nmOff = off; const [vw, vh] = stage.vis || [1, 1], ty = stage.inset.t || 0;
  R.race.cars.forEach((c, i) => { const e = $('#nm' + i), v = PV.v ??= stage.cars[i].position.clone(); if (off || c.parked) { e.style.opacity = 0; return; } v.copy(stage.cars[i].position); v.y += .062; const d = v.distanceTo(stage.cam.position); v.project(stage.cam); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, ok = v.z < 1 && x > 10 && x < innerWidth - 10 && y > 60 && y < innerHeight - 60 && d < 2.6 && d > .2; e.style.opacity = ok ? 1 : 0; if (ok) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(.72, Math.min(1.1, .55 / d + .35)).toFixed(2)})`; });
}
function call(s) { const e = $('#call'); e.textContent = s; e.className = ''; void e.offsetWidth; e.className = 'on'; run.callT = 1.7; }
function leave() { snd.stop(); stage.closeRace(); hud.hidden = true; hud.innerHTML = ''; $('#top').hidden = main.hidden = false; }

// ---- 結果 ----
function chart(c, R) {
  const n = R.t.n, total = c.dist - c.sp, lap = Math.min(R.c.laps - 1, Math.max(0, Math.ceil(total / n) - 1)), a = c.sp * 0 + (c.dead ? Math.max(0, c.dist - n) : lap * n), L = c.log.filter(l => l[1] >= a && l[1] <= a + n); if (L.length < 3) return '';
  const W = Math.max(320, Math.min(1100, innerWidth - 40)), H = 210, mx = Math.max(...L.map(l => l[2])) * 1.12, X = d => (d - a) / n * W, Y = v => H - 26 - v / mx * (H - 48); let bands = '';
  for (let k = 0; k < 2; k++) R.t.pieces.forEach(p => { const x0 = X(Math.floor(a / n) * n + k * n + p.i0), w = p.n / n * W; if (x0 + w < 0 || x0 > W || 'Ss'.includes(p.k)) return; const c = PIECES[p.k].turn ? '#e4e7e9' : '#fbe58a'; bands += `<rect x="${x0.toFixed(1)}" width="${w.toFixed(1)}" height="${H - 24}" fill="${c}"/>`; if (!PIECES[p.k].turn && w > 26 && x0 >= 0) bands += `<text x="${(x0 + 3).toFixed(1)}" y="${H - 8}">${PIECES[p.k].name.replace(/\(.*/, '').slice(0, Math.floor(w / 13))}</text>`; });
  const top = L.reduce((p, l) => l[2] > p[2] ? l : p), low = L.slice(4).reduce((p, l) => l[2] < p[2] ? l : p, L[4] || L[0]), tx = l => Math.min(W - 78, Math.max(4, X(l[1]) - 30)).toFixed(0);
  return `<h2 style="margin:26px 0 8px">${c.dead ? '飛び出すまでの1周' : '最後の1周'}の速さ</h2><svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="速度の推移">${bands}<path d="M0 ${H - 24}H${W}" stroke="#17181c"/><path d="M${L.map(l => X(l[1]).toFixed(1) + ' ' + Y(l[2]).toFixed(1)).join('L')}" fill="none" stroke="#d7261e" stroke-width="2.5"/><text x="${tx(top)}" y="${(Y(top[2]) - 6).toFixed(0)}">${kmh(top[2])}km/h</text><text x="${tx(low)}" y="${Math.min(H - 32, Y(low[2]) + 17).toFixed(0)}">${kmh(low[2])}km/h</text></svg><p class="s" style="margin-top:6px">灰色はコーナー、黄色は坂やレーンチェンジなどの仕掛け。</p>`;
}
function result() {
  const R = run, key = R.net ? '' : R.mode === 'test' ? R.c.id : kase(R.c, R.reg), rk = R.race.ranking(), C = R.race.cars, me = R.e.findIndex(x => x.by === 'p1' || x.by === 'auto'), c = C[me], win = rk[0] === me && c.finished; let h;
  if (R.net) { const times = C.map(q => q.finished ? Math.round(q.finished * 1e4) : 0); party?.done(rk, times); h = win ? '優勝' : c.dead ? (c.why === 'out' ? 'コースアウト' : 'リタイア') : rk.indexOf(me) + 1 + '着'; }
  else if (R.mode === 'cup') { h = win ? '優勝' : c.dead ? (c.why === 'out' ? 'コースアウト' : 'リタイア') : rk.indexOf(me) + 1 + '着'; R.had = st.won[key]; if (win) st.won[key] = 1; }
  else if (R.mode === 'vs') h = C[rk[0]].finished ? R.e[rk[0]].m.name + 'の勝ち' : '全車リタイア'; else h = c.finished ? sec(c.finished) + '秒' : c.why === 'out' ? 'コースアウト' : c.dead ? 'リタイア' : '時間切れ';
  const pl = rk.indexOf(me), prize = R.mode === 'cup' ? pay(cupPrize(pl, !!c.finished, win && !R.had), win && !R.had ? 1 : 0) : R.net ? pay(c.finished ? PURSE.net[pl] : PURSE.out) : ''; let rec = false; if (c.finished && !R.net && !(R.mode === 'test' && check(R.e[me].m, REGS[0]).length)) { const t = c.finished - (R.mode === 'test' ? 0 : c.release || 0); if (!st.best[key] || t < st.best[key]) { rec = !!st.best[key]; st.best[key] = t; } } save();
  const nx = COURSES[COURSES.findIndex(q => q.id === R.c.id) + 1]; leave(); view = 'result'; main.className = 'wide'; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === (R.net ? 'net' : R.mode === 'test' ? 'garage' : 'race')));
  main.innerHTML = `<div class="in"><h1 class="fin ${win ? 'win' : ''}">${esc(h)}</h1><p id="where" style="margin:8px 0 16px">${esc(R.c.name)} ${R.c.laps}周${R.reg && R.mode !== 'test' && R.reg.id !== 'std' ? ' ' + esc(R.reg.name) : ''}${rec ? '。自己最速を更新' : ''}</p>${prize}${R.net ? '<p id="agree" class="why" hidden></p>' : ''}<div class="scroll" id="rec"><table class="${R.net ? 'net5' : ''}"><tr><th>着</th><th>車</th><th>名前</th><th>記録</th><th>最速の1周</th><th>最高速</th>${R.net ? '<th>反応</th><th>点</th>' : ''}</tr>${rk.map((i, p) => { const q = C[i], lt = q.lapTimes.slice(0, R.c.laps); return `<tr class="${i === me ? 'me' : ''}"><td class="big">${q.finished ? p + 1 : '―'}</td><td>${snapCar(q.spec.cfg)}</td><td>${esc(R.e[i].m.name)}</td><td class="n">${q.finished ? sec(q.finished) : Math.min(R.c.laps, Math.max(0, (q.dist - q.sp) / R.t.n)).toFixed(1) + '周'}</td><td class="n">${lt.length ? sec(Math.min(...lt)) : '―'}</td><td class="n">${kmh(q.maxV)}</td>${R.net ? `<td class="n">${R.e[i].react.toFixed(3)}</td><td class="n">${R.e[i].by !== 'cpu' && q.finished ? '+' + POINTS[p] : '―'}</td>` : ''}</tr>`; }).join('')}</table></div>
<h2 style="margin:26px 0 4px">${esc(R.e[me].m.name)}の走り</h2><ul class="dx">${look(c, R).map(([a, q]) => `<li>${a}<b>${q}</b></li>`).join('')}</ul>${R.mode === 'cup' || R.mode === 'test' ? '<section id="pit"><h2>ヒント</h2><p>走りを思い返しています</p></section>' : ''}${chart(c, R)}<div class="row" style="margin-top:22px">${R.net ? '<button class="btn go" data-a="go" data-v="net">部屋へ戻る</button>' : `<button class="btn go" data-a="again" data-v="${R.mode}">もう一回</button>`}<button class="btn sub" data-a="go" data-v="garage">車を直す</button>${R.mode === 'cup' && win && nx ? `<button class="btn" data-a="next" data-v="${nx.id}">次の会場へ</button>` : ''}${R.net ? '' : '<button class="btn" data-a="go" data-v="race">コースを選ぶ</button>'}</div></div>`;
  main.scrollTop = 0; run = null; if (R.net) agree(); else pit(R, c);
}

// ---- ヒント。手持ちの部品を1つずつ付けて、裏で同じコースを計算で走らせ、効いた所を遠回しに伝える。部品の名前や秒数は出さない ----
let pitNo = 0;
function ideas(m, bad, r) {
  const L = [], seen = new Set([encode(m)]), add = (slot, i, q) => { const n = sanitize({ ...m, ...q }), k = encode(n); if (!seen.has(k) && !check(n, r).length) { seen.add(k); L.push({ slot, i, m: n }); } }, mine = (slot, n, f = () => true) => TABLES[slot].map((p, i) => i).filter(i => i !== m[slot] && own(slot, i) && !misfit(m, slot, i) && f(TABLES[slot][i], i)).slice(-n).forEach(i => add(slot, i, { [slot]: i }));
  const g = TABLES.gear[m.gear]; if (bad) { mine('rb', 2, (p, i) => i); mine('fb', 1, (p, i) => i); if (m.rb || m.fb) add('rb', m.rb, { gap: Math.max(0, m.gap - 1) }); mine('ru', 2, (p, i) => i); mine('stab', 1, (p, i) => i); add('fr', m.fr, { fth: m.fth + 2 }); mine('damp', 1, (p, i) => i); mine('gear', 2, p => p.r > g.r); mine('motor', 1, (p, i) => i < m.motor); mine('tire', 2, (p, i) => i < m.tire); mine('fr', 2); }
  else { mine('motor', 3); mine('gear', 2, p => p.r < g.r); mine('gear', 1, p => p.r > g.r); mine('bat', 1); mine('tire', 3); mine('fr', 2); mine('rr', 2); mine('comp', 2); mine('axle', 1); if (m.gap < 5 && (m.rb || m.fb)) add('rb', m.rb, { gap: m.gap + 2 }); }
  return L.slice(0, 16);
}
async function pit(R, c) {
  const no = ++pitNo, box = $('#pit'), m = R.e.find(x => x.by === 'p1' || x.by === 'auto').m, bad = !c.finished, laps = bad ? Math.min(R.c.laps, Math.floor((c.dist - c.sp) / R.t.n) + 2) : Math.min(R.c.laps, 3), live = () => no === pitNo && view === 'result', lane = c.startA / R.t.n | 0, rl = R.reg || REGS[0], L = ideas(m, bad, rl), res = []; if (!box) return;
  const run1 = async q => { const r = new Race(R.t, [{ spec: assemble(q), lane }], laps, 7), k = r.cars[0]; let n = 0, t0 = performance.now(); for (let i = 0; i < 300; i++) r.step(); r.start(); while (!k.finished && !k.dead && r.t < 90) { r.step(); if (++n % 40 === 0 && performance.now() - t0 > 9) { await new Promise(f => setTimeout(f, 0)); if (!live()) return null; t0 = performance.now(); } } return { t: k.finished || 0, d: (k.dist - k.sp) / (laps * R.t.n) }; };
  await new Promise(f => setTimeout(f, 700)); if (!live()) return; const base = L.length ? await run1(m) : null; for (const [i, x] of L.entries()) { if (!live()) return; const r = await run1(x.m); if (r) res.push({ ...x, ...r }); } if (!live()) return;
  const good = res.filter(x => base.t ? x.t && x.t < base.t - .03 : x.t || x.d > base.d + .15).sort((a, b) => (b.t > 0) - (a.t > 0) || (a.t && b.t ? a.t - b.t : b.d - a.d)), slots = []; for (const x of good) if (!slots.includes(x.slot)) slots.push(x.slot);
  tips = cards(slots, bad, runnerOf); tipOn = new Set(); box.innerHTML = cardHtml(tips, tipOn);
}
let tips = [], tipOn = new Set();
// ---- 通信対戦 ----
let halls = [], busy2 = false, why = '', typed = '', hallOn = false;
const hashCode = () => /^#r-/.test(location.hash) ? readCode(location.hash) : '', setHash = c => { try { history.replaceState(null, '', location.pathname + location.search + (c ? '#r-' + c : '')); } catch { location.hash = c ? 'r-' + c : ''; } };
const agree = () => { const e = $('#agree'); if (!e || !party) return; const s = party.same(); if (s === false) { e.hidden = false; e.textContent = 'この端末と、部屋を作った人の端末とで、レースの結果がずれました。点は、部屋を作った人の結果で付けています。全員がページを読みこみ直すと直ることがあります。'; } };
function netPage(keep) {
  if (!hallOn) { hallOn = true; watchHall(l => { halls = l; if (view === 'net' && !party) netPage(1); }); }
  if (!party) { const a = document.activeElement?.id, v = a === 'netcode' || a === 'netname' ? document.activeElement.value : null; put(door(st, typed || hashCode(), halls, busy2, why, st.cars.filter(Boolean).map(snapCar)), keep); if (v !== null && $('#' + a)) $('#' + a).value = v; return; }
  put(lobby(party.view(), invite(party.code), { snap: snapCar, plan: plan5, courses: courses().filter(c => course5(c)), note: kind() === 'room' ? '友だちがURLを開けるのは、このページの「共有」で相手を招待したあとです。相手も claude.ai へのログインが要ります。' : '' }), keep);
}
const netBadge = () => { const b = $('#nav [data-v=net]'), n = party?.view().list.length || 0, t = n ? `通信 ${n}人` : '通信'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('live', !!n); };
async function enter(code, host) {
  if (busy2 || party) return; st.nick = ($('#netname')?.value ?? st.nick).trim().slice(0, 12); typed = code; busy2 = true; why = ''; netPage(1); let link;
  try { link = await openLink(code, host); } catch (e) { why = WHY[e.message] ? e.message : 'late'; busy2 = false; if (view === 'net') netPage(1); return; }
  party = new Party(link, code, host, { n: st.nick, c: encode(car()) }, {
    change: () => { netBadge(); if (party?.host && !run && !arming && view !== 'result' && party.h?.ph === 'run') return party.back(); if (view === 'net') netPage(1); if (view === 'result') agree(); netWait(); },
    grid: g => { launch('net', g); },
    go: h => { const f = () => { if (run?.net && !run.wait && run.phase === 'grid') signal(h); else if (arming || run?.wait) setTimeout(f, 60); }; f(); },
    run: d => { const f = () => { if (run?.net && !run.wait) netRun(d); else if (arming || run?.wait) setTimeout(f, 60); }; f(); },
    end: r => { party = null; netBadge(); why = r; setHash(''); if (run?.net) { toast(WHY[r]); if (run.phase !== 'race') act.quit(); } else if (view === 'net') netPage(); else toast(WHY[r]); },
  }); busy2 = false; typed = ''; setHash(code);
  if (host) { const c = course5(courses().find(q => q.id === st.net)) || course5(COURSES[0]); party.rule({ c, reg: st.reg === 'own' ? { ...st.my, id: 'own' } : st.reg }); link.sign?.({ c: code, n: st.nick, k: 1 }); }
  else { const p = party, t0 = Date.now(), look = () => { if (party !== p || p.h) return; if (Date.now() - t0 > 7000) { p.close(); party = null; setHash(''); typed = code; why = 'none'; netBadge(); if (view === 'net') netPage(); } else setTimeout(look, 300); }; look(); }
  party.look(); if (view === 'net') netPage();
}
const cpus = (n, r) => { const i = COURSES.findIndex(c => c.id === st.net), L = RIVALS[i] || RIVALS[5], M = [...L, ...RIVALS[(i + 3) % RIVALS.length], ...RIVALS[(i + 6) % RIVALS.length]]; return M.filter(([w], k) => M.findIndex(q => q[0] === w) === k).slice(0, n).map(([w, code]) => { let c = code; if (!/^(std|open|hira)$/.test(r.id)) { const q = course5(courses().find(q => q.id === st.net)), k = q.code + w + JSON.stringify(r); let m = tuned.get(k); if (!m) { m = tame(buildTrack(q.code, 5), decode(code), r, 2, [[1, 9]], 1, 6)?.m; if (m) tuned.set(k, m); } c = m && encode(m); } return c && { n: PEOPLE[w].name, c }; }).filter(Boolean); };

// ---- コース作り ----
const PAL = [['s', '#fff'], ['L', '#d01119'], ['R', '#d01119'], ['C', '#17181c'], ['U', '#8d9196'], ['D', '#8d9196'], ['l', '#0b57b0'], ['r', '#0b57b0'], ['J', '#f6c915'], ['K', '#f6c915'], ['H', '#f6c915'], ['W', '#fff'], ['G', '#4a9b45'], ['o', '#0b57b0'], ['O', '#0b57b0']];
let ed = { name: '', venue: 'gym', laps: 6 };
function edPage() {
  const code = st.edit, r = inspect(code), P = planSvg(code, { end: true, min: true, hot: r.clash ? r.clash[1] : -1 });
  const msg = r.ok ? `一周つながりました。${P.t.length.toFixed(1)}m。${P.t.lcs % 3 ? '' : 'レーンチェンジを1つ入れると公平になります。'}` : r.clash ? '桃色の所が、前に置いた道とぶつかっています。' : r.low >= 0 ? '床より下へは降りられません。先にのぼり坂を。' : code.length < 3 ? '下の部品を押して、道をのばしてください。' : `${code.length}個。まだつながっていません。${r.end.y ? '高い所にいるので、くだり坂が要ります。' : ''}`;
  put(`<div class="ed"><div class="view">${P.html}<p class="msg">${msg}</p></div><div class="side"><div class="row"><button class="btn" data-a="undo" ${code.length < 2 ? 'disabled' : ''}>一つ戻す</button><button class="btn sub" data-a="close" ${r.closed ? 'disabled' : ''}>自動でつなぐ</button><button class="btn" data-a="rand">おまかせ</button></div><div class="pal">${PAL.map(([k, c]) => `<button data-a="put" data-v="${k}" style="--c:${c}">${PIECES[k].name.replace('(', '<br>(')}</button>`).join('')}</div>
<div class="f"><label>コースの名前<input id="ename" type="text" maxlength="14" value="${esc(ed.name)}" placeholder="うちの廊下"></label><label>会場<select id="evenue">${[['stone', '石タイルの店内'], ['shop', '模型店'], ['gym', '体育館'], ['street', '商店街'], ['roof', '屋上'], ['pool', 'プール'], ['night', '夜の広場']].map(([v, n]) => `<option value="${v}" ${ed.venue === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>周回<select id="elaps">${[3, 6, 9].map(n => `<option ${ed.laps === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="row" style="gap:10px"><button class="btn go" style="border-width:2px" data-a="esave" ${r.ok ? '' : 'disabled'}>保存して走る</button><button class="btn" style="border-width:2px" data-a="eclear">白紙に戻す</button></div>
<label>コースのコード<span class="row" style="flex-wrap:nowrap"><input id="ecode" type="text" value="${esc(code)}"><button class="btn" style="flex:none;border-width:2px;margin-left:-2px;padding:0 12px" data-a="eload">読む</button><button class="btn" style="flex:none;border-width:2px;margin-left:-2px;padding:0 12px" data-a="copy" data-v="ecode">写す</button></span></label>${st.own.length ? `<div><b>自作コース</b>${st.own.map(c => `<div class="row" style="border-bottom:1px solid #b9bcbf;padding:6px 0;gap:8px"><span style="flex:1">${esc(c.name)}</span><button class="btn" style="flex:none;border-width:2px;min-height:44px;padding:0 12px" data-a="eedit" data-v="${c.id}">直す</button><button class="btn" style="flex:none;border-width:2px;min-height:44px;padding:0 12px" data-a="edel" data-v="${c.id}">消す</button></div>`).join('')}</div>` : ''}</div></div></div>`, !!main.querySelector('.ed'));
}
const edKeep = f => { const s = $('.side')?.scrollTop || 0; f(); save(); edPage(); $('.side').scrollTop = s; };

// ---- 手引き ----
const QS = { auto: '自動', hi: 'きれい', mid: 'ふつう', low: '軽い' };
function guide(keep) {
  const S = [['スタートのしかた', '「スタート位置につく」を押すと、信号が赤1つから3つまで灯ります。赤のあいだは待って、青になったら画面のどこでもすぐ押してください。PCはスペースキーでも押せます。早く押すほど前へ出られ、青の前に押すと出遅れます。'], ['カメラ', 'レース中の「カメラ」で、中継、追走、車載、俯瞰、俯瞰で追う、の順に替わります。中継は、跳ぶ所やゴールに合わせてひとりでに切り替わります。俯瞰は指で向きと距離を変えられます。'], ['部品箱とヒント', '開けた部品は部品箱に入ります。部品箱で仕切りを押すと、その場で車に付けられます。部品を組み込む場面は、画面を押すと早送りできます。レースのあとには、走りの様子とヒントが出ます。答えは書きません。「もう少しヒント」を押すと、あやしい部品の棚だけ分かります。'], ['分解と組み立て', '車庫の「分解する」で、ボディからギヤまで全部の部品がマットの上に並びます。車の部品を直接押すと、そこだけ外れます。奥の部品を押すと、じゃまになる部品も一緒に外れます。外した部品か札を押すと、替えの部品の一覧が開きます。「組み立てる」で元の車に戻ります。'], ['通信対戦', '「通信」で部屋を作ると、5文字の番号とURLが出ます。それを知っている人が、5人まで同じ部屋に入れます。コースは5レーンの特設で、空いたレーンにはCPUが入ります。青信号になったら早押しです。全員の反応がそろってから、いっせいに発進します。通信の遅い人が不利になることはありません。押し忘れは、1.6秒の出遅れとして発進します。'], ['箱と袋の開けかた', '「店」に、1台分の箱と、部品が1つ入った袋が並んでいます。封のテープや台紙を指で引くと開きます。押すだけでも開きます。開けた部品は部品箱に入り、どの車にも付けられます。車庫の一覧で「袋のまま」と出ている部品は、押せばその場で開けられます。'], ['ボディの仕上げ', 'ボディは、フェンダーも羽根も一体の1枚ものです。「店」のボディセットの袋を開けると、塗装で「メタリック」「メッキ」「クリヤー」「パール」「木目」「炭素繊維」などの仕上げが選べます。クリヤーは中のシャーシが透けて見えます。わずかに重さが変わる仕上げもあります。'], ['素材の選び方', 'ホイールは、ゆがまない素材ほど力が逃げませんが、金属は重くなります。シャーシの樹脂は、固いほど駆動の無駄が減ります。補強板は前後のローラーの支えを固くし、壁に当たったときの逃げを減らします。車軸と軸受けは、回るときの抵抗を決めます。軽くて固い組み合わせほど速くなりますが、飛びやすくもなるので、ブレーキと一緒に見直してください。'],
  ['まず勝つには', '車庫でモーターを「トルク型」、電池を「ニッケル水素・容量」、前後のローラーを「11mm ベアリング」に替えてください。これだけで標準のままより2割ほど速くなり、最初の会場で勝負になります。'],
  ['この競技の決まり', 'スタートしたら車には触れません。3レーン(通信対戦は5レーン)のコースを走り、レーンチェンジで内と外が入れ替わります。レーンから飛び出した車はそこで終わりです。速い車ではなく、飛び出す寸前で踏みとどまる車が勝ちます。'],
  ['シャーシの選び方', '形は三通りあります。両軸モーターを真ん中に置く形は、前後をじかに回すので無駄が少なく、使えるギヤは3.5から4.0まで。モーターが前の形は、上り下りで頭が浮きにくい。モーターが後ろの形はいちばん種類が多く、ギヤも広く選べます。軸間が長くトレッドが広いほど直線で安定し、コーナーでは抵抗が増えます。床から低いシャーシは踏んばりますが、坂の折れ目で腹をこすります。'],
  ['モーターの選び方', '坂やコーナーが多ければ力のあるもの、直線が長ければ回転の高いもの。強化型は速いぶん、レーンチェンジの橋で飛びやすくなります。「剛力」と「韋駄天」は片軸シャーシ専用、「早馬」は両軸シャーシ専用、「規格外」は大会では使えません。'],
  ['レーンチェンジの橋', '外のレーンが1.6mの間に橋を越えて内へ移ります。のぼって下りながら曲がるので、速い車がいちばん飛びやすい場所です。前ローラーのスラスト角を増やすか、ブレーキで少し抑えてください。'],
  ['なぜ飛ぶのか', '坂の頂上で、車は速さに応じた距離だけ宙に浮きます。時速25kmなら頂上から1m以上飛ぶこともあります。その先がコーナーなら壁を越えます。ブレーキのスポンジは床からのすき間で効き方が決まり、平らな所では触れず、坂の入口と着地でだけこすれます。'],
  ['ローラーの傾き', '前ローラーを前下がりに傾けると(スラスト角)、壁に押しつけられたときの摩擦が車体を下へ引き込みます。角度を増やすほど安定し、そのぶん抵抗になって遅くなります。摩擦の低いプラローラーでは効きが弱くなります。'],
  ['マスダンパー', '支柱の上を自由に動く重りです。着地で車体が跳ね返ろうとする瞬間に、遅れて落ちてきた重りが上から叩きます。重いほど効きますが、重い車は加速が鈍ります。'],
  ['規定つきのレース', '「レース」の上で規定を選べます。部品代の上限、モーターの級、ローラーの数、タイヤの直径、古いシャーシだけ、など。車がその規定に合っているかは「車検」に出ます。合わないときは「規定に合わせた車を組む」を押すと、いまの車を元にした出場車が空いた場所に組まれます。相手の車も同じ規定で組み直されます。「自分で決める」なら、項目ごとに決められます。同じ規定は、二人対戦と通信対戦でも使えます。'], ['スタビライザー', '壁の少し内側に立てる、小さな頭です。ふだんは触れず、車が傾いたときだけ壁に当たって倒れるのを止めます。後ろの上段ローラーがない車で、よく効きます。前の上に付けると頭の乗り上げに、下に付けると浮いたときに効きます。'], ['可動バンパーとユーロシステム', 'ローラーの受けを、ばねで動くようにした物です。ATバンパーは板ごと首を振り、スライドダンパーは板が横へすべり、ユーロシステムは左右の腕が別々に逃げます。壁の継ぎ目やコーナーの入口の当たりがやわらぎますが、逃げるぶん、わずかに遅くなります。上下二段のローラーと一緒に使ってください。一段だけの車では、かえって傾きます。'], ['振り子ダンパー', '丁番で留めた板や重りです。着地のあと、遅れて落ちてきて車体を叩き、跳ね返りを打ち消します。前で揺れる「提灯」、低い所で揺れる「後ろ振り」、ボディそのものを重りにする「ボディ振り」があります。マスダンパーと一緒に付けられます。'], ['ローラーを付ける所', '前と後ろの下段のほかに、前の上段、後ろの上段、側面に付けられます。それぞれ別のローラーが選べます。増やすほど傾きにくくなり、そのぶん重く、壁との抵抗も増えます。まずは後ろの上段から。'], ['ギヤとタイヤ', 'ギヤ比の数字が小さいほど最高速が伸び、出だしは鈍くなります。タイヤを大きくするのも同じ方向です。直線の短いコースで最高速だけ上げても、出しきる前にコーナーが来ます。'],
  ['コーナーの抵抗', '四輪は一本の軸でつながり、内と外で同じだけ回ります。曲がるときは必ずどこかが滑るので、食いつくゴムほど自分でブレーキをかけます。滑りやすいハードが速いのはこのためです。'],
  ['計算していること', '車は重さと慣性を持つ剛体で、1秒を2000回に刻んで計算しています。4輪の接地と滑り、ローラーと壁の接触、モーターの回転数とトルク、電池の電圧降下、空気抵抗、重りの上下動を毎回足し合わせます。順位を決める乱数はありません。毎回変わるのは、置いたときのわずかなずれ、電池の個体差(1%以内)、相手がスイッチを離す早さだけです。通信対戦では、全員の端末が同じ条件から同じ計算をして、最後に結果を照らし合わせます。']];
  put(`<div class="in"><h1>手引き</h1><div class="man">${S.map(([h, t]) => `<section><h2>${h}</h2><p>${t}</p></section>`).join('')}<section><h2>画質</h2><p>「自動」は、動きがなめらかになるまで解像度を自分で調整します。それでもカクつくときは「軽い」にしてください。</p><div class="chips" style="margin-top:10px">${Object.entries(QS).map(([k, n]) => `<button data-a="qual" data-v="${k}" class="${st.q === k ? 'on' : ''}">${n}</button>`).join('')}</div></section><section><h2>操作</h2><table><tr><td>スペース</td><td>発進(一人のとき)</td></tr><tr><td>F / J</td><td>発進(左の人 / 右の人)</td></tr><tr><td>C</td><td>カメラの切り替え</td></tr><tr><td>指やマウスで引く</td><td>車庫で車を回す。レース中は俯瞰の向きを変える</td></tr><tr><td>二本指、ホイール</td><td>近づく、離れる</td></tr></table></section></div></div>`, keep);
}

// ---- 画面切り替えと操作 ----
// ---- 模型店 ----
let shopTab = 'box';
function shopPage(keep) { put(shopHtml(st, shopTab, { ph, own, today: st.free !== dayKey() }), keep); }
// ---- 開封 ----
let from = 'shop';
const desk = $('#desk'), hint = t => { const e = $('#hint'); if (e) e.innerHTML = t ? `<b>${t}</b><small>指で引くか、押してください</small>` : ''; };
function unbox(q, after) {
  if (view !== 'open') from = view; view = 'open'; main.hidden = bayEl.hidden = tagEl.hidden = true; desk.hidden = false; $('#top').hidden = true;
  desk.innerHTML = `<button class="btn" id="back" data-a="leave">${{ shop: '店へ戻る', garage: '車庫へ戻る', case: '部品箱へ戻る' }[from] || '戻る'}</button><p id="hint"></p><div id="got"></div>`; const D = stage.toDesk(); D.style(st.look.bench, st.look.mat); layout();
  const kit = q.kind === 'kit', news = grant(st.got, q).length, done = l => {
    const n = kit ? TABLES.body[q.cfg.body].name : q.p.name; $('#got').innerHTML = `<h2>${n}</h2><p>${kit ? l.join('、') + '。' : q.p.note || ''}${news ? '部品箱に入れました。' : 'もう1つ、部品箱に入れました。'}</p><div class="row">${after ? `<button class="btn go" data-a="fitnow" data-v="${after.slot}" data-i="${after.i}">${after.slot === 'body' ? 'このボディを載せる' : after.slot === 'fin' ? 'この仕上げにする' : '車に付ける'}</button>` : ''}${kit ? `<button class="btn ${after ? '' : 'go'}" data-a="build" data-v="${q.id}">この箱で1台組む</button>` : after || q.slot === 'fin' ? '' : `<button class="btn go" data-a="fitnow" data-v="${q.slot}" data-i="${q.i}" ${misfit(car(), q.slot, q.i) ? 'disabled' : ''}>${esc(car().name)}に付ける</button>`}<button class="btn sub" data-a="case">部品箱を見る</button></div>`; layout(); save(); };
  Promise.all([loadBody(TABLES.body[kit ? q.cfg.body : car().body].id), kit && loadArt(stage, q)]).then(() => { if (view !== 'open') return; const on = { hint, done }; kit ? D.openKit(q, on) : D.openPack(q, car(), on); });
}
// カプセルをまわす。中身は回した時点で決まり、先に自分の物になる(途中で閉じても、なくならない)
function spinCaps(n) {
  const L = []; for (let i = 0; i < n && st.tix > 0; i++) { const c = draw(st.got, st.miss); if (!c) break; st.tix--; st.got[c.key] = 1; st.miss = c.t === 3 ? 0 : st.miss + 1; L.push(c); } if (!L.length) return; save();
  from = 'shop'; view = 'open'; main.hidden = bayEl.hidden = tagEl.hidden = true; desk.hidden = false; $('#top').hidden = true; desk.innerHTML = '<button class="btn" id="back" data-a="leave">店へ戻る</button><p id="hint"></p><div id="got"></div>'; const D = stage.toDesk(); D.style(st.look.bench, st.look.mat); layout();
  const done = () => { const c = L[0], fit = c.slot && !misfit(car(), c.slot, c.i); $('#got').innerHTML = `${L.length > 1 ? `<div class="got10">${L.map(c => `<span><i class="tr t${c.t}">${TIER[c.t]}</i><b>${c.name}</b>${c.kind}</span>`).join('')}</div>` : `<h2><i class="tr t${c.t}">${TIER[c.t]}</i>${c.name}</h2><p>${c.kind}。${c.note}</p>`}<div class="row">${L.length === 1 && c.bench !== undefined ? `<button class="btn go" data-a="usego" data-v="${c.key}">この作業台を使う</button>` : L.length === 1 && c.slot ? `<button class="btn go" data-a="fitnow" data-v="${c.slot}" data-i="${c.i}" ${fit ? '' : 'disabled'}>${c.slot === 'body' ? 'このボディを載せる' : esc(car().name) + 'に付ける'}</button>${c.slot === 'body' ? `<button class="btn" data-a="build" data-v="k${c.i}">この車体で1台組む</button>` : ''}` : L.length === 1 ? `<button class="btn go" data-a="fitcap" data-v="${c.key}">${esc(car().name)}に塗る</button>` : ''}${st.tix ? `<button class="btn ${L.length > 1 ? 'go' : ''}" data-a="caps" data-v="1">もう1回まわす(残り${st.tix}枚)</button>` : ''}<button class="btn sub" data-a="leave">店へ戻る</button></div>`; layout(); };
  Promise.all(L.map(c => loadBody(TABLES.body[c.slot === 'body' ? c.i : car().body].id))).then(() => { if (view === 'open') D.openCaps(L, car(), { hint, done }); });
}
const closeDesk = () => { desk.hidden = true; desk.innerHTML = ''; main.hidden = false; $('#top').hidden = false; };
// ---- 部品箱 ----
let bin = null, seen = false;
function casePage(keep) {
  const slots = CATS.filter(c => !['chassis', 'fin', 'resin'].includes(c.slot)), row = c => { const l = TABLES[c.slot].map((_, i) => i).filter(i => !(/^(fb|damp|stay|stab|flap|euro)$/.test(c.slot) && !i)); return [l.filter(i => own(c.slot, i)).length, l.length]; };
  const all = [...SHELF, ...PACKS], left = all.filter(q => !gives(q).every(k => st.got[k])).length;
  if (bin) { const c = CATS.find(q => q.slot === bin), l = TABLES[bin].map((p, i) => [p, i]).filter(([, i]) => !(/^(fb|damp|stay|stab|flap|euro)$/.test(bin) && !i)); put(`<div class="ph"><button data-a="bin" data-v="">戻る</button><h2>${c.name}</h2></div>${l.map(([p, i]) => `<button class="pick ${own(bin, i) ? '' : 'shut'}" data-a="${own(bin, i) ? 'fitnow' : isRare(bin, i) ? 'locked' : 'unbox'}" data-v="${own(bin, i) ? bin : sourceOf(bin, i)?.id || 'caps'}" data-i="${i}" ${own(bin, i) && misfit(car(), bin, i) ? 'disabled' : ''}>${pic(bin, p, i)}<span><b>${p.name}</b>${own(bin, i) ? '' : isRare(bin, i) ? '<i class="tag cp">カプセルから出ます</i>' : `<i class="tag">${sourceOf(bin, i).kind === 'kit' ? '箱' : '袋'}のまま。押すと開ける</i>`}<p>${misfit(car(), bin, i) || p.note}</p></span><em>${car()[bin] === i ? '取付中' : figure(bin, p)}</em></button>`).join('')}`, keep); }
  else { const m = car(), n = st.cars.filter(Boolean), nm = k => k === 'fr' ? [...new Set([m.fr, m.rr])].map(i => TABLES.fr[i].name).join('、') : k === 'fb' ? [TABLES.fb[m.fb].name, TABLES.rb[m.rb].name].join('、') : TABLES[k][m[k]].name;
    put(`<div class="ph"><button data-a="go" data-v="garage">車庫へ</button><h2>部品箱</h2></div><div class="mycar">${snapCar(m)}<span><small>部品を付ける車</small><b>${esc(m.name)}</b></span>${n.length > 1 ? '<button data-a="turncar" data-d="-1" aria-label="前の車">‹</button><button data-a="turncar" data-d="1" aria-label="次の車">›</button>' : ''}</div><div class="fill"><span><b>${kinds()}</b> / ${PACKS.length} 種類</span><i><u style="width:${(kinds() / PACKS.length * 100).toFixed(1)}%"></u></i></div>${slots.map(c => { const [a, b] = row(c); return `<button class="line" data-a="bin" data-v="${c.slot}" style="grid-template-columns:14px 1fr auto"><i style="background:${c.bg};height:40px"></i><span><b>${c.name}</b><small>いま ${nm(c.slot)}</small></span><em>${a} / ${b}</em></button>`; }).join('')}${left ? `<div class="block"><p class="s" style="margin-bottom:8px">まだ開けていない箱と袋が${left}個あります。</p><button class="btn" data-a="openall">残りをまとめて開ける</button></div>` : '<p class="block s">箱と袋は、すべて開けました。</p>'}`, keep); }
  if (!keep) main.scrollTop = 0;
}
function goCase(quick) { closeDesk(); reset(); view = 'case'; pick = null; bayEl.hidden = tagEl.hidden = true; main.className = ''; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === 'case')); casePage(); const D = stage.toDesk(); D.style(st.look.bench, st.look.mat); layout(); const mine = [car(), ...st.cars.filter((c, i) => c && i !== st.cur)]; D.showCase(own, mine, { hint: () => { }, done: () => { if (bin) D.zoomTo(bin); }, cell: s => { bin = s; casePage(); D.zoomTo(s); } }, quick, st.look.case); if (!quick) D.auto(); }

const reset = () => { document.body.classList.remove('laid'); laid = false; stage.bench?.quit(); if (stage.bench?.open) { stage.bench.fitAll(); for (const L of stage.bench.items.values()) for (const it of L) { it.t = it.goal; stage.bench.pose(it); } stage.bench.wide = 0; if (stage.back) stage.ty = .75; stage.tp = .42; } lent = false; base = null; };
function layout() { const w = innerWidth, h = innerHeight, cv = $('#stage').style; cv.height = ''; if (view === 'open') { const g = $('#got')?.offsetHeight || 0; stage.size(w, h, { b: g ? g : 60, t: g && h > w ? 60 : 0 }); } else if (atCar() || view === 'case') { const m = main.getBoundingClientRect(), t = $('#top').offsetHeight; if (m.width > w * .9) { cv.height = m.top + 'px'; stage.size(w, m.top, { t, b: laid ? 66 : 0 }); } else stage.size(w, h, { r: m.width, t, b: h < 500 && stage.bench?.open ? 48 : 0 }); } else stage.size(w, h); }
function show(v) { closeDesk(); if (v !== 'garage') reset(); bayEl.hidden = tagEl.hidden = v !== 'garage' && v !== 'home'; bin = null; view = v; pick = null; codeOpen = false; main.className = v === 'garage' ? '' : v === 'home' ? 'home' : 'wide'; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === ({ vs: 'race', edit: 'race', guide: 'home' }[v] || v))); if (v === 'net' && party) { party.car(encode(car())); if (party.host && party.view().ph === 'run') party.back(); } ({ home, garage, net: netPage, shop: shopPage, race: racePage, vs: vsPage, edit: edPage, guide })[v](); main.scrollTop = 0; layout(); }
// 替わった部品の一覧
const swapped = (a, b) => SLOTS.filter(k => a[k] !== b[k] || k === 'damp' && a.dpos !== b.dpos && b.damp);
// 部品箱を開いたまま付け替える。上の場面だけ作業机に移り、組み終わったら箱へ戻る
let turnN = 0; function caseFit(L, was) { const n = ++turnN; stage.mode = 'garage'; stage.bay().shape(innerWidth <= 820 && innerHeight > innerWidth); stage.install(L, assemble(was), assemble(car()), true, cut => { if (!cut) setTimeout(() => { if (view === 'case' && n === turnN) stage.toDesk(); }, 1500); }); }
const act = {
  qual: d => { st.q = d.v; st.qs = 0; stage.quality(d.v); const y = main.scrollTop; guide(1); main.scrollTop = y; },
  shoptab: d => { shopTab = d.v; view === 'shop' ? shopPage() : show('shop'); main.scrollTop = 0; }, caps: d => spinCaps(+d.v), ticket: d => { const n = +d.v, q = n > 1 ? TEN : TICKET; if (st.yen < q) return; st.yen -= q; st.tix += n; snd.fx('put'); shopPage(1); },
  daily1: () => { if (st.free === dayKey()) return; st.free = dayKey(); st.tix++; toast('今日の1枚を受け取りました'); shopPage(1); }, locked: () => toast('カプセルから出る物です。店の「カプセル」で引けます'), brush: d => { brush = d.v; garage(1); }, dyeopen: () => { dyeOpen = !dyeOpen; },
  buy: d => { const q = GOODS.find(x => x.key === d.v); if (!q || st.got[q.key] || st.yen < q.yen) return; st.yen -= q.yen; st.got[q.key] = 1; toast(`${q.name}を買いました`); if (q.set !== 'deco' || st.look.deco.length < SEATS) act.use(d); else shopPage(1); },
  use: d => { const [s, id] = d.v.split(':'), L = st.look; if (s === 'bench') L.bench = +id; else { const q = GOODS.find(x => x.key === d.v); if (s === 'deco') { const k = L.deco.indexOf(q.i); if (k >= 0) L.deco.splice(k, 1); else if (L.deco.length >= SEATS) return toast(`机に置けるのは${SEATS}つまでです。どれかをしまってください`); else L.deco.push(q.i); } else L[s] = q.i; } snd.fx('put'); if (view === 'shop') shopPage(1); }, usego: d => { act.use(d); show('garage'); }, fitcap: d => { const [k, i] = d.v.split(':'); closeDesk(); show('garage'); pick = 'paint'; car()[k === 'paint' ? 'c1' : k] = +i; brush = 'c1'; snd.fx('spray'); garage(); },
  unbox: d => unbox(goods(d.v)), leave: () => { const f = from; if (f === 'case') return goCase(true); const p = pick, l = lent; if (f === 'garage') { closeDesk(); view = 'garage'; stage.mode = 'garage'; pick = p; lent = l; main.className = ''; garage(); layout(); } else show(f); }, case: () => { bin = null; goCase(seen); seen = true; }, bin: d => { bin = d.v || null; casePage(); stage.desk.zoomTo(bin); },
  hint: d => { tipOn.add(+d.i); $('#pit').innerHTML = cardHtml(tips, tipOn); }, shelf: d => { show('garage'); grp = d.v; garage(); },
  fitnow: d => { const s = d.v; if (misfit(car(), s, +d.i)) return toast(misfit(car(), s, +d.i)); if (view !== 'case') { show('garage'); pick = s === 'fin' ? 'paint' : s; } act.equip({ v: s, i: d.i }); toast(`${s === 'fin' ? FINISH[+d.i] : TABLES[s][+d.i].name}を付けました`); },
  build: d => { const k = goods(d.v); let i = st.cars.findIndex((c, j) => !c && j < 8); if (i < 0) i = st.cars.length < 8 ? st.cars.length : -1; if (i < 0) return toast('車庫がいっぱいです。車庫の「コード」から1台ばらしてください'); st.cars[i] = sanitize({ ...k.cfg, name: TABLES.body[k.cfg.body].name }); grantCar(st.got, st.cars[i]); st.cur = i; show('garage'); { const s = assemble(car()); stage.bay().shape(innerWidth <= 820 && innerHeight > innerWidth); stage.install([], s, s, 'all', () => { if (view === 'garage') bay(); }); bay(); } toast(`${i + 1}台目に組みました。電池は店からアルカリを1組付けています`); },
  openall: () => { for (const q of [...SHELF, ...PACKS]) grant(st.got, q); goCase(true); toast('すべて部品箱に入れました'); },
  go: async d => { if (view === 'garage' && d.v !== 'garage') await settle(); show(d.v); }, open: d => openPart(d.v), part: d => { if (pick === d.v) return act.back(); openPart(d.v); },
  back: () => { if (lent) { const r = real(pick), b = stage.bench; lent = false; if (b.off.has(r) && !b.act) { const s = assemble(car()); b.stay = false; stage.install([r], s, s, true, () => { if (view === 'garage') bay(); }); } else { stage.show = true; work(q => q.fitAll()); } } pick = null; base = null; garage(); }, apart: () => { lent = false; work(b => b.takeAll()); }, close2: () => { lent = false; stage.show = true; work(b => b.fitAll()); if (pick) { pick = null; base = null; garage(); } },
  netmake: () => enter(newCode(), true), nethere: () => enter(readCode($('#netcode').value), true), netjoin: () => { const c = readCode($('#netcode').value); if (!c) return toast('番号は5文字です。もう一度確かめてください'); enter(c, false); }, nethall: d => enter(d.v, false),
  netleave: () => { party?.close(); party = null; setHash(''); netBadge(); why = ''; netPage(); }, netready: () => { party.car(encode(car())); party.ready(!party.view().me?.ok); netPage(1); }, netcourse: d => { st.net = d.v; party.rule({ c: course5(courses().find(c => c.id === d.v)) }); netPage(1); }, netlaps: d => { party.rule({ laps: +d.v }); netPage(1); }, netcpu: () => { party.rule({ cpu: !party.h.cpu }); netPage(1); }, netreg: d => { if (d.v === 'own' && !st.my) { toast('先に「レース」の「自分で決める」で、規定を作ってください'); return; } party.rule({ reg: d.v === 'own' ? { ...st.my, id: 'own' } : d.v }); netPage(1); },
  netstart: () => { party.car(encode(car())); if (!party.start(cpus)) toast('2台以上そろうと始められます'); },
  turncar: d => { const L = st.cars.map((c, i) => c ? i : -1).filter(i => i >= 0); st.cur = L[(L.indexOf(st.cur) + +d.d + L.length) % L.length]; codeOpen = false; reset(); if (view === 'case') { turnN++; if (stage.mode !== 'desk') stage.toDesk(); } ({ home, garage, case: casePage })[view](); }, grp: d => { grp = d.v; garage(1); },
  quick: () => check(car(), rule()).length ? show('race') : launch('cup'),
  slot: d => { const i = +d.i; if (!st.cars[i]) { show('shop'); return toast('箱を選んで開けると、空いた場所に1台組めます'); } st.cur = i; codeOpen = false; reset(); garage(); },
  equip: d => { if (!own(d.v, +d.i) && isRare(d.v, +d.i)) return act.locked(); if (!own(d.v, +d.i)) return unbox(sourceOf(d.v, +d.i), { slot: d.v, i: +d.i }); const o = car(), was = { ...o }, g = o.gear, mo = o.motor, dp = o.dpos; o[d.v] = +d.i; st.cars[st.cur] = sanitize(o); const n = car(); if (d.v === 'chassis' && (n.gear !== g || n.motor !== mo)) toast(`合わないので${[n.motor !== mo && 'モーター', n.gear !== g && 'ギヤ'].filter(Boolean).join('と')}を替えました`); else if (d.v !== 'dpos' && n.dpos !== dp) toast('板とぶつかるので、マスダンパーの場所を移しました'); else if (d.v === 'dpos' && n.dpos !== +d.i) toast('その場所は、板とぶつかります'); const L = swapped(was, n); if (d.v === 'fin') snd.fx('spray'); if (view === 'case') { casePage(1); if (L.length) caseFit(L, was); } else { const b = stage.bench; if (L.length && d.v !== 'chassis' && (lent || !b?.open)) { lent = true; b?.shape(innerWidth <= 820 && innerHeight > innerWidth); stage.install(L, assemble(was), assemble(n), false, () => { if (view === 'garage' && !stage.bench.act) bay(); }); } garage(1); } }, paint: d => { car()[d.v] = +d.i; snd.fx('spray'); garage(1); }, num: d => { snd.fx('dial'); car().num = (car().num + +d.d + 100) % 100; garage(1); },
  dial: d => { snd.fx('dial'); const [a, b, s] = DIALS[d.v]; car()[d.v] = Math.max(a, Math.min(b, car()[d.v] + s * +d.d)); garage(1); },
  code: () => { codeOpen = !codeOpen; garage(); }, load: () => { const m0 = decode($('#incode').value), { m, n } = m0 ? mineOnly(m0) : {}; if (!m) return toast('コードが読めません。18、30、42、54文字のどれかです。もう一度確かめてください'); let i = st.cars.findIndex((c, k) => !c && k < 8); if (i < 0) i = st.cars.length < 8 ? st.cars.length : -1; if (i < 0) return toast('車庫がいっぱいです。1台ばらしてください'); st.cars[i] = { ...m, name: 'もらった車' }; grantCar(st.got, m); st.cur = i; codeOpen = false; garage(); toast(n ? `${i + 1}台目に組みました。持っていないカプセルの物は、近い物に替えました` : `${i + 1}台目に組みました`); },
  scrap: () => { st.cars[st.cur] = null; st.cur = st.cars.findIndex(Boolean); codeOpen = false; garage(); },
  copy: d => { const e = $('#' + d.v); e.select(); (navigator.clipboard?.writeText(e.value) ?? Promise.reject()).then(() => toast('写しました'), () => toast('選択しました。手動でコピーしてください')); },
  course: d => { const y = main.scrollTop; st.course = d.v; racePage(1); main.scrollTop = innerWidth <= 820 ? 0 : y; }, cup: () => launch('cup'), reg: d => { st.reg = d.v; if (d.v === 'own') st.my ??= { ...cleanReg({ id: 'own', yen: 3500, mot: 1 }) }; (view === 'vs' ? vsPage : racePage)(1); }, regn: d => { const L = PICK[d.v], i = L.indexOf(rule()[d.v]) + +d.d; st.my = { ...rule(), [d.v]: L[(i + L.length) % L.length] }; racePage(1); }, mend: d => { show('garage'); openPart(d.v); },
  fitcar: d => { const r = d.v === 'net' ? party.view().reg : rule(), f = fit(car(), r); if (!f) return toast('この規定に合う車が組めませんでした'); const c = encode(f); let i = st.cars.findIndex(q => q && encode(q) === c); if (i < 0) { i = st.cars.findIndex((q, k) => !q && k < 8); if (i < 0) i = st.cars.length < 8 ? st.cars.length : -1; if (i < 0) return toast('車庫がいっぱいです。車庫の「コード」から1台ばらしてください'); st.cars[i] = { ...f, name: r.id === 'own' ? '規定の車' : r.name.slice(0, 12) }; grantCar(st.got, f); } st.cur = i; if (d.v === 'net') { party.car(c); netPage(1); } else (d.v === 'vs' ? vsPage : racePage)(1); toast(`${i + 1}台目に、${r.name}に出られる車を組みました。元の車は残っています`); }, test: () => launch('test'), test2: () => launch('test'), vsgo: () => launch('vs'), again: d => launch(d.v), next: d => { st.course = d.v; show('race'); },
  p1: d => { st.cur = +d.i; vsPage(1); }, p2: d => { st.p2 = +d.i; st.p2code = ''; vsPage(1); }, cpu: () => { st.cpu = !st.cpu; vsPage(1); }, p2load: () => { const v = $('#p2code').value; if (!decode(v)) return toast('コードが読めません。18、30、42、54文字のどれかです。もう一度確かめてください'); st.p2code = v; vsPage(1); },
  ready: () => { if (!run.net) signal(); }, quit: () => { const m = run.mode, run0 = came; if (run.net && party && !run.e.find(x => x.by === 'p1').react) party.react(LATE); leave(); run = null; show(m === 'test' || run0 === 'home' ? run0 : m === 'net' ? 'net' : 'race'); }, cam: () => { stage.snap = true; stage.camMode = (stage.camMode + 1) % CAMS.length; stage.oy = stage.op = 0; $('[data-a=cam]').textContent = 'カメラ:' + CAMS[stage.camMode]; }, fast: () => { run.speed = run.speed % 3 + 1; $('[data-a=fast]').textContent = run.speed + '倍速'; }, snd: () => { $('[data-a=snd]').textContent = '音:' + (snd.toggle() ? 'あり' : 'なし'); },
  put: d => { if (inspect(st.edit).closed) return toast('もう一周つながっています。一つ戻すと続きを作れます'); if (st.edit.length > 70) return toast('部品は70個までです'); edKeep(() => { st.edit += d.v; }); }, undo: () => edKeep(() => { if (st.edit.length > 1) st.edit = st.edit.slice(0, -1); }), eclear: () => edKeep(() => { st.edit = 'Ss'; }),
  close: () => { const r = inspect(st.edit); if (r.clash || r.low >= 0) return toast('先に、ぶつかっている所を戻してください'); const t = autoClose(st.edit, 9000); if (t === null) return toast('ここからはつなげません。少し戻してみてください'); edKeep(() => { st.edit += t; }); },
  rand: () => { const all = ['J', 'K', 'H', 'W', 'G', 'U', 'll', 'rr', 'O', 'o'], pickd = ['C']; for (let i = 0; i < 3; i++) pickd.push(...all.splice((Math.random() * all.length) | 0, 1)[0]); if (pickd.includes('U')) pickd.push('D'); const c = randomCourse(Math.random, pickd, 4 + (Math.random() * 4 | 0)); if (!c) return toast('うまく組めませんでした。もう一度押してください'); edKeep(() => { st.edit = c; }); },
  esave: () => { const id = ed.id || 'u' + Date.now(), c = { id, name: ed.name.trim() || '自作コース', code: st.edit, laps: ed.laps, venue: ed.venue, note: '' }, i = st.own.findIndex(q => q.id === id); if (i >= 0) st.own[i] = c; else st.own.push(c); delete st.best[id]; st.course = id; ed = { name: '', venue: 'gym', laps: 6 }; show('race'); },
  eload: () => { const v = $('#ecode').value.replace(/\s/g, ''); if (!/^S[sLRlrCUDJKHWGoO]{1,70}$/.test(v)) return toast('コースのコードではないようです'); edKeep(() => { st.edit = v; }); }, eedit: d => { const c = st.own.find(q => q.id === d.v); ed = { ...c }; edKeep(() => { st.edit = c.code; }); $('.side').scrollTop = 0; }, edel: d => edKeep(() => { st.own = st.own.filter(q => q.id !== d.v); if (st.course === d.v) st.course = 'c0'; if (ed.id === d.v) delete ed.id; }),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; snd.boot(); act[b.dataset.a]?.(b.dataset); save(); });
document.addEventListener('pointerdown', e => { snd.boot(); const b = e.target.closest('[data-p]'); if (b) { e.preventDefault(); return press(+b.dataset.p); } const l = run && run.mode !== 'vs' && !e.target.closest('button') && $('#push .lit'); if (l) press(+l.dataset.p); });
// ＋と−は、押し続けると進む
let rep = 0; const stopRep = () => { clearTimeout(rep); clearInterval(rep); rep = 0; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-a=dial],[data-a=num]'); if (!b) return; stopRep(); rep = setTimeout(() => { rep = setInterval(() => { act[b.dataset.a](b.dataset); save(); }, 85); }, 380); });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, stopRep); document.addEventListener('scroll', stopRep, true);
document.addEventListener('input', e => { const t = e.target; if (t.id === 'carname') { car().name = t.value; save(); const e = bayEl.querySelector('.ttl b'); if (e) e.textContent = t.value || '名なし'; } if (t.id === 'netname') { st.nick = t.value; save(); } if (t.id === 'netcode') typed = t.value; if (t.id === 'ename') ed.name = t.value; if (t.id === 'evenue') ed.venue = t.value; if (t.id === 'elaps') ed.laps = +t.value; });
document.addEventListener('keydown', e => { if (view === 'open' && !e.repeat) { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); stage.desk.auto(); } if (e.key === 'Escape') act.leave(); } if (!run || e.repeat) return; const k = e.key.toLowerCase(); if (k === ' ' || k === 'f' || k === 'j') { e.preventDefault(); if (run.phase === 'grid') return act.ready(); if (k === 'j') press(byKey('p2')); else if (k === 'f' || run.mode !== 'vs') press(byKey('p1')); } if (k === 'c') act.cam(); if (k === 'escape') act.quit(); });
addEventListener('resize', () => { if (atCar()) bay(); layout(); });

async function boot() {
  try { await Promise.race([Promise.all(['30px "Reggae One"', '700 30px "BIZ UDPGothic"', '16px "BIZ UDPGothic"'].map(f => document.fonts.load(f, '雷轟7'))), new Promise(r => setTimeout(r, 4000))]); } catch { }
  try { stage = new Stage($('#stage')); } catch (e) { main.innerHTML = '<p class="block">この端末では立体表示(WebGL)が使えないため、遊べません。別のブラウザで開いてください。</p>'; return; }
  stage.quality(st.q, st.q === 'auto' ? st.qs : 0); stage.onScale = v => { st.qs = +v.toFixed(3); save(); };
  stage.onDraw = () => { if (view === 'garage') seatTags(); seatCase(); }; stage.onTap = k => { if (!atCar() || !k) return; snd.boot(); if (k === '@case') return goCase(); if (k === '@kit') return unbox(KITS[car().body]); if (view === 'home') { show('garage'); grp = runnerOf(k)[0]; garage(); } else act.part({ v: k }); save(); }; stage.snd = n => { snd.fx(n); if (st.buzz !== 0 && /^(body|motor|bat|gear|tire|rim|plate|damp|snap)$/.test(n)) navigator.vibrate?.(9); }; await loadBody(TABLES.body[car().body].id); flushPaint(); show(hashCode() ? 'net' : 'home'); requestAnimationFrame(frame); addEventListener('hashchange', () => { if (hashCode() && !party && !run) show('net'); }); album('parts').then(() => album('shelf')).catch(() => { }).then(loadAll);
}
boot();
