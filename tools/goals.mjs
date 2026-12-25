// probe の結果をまとめて、銅・銀・金の線を決める。使い方: node tools/goals.mjs
import fs from 'node:fs'; import { DAILY, GOAL } from '../js/data/daily.js';
const u = f => new URL(f, import.meta.url), all = fs.existsSync(u('probe.json')) ? JSON.parse(fs.readFileSync(u('probe.json'))) : {};
for (const f of fs.readdirSync(u('.')).filter(f => /^probe\.\d+\.json$/.test(f))) { Object.assign(all, JSON.parse(fs.readFileSync(u(f)))); fs.unlinkSync(u(f)); }
fs.writeFileSync(u('probe.json'), JSON.stringify(all)); const G = {};
for (const d of DAILY) { const p = all[d.id]; if (!p || p.v == null) { console.log('なし', d.id); continue; } const b = p.v, up = (v, n = 1) => Math.ceil(v * 10 ** n) / 10 ** n, dn = (v, n = 1) => Math.floor(v * 10 ** n) / 10 ** n;
  G[d.id] = d.goal === 'time' ? [up(b * 1.9), up(b * 1.3), up(b * 1.08)] : d.goal === 'save' ? [up(b * 3), up(b * 1.8), up(b * 1.2)] : d.goal === 'beat' ? [3, 2, 1] : d.goal === 'near' ? [3, 1, .3] : d.goal === 'even' ? [.6, .35, up(Math.max(.15, b * 1.4), 2)] : d.goal === 'slow' ? [dn(b * .5, 0), dn(b * .7, 0), dn(b * .88, 0)] : d.goal === 'air' ? [dn(b * .35, 2), dn(b * .65, 2), dn(b * .9, 2)] : [dn(b * .72), dn(b * .86), dn(b * .955)]; }
fs.writeFileSync(u('../js/data/goals.js'), '// tools/probe.mjs と tools/goals.mjs で作る。[銅, 銀, 金]\nexport const GOALS = {\n' + Object.entries(G).map(([k, v]) => `  ${k}: [${v.join(', ')}],\n`).join('') + '};\n');
fs.writeFileSync(u('../test/gold.json'), JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k]) => G[k]).map(([k, p]) => [k, p.code])))); console.log(Object.keys(G).length, 'こ');
