import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { render, stamp } from '../tools/app.mjs';
const root = new URL('../', import.meta.url), at = p => new URL(p, root);
test('アプリの部品表が、いまのファイルと合っている(古いときは node tools/app.mjs)', () => assert.ok(readFileSync(at('sw-list.js'), 'utf8') === render(), '古い'));
test('アプリの印(sw.js)が、部品表と合っている', () => assert.ok(readFileSync(at('sw.js'), 'utf8') === stamp(), '古い'));
test('アプリの説明書きの絵が、全部ある', () => { const m = JSON.parse(readFileSync(at('app.webmanifest'), 'utf8')); assert.ok(m.icons.length); for (const i of m.icons) assert.ok(existsSync(at(i.src)), i.src); });
