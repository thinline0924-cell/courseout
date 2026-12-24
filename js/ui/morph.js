// 画面の書きかえ。全部を作り直さず、変わった所だけ直す(押したボタンや写真が消えて点滅しない)
const sync = (a, b) => {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => {
    const o = A[i]; if (!o) return a.append(n); if (o.nodeName !== n.nodeName || o.id !== n.id) return o.replaceWith(n); if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (n.nodeType !== 1) return;
    const wait = n.nodeName === 'IMG' && n.hasAttribute('data-car'); // 次の写真が撮れるまで、前の写真を出しておく
    for (const k of o.getAttributeNames()) if (!n.hasAttribute(k) && !(wait && k === 'src')) o.removeAttribute(k);
    for (const k of n.getAttributeNames()) { const v = n.getAttribute(k); if (o.getAttribute(k) !== v) { o.setAttribute(k, v); if (k === 'value') o.value = v; } } sync(o, n);
  }); for (const o of A.slice(B.length)) o.remove();
};
export function morph(el, html) { const t = document.createElement('template'); t.innerHTML = html; sync(el, t.content); }
