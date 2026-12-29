import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const popup = await readFile(new URL('../popup.js', import.meta.url), 'utf8');
const panel = await readFile(new URL('../content.js', import.meta.url), 'utf8');

test('popup error handling retains streamed text instead of clearing it', () => {
  const start = popup.indexOf("message.type === 'error'");
  const end = popup.indexOf("port.onDisconnect.addListener", start);
  assert.ok(start >= 0 && end > start);
  const handler = popup.slice(start, end);
  assert.match(handler, /resultIsPartial = Boolean\(fullResult\.trim\(\)\)/);
  assert.match(handler, /box\.textContent = fullResult/);
  assert.doesNotMatch(handler, /fullResult\s*=\s*''/);
  assert.match(handler, /showRetry\(\)/);
});

test('popup draft records whether a restored translation is incomplete', () => {
  assert.match(popup, /resultIncomplete:\s*resultIsPartial/);
  assert.match(popup, /draft\?\.resultIncomplete === true/);
  assert.match(popup, /showStoredResult\(translation,[\s\S]*?incomplete\)/);
});

test('floating panel retains partial output and exposes retry and copy', () => {
  const start = panel.indexOf('function showError(requestId, message)');
  const end = panel.indexOf('\n  function hidePanel()', start);
  assert.ok(start >= 0 && end > start);
  const handler = panel.slice(start, end);
  assert.match(handler, /const hasPartial =/);
  assert.match(handler, /resultNode\.dataset\.state = 'partial'/);
  assert.match(handler, /copyButton\.disabled = !hasPartial/);
  assert.match(handler, /retryButton\.hidden = !currentSource/);
  assert.match(panel, /function retryTranslation\(\)/);
  assert.match(panel, /type: 'TAZINO_RETRANSLATE'/);
});

test('both interfaces distinguish output-limited or interrupted text from a full result', () => {
  assert.match(popup, /resultIsPartial = message\.doneReason === 'length'/);
  assert.match(panel, /resultNode\.dataset\.state = limited \? 'partial' : 'ready'/);
  assert.match(panel, /!\['ready', 'partial'\]\.includes\(resultNode\.dataset\.state\)/);
});
