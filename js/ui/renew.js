// アプリを新しい版に替える。開いたとき、裏から戻ったとき、15分ごとに調べ、遊びのじゃまにならない所でだけ切り替える
export function renew({ idle, keep, tell, title }) {
  const S = navigator.serviceWorker, on = S && location.protocol === 'https:', had = on && !!S.controller, self = { on, ready: false, no: '', apply() { }, check: async () => 'off', all() { } }; if (!on) return self;
  let r = null, last = 0, gone = false, moved = false, asked = false; const reload = () => { if (gone) return; gone = true; keep(); location.reload(); };
  // 入れ替わったら読み直す。別の窓が替えたときは、手が空くまで待つ
  S.addEventListener('controllerchange', () => { if (!had) return; moved = true; if (asked || title()) reload(); else found(); });
  const found = () => { if (!had || !(moved || r?.waiting)) return; if (title()) return self.apply(); if (!self.ready) { self.ready = true; tell(); } };
  self.apply = () => { if (moved) return reload(); if (!r?.waiting) return; asked = true; keep(); r.waiting.postMessage('now'); };
  const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed') found(); });
  self.check = async () => { if (!r) return 'ng'; last = Date.now(); try { await r.update(); } catch { return 'ng'; } if (moved || r.waiting) { found(); return 'ready'; } return r.installing ? 'load' : 'same'; };
  self.all = () => S.ready.then(q => q.active.postMessage('all')).catch(() => { });
  self.back = async () => { if ((moved || r?.waiting) && had && idle()) return self.apply(); if (Date.now() - last > 6e4) await self.check(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) self.back(); }); addEventListener('pageshow', e => { if (e.persisted) self.back(); }); setInterval(() => { if (!document.hidden) self.check(); }, 9e5);
  S.addEventListener('message', e => { if (e.data?.no) self.no = e.data.no; });
  S.register('sw.js', { updateViaCache: 'none' }).then(q => { r = q; last = Date.now(); watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); found(); return S.ready; }).then(q => q.active.postMessage('no')).catch(() => { if (!r) self.on = false; });
  return self;
}
