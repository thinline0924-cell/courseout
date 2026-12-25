// セーブデータ。この端末の2か所(localStorage と IndexedDB)に同じ物を置き、片方が消えても戻せるようにする
const KEY = 'courseout.v1', TAG = 'CO1.';
let db = null, timer = 0, last = '', okL = true;
const open = () => db ??= new Promise((ok, ng) => { const r = indexedDB.open('courseout', 1); r.onupgradeneeded = () => { r.result.createObjectStore('save'); r.result.createObjectStore('photo'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const io = async (box, mode, f) => { const d = await open(); return new Promise((ok, ng) => { const t = d.transaction(box, mode), q = f(t.objectStore(box)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ng(t.error); }); };
const read = s => { try { const d = JSON.parse(s); return d && Array.isArray(d.cars) && d.cars.some(Boolean) ? d : null; } catch { return null; } };
export async function loadSave() {
  let a = null, b = null; try { a = read(localStorage.getItem(KEY)); } catch { okL = false; } try { b = read(await Promise.race([io('save', 'readonly', s => s.get('main')), new Promise(r => setTimeout(r, 1200))])); } catch { }
  return a && b ? (b.at || 0) > (a.at || 0) ? b : a : a || b;
}
// 押すたびに全部を書くと引っかかるので、手が止まってから1回だけ書く。画面を離れるときは、すぐに書く
export function saver(get) {
  const flush = () => { clearTimeout(timer); timer = 0; const d = get(), s0 = JSON.stringify({ ...d, at: 0 }); if (s0 === last) return; last = s0; d.at = Date.now(); const s = JSON.stringify(d); try { localStorage.setItem(KEY, s); okL = true; } catch { okL = false; } io('save', 'readwrite', o => o.put(s, 'main')).catch(() => { }); };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  const f = () => { timer ||= setTimeout(flush, 350); }; f.now = flush; return f;
}
export const keep = () => navigator.storage?.persist?.().catch(() => false);
export const where = async () => { let p = false; try { p = await navigator.storage.persisted(); } catch { } return okL ? `この端末に自動で保存しています。${p ? '空き容量が減っても、消されない場所に置いてあります。' : 'ブラウザの履歴やサイトのデータを消すと、いっしょに消えます。'}` : 'この画面では、端末に保存できません。閉じる前に、下の文字をコピーして残してください。'; };
// 文字にする・文字から戻す。圧縮が使えないブラウザでは、そのまま
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const pipe = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export async function toCode(st) { const u = new TextEncoder().encode(JSON.stringify(st)); return globalThis.CompressionStream ? TAG + 'z' + b64(await pipe(u, new CompressionStream('deflate-raw'))) : TAG + 'j' + b64(u); }
export async function fromCode(t) { t = t.replace(/\s/g, ''); if (!t.startsWith(TAG) || t.length > 2e6) return null; try { let u = Uint8Array.from(atob(t.slice(5)), c => c.charCodeAt(0)); if (t[4] === 'z') u = await pipe(u, new DecompressionStream('deflate-raw')); return read(new TextDecoder().decode(u)); } catch { return null; } }
// 車の写真。撮り直しを減らす
export const getShot = k => io('photo', 'readonly', s => s.get(k)).catch(() => null);
export const putShot = (k, b) => io('photo', 'readwrite', s => s.put(b, k)).catch(() => { });
