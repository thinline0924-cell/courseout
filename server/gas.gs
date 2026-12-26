// みんなの記録を、Google スプレッドシートに集める(Google Apps Script)。README の「記録会のしくみ」に置き方がある
// シートの「非表示」の列に何か書くと、その人の情報はゲームに出なくなる
var KINDS = ['runs', 'cars', 'likes'], HEAD = ['ID', '名前', 'データ', '更新', '非表示'], MAX = { runs: 3000, cars: 2000, likes: 3000 };
function sheet_(k) { var b = SpreadsheetApp.getActiveSpreadsheet(), s = b.getSheetByName(k); if (!s) { s = b.insertSheet(k); s.appendRow(HEAD); } return s; }
function rows_(k) { var s = sheet_(k), n = s.getLastRow() - 1; return n > 0 ? s.getRange(2, 1, n, 5).getValues() : []; }
function json_(d) { return ContentService.createTextOutput(JSON.stringify(d)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s, n) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n); }
function code_(s) { return typeof s === 'string' && s.length <= 80 && /^[0-9A-Z-]+$/.test(s); }
function int_(v) { return typeof v === 'number' && Math.floor(v) === v && v >= 0 && v < 1e9; }
function id_(key) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key).slice(0, 8).map(function (b) { return ((b + 256) % 256 + 256).toString(16).slice(1); }).join(''); }
// 形の合う物だけを残す。記録が本当に出るかどうかは、見る人のゲームが同じ計算をして確かめる
function shape_(k, b) {
  var now = Date.now();
  if (k === 'runs') { var r = {}; Object.keys(b.r || {}).slice(0, 60).forEach(function (c) { if (!/^[a-z]\d{1,2}$/.test(c)) return; ['t', 'c', 'v', 'T', 'C', 'V'].forEach(function (j) { var q = b.r[c] && b.r[c][j]; if (Array.isArray(q) && int_(q[0]) && code_(q[1])) (r[c] = r[c] || {})[j] = [q[0], q[1]]; }); }); var d = { n: clean_(b.n, 12), ver: int_(b.ver) ? b.ver : 1, r: r }, p = b.p; if (p && code_(p.c)) d.p = { c: p.c, cn: clean_(p.cn, 14), w: clean_(p.w, 60), at: now }; return d; }
  if (k === 'cars') return { n: clean_(b.n, 12), l: (Array.isArray(b.l) ? b.l : []).slice(0, 5).filter(function (q) { return q && /^[a-z0-9]{4,16}$/.test(q.id) && code_(q.c); }).map(function (q) { return { id: q.id, c: q.c, name: clean_(q.name, 14), w: clean_(q.w, 60), at: Math.min(int_(Math.floor(q.at / 1e4)) ? q.at : 0, now) }; }) };
  var l = {}; Object.keys(b.l || {}).filter(function (q) { return /^[0-9a-f]{16}\/[a-z0-9]{4,16}$/.test(q); }).slice(0, 500).forEach(function (q) { l[q] = 1; }); return { l: l };
}
function doGet() {
  var box = CacheService.getScriptCache(), had = box.get('all'); if (had) return ContentService.createTextOutput(had).setMimeType(ContentService.MimeType.JSON);
  var out = { app: 'courseout' }; KINDS.forEach(function (k) { out[k] = rows_(k).filter(function (q) { return q[0] && !q[4]; }).map(function (q) { try { return [String(q[0]), JSON.parse(q[2])]; } catch (e) { return null; } }).filter(Boolean); });
  var n = {}; out.likes.forEach(function (q) { Object.keys(q[1].l || {}).forEach(function (k) { n[k] = (n[k] || 0) + 1; }); }); out.likes = Object.keys(n).map(function (k) { return [k, n[k]]; });
  var s = JSON.stringify(out); if (s.length < 30000) box.put('all', s, 30); return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) {
  var t = e && e.postData && e.postData.contents || '', b; if (t.length > 45000) return json_({ ok: false, code: 413 }); try { b = JSON.parse(t); } catch (x) { return json_({ ok: false, code: 400 }); }
  if (!b || typeof b.key !== 'string' || !/^[a-z0-9]{16,64}$/.test(b.key) || KINDS.indexOf(b.k) < 0) return json_({ ok: false, code: 400 });
  var id = id_(b.key), box = CacheService.getScriptCache(), hits = +box.get('h' + id) || 0; if (hits >= 20) return json_({ ok: false, code: 429 }); box.put('h' + id, String(hits + 1), 60);
  var d = shape_(b.k, b), lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return json_({ ok: false, code: 429 });
  try {
    var s = sheet_(b.k), L = rows_(b.k), at = -1; for (var i = 0; i < L.length; i++) if (L[i][0] === id) { at = i; break; } if (at < 0 && L.length >= MAX[b.k]) return json_({ ok: false, code: 507 });
    // 名前は「」で囲む。= で始まる名前が、シートの数式として動かないようにするため。ID も文字のまま置く
    var row = at < 0 ? L.length + 2 : at + 2, r = s.getRange(row, 1, 1, 4); r.setNumberFormat('@'); r.setValues([[id, '「' + (d.n || '') + '」', JSON.stringify(d), new Date().toISOString()]]); SpreadsheetApp.flush(); box.remove('all');
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}
