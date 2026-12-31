import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../extension/text-utils.js', import.meta.url), 'utf8');
const context = { console, Intl };
context.globalThis = context;
vm.runInNewContext(source, context, { filename: 'text-utils.js' });
const text = context.TAZINO_TEXT;

function reassemble(parts) {
  return parts.map((part, index) => (index ? part.joiner : '') + part.text).join('');
}

function graphemes(value) {
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), item => item.segment);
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

test('keeps UTF-16 surrogate pairs intact', () => {
  const sourceText = 'a'.repeat(199) + '😀' + 'b'.repeat(500);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  for (const part of parts) {
    assert.equal(hasUnpairedSurrogate(part.text), false);
    assert.equal(hasUnpairedSurrogate(part.joiner), false);
  }
});

test('hard-splitting respects complete grapheme clusters, including joined emoji and combining marks', () => {
  const family = '👨‍👩‍👧‍👦';
  const accented = 'e\u0301';
  const sourceText = ('x'.repeat(197) + family + accented + 'ب\u0651 ').repeat(5);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  const outputGraphemes = [];
  for (const part of parts) {
    outputGraphemes.push(...graphemes(part.joiner), ...graphemes(part.text));
    assert.equal(hasUnpairedSurrogate(part.text), false);
    assert.equal(hasUnpairedSurrogate(part.joiner), false);
  }
  assert.deepEqual(outputGraphemes, graphemes(sourceText));
});

test('keeps Persian text and punctuation intact across splits', () => {
  const sourceText = ('این یک جملهٔ فارسی است؛ با نشانه‌گذاری و فاصله. ').repeat(20);
  const parts = Array.from(text.buildTranslationParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
});

test('combines short paragraphs when they fit while preserving separators', () => {
  const sourceText = 'One.\n\nTwo.\n\nThree.';
  const parts = Array.from(text.buildTranslationParts(sourceText, 200));
  assert.equal(parts.length, 1);
  assert.equal(parts[0].text, sourceText);
});

test('does not split after common abbreviations, dotted initialisms, or decimal points', () => {
  const sentence = 'Dr. Smith compared the U.S. standard, e.g. its 3.14 cm spacing, with the local rule. ';
  const sourceText = sentence.repeat(9);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  for (let index = 1; index < parts.length; index++) {
    const previous = parts[index - 1].text;
    assert.doesNotMatch(previous, /(?:^|\s)(?:Dr|Mr|Mrs|Ms|Prof|U\.S|e\.g|i\.e|a\.m|p\.m)\.$/i);
    assert.doesNotMatch(previous, /\b\d+\.$/);
  }
});

test('recognizes sentence endings before closing quotation marks and brackets', () => {
  const sentence = 'She asked, “Are we ready?!” Then he answered, “Yes.” ';
  const sourceText = sentence.repeat(9);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.equal(reassemble(parts), sourceText);
  for (let index = 1; index < parts.length; index++) {
    const previous = parts[index - 1].text;
    assert.ok(!/[!?\.]$/.test(previous), 'A sentence boundary must not detach closing quotation marks.');
    assert.ok(!/[!?\.][“‘([{]$/.test(previous), 'A sentence boundary must keep its closing punctuation attached.');
  }
});

test('falls back to word boundaries before emergency grapheme splitting', () => {
  const sourceText = ('a very long phrase with many words ').repeat(15);
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.ok(parts.length > 1);
  assert.ok(parts.every(part => part.text.length <= 200));
  assert.equal(reassemble(parts), sourceText);
});

test('does not split a grapheme cluster even when a single cluster exceeds the preferred chunk length', () => {
  const unusual = 'a' + '\u0301'.repeat(220);
  const sourceText = unusual + ' next';
  const parts = Array.from(text.splitTextParts(sourceText, 200));
  assert.equal(reassemble(parts), sourceText);
  assert.ok(parts.some(part => part.text === unusual));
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

test('keeps names, terminology, identifiers and numeric values intact across many chunk boundaries', () => {
  const paragraph = index =>
    `Audit ${String(index).padStart(2,'0')} for Project Northstar was signed by Leila Farzan at Cedar Observatory. The Aster-4 sensor recorded ${(12.4 + index / 10).toFixed(1)} C at station ST-${String(index).padStart(3,'0')}, parcel P-${String(400 + index).padStart(3,'0')}, on 2026-04-${String((index % 27) + 1).padStart(2,'0')}. The reviewer must preserve 17.25 as the reference threshold and must not confuse a measured value with an estimate.`;
  const sourceText = Array.from({ length: 50 }, (_, index) => paragraph(index + 1)).join('\n\n');
  const parts = Array.from(text.buildTranslationParts(sourceText, 600));
  assert.ok(parts.length >= 20);
  assert.ok(parts.every(part => part.text.length <= 600));
  assert.equal(reassemble(parts), sourceText);
  const joined = reassemble(parts);
  for (const term of ['Northstar','Leila Farzan','Cedar Observatory','Aster-4','17.25','ST-050','P-450','2026-04-24']) {
    assert.ok(joined.includes(term), 'Missing source token after chunk reassembly: ' + term);
  }
});

test('reassembles varied deterministic inputs without loss, duplication, or empty chunks', () => {
  const fragments = [
    'Short sentence.',
    'A longer line with commas, clauses; and punctuation: still readable.',
    'Dr. Adams visited the U.S. office at 3.14 pm.',
    'گفت: «این یک متن فارسی است؟» سپس رفت.',
    'Line one\nLine two\n\nNew paragraph.',
    'URL https://example.test/path?q=one.two and code a.b() remain intact.',
    '👩‍💻 works with e\u0301 and نیم‌فاصله.'
  ];
  for (let count = 1; count <= 12; count++) {
    const sourceText = Array.from({ length: count }, (_, index) => fragments[index % fragments.length]).join('\n\n');
    const parts = Array.from(text.buildTranslationParts(sourceText, 200));
    assert.ok(parts.length > 0);
    assert.ok(parts.every(part => part.text.length > 0 && part.text.length <= 200));
    assert.equal(reassemble(parts), sourceText);
  }
});


test('bold marker pairs stay balanced inside each translation chunk', () => {
  const bold = 'important emphasized words '.repeat(80);
  const sourceText = 'Before ⟦TZB7⟧' + bold + '⟦/TZB7⟧ after.';
  const parts = Array.from(text.buildTranslationParts(sourceText, 180));
  assert.ok(parts.length > 2);
  const strip = value => value.replace(/⟦\\/?TZB\\d+⟧/g, '');
  for (const part of parts) {
    const stack = [];
    const markers = /⟦(\\/?)TZB(\\d+)⟧/g;
    let match;
    while ((match = markers.exec(part.text)) !== null) {
      if (match[1]) assert.equal(stack.pop(), match[2]);
      else stack.push(match[2]);
    }
    assert.equal(stack.length, 0, 'each model request must receive balanced emphasis markers');
  }
  const reassembled = parts.map((part, index) => (index ? part.joiner : (part.joiner || '')) + part.text).join('');
  assert.equal(strip(reassembled), strip(sourceText));
});
