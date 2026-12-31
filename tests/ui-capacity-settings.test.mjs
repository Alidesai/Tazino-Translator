import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const html = await read('extension/options.html');
const js = await read('extension/options.js');
const popup = await read('extension/popup.js');
const stringsSource = await read('extension/strings.js');
const bg = await read('extension/background.js');
const textUtils = await read('extension/text-utils.js');
const stringsContext = {};
vm.createContext(stringsContext);
vm.runInContext(stringsSource, stringsContext, { filename: 'strings.js' });
vm.runInContext(textUtils, stringsContext, { filename: 'text-utils.js' });

test('long-text handling is automatic and exposes no manual total or chunk capacity controls', () => {
  for (const id of ['inputLimitMode','maxInputChars','maxChunkChars','customNumCtx','customMaxTokens','customCapacityFields']) {
    assert.doesNotMatch(html, new RegExp('id="' + id + '"'));
    assert.doesNotMatch(js, new RegExp(id));
  }
  assert.match(html, /data-i18n="capacityAutoDescription"/);
  assert.match(bg, /function getMaxInputChars\(\)\s*\{\s*\/\/ Total input size is not capped/);
  assert.match(bg, /return getInputLimit\(target\)/);
  assert.doesNotMatch(popup, /maxInputChars|\.maxLength|setAttribute\(['"]maxlength/);
  assert.equal(stringsContext.TAZINO_TEXT.getInputLimit('fa'), 10000);
  assert.equal(stringsContext.TAZINO_TEXT.getInputLimit('en'), 6000);
});

test('automatic long-text explanation is localized in Persian and English', () => {
  for (const lang of ['fa','en']) {
    const value = stringsContext.TAZINO_I18N.t(lang, 'capacityAutoDescription');
    assert.notEqual(value, 'capacityAutoDescription');
    assert.ok(value.length > 30);
  }
});
