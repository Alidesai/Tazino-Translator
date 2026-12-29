import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../text-utils.js', import.meta.url), 'utf8');
const context = { console };
context.globalThis = context;
vm.runInNewContext(source, context, { filename: 'text-utils.js' });
const text = context.TAZINO_TEXT;

function reassemble(parts) {
  return parts.map((part, index) => (index ? part.joiner : '') + part.text).join('');
}

function hasUnpairedSurrogate(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xDC00 && next <= 0xDFFF)) return true;
      i++;
    } else if (code >= 0xDC00 && code <= 0xDFFF) return true;
  }
  return false;
}

test('normalizes CRLF and lone CR without altering other text', () => {
  assert.equal(text.normalizeSourceText('a\r\nb\rc'), 'a\nb\nc');
  assert.equal(text.normalizeSourceText(0), '0');
});

test('returns no parts for empty or whitespace-only input', () => {
  assert.deepEqual(Array.from(text.splitTextParts(' \r\n\t ', 200)), []);
  assert.deepEqual(Array.from(text.buildTranslationParts('\n\n  ', 200)), []);
});

test('keeps exact internal whitespace when splitting ordinary prose', () => {
  const sourceText = 'First sentence.  Second sentence!\nThird line; fourth line.\n\nFinal paragraph.';
  const parts = text.buildTranslationParts(sourceText, 200);
  assert.equal(reassemble(Array.from(parts)), sourceText);
});

test('preserves paragraph separators across request boundaries', () => {
  const paragraph1 = 'A'.repeat(180);
  const paragraph2 = 'B'.repeat(180);
  const paragraph3 = 'C'.repeat(180);
  const sourceText = paragraph1 + '\n\n' + paragraph2 + '\r\n\r\n' + paragraph3;
  const parts = Array.from(text.buildTranslationParts(sourceText, 200));
  assert.ok(parts.length >= 3);
  assert.equal(reassemble(parts), sourceText.replace(/\r\n?/g, '\n'));
  assert.ok(parts.every(part => part.text.length <= 200));
});

test('hard-splits long unbroken strings without inserting whitespace', () => {
  const sourceText = 'https://example.test/' + 'x'.repeat(1200);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  assert.ok(parts.every(part => part.text.length <= 200));
});

test('never splits UTF-16 surrogate pairs', () => {
  const sourceText = 'a'.repeat(199) + '😀' + 'b'.repeat(500);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  for (const part of parts) {
    assert.equal(hasUnpairedSurrogate(part.text), false);
    assert.equal(hasUnpairedSurrogate(part.joiner), false);
  }
});

test('keeps Persian text and punctuation intact across splits', () => {
  const sourceText = ('این یک جملهٔ فارسی است؛ با نشانه‌گذاری و فاصله. ').repeat(20);
  const parts = Array.from(text.buildTranslationParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText.trim());
});

test('combines short paragraphs when they fit while preserving separators', () => {
  const sourceText = 'One.\n\nTwo.\n\nThree.';
  const parts = Array.from(text.buildTranslationParts(sourceText, 200));
  assert.equal(parts.length, 1);
  assert.equal(parts[0].text, sourceText);
});

test('uses direction-specific input limits', () => {
  assert.equal(text.getInputLimit('fa'), 10000);
  assert.equal(text.getInputLimit('en'), 6000);
  assert.equal(text.getInputLimit('unknown'), 10000);
});

test('detects clear Persian and English and leaves ambiguous text undecided', () => {
  assert.equal(text.detectSourceLanguage('Hello world, how are you?'), 'en');
  assert.equal(text.detectSourceLanguage('سلام دنیا، حالت چطوره؟'), 'fa');
  assert.equal(text.detectSourceLanguage('سلام hello'), null);
  assert.equal(text.detectSourceLanguage('12345 !!!'), null);
});

test('automatic direction changes only when source already matches target', () => {
  assert.equal(text.resolveTargetLanguage('Hello world', 'en', true), 'fa');
  assert.equal(text.resolveTargetLanguage('سلام دنیا', 'fa', true), 'en');
  assert.equal(text.resolveTargetLanguage('Hello world', 'fa', true), 'fa');
  assert.equal(text.resolveTargetLanguage('سلام دنیا', 'fa', false), 'fa');
});

test('counts the same parts that the translator will send', () => {
  const sourceText = 'English paragraph.\n\n'.repeat(100);
  assert.equal(text.countParts(sourceText, 'fa'), text.buildTranslationParts(sourceText, 10000).length);
});
