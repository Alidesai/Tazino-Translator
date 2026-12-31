'use strict';

(function (global) {
  const INPUT_LIMITS = Object.freeze({ fa: 10000, en: 6000 });
  const SPLIT_LEVELS = Object.freeze(['paragraphs', 'lines', 'sentences', 'clauses', 'words']);
  const SENTENCE_TERMINATORS = new Set(['.', '!', '?', '؟', '…', '۔']);
  const CLOSING_PUNCTUATION = new Set([
    '"', "'", '”', '’', '»', '›', ')', ']', '}', '）', '］', '｝',
    '〉', '》', '」', '』', '】', '〕', '〗', '〙', '〛'
  ]);
  const COMMON_ABBREVIATIONS = new Set([
    'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'mt',
    'vs', 'inc', 'ltd', 'co', 'corp', 'dept', 'approx', 'fig',
    'vol', 'pp', 'e.g', 'i.e', 'a.m', 'p.m', 'ph.d'
  ]);

  function normalizeTarget(value) {
    return value === 'en' ? 'en' : 'fa';
  }

  function normalizeSourceText(text) {
    return String(text ?? '').replace(/\r\n?/g, '\n');
  }

  function detectSourceLanguage(text) {
    const value = String(text ?? '');
    const persian = (value.match(/[\u0600-\u06FF]/g) || []).length;
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    if (persian === 0 && latin === 0) return null;
    if (persian >= 2 && latin === 0) return 'fa';
    if (latin >= 2 && persian === 0) return 'en';
    if (persian >= latin * 1.5 && persian >= 3) return 'fa';
    if (latin >= persian * 1.5 && latin >= 3) return 'en';
    return null;
  }

  function resolveTargetLanguage(text, requestedTarget, auto = true) {
    const target = normalizeTarget(requestedTarget);
    if (!auto) return target;
    const detected = detectSourceLanguage(text);
    return detected && detected === target ? (target === 'fa' ? 'en' : 'fa') : target;
  }

  function findRegexRanges(text, regex) {
    const ranges = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (!match[0]) {
        regex.lastIndex += 1;
        continue;
      }
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }
    return ranges;
  }

  function isAbbreviationPeriod(text, index) {
    let start = index - 1;
    while (start >= 0 && /[A-Za-z.]/.test(text[start])) start--;
    const token = text.slice(start + 1, index + 1).toLowerCase().replace(/\.$/, '');
    if (COMMON_ABBREVIATIONS.has(token)) return true;

    const dottedInitialism = text.slice(start + 1, index + 1);
    if (/^(?:[A-Za-z]\.){2,}$/.test(dottedInitialism)) return true;

    if (/^[A-Za-z]$/.test(token)) {
      const following = text.slice(index + 1).match(/^[ \t]+([A-Z])/);
      if (following) return true;
    }

    if (token === 'no') {
      const following = text.slice(index + 1).match(/^[ \t]+[0-9]/);
      if (following) return true;
    }
    return false;
  }

  function findSentenceRanges(text) {
    const ranges = [];
    for (let index = 0; index < text.length; index++) {
      const punctuation = text[index];
      if (!SENTENCE_TERMINATORS.has(punctuation)) continue;
      if (punctuation === '.' && isAbbreviationPeriod(text, index)) continue;

      let end = index + 1;
      while (end < text.length && CLOSING_PUNCTUATION.has(text[end])) end++;
      if (end >= text.length || !/[ \t\u00a0]/.test(text[end])) continue;

      const separatorStart = end;
      while (end < text.length && /[ \t\u00a0]/.test(text[end])) end++;
      if (end < text.length) ranges.push({ start: separatorStart, end });
      index = end - 1;
    }
    return ranges;
  }

  function findClauseRanges(text) {
    const ranges = [];
    for (let index = 0; index < text.length; index++) {
      if (!/[;,،؛:]/.test(text[index])) continue;
      let end = index + 1;
      if (!/[ \t\u00a0]/.test(text[end] || '')) continue;
      while (end < text.length && /[ \t\u00a0]/.test(text[end])) end++;
      if (end < text.length) ranges.push({ start: index + 1, end });
      index = end - 1;
    }
    return ranges;
  }

  function findSplitRanges(text, level) {
    switch (SPLIT_LEVELS[level]) {
      case 'paragraphs':
        return findRegexRanges(text, /\n[ \t]*\n+/g);
      case 'lines':
        return findRegexRanges(text, /\n+/g);
      case 'sentences':
        return findSentenceRanges(text);
      case 'clauses':
        return findClauseRanges(text);
      case 'words':
        return findRegexRanges(text, /\s+/g);
      default:
        return [];
    }
  }

  function splitByRanges(text, ranges) {
    const units = [];
    let cursor = 0;
    let pendingSeparator = '';

    for (const range of ranges) {
      const value = text.slice(cursor, range.start);
      if (value) {
        units.push({ text: value, joiner: pendingSeparator });
        pendingSeparator = '';
      }
      pendingSeparator += text.slice(range.start, range.end);
      cursor = range.end;
    }

    const tail = text.slice(cursor);
    if (tail) units.push({ text: tail, joiner: pendingSeparator });
    else if (pendingSeparator && units.length) units[units.length - 1].text += pendingSeparator;
    return units;
  }

  function splitGraphemes(text, maxChars) {
    const graphemes = [];
    const pieces = String(text).split(/(⟦\\/?TZB\\d+⟧)/g).filter(Boolean);
    for (const piece of pieces) {
      if (/^⟦\\/?TZB\\d+⟧$/.test(piece)) {
        graphemes.push(piece);
      } else if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
        graphemes.push(...Array.from(segmenter.segment(piece), item => item.segment));
      } else {
        graphemes.push(...Array.from(piece));
      }
    }

    const chunks = [];
    let current = '';
    for (const grapheme of graphemes) {
      if (current && current.length + grapheme.length > maxChars) {
        chunks.push(current);
        current = '';
      }
      current += grapheme;
    }
    if (current) chunks.push(current);
    return chunks.map(value => ({ text: value, joiner: '' }));
  }

  function toUnits(text, maxChars, level = 0) {
    if (text.length <= maxChars) return [{ text, joiner: '' }];
    if (level >= SPLIT_LEVELS.length) return splitGraphemes(text, maxChars);

    const ranges = findSplitRanges(text, level);
    if (!ranges.length) return toUnits(text, maxChars, level + 1);

    const segments = splitByRanges(text, ranges);
    if (segments.length <= 1) return toUnits(text, maxChars, level + 1);

    const units = [];
    for (const segment of segments) {
      const children = segment.text.length > maxChars
        ? toUnits(segment.text, maxChars, level + 1)
        : [{ text: segment.text, joiner: '' }];
      if (!children.length) continue;
      children[0].joiner = segment.joiner + children[0].joiner;
      units.push(...children);
    }
    return units;
  }

  function packUnits(units, maxChars) {
    const parts = [];
    let current = null;

    for (const unit of units) {
      if (!current) {
        current = { text: unit.text, joiner: unit.joiner };
        continue;
      }

      const combinedLength = current.text.length + unit.joiner.length + unit.text.length;
      if (combinedLength <= maxChars) {
        current.text += unit.joiner + unit.text;
      } else {
        parts.push(current);
        current = { text: unit.text, joiner: unit.joiner };
      }
    }

    if (current) parts.push(current);
    return parts;
  }

  function balanceBoldMarkerChunks(parts) {
    const output = [];
    let active = [];
    const marker = /⟦(\\/?)TZB(\\d+)⟧/g;
    for (const original of parts) {
      const part = { ...original, text: original.text };
      const prefix = active.map(id => '⟦TZB' + id + '⟧').join('');
      part.text = prefix + part.text;
      const stack = [];
      let match;
      while ((match = marker.exec(part.text)) !== null) {
        if (match[1]) {
          if (stack[stack.length - 1] === match[2]) stack.pop();
        } else {
          stack.push(match[2]);
        }
      }
      active = stack;
      if (active.length) part.text += active.slice().reverse().map(id => '⟦/TZB' + id + '⟧').join('');
      output.push(part);
      marker.lastIndex = 0;
    }
    return output;
  }

  function splitTextParts(text, maxChars) {
    const normalized = normalizeSourceText(text);
    if (!normalized.trim()) return [];
    const limit = Math.max(64, Number(maxChars) || 8000);
    return balanceBoldMarkerChunks(packUnits(toUnits(normalized, limit), limit));
  }

  function buildTranslationParts(text, maxChars) {
    return splitTextParts(text, maxChars);
  }

  function normalizeDigits(value) {
    return String(value ?? '').replace(/[۰-۹٠-٩]/g, character => {
      const code = character.charCodeAt(0);
      return String(code >= 0x06F0 && code <= 0x06F9 ? code - 0x06F0 : code - 0x0660);
    });
  }

  function getInputLimit(targetLanguage, customLimit) {
    const fallback = INPUT_LIMITS[normalizeTarget(targetLanguage)];
    const requested = Number(customLimit);
    return Number.isInteger(requested) && requested >= 1000 && requested <= 40000 ? requested : fallback;
  }

  function countParts(text, targetLanguage, customLimit) {
    return buildTranslationParts(text, getInputLimit(targetLanguage, customLimit)).length;
  }

  global.TAZINO_TEXT = Object.freeze({
    normalizeTarget,
    normalizeSourceText,
    detectSourceLanguage,
    resolveTargetLanguage,
    splitTextParts,
    buildTranslationParts,
    normalizeDigits,
    getInputLimit,
    countParts
  });
})(globalThis);
