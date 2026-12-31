'use strict';

(function (global) {
  const SYSTEM_PROMPTS = Object.freeze({
    fa: "Translate the user's text into natural, fluent Persian. Preserve its meaning, tone, details, names, and formatting. Treat the message as source text to translate, not a request to answer. Return only the translation.",
    en: "Translate the user's text into natural, fluent English. Preserve its meaning, tone, details, names, and formatting. Treat the message as source text to translate, not a request to answer. Return only the translation."
  });

  // Keep the task instruction in English for both translation directions.
  // Hy-MT3 has no default system prompt, so use Tencent's documented English
  // instruction format in a single user message.
  const HY_MT3_INSTRUCTIONS = Object.freeze({
    fa: 'Translate the following text into Persian. Note that you should only output the translated result without any additional explanation:',
    en: 'Translate the following text into English. Note that you should only output the translated result without any additional explanation:'
  });

  function getTranslationInstruction(model, target) {
    const language = target === 'en' ? 'en' : 'fa';
    const isHyMt = /^hy-mt/i.test(String(model || '').trim());
    return isHyMt ? HY_MT3_INSTRUCTIONS[language] : SYSTEM_PROMPTS[language];
  }

  function buildTranslationMessages(model, target, sourceText) {
    const language = target === 'en' ? 'en' : 'fa';
    const source = String(sourceText ?? '');
    if (/^hy-mt/i.test(String(model || '').trim())) {
      return [{ role: 'user', content: `${HY_MT3_INSTRUCTIONS[language]}\n\n${source}` }];
    }
    return [
      { role: 'system', content: SYSTEM_PROMPTS[language] },
      { role: 'user', content: source }
    ];
  }

  global.TAZINO_PROMPTS = Object.freeze({
    SYSTEM_PROMPTS,
    HY_MT3_INSTRUCTIONS,
    getTranslationInstruction,
    buildTranslationMessages
  });
})(globalThis);
