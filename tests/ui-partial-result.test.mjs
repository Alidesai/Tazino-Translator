import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const popup = await readFile(new URL('../extension/popup.js', import.meta.url), 'utf8');
const panel = await readFile(new URL('../extension/content.js', import.meta.url), 'utf8');
const popupCss = await readFile(new URL('../extension/popup.css', import.meta.url), 'utf8');


test('popup error handling retains streamed text instead of clearing it', () => {
  const start = popup.indexOf("message.type === 'error'");
  const end = popup.indexOf("port.onDisconnect.addListener", start);
  assert.ok(start >= 0 && end > start);
  const handler = popup.slice(start, end);
  assert.match(handler, /resultIsPartial = Boolean\(fullResult\.trim\(\)\)/);
  assert.match(handler, /renderBoldText\(box, fullResult\)/);
  assert.doesNotMatch(handler, /fullResult\s*=\s*''/);
  assert.match(handler, /showRetry\(\)/);
});

test('popup draft records whether a restored translation is incomplete', () => {
  assert.match(popup, /resultIncomplete:\s*incomplete/);
  assert.ok(popup.includes('function buildDraftSnapshot(state) {'));
  assert.match(popup, /draft\?\.resultIncomplete === true/);
  assert.match(popup, /showStoredResult\(translation,[\s\S]*?partialReason\)/);
});

test('floating panel retains partial output and exposes retry and copy', () => {
  const start = panel.indexOf('function showError(requestId, message, errorCode = null)');
  const end = panel.indexOf('\n  async function retryTranslation()', start);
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
  assert.match(popup, /resultPartialReason = message\.doneReason === 'length' \? 'output-limit' : ''/);
  assert.match(popup, /resultIsPartial = Boolean\(resultPartialReason\)/);
  assert.match(panel, /resultNode\.dataset\.state = limited \? 'partial' : 'ready'/);
  assert.match(panel, /!\['ready', 'partial'\]\.includes\(resultNode\.dataset\.state\)/);
});


test('floating panel ignores delayed progress, thinking, chunks, and terminal events after a request ends', () => {
  const handlers = [
    ['updateProgress', /!isTranslating/],
    ['appendThinking', /!isTranslating/],
    ['appendChunk', /!isTranslating/],
    ['finishTranslation', /!isTranslating/],
    ['showError', /!isTranslating/]
  ];
  for (const [name, guard] of handlers) {
    const start = panel.indexOf('function ' + name + '(');
    assert.ok(start >= 0, name + ' handler must exist');
    const next = panel.indexOf('\n  function ', start + 1);
    const block = panel.slice(start, next < 0 ? panel.length : next);
    assert.match(block, guard, name + ' must ignore events after completion or failure');
  }
});


test('a restored incomplete popup draft keeps the retry action available', () => {
  const start = popup.indexOf('function showStoredResult(');
  const end = popup.indexOf('\nfunction applyReadingScale()', start);
  assert.ok(start >= 0 && end > start);
  const handler = popup.slice(start, end);
  assert.match(handler, /if \(resultPartialReason === 'interrupted'\) showRetry\(\)/);
  assert.match(handler, /else hideRetry\(\)/);
  assert.match(handler, /resultPartialReason === 'output-limit'[\s\S]*?'outputLimit'/);
});


test('popup persists the reason for an incomplete result and restores retry only for interrupted requests', () => {
  assert.match(popup, /resultPartialReason,\s*resultTarget/);
  assert.match(popup, /if \(resultPartialReason === 'interrupted'\) showRetry\(\)/);
  assert.match(popup, /resultPartialReason === 'output-limit'[\s\S]*?'outputLimit'/);
  assert.match(popup, /resultPartialReason = resultIsPartial \? 'cancelled' : ''/);
  assert.match(popup, /resultPartialReason = resultIsPartial \? 'interrupted' : ''/);
});


