// 挑戦の金の線が、カプセルを使わない車で越えられることを、実際に走らせて確かめる。gold0〜3 の4つに分けて同時に回す
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DAILY, entries, mark, medal, seedOf, okPart } from '../js/data/daily.js';
import { TABLES, decode } from '../js/data/parts.js';
import { rares } from '../js/data/prize.js';
import { RIVALS } from '../js/data/rivals.js';
import { COURSES } from '../js/data/courses.js';
import { buildTrack } from '../js/sim/track.js';
import { trial } from '../js/sim/race.js';
const GOLD = JSON.parse(fs.readFileSync(new URL('./gold.json', import.meta.url)));
export const go = (d, m) => trial(buildTrack(d.code, 3), entries(d, m, d.rivals ? RIVALS[COURSES.findIndex(c => c.code === d.code)].map(r => decode(r[1])) : []), d.laps, seedOf(d), d.env, d.max);
export const gold = p => { for (const d of DAILY.filter((_, i) => i % 4 === p)) test(`カプセルを使わない車で金が取れる: ${d.name}`, () => { const m = decode(GOLD[d.id]); assert.deepEqual(rares(m).filter(k => k !== 'fin'), []); assert.deepEqual(okPart(d, m, TABLES), []); assert.equal(medal(d, mark(d, go(d, m))), 3, `${mark(d, go(d, m))}`); }); };
