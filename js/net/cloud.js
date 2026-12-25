// セーブデータのバックアップ。claude.ai のページで開いたときだけ、本人しか読めない場所(data/users/<本人>)に置く。ほかの場所では何もしない
import { toCode, fromCode } from '../store.js';
const MARK = 'courseout.sync', GAP = 20000, seen = () => { try { return +localStorage.getItem(MARK) || 0; } catch { return 0; } }, note = v => { try { localStorage.setItem(MARK, v); } catch { } };
// get() はいまのデータ、had() は端末に消したくないデータがあるか、ask(別の端末のデータ, 日時) は食い違ったとき。答えは 'cloud' か 'mine'
// 戻り値の say は画面に出す一言
export async function openCloud({ get, had, take, ask, db: given, uid: gid }) {
  const C = { on: false, say: '', push: () => { } }; let db = given, uid = gid;
  if (!db) { if (!window.claude?.use) return C; try { const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); db = d; uid = u && await u.id(); } catch { } } if (!db || !uid) return C;
  let doc, snap; try { doc = db.doc(`data/users/${uid}/save`); snap = await doc.get(); } catch { C.say = 'バックアップの場所につながりませんでした。データは端末に残っています。'; return C; } if (snap.metadata?.fromCache) { C.say = 'バックアップの場所につながりませんでした。データは端末に残っています。'; return C; }
  let last = '', at = 0, busy = false, t = 0, dead = false; const strip = d => JSON.stringify({ ...d, at: 0 });
  const put = async () => { t = 0; if (busy || dead) return; const s = strip(get()); if (s === last) return; busy = true; const now = Date.now(); try { await doc.set({ at: now, s: await toCode(get()) }); last = s; at = now; note(now); C.say = '自分のアカウントにもバックアップを置いています。別の端末で開いても、続きから遊べます。'; } catch (e) { C.say = 'バックアップを置けませんでした。データは端末に残っています。'; if (e?.code !== 'unavailable' && e?.code !== 'resource_exhausted') dead = true; } busy = false; if (!dead && strip(get()) !== last) t ||= setTimeout(put, GAP); };
  C.push = now => { if (now) { clearTimeout(t); put(); } else t ||= setTimeout(put, GAP); };
  const c = snap.exists ? snap.data() : null, d = c && typeof c.s === 'string' ? await fromCode(c.s) : null;
  if (d && c.at !== seen() && strip(d) !== strip(get())) { if (!had() || await ask(d, c.at) === 'cloud') { await take(d); note(c.at); } }
  else if (c && !d) { C.say = 'バックアップが読めない形なので、上書きしていません。'; dead = true; return C; }
  C.on = true; await put(); return C;
}
