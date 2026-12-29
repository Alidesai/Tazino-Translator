'use strict';

(() => {
  const HOST_ID = 'tazino-translator-host';
  const PANEL_I18N = Object.freeze({
    en: {
      panelTitle: 'Tazino translation panel', subtitle: 'Ollama connection', source: 'Source',
      english: 'English', persian: 'Persian', englishTranslation: 'English translation',
      persianTranslation: 'Persian translation', swapToEnglish: 'Translate to English instead',
      swapToPersian: 'Translate to Persian instead', swapAria: 'Switch translation direction',
      pin: 'Pin panel', unpin: 'Unpin panel', keepPanelOpen: 'Keep panel open when clicking elsewhere',
      keepPinned: 'Keep panel open — clicking elsewhere will not close it', expand: 'Expand window',
      restore: 'Restore size', copy: 'Copy translation', copied: 'Copied', copyFailed: 'Copy failed',
      close: 'Close', closeEsc: 'Close (Esc)', model: 'Translation model', think: 'Think',
      thinking: 'Model thinking', thinkTitle: 'Let the model think first (next translation)',
      thinkUnsupported: 'The selected model does not support thinking',
      thinkOn: 'Think is on for the next translation', thinkOff: 'Think is off for the next translation',
      smaller: 'Smaller text', larger: 'Larger text', ready: 'Ready',
      placeholder: 'The translation appears here.', openSetup: 'Open setup guide',
      setupHint: 'Ollama may not be running, its connection permission may need setup, or the downloaded GGUF model may not have been imported. Follow the setup guide and try again.',
      viewSource: 'Click to view full source text', collapseSource: 'Click to collapse source text',
      preparing: 'Preparing translation…', translating: 'Translating',
      translatingPart: 'Translating part {0} of {1}', outputLimit: 'Output limit reached',
      complete: 'Translation complete', completeParts: 'Translation complete · {0} parts',
      translationFailed: 'Translation failed', unknownError: 'Unknown translation error.',
      modelChangeFailed: 'Could not change the model', thinkChangeFailed: 'Could not change the Think option',
      directionChangeFailed: 'Could not switch direction'
    },
    fa: {
      panelTitle: 'پنل ترجمهٔ تازینو', subtitle: 'اتصال به Ollama', source: 'متن اصلی',
      english: 'انگلیسی', persian: 'فارسی', englishTranslation: 'ترجمهٔ انگلیسی',
      persianTranslation: 'ترجمهٔ فارسی', swapToEnglish: 'ترجمه به انگلیسی',
      swapToPersian: 'ترجمه به فارسی', swapAria: 'تغییر جهت ترجمه',
      pin: 'سنجاق کردن پنل', unpin: 'برداشتن سنجاق پنل',
      keepPanelOpen: 'با کلیک بیرون، پنل باز می‌ماند',
      keepPinned: 'پنل سنجاق شده است و با کلیک بیرون بسته نمی‌شود',
      expand: 'باز کردن پنل در اندازهٔ بزرگ‌تر', restore: 'بازگرداندن اندازه',
      copy: 'کپی ترجمه', copied: 'کپی شد', copyFailed: 'کپی انجام نشد',
      close: 'بستن', closeEsc: 'بستن (Esc)', model: 'مدل ترجمه', think: 'تفکر',
      thinking: 'فرایند تفکر مدل', thinkTitle: 'مدل پیش از پاسخ فکر کند (ترجمهٔ بعدی)',
      thinkUnsupported: 'مدل انتخاب‌شده از قابلیت تفکر پشتیبانی نمی‌کند',
      thinkOn: 'قابلیت تفکر برای ترجمهٔ بعدی روشن است',
      thinkOff: 'قابلیت تفکر برای ترجمهٔ بعدی خاموش است',
      smaller: 'کوچک‌تر کردن متن', larger: 'بزرگ‌تر کردن متن', ready: 'آماده',
      placeholder: 'ترجمه اینجا نمایش داده می‌شود.', openSetup: 'باز کردن راهنمای راه‌اندازی',
      setupHint: 'ممکن است Ollama اجرا نباشد، مجوز اتصال افزونه تنظیم نشده باشد یا فایل GGUF به Ollama وارد نشده باشد. راهنمای راه‌اندازی را ببینید و دوباره تلاش کنید.',
      viewSource: 'برای دیدن متن کامل کلیک کنید', collapseSource: 'برای بستن متن کامل کلیک کنید',
      preparing: 'در حال آماده‌سازی ترجمه…', translating: 'در حال ترجمه…',
      translatingPart: 'در حال ترجمهٔ بخش {0} از {1}', outputLimit: 'به سقف خروجی رسید',
      complete: 'ترجمه انجام شد', completeParts: 'ترجمه انجام شد · {0} بخش',
      translationFailed: 'ترجمه انجام نشد', unknownError: 'خطای نامشخص در ترجمه.',
      modelChangeFailed: 'تغییر مدل انجام نشد', thinkChangeFailed: 'تغییر گزینهٔ تفکر انجام نشد',
      directionChangeFailed: 'تغییر جهت انجام نشد'
    }
  });
  let uiLanguage = 'en';
  function panelText(key, ...values) {
    const template = PANEL_I18N[uiLanguage]?.[key] || PANEL_I18N.en[key] || key;
    return String(template).replace(/\{(\d+)\}/g, (_, index) => String(values[Number(index)] ?? ''));
  }
  function onUiLanguageChanged(changes, area) {
    if (area !== 'local' || !changes.uiLanguage) return;
    uiLanguage = changes.uiLanguage.newValue === 'fa' ? 'fa' : 'en';
    applyPanelLanguage();
  }
  function loadUiLanguage() {
    try {
      if (!chrome.runtime?.id) return;
      chrome.storage.local.get('uiLanguage', data => {
        try { void chrome.runtime.lastError; } catch { /* ignore */ }
        uiLanguage = data?.uiLanguage === 'fa' ? 'fa' : 'en';
        applyPanelLanguage();
      });
    } catch { /* use English until storage is available */ }
  }

  // After an extension reload, an old orphaned content script may still hold the flag.
  // Only keep an instance whose extension context is still alive.
  const existing = window.__tazinoTranslatorInstance;
  if (existing?.alive?.()) return;
  try { existing?.dispose?.(); } catch { /* ignore stale instance */ }

  function normalizeTarget(value) {
    return value === 'en' ? 'en' : 'fa';
  }

  function normalizeModelName(name) {
    return String(name || '').trim().replace(/:latest$/i, '').toLowerCase();
  }

  function displayModelName(name) {
    return String(name || '').replace(/:latest$/i, '');
  }

  const ICONS = Object.freeze({
    swap: '<path d="M8 3L4 7l4 4"/><path d="M4 7h16"/><path d="M16 21l4-4-4-4"/><path d="M20 17H4"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.8V4h6v6.8l3 3.2v2H6v-2l3-3.2z"/>',
    expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
    restore: '<path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    mark: '<defs><linearGradient id="tj-logo-g" gradientUnits="userSpaceOnUse" x1="5" y1="4" x2="27" y2="28"><stop offset="0" stop-color="#36d1c4"/><stop offset=".55" stop-color="#4f8cff"/><stop offset="1" stop-color="#8b6dff"/></linearGradient></defs><rect x="4" y="4" width="24" height="24" rx="8.5" fill="url(#tj-logo-g)"/><rect x="9.5" y="10.2" width="13" height="2.8" rx="1.4" fill="#fff" fill-opacity=".96"/><rect x="14.6" y="10.2" width="2.8" height="11.8" rx="1.4" fill="#fff" fill-opacity=".96"/>'
  });

  function iconSvg(name, className = '') {
    return `<svg class="${className}" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
  }

  function markSvg() {
    return `<svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">${ICONS.mark}</svg>`;
  }

  const PANEL_SCALE_KEY = 'tazinoPanelReadingScale';

  let host;
  let shadow;
  let panel;
  let sourceNode;
  let resultNode;
  let errorHelpNode;
  let errorHelpTextNode;
  let errorHelpLinkNode;
  let statusNode;
  let sourceLangNode;
  let outputTitleNode;
  let modelSelect;
  let dotNode;
  let thinkBox;
  let thinkingNode;
  let thinkToggleButton;
  let progressNode;
  let progressBar;
  let copyButton;
  let pinButton;
  let expandButton;
  let swapButton;
  let smallerButton;
  let largerButton;
  let currentRequestId = null;
  let currentSource = '';
  let currentTarget = 'fa';
  let currentParts = 1;
  let isPinned = false;
  let isExpanded = false;
  let sourceExpanded = false;
  let readingScale = 1;
  let pendingChunk = '';
  let pendingThinking = '';
  let currentThink = false;
  let currentThinkSupported = false;
  let currentModel = '';
  let isTranslating = false;
  let healthRequestId = 0;
  let copyResetTimer = 0;
  let renderFrame = 0;

  const FONT_DIR = chrome.runtime.getURL('assets/fonts/');
  const FONT_FACE = `
    @font-face { font-family: "Vazirmatn"; font-style: normal; font-weight: 400 800; font-display: swap; src: url("${FONT_DIR}vazirmatn-arabic.woff2") format("woff2"); unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200E; }
    @font-face { font-family: "Vazirmatn"; font-style: normal; font-weight: 400 800; font-display: swap; src: url("${FONT_DIR}vazirmatn-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF; }
    @font-face { font-family: "Vazirmatn"; font-style: normal; font-weight: 400 800; font-display: swap; src: url("${FONT_DIR}vazirmatn-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
  `;

  const CSS = `
    ${FONT_FACE}
    :host { all: initial; position: fixed; top: 18px; right: 18px; z-index: 2147483647; display: block; color-scheme: dark; }
    * { box-sizing: border-box; }
    .tj-panel {
      --tj-scale: 1;
      --tj-line: rgba(148, 178, 214, .14);
      width: min(420px, calc(100vw - 24px)); min-width: min(320px, calc(100vw - 24px)); max-width: calc(100vw - 16px);
      max-height: min(82vh, 780px); min-height: 280px;
      display: none; flex-direction: column; overflow: hidden; resize: both;
      color: #edf3fb; border: 1px solid rgba(148, 178, 214, .2); border-radius: 18px;
      background:
        radial-gradient(120% 80% at 100% 0%, rgba(91, 156, 255, .10), transparent 48%),
        radial-gradient(90% 65% at 0% 100%, rgba(164, 147, 255, .08), transparent 52%),
        linear-gradient(180deg, rgba(14, 22, 38, .985), rgba(9, 15, 27, .985));
       box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06), 0 24px 64px rgba(2, 6, 15, .55), 0 0 0 1px rgba(91, 156, 255, .08);
      font: 13px/1.55 "Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
      -webkit-font-smoothing: antialiased; backdrop-filter: blur(18px);
      animation: tj-enter .2s cubic-bezier(.2, .7, .3, 1); transform-origin: top right;
    }
    .tj-panel.visible { display: flex; }
    .tj-panel.wide { width: min(620px, calc(100vw - 24px)); max-height: min(90vh, 960px); }
    @keyframes tj-enter { from { opacity: 0; transform: translateY(-6px) scale(.985); } to { opacity: 1; transform: none; } }
    .tj-header { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 10px 12px 14px;
      border-bottom: 1px solid var(--tj-line); background: linear-gradient(180deg, rgba(255, 255, 255, .035), rgba(255, 255, 255, 0)); cursor: grab; user-select: none; }
    .tj-header:active { cursor: grabbing; }
    .tj-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .tj-logo { width: 34px; height: 34px; flex: 0 0 34px; display: grid; place-items: center; pointer-events: none; }
    .tj-logo svg { display: block; filter: drop-shadow(0 4px 10px rgba(91, 156, 255, .32)); }
    .tj-title { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
    .tj-title strong { color: #f2f7ff; font-size: 14px; font-weight: 650; letter-spacing: .1px; line-height: 1.3; white-space: nowrap; }
    .tj-title small { color: #8ba2be; font-size: 11px; line-height: 1.3; white-space: nowrap; }
    .tj-actions { display: flex; align-items: center; gap: 2px; flex: 0 0 auto; }
    button { font: inherit; cursor: pointer; }
    .tj-icon { width: 30px; height: 30px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 9px; background: transparent; color: #9fb6d3;
      transition: background .12s, color .12s, transform .08s; }
    .tj-icon svg { display: block; }
    .tj-icon:hover:not(:disabled) { background: rgba(255, 255, 255, .07); color: #fff; }
    .tj-icon:active:not(:disabled) { transform: scale(.94); }
    .tj-icon:focus-visible, .tj-text-size:focus-visible { outline: 2px solid rgba(91, 156, 255, .55); outline-offset: 1px; }
    .tj-icon:disabled { opacity: .32; cursor: default; }
    .tj-icon.active { background: rgba(91, 156, 255, .14); color: #7fb3ff; }
    .tj-close:hover:not(:disabled) { background: rgba(255, 120, 140, .16); color: #ffb9c6; }
    .tj-expand .tj-icon-restore, .tj-expand.active .tj-icon-expand { display: none; }
    .tj-expand.active .tj-icon-restore { display: block; }
    .tj-copy .tj-icon-check { display: none; }
    .tj-copy.copied { color: #83f0d0; }
    .tj-copy.copied .tj-icon-copy { display: none; }
    .tj-copy.copied .tj-icon-check { display: block; }
    .tj-progress { height: 2px; flex: 0 0 2px; overflow: hidden; background: rgba(148, 178, 214, .09); }
    .tj-progress[hidden] { display: none; }
    .tj-progress span { display: block; height: 100%; width: 0; border-radius: 2px; background: linear-gradient(90deg, #5b9cff, #a493ff);
      background-size: 200% 100%; transition: width .3s ease; animation: tj-shimmer 1.4s linear infinite; }
    @keyframes tj-shimmer { from { background-position: 200% 0; } to { background-position: 0 0; } }
    .tj-source-wrap { flex: 0 0 auto; padding: 10px 16px 11px; border-bottom: 1px solid var(--tj-line); }
    .tj-label { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 5px; color: #8ba4c4; font-size: 11px; font-weight: 600; letter-spacing: .2px; }
    .tj-label .tj-hint { color: #7289a7; font-weight: 500; }
    .tj-source { color: #a9bbd3; font-size: 12px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; text-align: start; cursor: pointer; }
    .tj-source.expanded { display: block; max-height: 150px; overflow: auto; }
    .tj-source::-webkit-scrollbar { width: 6px; }
    .tj-source::-webkit-scrollbar-thumb { background: rgba(126, 170, 214, .28); border-radius: 8px; }
    .tj-source[dir="rtl"] { font-family: "Vazirmatn", "Segoe UI", Tahoma, "Noto Naskh Arabic", sans-serif; line-height: 1.85; }
    .tj-output-wrap { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 12px 16px 16px; }
    .tj-think-box { margin-bottom: 10px; border: 1px solid rgba(164, 147, 255, .2); border-radius: 11px; background: rgba(164, 147, 255, .06); }
    .tj-think-box[hidden] { display: none; }
    .tj-think-box summary { display: flex; align-items: center; gap: 7px; padding: 7px 10px; color: #b9b0ff; font-size: 11px; font-weight: 600; letter-spacing: .2px; cursor: pointer; list-style: none; user-select: none; }
    .tj-think-box summary::-webkit-details-marker { display: none; }
    .tj-think-box summary::before { content: ""; width: 6px; height: 6px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(-45deg); transition: transform .15s; }
    .tj-think-box[open] summary::before { transform: rotate(45deg) translateY(-1px); }
    .tj-thinking { max-height: 118px; overflow: auto; padding: 0 10px 9px; color: #939fbe; font-family: "Inter", "Segoe UI", system-ui, Arial, sans-serif; font-size: 11.5px; line-height: 1.65; white-space: pre-wrap; overflow-wrap: anywhere; direction: ltr; text-align: left; user-select: text; }
    .tj-thinking::-webkit-scrollbar { width: 6px; }
    .tj-thinking::-webkit-scrollbar-thumb { background: rgba(126, 170, 214, .28); border-radius: 8px; }
    .tj-output-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
    .tj-output-title { color: #7fb3ff; font-size: 12px; font-weight: 650; letter-spacing: .2px; white-space: nowrap; }
    .tj-status { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; color: #8198b6; font-size: 11px; font-weight: 500; white-space: nowrap; }
    .tj-status::before { content: ""; flex: 0 0 6px; width: 6px; height: 6px; border-radius: 50%; background: #7188a6; }
    .tj-status.loading::before { background: #5b9cff; box-shadow: 0 0 8px rgba(91, 156, 255, .7); animation: tj-pulse 1s infinite alternate; }
    .tj-status.ready::before { background: #70e7c1; box-shadow: 0 0 8px rgba(112, 231, 193, .6); }
    .tj-status.warn::before { background: #ffd17d; box-shadow: 0 0 8px rgba(255, 209, 125, .55); }
    .tj-status.error::before { background: #ff9eae; box-shadow: 0 0 8px rgba(255, 158, 174, .55); }
    @keyframes tj-pulse { to { opacity: .35; } }
    .tj-result { color: #eef4fd; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }
    .tj-result[dir="rtl"] { direction: rtl; text-align: right; font-family: "Vazirmatn", "Segoe UI", Tahoma, "Noto Naskh Arabic", sans-serif;
      font-size: calc(15.5px * var(--tj-scale, 1)); line-height: 2.05; }
    .tj-result[dir="ltr"] { direction: ltr; text-align: left; font-family: "Inter", "Segoe UI", system-ui, Arial, sans-serif;
      font-size: calc(14px * var(--tj-scale, 1)); line-height: 1.8; }
    .tj-result.placeholder, .tj-result.error { direction: ltr; text-align: left; font-family: inherit; font-size: 13px; line-height: 1.7; }
    .tj-result.placeholder { color: #8aa1bf; }
    .tj-result.error { color: #ffb3c1; background: rgba(255, 120, 140, .08); }
    .tj-error-help { margin-top: 11px; padding: 11px 12px; border: 1px solid rgba(255, 190, 113, .22); border-radius: 11px; background: linear-gradient(145deg, rgba(73, 49, 31, .45), rgba(255, 255, 255, .025)); }
    .tj-error-help[hidden] { display: none; }
    .tj-error-help p { margin: 0 0 8px; color: #c5d0df; font-size: 11.5px; line-height: 1.7; }
    .tj-error-help a { display: inline-flex; align-items: center; min-height: 28px; padding: 5px 10px; border: 1px solid rgba(107, 151, 255, .28); border-radius: 8px; color: #e6efff; background: rgba(107, 151, 255, .17); font-size: 11px; font-weight: 650; text-decoration: none; }
    .tj-error-help a:hover { background: rgba(107, 151, 255, .28); }
    .tj-result::selection { background: rgba(91, 156, 255, .3); }
    .tj-footer { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 12px 8px 14px;
      border-top: 1px solid var(--tj-line); background: rgba(255, 255, 255, .02); }
    .tj-model-wrap { display: flex; align-items: center; gap: 7px; flex: 1 1 auto; min-width: 0; color: #829ab8; font-size: 11px; }
    .tj-dot { flex: 0 0 6px; width: 6px; height: 6px; border-radius: 50%; background: #70e7c1; transition: background .2s; }
    .tj-dot.warn { background: #ffd17d; }
    .tj-dot.bad { background: #ff9eae; }
    .tj-model { flex: 1 1 auto; width: 100%; min-width: 0; margin: 0; padding: 3px 16px 3px 0; border: 0; border-radius: 6px; outline: none; appearance: none;
      background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23829ab8' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 2px center / 9px 6px;
      color: #9db4d2; font: inherit; font-size: 11px; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    .tj-model:hover:not(:disabled) { color: #d9ecff; }
    .tj-model:focus-visible { outline: 2px solid rgba(91, 156, 255, .55); outline-offset: 1px; }
    .tj-model:disabled { opacity: .5; cursor: default; }
    .tj-model option { color: #e8f1ff; background: #101a2d; }
    .tj-footer-right { display: flex; align-items: center; gap: 4px; flex: 0 0 auto; }
    .tj-think-toggle { height: 24px; padding: 0 9px; display: grid; place-items: center; border: 1px solid transparent; border-radius: 7px; background: rgba(255, 255, 255, .05); color: #8fa4c2; font-size: 10.5px; font-weight: 600; letter-spacing: .2px; line-height: 1; transition: background .12s, color .12s, border-color .12s, transform .08s; }
    .tj-think-toggle:hover:not(:disabled) { background: rgba(164, 147, 255, .16); color: #d9d2ff; }
    .tj-think-toggle:active:not(:disabled) { transform: scale(.94); }
    .tj-think-toggle:focus-visible { outline: 2px solid rgba(91, 156, 255, .55); outline-offset: 1px; }
    .tj-think-toggle[aria-pressed="true"] { background: rgba(164, 147, 255, .2); border-color: rgba(164, 147, 255, .4); color: #cdc5ff; }
    .tj-think-toggle:disabled { opacity: .36; cursor: not-allowed; }
    .tj-text-size { min-width: 28px; height: 24px; padding: 0 6px; display: grid; place-items: center; border: 0; border-radius: 7px;
      background: rgba(255, 255, 255, .05); color: #b5c9e2; font-size: 11px; font-weight: 600; line-height: 1;
      transition: background .12s, color .12s, transform .08s; }
    .tj-text-size:hover:not(:disabled) { background: rgba(91, 156, 255, .15); color: #fff; }
    .tj-text-size:active:not(:disabled) { transform: scale(.94); }
    .tj-text-size:disabled { opacity: .35; cursor: default; }
    .tj-output-wrap::-webkit-scrollbar { width: 7px; }
    .tj-output-wrap::-webkit-scrollbar-track { background: transparent; }
    .tj-output-wrap::-webkit-scrollbar-thumb { background: rgba(126, 170, 214, .28); border-radius: 8px; }
    .tj-output-wrap::-webkit-scrollbar-thumb:hover { background: rgba(126, 170, 214, .48); }
    @media (max-width: 480px) {
      :host { top: 10px; right: 10px; }
      .tj-panel, .tj-panel.wide { width: calc(100vw - 20px); max-height: 86vh; }
      .tj-title small { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tj-panel, .tj-progress span { animation: none !important; transition: none !important; }
    }
  `;

  function buildPanel() {
    if (host?.isConnected) return;
    host = document.createElement('div');
    host.id = HOST_ID;
    shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>${CSS}</style>
      <section class="tj-panel" role="dialog" aria-label="${panelText('panelTitle')}">
        <header class="tj-header">
          <div class="tj-brand">
            <span class="tj-logo">${markSvg()}</span>
            <div class="tj-title">
              <strong>Tazino Translator</strong>
              <small class="tj-subtitle">${panelText('subtitle')}</small>
            </div>
          </div>
          <div class="tj-actions">
            <button class="tj-icon tj-swap" type="button" title="${panelText('swapToPersian')}" aria-label="${panelText('swapAria')}">${iconSvg('swap')}</button>
            <button class="tj-icon tj-pin" type="button" title="${panelText('keepPanelOpen')}" aria-label="${panelText('pin')}">${iconSvg('pin')}</button>
            <button class="tj-icon tj-expand" type="button" title="${panelText('expand')}" aria-label="${panelText('expand')}">${iconSvg('expand', 'tj-icon-expand')}${iconSvg('restore', 'tj-icon-restore')}</button>
            <button class="tj-icon tj-copy" type="button" title="${panelText('copy')}" aria-label="${panelText('copy')}" disabled>${iconSvg('copy', 'tj-icon-copy')}${iconSvg('check', 'tj-icon-check')}</button>
            <button class="tj-icon tj-close" type="button" title="${panelText('closeEsc')}" aria-label="${panelText('close')}">${iconSvg('close')}</button>
          </div>
        </header>
        <div class="tj-progress" hidden><span></span></div>
        <div class="tj-source-wrap">
          <div class="tj-label"><span class="tj-source-label">${panelText('source')}</span><span class="tj-hint tj-source-lang">${panelText('english')}</span></div>
          <div class="tj-source"></div>
        </div>
        <div class="tj-output-wrap">
          <details class="tj-think-box" hidden>
            <summary class="tj-think-summary">${panelText('thinking')}</summary>
            <div class="tj-thinking"></div>
          </details>
          <div class="tj-output-head">
            <span class="tj-output-title">${panelText('persianTranslation')}</span>
            <span class="tj-status" role="status">${panelText('ready')}</span>
          </div>
          <div class="tj-result placeholder" dir="rtl" aria-live="polite">${panelText('placeholder')}</div>
          <div class="tj-error-help" hidden>
            <p class="tj-error-help-text"></p>
            <a class="tj-error-help-link" href="${chrome.runtime.getURL('setup.html')}" target="_blank" rel="noopener noreferrer">${panelText('openSetup')}</a>
          </div>
        </div>
        <footer class="tj-footer">
          <label class="tj-model-wrap" title="${panelText('model')}"><span class="tj-dot"></span><select class="tj-model" aria-label="${panelText('model')}"></select></label>
          <span class="tj-footer-right">
            <button class="tj-think-toggle" type="button" title="${panelText('thinkTitle')}" aria-label="${panelText('thinking')}" aria-pressed="false">${panelText('think')}</button>
            <button class="tj-text-size tj-smaller" type="button" title="${panelText('smaller')}" aria-label="${panelText('smaller')}">A−</button>
            <button class="tj-text-size tj-larger" type="button" title="${panelText('larger')}" aria-label="${panelText('larger')}">A+</button>
          </span>
        </footer>
      </section>`;
    (document.documentElement || document.body).appendChild(host);

    panel = shadow.querySelector('.tj-panel');
    sourceNode = shadow.querySelector('.tj-source');
    resultNode = shadow.querySelector('.tj-result');
    errorHelpNode = shadow.querySelector('.tj-error-help');
    errorHelpTextNode = shadow.querySelector('.tj-error-help-text');
    errorHelpLinkNode = shadow.querySelector('.tj-error-help-link');
    statusNode = shadow.querySelector('.tj-status');
    sourceLangNode = shadow.querySelector('.tj-source-lang');
    outputTitleNode = shadow.querySelector('.tj-output-title');
    modelSelect = shadow.querySelector('.tj-model');
    dotNode = shadow.querySelector('.tj-dot');
    thinkBox = shadow.querySelector('.tj-think-box');
    thinkingNode = shadow.querySelector('.tj-thinking');
    thinkToggleButton = shadow.querySelector('.tj-think-toggle');
    progressNode = shadow.querySelector('.tj-progress');
    progressBar = shadow.querySelector('.tj-progress span');
    copyButton = shadow.querySelector('.tj-copy');
    pinButton = shadow.querySelector('.tj-pin');
    expandButton = shadow.querySelector('.tj-expand');
    swapButton = shadow.querySelector('.tj-swap');
    smallerButton = shadow.querySelector('.tj-smaller');
    largerButton = shadow.querySelector('.tj-larger');

    shadow.querySelector('.tj-close').addEventListener('click', hidePanel);
    sourceNode.addEventListener('click', toggleSourceExpanded);
    copyButton.addEventListener('click', copyTranslation);
    pinButton.addEventListener('click', togglePin);
    expandButton.addEventListener('click', toggleExpand);
    swapButton.addEventListener('click', swapDirection);
    modelSelect.addEventListener('change', changeModel);
    thinkToggleButton.addEventListener('click', toggleThink);
    smallerButton.addEventListener('click', () => changeReadingScale(-0.1));
    largerButton.addEventListener('click', () => changeReadingScale(0.1));
    setupDragging(shadow.querySelector('.tj-header'));
    applyPanelLanguage();
    applyReadingScale();
    loadPanelReadingScale();
  }

  function getOutputWrap() {
    return shadow?.querySelector('.tj-output-wrap');
  }

  function setStatus(text, state = '') {
    if (!statusNode) return;
    delete statusNode.dataset.i18nKey;
    delete statusNode.dataset.i18nArgs;
    statusNode.textContent = text;
    statusNode.className = `tj-status ${state}`.trim();
    statusNode.dataset.state = state;
  }

  function setStatusI18n(key, state = '', ...values) {
    setStatus(panelText(key, ...values), state);
    if (!statusNode) return;
    statusNode.dataset.i18nKey = key;
    statusNode.dataset.i18nArgs = JSON.stringify(values);
  }

  function applyPanelLanguage() {
    if (!shadow || !panel) return;
    panel.lang = uiLanguage;
    panel.dir = uiLanguage === 'fa' ? 'rtl' : 'ltr';
    const setText = (selector, value) => { const node = shadow.querySelector(selector); if (node) node.textContent = value; };
    const setButton = (selector, title, ariaLabel = title) => { const node = shadow.querySelector(selector); if (!node) return; node.title = title; node.setAttribute('aria-label', ariaLabel); };
    panel.setAttribute('aria-label', panelText('panelTitle'));
    setText('.tj-subtitle', panelText('subtitle'));
    setText('.tj-source-label', panelText('source'));
    setText('.tj-think-summary', panelText('thinking'));
    setButton('.tj-pin', panelText(isPinned ? 'keepPinned' : 'keepPanelOpen'), panelText(isPinned ? 'unpin' : 'pin'));
    setButton('.tj-expand', panelText(isExpanded ? 'restore' : 'expand'));
    setButton('.tj-copy', panelText(copyButton?.dataset.copyState === 'copied' ? 'copied' : copyButton?.dataset.copyState === 'failed' ? 'copyFailed' : 'copy'));
    setButton('.tj-close', panelText('closeEsc'), panelText('close'));
    setButton('.tj-text-size.tj-smaller', panelText('smaller'));
    setButton('.tj-text-size.tj-larger', panelText('larger'));
    const thinkButton = shadow.querySelector('.tj-think-toggle');
    if (thinkButton) thinkButton.textContent = panelText('think');
    if (modelSelect) { modelSelect.setAttribute('aria-label', panelText('model')); const label = shadow.querySelector('.tj-model-wrap'); if (label) label.title = panelText('model'); }
    if (sourceNode) sourceNode.title = panelText(sourceExpanded ? 'collapseSource' : 'viewSource');
    if (errorHelpNode && !errorHelpNode.hidden) { if (errorHelpTextNode) errorHelpTextNode.textContent = panelText('setupHint'); if (errorHelpLinkNode) errorHelpLinkNode.textContent = panelText('openSetup'); }
    if (resultNode?.classList.contains('placeholder') && resultNode.dataset.state !== 'loading') resultNode.textContent = panelText('placeholder');
    if (statusNode?.dataset.i18nKey) { let args = []; try { args = JSON.parse(statusNode.dataset.i18nArgs || '[]'); } catch { /* ignore */ } statusNode.textContent = panelText(statusNode.dataset.i18nKey, ...args); }
    else if (statusNode && !statusNode.dataset.state) statusNode.textContent = panelText('ready');
    applyDirectionUi();
    applyThinkToggle();
  }

  function applyReadingScale() {
    if (!panel) return;
    panel.style.setProperty('--tj-scale', readingScale.toFixed(2));
    if (smallerButton) smallerButton.disabled = readingScale <= 0.9;
    if (largerButton) largerButton.disabled = readingScale >= 1.5;
  }

  async function loadPanelReadingScale() {
    try {
      if (!chrome.runtime?.id) return;
      await TAZINO_MIGRATION.migrateStorage();
      const result = await chrome.storage.local.get(PANEL_SCALE_KEY);
      const stored = Number(result?.[PANEL_SCALE_KEY]);
      if (Number.isFinite(stored) && stored >= 0.9 && stored <= 1.5) {
        readingScale = Math.round(stored * 10) / 10;
        applyReadingScale();
      }
    } catch { /* storage may be unavailable */ }
  }

  function savePanelReadingScale() {
    try {
      if (!chrome.runtime?.id) return;
      chrome.storage.local.set({ [PANEL_SCALE_KEY]: readingScale }).catch(() => {});
    } catch { /* ignore */ }
  }

  function changeReadingScale(delta) {
    readingScale = Math.min(1.5, Math.max(0.9, Math.round((readingScale + delta) * 10) / 10));
    applyReadingScale();
    savePanelReadingScale();
  }

  function setProgress(visible, ratio = 0) {
    if (!progressNode || !progressBar) return;
    progressNode.hidden = !visible;
    progressBar.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  }

  function applyDirectionUi() {
    const targetFa = currentTarget === 'fa';
    if (sourceLangNode) sourceLangNode.textContent = panelText(targetFa ? 'english' : 'persian');
    if (outputTitleNode) outputTitleNode.textContent = panelText(targetFa ? 'persianTranslation' : 'englishTranslation');
    if (sourceNode) sourceNode.dir = 'auto';
    if (resultNode) resultNode.dir = targetFa ? 'rtl' : 'ltr';
    const swapTitle = panelText(targetFa ? 'swapToEnglish' : 'swapToPersian');
    if (swapButton) { swapButton.title = swapTitle; swapButton.setAttribute('aria-label', panelText('swapAria')); }
  }

  // Batches streaming text into one DOM write per animation frame.
  function clearPendingChunk() {
    pendingChunk = '';
    pendingThinking = '';
    if (renderFrame) {
      cancelAnimationFrame(renderFrame);
      renderFrame = 0;
    }
  }

  function flushPendingChunk() {
    renderFrame = 0;
    let changed = false;
    if (pendingThinking && thinkingNode) {
      thinkingNode.textContent += pendingThinking;
      if (thinkingNode.scrollHeight - thinkingNode.scrollTop - thinkingNode.clientHeight < 40) {
        thinkingNode.scrollTop = thinkingNode.scrollHeight;
      }
      pendingThinking = '';
      changed = true;
    }
    if (pendingChunk && resultNode) {
      if (resultNode.classList.contains('placeholder')) {
        resultNode.textContent = '';
        resultNode.classList.remove('placeholder');
      }
      resultNode.textContent += pendingChunk;
      pendingChunk = '';
      changed = true;
    }
    if (!changed) return;
    const output = getOutputWrap();
    if (output && output.scrollHeight - output.scrollTop - output.clientHeight < 70) {
      output.scrollTop = output.scrollHeight;
    }
  }

  function scheduleFlush() {
    if (!renderFrame) renderFrame = requestAnimationFrame(flushPendingChunk);
  }

  // Writes pending text now, so the last streamed lines are never dropped when a request ends.
  function flushNow() {
    if (renderFrame) {
      cancelAnimationFrame(renderFrame);
      renderFrame = 0;
    }
    flushPendingChunk();
  }

  function resetThinking() {
    if (!thinkBox || !thinkingNode) return;
    thinkingNode.textContent = '';
    thinkBox.hidden = true;
    thinkBox.open = false;
  }

  function applyThinkToggle() {
    if (!thinkToggleButton) return;
    const enabled = currentThinkSupported && currentThink;
    thinkToggleButton.disabled = !currentThinkSupported;
    thinkToggleButton.setAttribute('aria-pressed', String(enabled));
    if (!currentThinkSupported) thinkToggleButton.title = panelText('thinkUnsupported');
    else thinkToggleButton.title = panelText(currentThink ? 'thinkOn' : 'thinkOff');
  }

  function sendRuntimeMessage(message) {
    return new Promise(resolve => {
      try {
        if (!chrome.runtime?.id) { resolve(null); return; }
        chrome.runtime.sendMessage(message, response => {
          try { void chrome.runtime.lastError; } catch { /* ignore */ }
          resolve(response || null);
        });
      } catch {
        resolve(null);
      }
    });
  }

  function setModelPicker(model) {
    if (!modelSelect) return;
    const name = String(model || '').trim();
    if (!name) return;
    const matched = Array.from(modelSelect.options).find(option => normalizeModelName(option.value) === normalizeModelName(name));
    if (matched) {
      modelSelect.value = matched.value;
      return;
    }
    modelSelect.replaceChildren(new Option(displayModelName(name), name));
    modelSelect.value = name;
  }

  function toggleSourceExpanded() {
    if (!sourceNode) return;
    sourceExpanded = !sourceExpanded;
    sourceNode.classList.toggle('expanded', sourceExpanded);
    sourceNode.title = panelText(sourceExpanded ? 'collapseSource' : 'viewSource');
  }

  function resolveThinkSupport(health, model) {
    if (!health?.ok || health.state !== 'ready') return false;
    if (normalizeModelName(health.selectedModel) !== normalizeModelName(model)) return false;
    if (!Array.isArray(health.capabilities)) return true;
    return health.capabilities.includes('thinking');
  }

  function applyHealthDot(health) {
    if (!dotNode) return;
    if (!health?.ok) dotNode.className = 'tj-dot bad';
    else if (health.state !== 'ready') dotNode.className = 'tj-dot warn';
    else dotNode.className = 'tj-dot';
  }

  function applyThinkSupport(health) {
    currentThinkSupported = resolveThinkSupport(health, currentModel);
    applyThinkToggle();
  }

  async function refreshModelPicker() {
    const reqId = ++healthRequestId;
    const health = await sendRuntimeMessage({ type: 'TAZINO_GET_HEALTH' });
    if (reqId !== healthRequestId || !panel?.classList.contains('visible')) return;
    applyHealthDot(health);
    if (!health?.ok || health.state === 'tags-error') {
      currentThinkSupported = false;
      applyThinkToggle();
      return;
    }
    const models = Array.isArray(health.models) ? health.models : [];
    const selected = health.selectedModel || currentModel;
    if (modelSelect && selected) {
      const options = models.map(name => new Option(displayModelName(name), name));
      const matched = models.find(name => normalizeModelName(name) === normalizeModelName(selected));
      if (!matched) options.unshift(new Option(`${displayModelName(selected)} (not installed)`, selected));
      modelSelect.replaceChildren(...options);
      modelSelect.value = matched || selected;
      currentModel = modelSelect.value;
    }
    applyThinkSupport(health);
  }

  async function changeModel() {
    if (!modelSelect || isTranslating) return;
    const chosen = modelSelect.value;
    if (!chosen || chosen === currentModel) return;
    const previous = currentModel;
    modelSelect.disabled = true;
    currentThinkSupported = false;
    applyThinkToggle();
    const response = await sendRuntimeMessage({ type: 'TAZINO_SAVE_SETTINGS', settings: { model: chosen } });
    if (!response?.ok) {
      setModelPicker(previous);
      if (modelSelect) modelSelect.disabled = isTranslating;
      setStatusI18n('modelChangeFailed', 'error');
      await refreshModelPicker();
      return;
    }
    currentModel = response.settings?.model || chosen;
    await refreshModelPicker();
    if (modelSelect) modelSelect.disabled = isTranslating;
  }

  function toggleThink() {
    if (!currentThinkSupported) return;
    const next = !currentThink;
    const previous = currentThink;
    currentThink = next;
    applyThinkToggle();
    void sendRuntimeMessage({ type: 'TAZINO_SET_THINK', think: next }).then(response => {
      if (!response || response.ok === false) {
        currentThink = previous;
        applyThinkToggle();
        setStatusI18n('thinkChangeFailed', 'error');
      }
    });
  }

  function showStart(requestId, text, target, model, parts, think = false, thinkSupported = false) {
    buildPanel();
    clearPendingChunk();
    currentRequestId = requestId;
    currentTarget = normalizeTarget(target);
    currentSource = String(text || '').replace(/\r\n?/g, '\n').trim();
    currentParts = Math.max(1, Number(parts) || 1);
    isTranslating = true;
    if (model) currentModel = String(model);
    currentThinkSupported = thinkSupported === true;

    sourceExpanded = false;
    sourceNode.classList.remove('expanded');
    sourceNode.textContent = currentSource;
    sourceNode.title = panelText('viewSource');
    if (currentModel) setModelPicker(currentModel);
    if (modelSelect) modelSelect.disabled = true;
    currentThink = currentThinkSupported && think === true;
    applyThinkToggle();
    resetThinking();

    applyDirectionUi();
    errorHelpNode.hidden = true;
    resultNode.textContent = panelText('preparing');
    resultNode.className = 'tj-result placeholder';
    resultNode.dataset.state = 'loading';
    copyButton.disabled = true;
    copyButton.classList.remove('copied');
    swapButton.disabled = true;
    setProgress(currentParts > 1, 0);
    if (currentParts > 1) setStatusI18n('translatingPart', 'loading', 1, currentParts);
    else setStatusI18n('translating', 'loading');
    panel.classList.add('visible');
    const output = getOutputWrap();
    if (output) output.scrollTop = 0;
    clampHostPosition();
    refreshModelPicker();
  }

  function updateProgress(requestId, part, total) {
    if (!panel || requestId !== currentRequestId) return;
    const totalParts = Math.max(1, Number(total) || 1);
    const currentPart = Math.min(totalParts, Math.max(1, Number(part) || 1));
    currentParts = totalParts;
    if (totalParts > 1) {
      setProgress(true, (currentPart - 1) / totalParts);
      setStatusI18n('translatingPart', 'loading', currentPart, totalParts);
    }
  }

  function appendThinking(requestId, chunk) {
    if (!panel || requestId !== currentRequestId || !panel.classList.contains('visible')) return;
    if (!thinkBox || !thinkingNode) return;
    if (thinkBox.hidden) {
      thinkBox.hidden = false;
      thinkBox.open = true;
    }
    pendingThinking += chunk;
    scheduleFlush();
  }

  function appendChunk(requestId, chunk) {
    if (!panel || requestId !== currentRequestId || !panel.classList.contains('visible')) return;
    if (thinkBox && !thinkBox.hidden && thinkBox.open) thinkBox.open = false;
    pendingChunk += chunk;
    scheduleFlush();
  }

  function finishTranslation(requestId, translation, doneReason, parts) {
    if (!panel || requestId !== currentRequestId) return;
    flushNow();
    if (thinkBox) thinkBox.open = false;
    if (Number(parts) > 0) currentParts = Number(parts);
    const finalText = translation || '';
    if (finalText) resultNode.textContent = finalText;
    resultNode.classList.remove('placeholder', 'error');
    errorHelpNode.hidden = true;
    resultNode.dataset.state = 'ready';
    const limited = doneReason === 'length';
    if (currentParts > 1) setProgress(true, 1);
    if (limited) setStatusI18n('outputLimit', 'warn');
    else if (currentParts > 1) setStatusI18n('completeParts', 'ready', currentParts);
    else setStatusI18n('complete', 'ready');
    copyButton.disabled = !finalText;
    swapButton.disabled = !currentSource;
    isTranslating = false;
    if (modelSelect) modelSelect.disabled = false;
  }

  function showError(requestId, message) {
    if (!panel || requestId !== currentRequestId) return;
    flushNow();
    if (thinkBox) thinkBox.open = false;
    setProgress(false, 0);
    resultNode.textContent = message || panelText('unknownError');
    resultNode.className = 'tj-result error';
    resultNode.dataset.state = 'error';
    const suggestsSetup = /ollama|model .*not found|model not found|connection|failed to fetch/i.test(String(message || ''));
    errorHelpNode.hidden = !suggestsSetup;
    if (suggestsSetup) {
      if (errorHelpTextNode) errorHelpTextNode.textContent = panelText('setupHint');
      if (errorHelpLinkNode) errorHelpLinkNode.textContent = panelText('openSetup');
    }
    copyButton.disabled = true;
    swapButton.disabled = !currentSource;
    setStatusI18n('translationFailed', 'error');
    isTranslating = false;
    if (modelSelect) modelSelect.disabled = false;
  }

  function hidePanel() {
    if (panel) panel.classList.remove('visible');
    const requestId = currentRequestId;
    currentRequestId = null;
    isTranslating = false;
    if (modelSelect) modelSelect.disabled = false;
    clearPendingChunk();
    if (thinkBox) thinkBox.open = false;
    setProgress(false, 0);
    if (requestId) {
      void sendRuntimeMessage({ type: 'TAZINO_CANCEL_TAB', requestId });
    }
  }

  function togglePin() {
    isPinned = !isPinned;
    pinButton.classList.toggle('active', isPinned);
    pinButton.title = panelText(isPinned ? 'keepPinned' : 'keepPanelOpen');
    pinButton.setAttribute('aria-label', panelText(isPinned ? 'unpin' : 'pin'));
  }

  function toggleExpand() {
    isExpanded = !isExpanded;
    // Clear any manual resize so the expand button always changes the size.
    panel.style.width = '';
    panel.style.height = '';
    panel.classList.toggle('wide', isExpanded);
    expandButton.classList.toggle('active', isExpanded);
    const label = panelText(isExpanded ? 'restore' : 'expand');
    expandButton.title = label;
    expandButton.setAttribute('aria-label', label);
    clampHostPosition();
  }

  function swapDirection() {
    if (!currentSource || !panel) return;
    const nextTarget = currentTarget === 'fa' ? 'en' : 'fa';
    swapButton.disabled = true;
    // Explicit choice: skip the automatic direction check for this request.
    void sendRuntimeMessage({ type: 'TAZINO_RETRANSLATE', text: currentSource, target: nextTarget, auto: false }).then(response => {
      if (!response || response.ok === false) {
        if (swapButton) swapButton.disabled = false;
        setStatusI18n('directionChangeFailed', 'error');
      }
    });
  }

  async function copyTranslation() {
    if (!resultNode?.textContent?.trim() || resultNode.dataset.state !== 'ready') return;
    const text = resultNode.textContent;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      let helper = null;
      try {
        helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
        (document.body || document.documentElement).appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        helper?.remove();
      }
    }
    copyButton.classList.toggle('copied', copied);
    copyButton.dataset.copyState = copied ? 'copied' : 'failed';
    copyButton.title = panelText(copied ? 'copied' : 'copyFailed');
    copyButton.setAttribute('aria-label', panelText(copied ? 'copied' : 'copyFailed'));
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      copyResetTimer = 0;
      if (copyButton?.isConnected) {
        copyButton.classList.remove('copied');
        copyButton.dataset.copyState = '';
        copyButton.title = panelText('copy');
        copyButton.setAttribute('aria-label', panelText('copy'));
      }
    }, 1200);
  }

  function clampHostPosition() {
    if (!host || !panel) return;
    const rect = host.getBoundingClientRect();
    if (!host.style.left && !host.style.top) {
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      host.style.right = 'auto';
      host.style.bottom = 'auto';
    }
    const width = host.offsetWidth || rect.width;
    const height = host.offsetHeight || rect.height;
    if (!width || !height) return;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, parseFloat(host.style.left) || rect.left));
    const top = Math.max(8, Math.min(window.innerHeight - height - 8, parseFloat(host.style.top) || rect.top));
    host.style.left = `${left}px`;
    host.style.top = `${top}px`;
  }

  function setupDragging(header) {
    let drag = null;
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      const rect = host.getBoundingClientRect();
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      host.style.right = 'auto';
      host.style.bottom = 'auto';
      drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, pointerId: event.pointerId };
      try { header.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    });
    header.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const width = host.offsetWidth;
      const height = host.offsetHeight;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, drag.left + event.clientX - drag.x));
      const top = Math.max(8, Math.min(window.innerHeight - height - 8, drag.top + event.clientY - drag.y));
      host.style.left = `${left}px`;
      host.style.top = `${top}px`;
    });
    const stop = event => { if (drag && drag.pointerId === event.pointerId) drag = null; };
    header.addEventListener('pointerup', stop);
    header.addEventListener('pointercancel', stop);
  }

  function onRuntimeMessage(message) {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'TAZINO_TRANSLATE_START') {
      showStart(message.requestId, message.text, message.target, message.model, message.parts, message.think, message.thinkSupported);
    } else if (message.type === 'TAZINO_TRANSLATE_PROGRESS') {
      updateProgress(message.requestId, message.part, message.total);
    } else if (message.type === 'TAZINO_TRANSLATE_THINKING') {
      appendThinking(message.requestId, message.chunk || '');
    } else if (message.type === 'TAZINO_TRANSLATE_CHUNK') {
      appendChunk(message.requestId, message.chunk || '');
    } else if (message.type === 'TAZINO_TRANSLATE_DONE') {
      finishTranslation(message.requestId, message.translation || '', message.doneReason, message.parts);
    } else if (message.type === 'TAZINO_TRANSLATE_ERROR') {
      showError(message.requestId, message.error || 'Unknown translation error.');
    }
  }

  function onKeydown(event) {
    if (event.key === 'Escape' && panel?.classList.contains('visible')) hidePanel();
  }

  function onDocumentPointerDown(event) {
    if (!panel?.classList.contains('visible') || isPinned) return;
    const path = event.composedPath?.() || [];
    if (!path.includes(host)) hidePanel();
  }

  chrome.runtime.onMessage.addListener(onRuntimeMessage);
  chrome.storage.onChanged.addListener(onUiLanguageChanged);
  loadUiLanguage();
  document.addEventListener('keydown', onKeydown, true);
  document.addEventListener('pointerdown', onDocumentPointerDown, true);
  window.addEventListener('resize', clampHostPosition, { passive: true });

  window.__tazinoTranslatorInstance = {
    alive() {
      try { return Boolean(chrome.runtime?.id); } catch { return false; }
    },
    dispose() {
      clearPendingChunk();
      clearTimeout(copyResetTimer);
      copyResetTimer = 0;
      try { chrome.runtime.onMessage.removeListener(onRuntimeMessage); } catch { /* ignore */ }
      try { chrome.storage.onChanged.removeListener(onUiLanguageChanged); } catch { /* ignore */ }
      document.removeEventListener('keydown', onKeydown, true);
      document.removeEventListener('pointerdown', onDocumentPointerDown, true);
      window.removeEventListener('resize', clampHostPosition);
      if (host) host.remove();
      host = null;
      shadow = null;
      panel = null;
    }
  };
})();
