// 記録会の走り。1台だけ、2レーン、決まった乱数で走る。記録は「車のコード」と「コース」だけで決まるので、だれでも計算し直して確かめられる
import { trial } from './race.js';
import { buildTrack } from './track.js';
import { assemble, decode } from '../data/parts.js';
import { check, REGS } from '../data/regs.js';
import { total } from '../data/price.js';
import { rares } from '../data/prize.js';
import { COURSES } from '../data/courses.js';

export const REC = { seed: 20261, lane: 1, max: 120, ver: 1 }; // 物理か部品を変えて記録が合わなくなるときは ver を上げる
export const recEntry = m => [{ spec: assemble(m), lane: REC.lane }];
export const kinds = [['t', '周回時間', v => (v / 1e4).toFixed(2) + '秒', 1], ['c', 'コスパ', v => v + '点', -1], ['v', '最高速', v => (v / 100).toFixed(1) + 'km/h', -1]];
export const fair = m => !rares(m).some(k => !/^(c\d|k..|pat|fin)$/.test(k)); // 色や模様は速さに関わらない
// 成績。完走していなければ null。距離はコースの長さ×周回
export function score(race, m, laps) {
  const c = race.cars[0]; if (!c.finished) return null; const t = c.finished, km = race.track.n * .01 * laps / t * 3.6;
  return { t: Math.round(t * 1e4), v: Math.round(c.maxV * 360), c: Math.round(km ** 3 / Math.max(1, total(m)) * 1000), y: total(m) };
}
// cid のコースを code の車で走った成績。車検に落ちる車や、読めないコードは null
export function verify(cid, code) { const c = COURSES.find(q => q.id === cid), m = typeof code === 'string' && code.length <= 80 && decode(code); if (!c || !m || !/^([0-9A-HJKMNP-TV-Z]{6}-)*[0-9A-HJKMNP-TV-Z]{1,6}$/.test(code) || check(m, REGS[0]).length) return null; const s = score(trial(buildTrack(c.code, 3), recEntry(m), c.laps, REC.seed, undefined, REC.max), m, c.laps); return s && { ...s, f: fair(m) }; }
// 自分の記録の束へ加える。r[cid] = {t,c,v: [値, コード], T,C,V: カプセルの部品を使わない車だけの記録}
export function merge(r, cid, s, code) { const q = { ...(r[cid] || {}) }; let up = false; for (const [k, , , sg] of kinds) for (const j of s.f ? [k, k.toUpperCase()] : [k]) if (!q[j] || s[k] * sg < q[j][0] * sg) { q[j] = [s[k], code]; up = true; } return up ? { ...r, [cid]: q } : r; }
