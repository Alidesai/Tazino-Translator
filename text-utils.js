'use strict';

(function (global) {
  const INPUT_LIMITS = Object.freeze({ fa: 10000, en: 6000 });
  const SPLIT_LEVELS = Object.freeze([
    /\n\s*\n+/,
    /\n+/,
    /(?<=[.!?؟…۔])\s+/,
    /(?<=[,;،؛:])\s+/,
    /\s+/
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

  function toUnits(text, maxChars, level = 0) {
    if (text.length <= maxChars) return [text];
    if (level >= SPLIT_LEVELS.length) {
      const hard = [];
      for (let start = 0; start < text.length;) {
        let end = Math.min(start + maxChars, text.length);
        if (end < text.length) {
          const last = text.charCodeAt(end - 1);
          const next = text.charCodeAt(end);
          if (last >= 0xD800 && last <= 0xDBFF && next >= 0xDC00 && next <= 0xDFFF) end--;
        }
        hard.push(text.slice(start, end));
        start = end;
      }
      return hard;
    }

    const regex = new RegExp(SPLIT_LEVELS[level].source, 'g');
    const pieces = [];
    let last = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (!match[0]) {
        regex.lastIndex += 1;
        continue;
      }
      const end = match.index + match[0].length;
      pieces.push(text.slice(last, end));
      last = end;
    }
    if (last < text.length) pieces.push(text.slice(last));
    if (pieces.length <= 1) return toUnits(text, maxChars, level + 1);

    const units = [];
    for (const piece of pieces) units.push(...toUnits(piece, maxChars, level + 1));
    return units;
  }

  function splitTextParts(text, maxChars) {
    const normalized = normalizeSourceText(text).trim();
    if (!normalized) return [];
    const limit = Math.max(200, Number(maxChars) || 8000);
    const units = toUnits(normalized, limit, 0);
    const rawParts = [];
    let current = '';

    for (const unit of units) {
      if (!current) current = unit;
      else if ((current + unit).length <= limit) current += unit;
      else {
        if (current.trim()) rawParts.push(current);
        current = unit;
      }
    }
    if (current.trim()) rawParts.push(current);

    const parts = [];
    let carry = '';
    for (const raw of rawParts) {
      const trimmed = raw.trim();
      if (!trimmed) {
        carry += raw;
        continue;
      }
      const lead = raw.slice(0, raw.length - raw.trimStart().length);
      const trail = raw.slice(raw.trimEnd().length);
      parts.push({ text: trimmed, joiner: parts.length ? (carry + lead) : '' });
      carry = trail;
    }
    return parts;
  }

  function buildTranslationParts(text, maxChars) {
    const normalized = normalizeSourceText(text).trim();
    if (!normalized) return [];
    const limit = Math.max(200, Number(maxChars) || 8000);
    const segments = normalized.split(/(\n[ \t]*\n[ \t\n]*)/);
    const units = [];

    for (let index = 0; index < segments.length; index += 2) {
      const paragraph = segments[index];
      if (!paragraph.trim()) continue;
      const separator = index > 0 ? segments[index - 1] : '';
      const leadingIndent = paragraph.match(/^[ \t]+/)?.[0] || '';
      const prefix = (index > 0 ? separator : '') + leadingIndent;
      const trimmed = paragraph.trim();
      if (trimmed.length <= limit) {
        units.push({ text: trimmed, joiner: prefix });
      } else {
        splitTextParts(paragraph, limit).forEach((part, partIndex) => {
          units.push({ text: part.text, joiner: partIndex === 0 ? prefix : part.joiner });
        });
      }
    }
    if (!units.length) return [];

    const parts = [];
    let current = null;
    for (const unit of units) {
      if (!current) {
        current = { text: unit.text, joiner: unit.joiner };
        continue;
      }
      const combined = current.text + unit.joiner + unit.text;
      if (combined.length <= limit) current.text = combined;
      else {
        parts.push(current);
        current = { text: unit.text, joiner: unit.joiner };
      }
    }
    if (current) parts.push(current);
    return parts;
  }

  function getInputLimit(targetLanguage) {
    return INPUT_LIMITS[normalizeTarget(targetLanguage)];
  }

  function countParts(text, targetLanguage) {
    return buildTranslationParts(text, getInputLimit(targetLanguage)).length;
  }

  global.TAZINO_TEXT = Object.freeze({
    normalizeTarget,
    normalizeSourceText,
    detectSourceLanguage,
    resolveTargetLanguage,
    splitTextParts,
    buildTranslationParts,
    getInputLimit,
    countParts
  });
})(globalThis);
