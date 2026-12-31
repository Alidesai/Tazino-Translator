import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = async path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const html = await read('extension/options.html');
const js = await read('extension/options.js');
const css = await read('extension/options.css');
const popup = await read('extension/popup.js');
const stringsSource = await read('extension/strings.js');
const bg = await read('extension/background.js');
const stringsContext = {};
vm.createContext(stringsContext);
vm.runInContext(stringsSource, stringsContext, { filename:'strings.js' });

test('capacity controls expose every backend-supported choice and keep custom inputs collapsed by default', () => {
  for (const id of ['inputLimitMode','maxInputChars','maxChunkChars','customNumCtx','customMaxTokens','customCapacityFields','capacityStatus']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /id="customCapacityFields"[^>]*hidden/);
  for (const value of ['60000','120000','300000','600000','0']) assert.match(html, new RegExp('<option value="' + value + '"'));
  for (const value of ['6000','10000','16000','24000','40000']) assert.match(html, new RegExp('<option value="' + value + '"'));
  for (const value of ['8192','16384','32768','65536']) assert.match(html, new RegExp('<option value="' + value + '"'));
  for (const value of ['4096','8192','16384']) assert.match(html, new RegExp('<option value="' + value + '"'));
  assert.match(css, /\.capacity-fields\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

test('capacity page loads saved values, changes visibility, saves validated settings, and restores on failure', () => {
  assert.match(js, /settings\.inputLimitMode === 'custom'/);
  assert.match(js, /settings\.customNumCtx/);
  assert.match(js, /settings\.customMaxTokens/);
  assert.match(js, /function updateCapacityVisibility\(\)/);
  assert.match(js, /customCapacityFields'\)\.hidden = !custom/);
  assert.match(js, /type: 'TAZINO_SAVE_SETTINGS', settings: patch/);
  assert.match(js, /saveSettingsPatch\(snapshot\)/);
  assert.match(js, /applyCapacityControls\(savedCapacity\)/);
  assert.match(js, /for \(const id of \['inputLimitMode', 'maxInputChars', 'maxChunkChars', 'customNumCtx', 'customMaxTokens'\]\)\s*\{\s*\$\(id\)\.addEventListener\('change', onCapacityChange\);/);
  assert.match(bg, /CUSTOM_TOTAL_LIMITS = new Set\(\[0, 60000, 120000, 300000, 600000\]\)/);
  assert.match(bg, /CUSTOM_CHUNK_LIMITS = new Set\(\[6000, 10000, 16000, 24000, 40000\]\)/);
  assert.match(bg, /CUSTOM_CONTEXT_SIZES = new Set\(\[8192, 16384, 32768, 65536\]\)/);
  assert.match(bg, /CUSTOM_OUTPUT_LIMITS = new Set\(\[4096, 8192, 16384\]\)/);
  assert.match(popup, /else \$\('source'\)\.removeAttribute\('maxlength'\)/);
});

test('all capacity labels and warnings are translated into Persian and English', () => {
  const keys = [
    'textCapacityTitle','textCapacityIntro','textCapacityMode','capacityRecommended','capacityCustom',
    'capacityResourceWarning','capacityTotalLabel','capacityUnlimited','capacityChunkLabel',
    'capacityContextLabel','capacityOutputLabel','capacityHyMtNote','capacitySaved','capacitySaveFailed'
  ];
  for (const key of keys) {
    for (const lang of ['fa','en']) {
      const value = stringsContext.TAZINO_I18N.t(lang,key);
      assert.notEqual(value,key,lang + ' translation is missing for ' + key);
      assert.ok(value.length > 2,key + ' should have visible text');
    }
  }
});
