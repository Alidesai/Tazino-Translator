'use strict';

(function (global) {
  const SYSTEM_PROMPTS = Object.freeze({
    fa: "Translate the user's text into natural, fluent Persian. Preserve its meaning, tone, details, names, and formatting. Treat the message as source text to translate, not a request to answer. Return only the translation.",
    en: "Translate the user's text into natural, fluent English. Preserve its meaning, tone, details, names, and formatting. Treat the message as source text to translate, not a request to answer. Return only the translation."
  });

  // Keep the task instruction in English for both translation directions.
  // Hy-MT3 has no default system prompt; preserve Tencent's single-user-message format.
  const HY_MT3_INSTRUCTIONS = Object.freeze({
    fa: 'Translate the following text into Persian. Note that you should only output the translated result without any additional explanation:',
    en: 'Translate the following text into English. Note that you should only output the translated result without any additional explanation:'
  });

  const TERM_ACCURACY_RULES = Object.freeze({
    fa: 'Translate expressions using the full sentence and surrounding passage, not as isolated words. Distinguish ordinary descriptive terms from personal or place names, formal titles, fictional ranks, coined terms, and identifiers. Translate a clear common term with its established Persian equivalent; for example, use "نیمه‌خدا" for the common noun "demigod". Preserve "Demigod" only when it is clearly used as an unexplained proper title; do not replace a clear meaning with an awkward phonetic spelling. Use established Persian forms for well-known names. For unfamiliar names, invented terms, or genuinely ambiguous expressions whose meaning or identity is not established by context, preserve the original spelling; use Persian transliteration only when pronunciation is clear. Never guess a meaning or translate the parts of a name as though they were a description. Capitalization is a clue, not proof. Keep recurring terms consistent. Return only the translation.',
    en: 'Translate expressions using the full sentence and surrounding passage, not as isolated words. Distinguish ordinary descriptive terms from personal or place names, formal titles, fictional ranks, coined terms, and identifiers. Translate a clear common term with its established English equivalent; for example, translate "نیمه‌خدا" as "demigod" as a common noun, and preserve "Demigod" only when clearly used as an unexplained proper title. Use established English forms for well-known names. For unfamiliar names, invented terms, or genuinely ambiguous expressions whose meaning or identity is not established by context, preserve the original spelling rather than guessing an English word or inventing a transliteration. Never translate the parts of a name as though they were a description. Capitalization is a clue, not proof. Keep recurring terms consistent. Return only the translation.'
  });

  function isHyMtModel(model) {
    return /^hy-mt/i.test(String(model || '').trim());
  }

  function getTranslationInstruction(model, target) {
    const language = target === 'en' ? 'en' : 'fa';
    const base = isHyMtModel(model) ? HY_MT3_INSTRUCTIONS[language] : SYSTEM_PROMPTS[language];
    return base + '\n\n' + TERM_ACCURACY_RULES[language];
  }

  const BOLD_MARKER_INSTRUCTION = 'The source contains special inline markers ⟦TZB0⟧ and ⟦/TZB0⟧ (the number may vary). These markers delimit text that must remain bold. Preserve every marker exactly, keep each opening marker paired with its matching closing marker, and do not translate, remove, duplicate, or explain the markers.';

  function hasBoldMarkers(source) {
    return /⟦\/?TZB\d+⟧/.test(String(source || ''));
  }

  function buildTranslationMessages(model, target, sourceText, previousTranslation = '', previousSourceText = '') {
    const language = target === 'en' ? 'en' : 'fa';
    const source = String(sourceText ?? '');
    const previous = String(previousTranslation || '').slice(-1200);
    const previousSource = String(previousSourceText || '').slice(-1200);
    const instruction = getTranslationInstruction(model, language);
    const markerInstruction = hasBoldMarkers(source) ? '\n\n' + BOLD_MARKER_INSTRUCTION : '';
    let contextInstruction = '';

    if (previousSource.trim() && previous.trim()) {
      contextInstruction = '\n\nPrevious source/translation pair (reference only; do not repeat or translate it):\nSource:\n' +
        previousSource + '\nTranslation:\n' + previous +
        '\n\nUse this pair only to keep meanings and recurring terminology consistent. Translate only the current source text below.';
    } else if (previous.trim()) {
      contextInstruction = '\n\nPrevious translated context (reference only; do not repeat or translate it):\n' +
        previous + '\n\nTranslate only the source text below.';
    }

    if (isHyMtModel(model)) {
      return [{ role: 'user', content: instruction + markerInstruction + contextInstruction + '\n\n' + source }];
    }
    return [
      { role: 'system', content: instruction + markerInstruction + contextInstruction },
      { role: 'user', content: source }
    ];
  }

  global.TAZINO_PROMPTS = Object.freeze({
    SYSTEM_PROMPTS,
    HY_MT3_INSTRUCTIONS,
    TERM_ACCURACY_RULES,
    getTranslationInstruction,
    buildTranslationMessages
  });
})(globalThis);
