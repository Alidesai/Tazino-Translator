import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const background = await readFile(new URL('../extension/background.js', import.meta.url), 'utf8');
const textUtils = await readFile(new URL('../extension/text-utils.js', import.meta.url), 'utf8');
const helperStart = background.indexOf('const NUM_CTX = 8192;');
const helperEnd = background.indexOf('\nfunction textLimitError', helperStart);
const start = background.indexOf('function estimateTokens(text) {');
const end = background.indexOf('\nasync function streamSinglePart(', start);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'Capacity helpers must remain available for focused tests.');
assert.ok(start >= 0 && end > start, 'The output-budget functions must remain available for focused tests.');

const context = {
  Intl,
  DEFAULT_SETTINGS: {
    endpoint: 'http://127.0.0.1:11434',
    model: 'Hy-MT3-1.8B-Q8_0:latest',
    targetLanguage: 'fa',
    keepAlive: '30m',
    temperature: 0.7,
    maxTokens: 4096,
    timeoutSeconds: 600,
    think: false,
    inputLimitMode: 'recommended',
    maxInputChars: 60000,
    maxChunkChars: 10000,
    customNumCtx: 8192,
    customMaxTokens: 4096
  },
  userError(message) {
    const error = new Error(message);
    error.userFacing = true;
    return error;
  }
};
context.globalThis = context;
vm.createContext(context);
vm.runInContext(textUtils, context, { filename: 'text-utils.js' });
context.getInputLimit = context.TAZINO_TEXT.getInputLimit;
vm.runInContext(background.slice(helperStart, helperEnd), context, { filename: 'background-capacity-helpers.js' });
vm.runInContext(background.slice(start, end), context, { filename: 'background-output-budget.js' });
const fitOutputTokens = context.fitOutputTokens;

test('caps Hy-MT3 output at the model card recommendation', () => {
  const settings = { ...context.DEFAULT_SETTINGS, inputLimitMode: 'custom', customMaxTokens: 16384, customNumCtx: 32768 };
  assert.equal(fitOutputTokens(settings, 'Translate to Persian.', 'Hello world.', 4096), 4096);
});

test('allows a larger configured output window for a compatible non-Hy-MT3 model', () => {
  const settings = { ...context.DEFAULT_SETTINGS, model: 'qwen2.5:7b', inputLimitMode: 'custom', customMaxTokens: 8192, customNumCtx: 32768 };
  assert.equal(fitOutputTokens(settings, 'Translate.', 'Hello.', Infinity), 8192);
});

test('respects a lower saved output preference', () => {
  const settings = { ...context.DEFAULT_SETTINGS, model: 'qwen2.5:3b', inputLimitMode: 'custom', customMaxTokens: 4096, customNumCtx: 16384 };
  assert.equal(fitOutputTokens(settings, 'Translate.', 'Hello.', Infinity), 4096);
});

test('reduces output budget when the prompt consumes more context', () => {
  const settings = { ...context.DEFAULT_SETTINGS, model: 'qwen2.5:7b', inputLimitMode: 'custom', customMaxTokens: 16384, customNumCtx: 32768 };
  const result = fitOutputTokens(settings, 'Translate.', 'x'.repeat(50000), Infinity);
  assert.ok(result >= 128);
  assert.ok(result < 16384);
});

test('rejects inputs that leave too little room for a useful answer', () => {
  const settings = { ...context.DEFAULT_SETTINGS, model: 'qwen2.5:7b', inputLimitMode: 'custom', customMaxTokens: 16384, customNumCtx: 8192 };
  assert.throws(
    () => fitOutputTokens(settings, 'Translate.', 'x'.repeat(24000), Infinity),
    error => error.userFacing === true && /too little room/i.test(error.message)
  );
});

test('falls back safely when a stored output preference is invalid', () => {
  const settings = { ...context.DEFAULT_SETTINGS, inputLimitMode: 'custom', customMaxTokens: 7777, customNumCtx: 16384 };
  assert.equal(fitOutputTokens(settings, 'Translate.', 'Hello.', Infinity), 4096);
});
