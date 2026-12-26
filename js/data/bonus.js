// ログインボーナス。1日1回、7日で1まわり。間があいても、続きの日から受け取れる
import { gain } from './money.js';
export const BONUS = [
  { give: { yen: 500 }, name: '賞金 500円' },
  { give: { tix: 1 }, name: 'ガチャチケット 1枚' },
  { give: { cell: [2, 1] }, name: 'ニッケル水素・スタンダード 1組' },
  { give: { yen: 1000 }, name: '賞金 1,000円' },
  { give: { care: ['*', 3] }, name: 'メンテナンス用品 4種類' },
  { give: { tix: 2 }, name: 'ガチャチケット 2枚' },
  { give: { yen: 2000, tix: 3, fuda: 1 }, name: 'チケット3枚、2,000円、交換メダル1枚' },
];
export const bonusDay = st => (st.log?.n || 0) % BONUS.length, bonusOpen = (st, key) => st.log?.key !== key;
// 今日の分を受け取る。もう受け取っていたら null
export function bonusTake(st, key) { if (!bonusOpen(st, key)) return null; const b = BONUS[bonusDay(st)]; gain(st, b); st.log = { key, n: (st.log?.n || 0) + 1 }; return b; }
