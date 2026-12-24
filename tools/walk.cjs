// 画面を一通り操作して撮影する: node tools/walk.cjs <出力先> <pc|sp|yoko>
const { chromium } = require('playwright');
(async () => {
  const [, , dir, kind] = process.argv, size = { pc: [1280, 760], sp: [390, 800], yoko: [780, 360] }[kind];
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: kind !== 'pc' }); let n = 0;
  p.on('console', m => m.type() === 'error' && console.log(kind, 'ERR', m.text())); p.on('pageerror', e => console.log(kind, 'PE', e.message, (e.stack || '').split('\n')[1]));
  const shot = async s => { await p.screenshot({ path: `${dir}/${kind}${n++}-${s}.png` }); const o = await p.evaluate(() => { const m = document.querySelector('#main'); return m.scrollWidth - m.clientWidth; }); if (o > 1) console.log(kind, s, '横はみ出し', o); };
  const tap = async s => { await p.locator(s).first().click({ timeout: 20000 }); await p.waitForTimeout(250); };
  await p.goto('http://localhost:8123/'); await p.waitForSelector('.slots', { timeout: 30000 }); await p.waitForTimeout(500); await shot('garage');
  await tap('[data-a=open][data-v=motor]'); await tap('[data-a=equip][data-i="1"]'); await shot('motor'); await tap('[data-a=back]');
  await tap('[data-a=open][data-v=body]'); await shot('body'); await tap('[data-a=back]'); await tap('[data-a=open][data-v=paint]'); await shot('paint'); await tap('[data-a=back]');
  await tap('#nav [data-v=race]'); await shot('race'); await tap('[data-a=go][data-v=vs]'); await shot('vs');
  await tap('#nav [data-v=edit]'); for (const k of 'JLUsLC') await tap(`[data-a=put][data-v=${k}]`); await shot('edit'); await tap('[data-a=close]'); await shot('edit2'); await tap('#nav [data-v=guide]'); await shot('guide');
  await tap('#nav [data-v=race]'); await tap('[data-a=cup]'); await p.waitForTimeout(900); await shot('grid'); await tap('[data-a=ready]');
  await p.waitForSelector('#push .lit', { timeout: 60000 }); await p.locator('#push button').first().dispatchEvent('pointerdown'); await p.waitForTimeout(2500); await shot('run'); await tap('[data-a=cam]'); await p.waitForTimeout(1200); await shot('chase'); await tap('[data-a=fast]'); await tap('[data-a=fast]');
  await p.waitForSelector('#rec', { timeout: 150000 }); await p.waitForTimeout(300); await shot('result'); console.log(kind, 'ok', await p.locator('h1').innerText()); await b.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
