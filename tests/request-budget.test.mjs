import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const background = await readFile(new URL('../extension/background.js', import.meta.url), 'utf8');
const start = background.indexOf('function estimateTokens(text) {');
const end = background.indexOf('\nasync function streamSinglePart(', start);
assert.ok(start >= 0 && end > start, 'The output-budget functions must remain available for focused tests.');

const context = {
  NUM_CTX: 8192,
  DEFAULT_SETTINGS: { maxTokens: 4096 },
  userError(message) {
    const error = new Error(message);
    error.userFacing = true;
    return error;
  }
};
vm.createContext(context);
vm.runInContext(background.slice(start, end), context, { filename: 'background-output-budget.js' });
const fitOutputTokens = context.fitOutputTokens;

test('caps Hy-MT3 output at the model card recommendation', () => {
  const result = fitOutputTokens({ maxTokens: 6144 }, 'Translate to Persian.', 'Hello world.', 4096);
  assert.equal(result, 4096);
});

test('respects a lower saved output preference', () => {
  const result = fitOutputTokens({ maxTokens: 512 }, 'Translate.', 'Hello.', 4096);
  assert.equal(result, 512);
});

test('reduces output budget when the prompt consumes more context', () => {
  const result = fitOutputTokens({ maxTokens: 4096 }, 'Translate.', 'x'.repeat(16000), 4096);
  assert.ok(result >= 128);
  assert.ok(result < 4096);
});

test('rejects inputs that leave too little room for a useful answer', () => {
  assert.throws(
    () => fitOutputTokens({ maxTokens: 4096 }, 'Translate.', 'x'.repeat(24000), 4096),
    error => error.userFacing === true && /too little room/i.test(error.message)
  );
});

test('falls back safely when the stored output preference is invalid', () => {
  const result = fitOutputTokens({ maxTokens: 'not-a-number' }, 'Translate.', 'Hello.', 4096);
  assert.equal(result, 4096);
});
