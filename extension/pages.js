'use strict';

/* Shared helper for Guide / Setup / About / Privacy pages. */
(function (global) {
  const KEY = 'uiLanguage';
  const SET_KEY = 'uiLanguageSet';
  const CACHE_KEY = 'tazinoUiLang';

  const PAGE_I18N = {
    about: {
      fa: { title: 'دربارهٔ تازینو', aboutTitle: 'دربارهٔ تازینو', aboutLead: 'ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با Ollama.', language: 'زبان صفحه' },
      en: { title: 'About Tazino', aboutTitle: 'About Tazino', aboutLead: 'Two-way English–Persian translation with Ollama.', language: 'Page language' }
    },
    privacy: {
      fa: { title: 'سیاست حریم خصوصی — تازینو', privacyTitle: 'سیاست حریم خصوصی', privacyLead: 'اطلاعات ترجمه روی دستگاه خودتان پردازش می‌شود.', language: 'زبان صفحه' },
      en: { title: 'Privacy policy — Tazino', privacyTitle: 'Privacy policy', privacyLead: 'Translation data is processed on your device.', language: 'Page language' }
    },
    guide: {
      fa: { title: 'راهنمای استفاده — تازینو', guideTitle: 'راهنمای استفاده', guideLead: 'روش‌های ترجمه و نکته‌های مهم.', language: 'زبان صفحه' },
      en: { title: 'How to use — Tazino', guideTitle: 'How to use', guideLead: 'How to translate and what to know.', language: 'Page language' }
    },
    setup: {
      fa: {
        title: 'راه‌اندازی — تازینو',
        setupTitle: 'راه‌اندازی',
        setupLead: 'نصب و آماده‌سازی تازینو، قدم‌به‌قدم.',
        setupOriginKicker: 'اتصال افزونه به Ollama',
        setupOriginTitle: 'مبدأ دقیق این نصب',
        setupOriginBody: 'Ollama باید مبدأ افزونه را در OLLAMA_ORIGINS مجاز کند. فقط الگوی لازم برای مرورگر خود را اضافه کنید.',
        setupWindowsHelper: 'در Windows، Tazino Setup.exe مرورگر فعال را انتخاب می‌کند، اما هنگام شروع هیچ پنجره‌ای باز نمی‌کند. با زدن دکمهٔ بارگذاری افزونه در مرورگر، صفحهٔ مربوط در برگهٔ تازه باز می‌شود و پوشهٔ استخراج‌شده فقط اگر از قبل در Explorer باز نباشد نمایش داده می‌شود. در Chromium پوشهٔ Tazino-Translator-<version> را در Load unpacked انتخاب کنید؛ در Firefox فایل manifest.json داخل زیرپوشهٔ firefox را انتخاب کنید. مجوز دقیق Chromium خودکار تنظیم می‌شود؛ مبدأ هر پروفایل Firefox را پس از Load دستی ثبت کنید.',
        setupMacLinuxHelper: 'مبدأ این نصب را کپی کنید و طبق راهنمای رسمی Ollama به OLLAMA_ORIGINS اضافه کنید. Safari از الگوی safari-web-extension://* استفاده می‌کند که به همهٔ افزونه‌های Safari دسترسی می‌دهد.',
        setupCurrentOriginLabel: 'مبدأ دقیق این نصب:',
        setupCopyOrigin: 'کپی مبدأ',
        setupOriginCopied: 'مبدأ افزونه کپی شد.',
        setupOriginCopyFailed: 'کپی خودکار انجام نشد؛ مبدأ را از کادر بالا دستی کپی کنید.',
        setupOriginUnavailable: 'مبدأ افزونه در دسترس نیست؛ نصب افزونه را دوباره بررسی کنید.',
        language: 'زبان صفحه'
      },
      en: {
        title: 'Setup — Tazino',
        setupTitle: 'Setup',
        setupLead: 'Set up Tazino step by step.',
        setupOriginKicker: 'Connect Tazino to Ollama',
        setupOriginTitle: 'Exact origin for this installation',
        setupOriginBody: 'Ollama must allow this extension origin in OLLAMA_ORIGINS. Add only the pattern required by your browser.',
        setupWindowsHelper: 'On Windows, Tazino Setup.exe selects the active browser when possible but does not open any windows at startup. Click Load extension in browser to open the selected browser page in a new tab; the extracted package folder opens only if it is not already open in File Explorer. For Chromium, select the Tazino-Translator-<version> folder in Load unpacked; for Firefox, select manifest.json inside the firefox subfolder. Chromium origin permission is configured automatically; add each Firefox profile origin manually after loading.',
        setupMacLinuxHelper: 'Copy this installation’s origin and add it to OLLAMA_ORIGINS using Ollama’s official guide. Safari requires safari-web-extension://*, which allows all Safari extensions to access Ollama.',
        setupCurrentOriginLabel: 'Exact origin for this installation:',
        setupCopyOrigin: 'Copy origin',
        setupOriginCopied: 'The extension origin was copied.',
        setupOriginCopyFailed: 'Automatic copy failed. Copy the origin shown above manually.',
        setupOriginUnavailable: 'The extension origin is unavailable. Check the extension installation.',
        language: 'Page language'
      }
    }
  };

  function getCachedLang() {
    try {
      const value = localStorage.getItem(CACHE_KEY);
      return value === 'en' || value === 'fa' ? value : null;
    } catch { return null; }
  }

  function cacheLang(lang) {
    try { localStorage.setItem(CACHE_KEY, lang); } catch { /* ignore */ }
  }

  async function readLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'fa') return q;
    try {
      if (chrome?.storage?.local) {
        const d = await chrome.storage.local.get([KEY, SET_KEY]);
        if (d?.[KEY] === 'en' || d?.[KEY] === 'fa') return d[KEY];
      }
    } catch { /* ignore */ }
    return getCachedLang() || 'fa';
  }

  async function saveLang(lang) {
    cacheLang(lang);
    try {
      if (chrome?.storage?.local) await chrome.storage.local.set({ [KEY]: lang, [SET_KEY]: true });
    } catch { /* ignore */ }
  }

  function apply(lang, dict) {
    const l = lang === 'en' ? 'en' : 'fa';
    cacheLang(l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'fa' ? 'rtl' : 'ltr';
    if (dict?.[l]?.title) document.title = dict[l].title;
    for (const el of document.querySelectorAll('[data-i18n]')) {
      const k = el.dataset.i18n;
      if (dict?.[l]?.[k] != null) el.textContent = dict[l][k];
    }
    for (const el of document.querySelectorAll('[data-lang]')) {
      el.hidden = el.dataset.lang !== l;
    }
    const helperStatus = document.getElementById('setupHelperStatus');
    if (helperStatus?.dataset.messageKey) {
      helperStatus.textContent = dict?.[l]?.[helperStatus.dataset.messageKey] || '';
    }
    const toggle = document.getElementById('langToggle');
    if (toggle) toggle.value = l;
  }

  async function init(dict) {
    await global.TAZINO_MIGRATION?.migrateStorage?.();
    global.TAZINO_MIGRATION?.migrateLocalCache?.();
    const pageDict = dict || PAGE_I18N[document.body?.dataset?.page];
    if (!pageDict) return;
    const cached = getCachedLang();
    if (cached) apply(cached, pageDict);
    const lang = await readLang();
    apply(lang, pageDict);
    document.documentElement.dataset.langReady = '1';
    if (document.body?.dataset?.page === 'setup') {
      const originNode = document.getElementById('extensionOrigin');
      const copyOriginButton = document.getElementById('copyExtensionOrigin');
      const helperStatus = document.getElementById('setupHelperStatus');
      let origin = '';
      try {
        const extensionBase = global.chrome?.runtime?.getURL?.('/');
        const parsedOrigin = extensionBase ? new URL(extensionBase).origin : '';
        if (/^(?:chrome-extension|moz-extension|safari-web-extension):\/\//i.test(parsedOrigin)) origin = parsedOrigin;
      } catch { /* browser does not expose a supported extension origin */ }
      const browserName = /^moz-extension:\/\//i.test(origin) ? 'firefox'
        : /^safari-web-extension:\/\//i.test(origin) ? 'safari'
        : 'chromium';
      const originToAllow = browserName === 'safari' ? 'safari-web-extension://*' : origin;
      const platformInfo = [
        global.navigator?.userAgentData?.platform,
        global.navigator?.platform,
        global.navigator?.userAgent
      ].filter(Boolean).join(' ');
      const platform = /Windows/i.test(platformInfo) ? 'windows'
        : /Mac/i.test(platformInfo) ? 'mac'
        : /Linux|CrOS/i.test(platformInfo) ? 'linux'
        : 'other';
      for (const note of document.querySelectorAll('[data-os]')) {
        note.hidden = !note.dataset.os.split(/\s+/).includes(platform);
      }
      for (const note of document.querySelectorAll('[data-browser]')) {
        note.hidden = !note.dataset.browser.split(/\s+/).includes(browserName);
      }
      for (const card of document.querySelectorAll('.ollama-origin-instructions')) {
        card.hidden = platform === 'windows' && browserName === 'chromium';
      }
      if (originNode) originNode.textContent = originToAllow || 'Unavailable';
      if (copyOriginButton) copyOriginButton.disabled = !originToAllow;
      const setHelperStatus = key => {
        if (!helperStatus) return;
        helperStatus.dataset.messageKey = key;
        const selectedLang = document.documentElement.lang === 'en' ? 'en' : 'fa';
        helperStatus.textContent = pageDict?.[selectedLang]?.[key] || '';
      };

      copyOriginButton?.addEventListener('click', async () => {
        if (!originToAllow) {
          setHelperStatus('setupOriginUnavailable');
          return;
        }
        try {
          await global.navigator.clipboard.writeText(originToAllow);
          setHelperStatus('setupOriginCopied');
        } catch {
          setHelperStatus('setupOriginCopyFailed');
        }
      });

    }
    const toggle = document.getElementById('langToggle');
    if (toggle) {
      toggle.addEventListener('change', async () => {
        const next = toggle.value === 'en' ? 'en' : 'fa';
        await saveLang(next);
        apply(next, pageDict);
      });
    }
  }


  global.TazinoPages = { readLang, saveLang, apply, init };
  if (document.body?.dataset?.page) void init();
})(globalThis);