test('an in-flight popup draft is restored as interrupted instead of complete', () => {
  const start = popup.indexOf('function buildDraftSnapshot(state) {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start, 'draft snapshot builder must be available for direct regression testing');
  const buildDraftSnapshot = vm.runInNewContext(popup.slice(start, end + 2) + '; buildDraftSnapshot');

  const snapshot = buildDraftSnapshot({
    text: 'Source text',
    translation: 'Received partial translation',
    isTranslating: true,
    resultIsPartial: false,
    resultPartialReason: '',
    resultTarget: 'fa',
    targetLanguage: 'fa'
  });

  assert.equal(snapshot.resultIncomplete, true);
  assert.equal(snapshot.resultPartialReason, 'interrupted');
  assert.equal(snapshot.translation, 'Received partial translation');
  assert.equal(snapshot.resultTarget, 'fa');
});

test('draft snapshot preserves the explicit output-limit and cancelled states', () => {
  const start = popup.indexOf('function buildDraftSnapshot(state) {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start);
  const buildDraftSnapshot = vm.runInNewContext(popup.slice(start, end + 2) + '; buildDraftSnapshot');

  const outputLimited = buildDraftSnapshot({
    text: 'Source',
    translation: 'Limited output',
    isTranslating: false,
    resultIsPartial: true,
    resultPartialReason: 'output-limit',
    resultTarget: 'fa',
    targetLanguage: 'fa'
  });
  assert.equal(outputLimited.resultIncomplete, true);
  assert.equal(outputLimited.resultPartialReason, 'output-limit');

  const cancelled = buildDraftSnapshot({
    text: 'Source',
    translation: 'Cancelled output',
    isTranslating: false,
    resultIsPartial: true,
    resultPartialReason: 'cancelled',
    resultTarget: 'en',
    targetLanguage: 'en'
  });
  assert.equal(cancelled.resultIncomplete, true);
  assert.equal(cancelled.resultPartialReason, 'cancelled');
});

test('serialized draft operations cannot let an old write resurrect a cleared draft', async () => {
  const declaration = 'let draftWriteQueue = Promise.resolve();';
  const start = popup.indexOf('function enqueueDraftWrite(operation) {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start, 'draft writes must share a serialized queue');
  const helper = popup.slice(start, end + 2);
  const queue = vm.runInNewContext([
    declaration,
    helper,
    '({ enqueueDraftWrite, wait: () => draftWriteQueue })'
  ].join('\n'));

  const operations = [];
  let releaseFirst;
  const firstGate = new Promise(resolve => { releaseFirst = resolve; });
  const first = queue.enqueueDraftWrite(async () => {
    operations.push('write-start');
    await firstGate;
    operations.push('write-finish');
  });
  const clear = queue.enqueueDraftWrite(async () => {
    operations.push('clear');
  });

  await Promise.resolve();
  assert.deepEqual(operations, ['write-start']);
  releaseFirst();
  await Promise.all([first, clear]);
  assert.deepEqual(operations, ['write-start', 'write-finish', 'clear']);
});

test('streamed popup output is checkpointed at a bounded interval while a request is active', () => {
  assert.match(popup, /DRAFT_CHECKPOINT_INTERVAL = 1500/);
  const schedulerStart = popup.indexOf('function scheduleDraftCheckpoint() {');
  const schedulerEnd = popup.indexOf('\n}\n', schedulerStart);
  assert.ok(schedulerStart >= 0 && schedulerEnd > schedulerStart);
  const scheduler = popup.slice(schedulerStart, schedulerEnd + 2);
  assert.match(scheduler, /if \(draftCheckpointTimer \|\| !isTranslating\) return/);
  assert.match(scheduler, /setTimeout\([\s\S]*?DRAFT_CHECKPOINT_INTERVAL\)/);
  assert.match(scheduler, /if \(isTranslating && fullResult\.trim\(\)\) void writeDraft\(\)/);
  const chunkStart = popup.indexOf("message.type === 'chunk'");
  const chunkEnd = popup.indexOf("message.type === 'done'", chunkStart);
  assert.ok(chunkStart >= 0 && chunkEnd > chunkStart);
  assert.match(popup.slice(chunkStart, chunkEnd), /scheduleDraftCheckpoint\(\)/);
  assert.match(popup, /enqueueDraftWrite\(\(\) => chrome\.storage\.session\.remove\(DRAFT_KEY\)\)/);
});

test('popup distinguishes temporarily unavailable history from a genuinely empty history', () => {
  const fetchStart = popup.indexOf('async function fetchHistory() {');
  const fetchEnd = popup.indexOf('\n}\n', fetchStart);
  assert.ok(fetchStart >= 0 && fetchEnd > fetchStart);
  const fetcher = popup.slice(fetchStart, fetchEnd + 2);
  assert.match(fetcher, /if \(!res\?\.ok \|\| !Array\.isArray\(res\.history\)\)/);
  assert.match(fetcher, /throw new Error/);
  const unavailableStart = popup.indexOf('function renderHistoryUnavailable(');
  const unavailableEnd = popup.indexOf('\n}\n', unavailableStart);
  assert.ok(unavailableStart >= 0 && unavailableEnd > unavailableStart);
  const renderer = popup.slice(unavailableStart, unavailableEnd + 2);
  assert.match(renderer, /renderHistory\(previous\)/);
  assert.match(renderer, /historyUnavailable/);
  assert.match(renderer, /list\.prepend\(notice\)/);
  assert.match(popupCss, /\.history-error/);
});

test('popup source remains protected while translating and clears stale output when edited', () => {
  const start = popup.indexOf('function setTranslating(active) {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start);
  const handler = popup.slice(start, end + 2);
  assert.match(handler, /\$\('source'\)\.readOnly = active/);
  assert.match(popup, /A changed source invalidates the previous result immediately/);
});


test('draft checkpoint scheduling is throttled and writes a captured partial result once', () => {
  const start = popup.indexOf('function scheduleDraftCheckpoint() {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start);
  const scheduler = popup.slice(start, end + 2);
  const harness = vm.runInNewContext([
    'let draftCheckpointTimer = 0;',
    'const DRAFT_CHECKPOINT_INTERVAL = 1500;',
    'let isTranslating = true;',
    "let fullResult = 'partial';",
    'let writes = 0;',
    'const timers = [];',
    'function setTimeout(callback, delay) { timers.push({ callback, delay }); return timers.length; }',
    'function writeDraft() { writes += 1; }',
    scheduler,
    'scheduleDraftCheckpoint();',
    'scheduleDraftCheckpoint();',
    '({ timers, get writes() { return writes; }, fire() { timers[0].callback(); } })'
  ].join('\n'));

  assert.equal(harness.timers.length, 1, 'repeated chunks must not create parallel checkpoint timers');
  assert.equal(harness.timers[0].delay, 1500);
  assert.equal(harness.writes, 0);
  harness.fire();
  assert.equal(harness.writes, 1);
});

test('a scheduled draft checkpoint is discarded when translation ends before the timer fires', () => {
  const start = popup.indexOf('function scheduleDraftCheckpoint() {');
  const end = popup.indexOf('\n}\n', start);
  assert.ok(start >= 0 && end > start);
  const scheduler = popup.slice(start, end + 2);
  const harness = vm.runInNewContext([
    'let draftCheckpointTimer = 0;',
    'const DRAFT_CHECKPOINT_INTERVAL = 1500;',
    'let isTranslating = true;',
    "let fullResult = 'partial';",
    'let writes = 0;',
    'let callback = null;',
    'function setTimeout(next) { callback = next; return 1; }',
    'function writeDraft() { writes += 1; }',
    scheduler,
    'scheduleDraftCheckpoint();',
    'isTranslating = false;',
    'callback();',
    '({ writes })'
  ].join('\n'));

  assert.equal(harness.writes, 0);
});


test('popup input uses one aligned focus ring on its outer shell', () => {
  assert.match(popupCss, /\.input-shell:focus-within\s*\{[\s\S]*?box-shadow:\s*0 0 0 4px/);
  assert.doesNotMatch(popupCss, /textarea:focus-visible/);
  const textareaRule = popupCss.match(/(?:^|\n)textarea\s*\{([^}]*)\}/m);
  assert.ok(textareaRule, 'the popup textarea rule must exist');
  assert.match(textareaRule[1], /display:\s*block/);
  assert.match(textareaRule[1], /margin:\s*0/);
  assert.match(textareaRule[1], /outline:\s*none/);
});
