// 画面を一通り操作して撮影する: node tools/walk.cjs <出力先> <pc|sp|yoko> [pages|race]
const { chromium } = require('playwright');
(async () => {
  const [, , dir, kind, part] = process.argv, size = { pc: [1280, 760], sp: [390, 800], yoko: [780, 360] }[kind];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: kind !== 'pc' }); let n = 0;
  p.on('console', m => m.type() === 'error' && console.log(kind, 'ERR', m.text())); p.on('pageerror', e => console.log(kind, 'PE', e.message, (e.stack || '').split('\n')[1]));
  const shot = async s => { await p.screenshot({ path: `${dir}/${kind}${n++}-${s}.png` }); const o = await p.evaluate(() => { const m = document.querySelector('#main'); return m.scrollWidth - m.clientWidth; }); if (o > 1) console.log(kind, s, '横はみ出し', o); };
  const tab = s => p.evaluate(s => { const k = s.match(/^(?:\.tile|\[data-a=open\])\[data-v=(\w+)\]/)?.[1], g = Object.entries({ A: 'body paint', B: 'chassis resin stay', C: 'motor gear bat shaft axle', D: 'tire comp rim', E: 'fr fu rr ru ms', F: 'stab rstab euro fb rb damp dampm dampf flap' }).find(([, l]) => l.split(' ').includes(k))?.[0]; if (g && !document.querySelector(s)) document.querySelector(`[data-a=grp][data-v=${g}]`)?.click(); }, s); const tap = async s => { await tab(s); await p.locator(s).first().click({ timeout: 20000 }); await p.waitForTimeout(250); };
  // 描画の遅い環境でも走り切れるよう、1コマで進める時間の上限をゆるめる
  await p.route('**/js/main.js', async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace('Math.min(.05, avg', 'Math.min(.2, avg').replace('Math.min(dt, .05)', 'Math.min(dt, .2)').replace('dt > .25', 'dt > 2').replace('if (!st.tut)', 'if (false)') }); });
  await p.goto('http://localhost:8123/'); await p.waitForSelector('.press.ok', { timeout: 45000 }); await p.click('.press'); await p.waitForSelector('.nm', { timeout: 45000 }); await p.evaluate(() => document.querySelector('#spots [data-v=garage]').click()); await shot('home'); await p.locator('#nav [data-v=garage]').click(); await p.waitForSelector('.tile', { timeout: 30000 }); await p.waitForTimeout(500); await shot('garage');
  if (part !== 'race') {
  await tap('[data-a=open][data-v=motor]'); await tap('[data-a=equip][data-i="1"]'); await shot('motor'); await tap('[data-a=back]');
  await tap('[data-a=open][data-v=chassis]'); await p.waitForFunction(() => !document.querySelector('img[data-car]'), null, { timeout: 30000 }).catch(() => console.log(kind, '写真が残っている')); await shot('chassis'); await tap('[data-a=back]'); await tap('[data-a=open][data-v=body]'); await shot('body'); await tap('[data-a=back]'); await tap('[data-a=open][data-v=paint]'); await shot('paint'); await tap('.rooms [data-v=garage]');
  await tap('#nav [data-v=race]'); await shot('race'); await tap('#nav [data-v=home]'); await tap('[data-a=more]'); await tap('.sheet [data-v=vs]'); await shot('vs');
  await tap('#nav [data-v=race]'); await tap('#nav [data-v=home]'); await tap('[data-a=more]'); await tap('.sheet [data-v=edit]'); for (const k of 'JLUsLC') await tap(`[data-a=put][data-v=${k}]`); await shot('edit'); await tap('[data-a=close]'); await shot('edit2'); await tap('#nav [data-v=home]'); await tap('[data-a=more]'); await tap('.sheet [data-v=guide]'); await shot('guide');
  } if (part === 'pages') { console.log(kind, 'pages ok'); return b.close(); }
  await tap('#nav [data-v=race]'); await tap('[data-a=cup]'); await p.waitForTimeout(900); await shot('grid'); await tap('[data-a=ready]');
  await p.waitForSelector('#push .lit', { timeout: 60000 }); await p.locator('#push button').first().dispatchEvent('pointerdown'); await p.waitForTimeout(2500); await shot('run'); await tap('[data-a=cam]'); await p.waitForTimeout(1200); await shot('chase'); await tap('[data-a=fast]'); await tap('[data-a=fast]');
  await p.waitForSelector('#rec', { timeout: 150000 }); await p.waitForTimeout(300); await shot('result'); console.log(kind, 'ok', await p.locator('h1').innerText()); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
