// どの端末・どのブラウザでも、最後の1桁まで同じ答えになる計算。
// オンライン対戦では、全員の端末が同じレースを別々に計算する。四則と平方根は規格で答えが決まっているが、
// Math.sin などは作りによって端の桁がちがい、それが数秒で別のレースになる。だから四則だけで作り直してある。
const P1 = 1.5707963267341256, P2 = 6.077100506506192e-11; // π/2 を二つに分けたもの
const S = r => { const z = r * r; return r * (1 + z * (-1 / 6 + z * (1 / 120 + z * (-1 / 5040 + z * (1 / 362880 + z * (-1 / 39916800 + z * (1 / 6227020800 - z / 1307674368000))))))); };
const C = r => { const z = r * r; return 1 + z * (-1 / 2 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 + z * (-1 / 3628800 + z * (1 / 479001600 - z / 87178291200)))))); };
const quad = (x, o) => { const k = Math.round(x / (Math.PI / 2)), r = x - k * P1 - k * P2, q = (((k + o) % 4) + 4) % 4; return q === 0 ? S(r) : q === 1 ? C(r) : q === 2 ? -S(r) : -C(r); };
export const sin = x => quad(x, 0), cos = x => quad(x, 1);
export const hyp = (x, y, z = 0, w = 0) => Math.sqrt(x * x + y * y + z * z + w * w);
export function exp(x) {
  const n = Math.round(x / 0.6931471805599453), r = x - n * 0.6931471805599453; let s = 1; for (let i = 16; i > 0; i--) s = 1 + s * r / i;
  for (let i = 0; i < Math.abs(n); i++) s = n > 0 ? s * 2 : s / 2; return s;
}
function atan(t) { // 0〜1
  for (let i = 0; i < 3; i++) t = t / (1 + Math.sqrt(1 + t * t)); const z = t * t; let s = 0; for (let k = 21; k > 0; k -= 2) s = 1 / k - z * s; return 8 * t * s;
}
export function atan2(y, x) { const a = Math.abs(x), b = Math.abs(y); if (!a && !b) return 0; let r = b <= a ? atan(b / a) : Math.PI / 2 - atan(a / b); if (x < 0) r = Math.PI - r; return y < 0 ? -r : r; }
