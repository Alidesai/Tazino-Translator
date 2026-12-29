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
        setupConfirmTitle: 'یک نکتهٔ مهم دربارهٔ متن‌های شما',
        setupConfirmButton: 'راهنما را خواندم و ادامه می‌دهم',
        setupConfirmDone: 'تأیید شد · می‌توانید از تازینو استفاده کنید',
        setupConfirmFailed: 'ذخیرهٔ تأیید انجام نشد. دوباره تلاش کنید.',
        setupOriginKicker: 'اتصال افزونه به Ollama',
        setupOriginTitle: 'مبدأ دقیق این نصب',
        setupOriginBody: 'Ollama باید مبدأ دقیق این افزونه را در OLLAMA_ORIGINS مجاز کند. فقط همین مبدأ را اضافه کنید و از مجاز کردن همهٔ افزونه‌ها خودداری کنید.',
        setupWindowsHelper: 'در ویندوز، دکمهٔ زیر یک ابزار مخصوص همین نصب می‌سازد. آن را اجرا کنید و سپس Ollama را خودتان ببندید و دوباره باز کنید.',
        setupMacLinuxHelper: 'در macOS و Linux، مبدأ زیر را کپی کنید و طبق راهنمای رسمی Ollama به OLLAMA_ORIGINS اضافه کنید. از الگوی عمومی chrome-extension://* استفاده نکنید، مگر اینکه عمداً بخواهید همهٔ افزونه‌ها دسترسی داشته باشند.',
        setupCurrentOriginLabel: 'مبدأ دقیق این نصب:',
        setupCopyOrigin: 'کپی مبدأ',
        setupDownloadHelper: 'دانلود ابزار راه‌اندازی ویندوز',
        setupOriginCopied: 'مبدأ افزونه کپی شد.',
        setupOriginCopyFailed: 'کپی خودکار انجام نشد؛ مبدأ را از کادر بالا دستی کپی کنید.',
        setupHelperDownloaded: 'ابزار مخصوص همین نصب دانلود شد. پس از اجرای آن، Ollama را خودتان ببندید و دوباره باز کنید.',
        setupHelperUnavailable: 'شناسهٔ افزونه در دسترس نیست؛ صفحهٔ راه‌اندازی را از داخل خود افزونه باز کنید.',
        language: 'زبان صفحه'
      },
      en: {
        title: 'Setup — Tazino',
        setupTitle: 'Setup',
        setupLead: 'Set up Tazino step by step.',
        setupConfirmTitle: 'One important note about your text',
        setupConfirmButton: 'I’ve read the guide — continue',
        setupConfirmDone: 'Confirmed · You can now use Tazino',
        setupConfirmFailed: 'Your confirmation could not be saved. Please try again.',
        setupOriginKicker: 'Connect Tazino to Ollama',
        setupOriginTitle: 'Exact origin for this installation',
        setupOriginBody: 'Ollama must allow this extension’s exact origin in OLLAMA_ORIGINS. Add only this origin; avoid allowing every browser extension.',
        setupWindowsHelper: 'On Windows, the button below creates a helper for this exact installation. Run it, then manually quit and reopen Ollama.',
        setupMacLinuxHelper: 'On macOS and Linux, copy the origin below and add it to OLLAMA_ORIGINS using Ollama’s official guide. Avoid the broad chrome-extension://* pattern unless you intentionally want every Chrome extension to access Ollama.',
        setupCurrentOriginLabel: 'Exact origin for this installation:',
        setupCopyOrigin: 'Copy origin',
        setupDownloadHelper: 'Download Windows setup helper',
        setupOriginCopied: 'The extension origin was copied.',
        setupOriginCopyFailed: 'Automatic copy failed. Copy the origin shown above manually.',
        setupHelperDownloaded: 'The helper for this installation was downloaded. After running it, manually quit and reopen Ollama.',
        setupHelperUnavailable: 'The extension ID is unavailable. Open this Setup page from inside the installed extension.',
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
    const confirmButton = document.getElementById('setupConfirm');
    if (confirmButton?.dataset.accepted === 'true') {
      const confirmedText = dict?.[l]?.setupConfirmDone || confirmButton.textContent;
      confirmButton.textContent = confirmedText;
      const confirmStatus = document.getElementById('setupConfirmStatus');
      if (confirmStatus) confirmStatus.textContent = confirmedText;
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
      const confirmButton = document.getElementById('setupConfirm');
      const confirmStatus = document.getElementById('setupConfirmStatus');
      try {
        const saved = await chrome.storage.local.get('tazinoSetupAccepted');
        if (saved?.tazinoSetupAccepted === true && confirmButton) {
          confirmButton.dataset.accepted = 'true';
          confirmButton.disabled = true;
          confirmButton.textContent = pageDict?.[lang]?.setupConfirmDone || confirmButton.textContent;
          if (confirmStatus) confirmStatus.textContent = pageDict?.[lang]?.setupConfirmDone || '';
        }
      } catch { /* leave confirmation available */ }

      confirmButton?.addEventListener('click', async () => {
        if (confirmButton.disabled) return;
        confirmButton.disabled = true;
        try {
          await chrome.storage.local.set({ tazinoSetupAccepted: true });
          confirmButton.dataset.accepted = 'true';
          const selectedLang = document.documentElement.lang === 'en' ? 'en' : 'fa';
          confirmButton.textContent = pageDict?.[selectedLang]?.setupConfirmDone || confirmButton.textContent;
          if (confirmStatus) confirmStatus.textContent = pageDict?.[selectedLang]?.setupConfirmDone || '';
        } catch {
          confirmButton.disabled = false;
          const selectedLang = document.documentElement.lang === 'en' ? 'en' : 'fa';
          if (confirmStatus) confirmStatus.textContent = pageDict?.[selectedLang]?.setupConfirmFailed || '';
        }
      });

      const originNode = document.getElementById('extensionOrigin');
      const copyOriginButton = document.getElementById('copyExtensionOrigin');
      const downloadHelperButton = document.getElementById('downloadOllamaHelper');
      const helperStatus = document.getElementById('setupHelperStatus');
      const extensionId = global.chrome?.runtime?.id || '';
      const origin = /^[a-p]{32}$/.test(extensionId) ? 'chrome-extension://' + extensionId : '';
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
      for (const card of document.querySelectorAll('.ollama-origin-instructions')) {
        card.hidden = platform === 'windows' || platform === 'other';
      }
      if (originNode) originNode.textContent = origin || 'Unavailable';
      if (copyOriginButton) copyOriginButton.disabled = !origin;
      if (downloadHelperButton) {
        downloadHelperButton.hidden = platform !== 'windows';
        downloadHelperButton.disabled = !origin || platform !== 'windows';
      }

      const setHelperStatus = key => {
        if (!helperStatus) return;
        helperStatus.dataset.messageKey = key;
        const selectedLang = document.documentElement.lang === 'en' ? 'en' : 'fa';
        helperStatus.textContent = pageDict?.[selectedLang]?.[key] || '';
      };

      copyOriginButton?.addEventListener('click', async () => {
        if (!origin) {
          setHelperStatus('setupHelperUnavailable');
          return;
        }
        try {
          await global.navigator.clipboard.writeText(origin);
          setHelperStatus('setupOriginCopied');
        } catch {
          setHelperStatus('setupOriginCopyFailed');
        }
      });

      downloadHelperButton?.addEventListener('click', () => {
        if (!origin || !/^[a-p]{32}$/.test(extensionId)) {
          setHelperStatus('setupHelperUnavailable');
          return;
        }
        try {
          const helper = buildWindowsOllamaHelper(extensionId);
          const blob = new global.Blob([helper], { type: 'text/plain;charset=utf-8' });
          const objectUrl = global.URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = objectUrl;
          anchor.download = 'Tazino_Ollama_Access.bat';
          anchor.hidden = true;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          global.setTimeout(() => global.URL.revokeObjectURL(objectUrl), 1500);
          setHelperStatus('setupHelperDownloaded');
        } catch {
          setHelperStatus('setupHelperUnavailable');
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

  function buildWindowsOllamaHelper(extensionId) {
    const origin = 'chrome-extension://' + extensionId;
    const command = [
      "$ErrorActionPreference='Stop'",
      "$name='OLLAMA_ORIGINS'",
      "$origin='" + origin + "'",
      "$userCurrent=[Environment]::GetEnvironmentVariable($name,'User')",
      "$machineCurrent=[Environment]::GetEnvironmentVariable($name,'Machine')",
      "$effectiveCurrent=if($null -ne $userCurrent){$userCurrent}else{$machineCurrent}",
      "$items=@()",
      "if($effectiveCurrent){$items=@($effectiveCurrent -split ',' | ForEach-Object {$_.Trim()} | Where-Object {$_})}",
      "if($items -contains 'chrome-extension://*'){Write-Host 'A wildcard origin already allows every extension; no setting was changed.' -ForegroundColor Yellow}else{if($items -contains $origin){Write-Host 'This extension origin is already allowed; no setting was changed.' -ForegroundColor Green}else{$items += $origin; $items=@($items | Select-Object -Unique); [Environment]::SetEnvironmentVariable($name,($items -join ','),'User'); Write-Host 'Added the exact extension origin to the user environment.' -ForegroundColor Green}}",
      "Write-Host ('Effective OLLAMA_ORIGINS=' + ($items -join ','))"
    ].join('; ');
    return [
      '@echo off',
      'chcp 65001 >nul',
      'setlocal',
      'echo.',
      'echo Tazino Translator - Ollama connection setup',
      'echo This adds only this installation and preserves existing Ollama origins.',
      'echo It does NOT start, stop, or install Ollama.',
      'echo.',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "' + command + '"',
      'if errorlevel 1 (',
      '  echo.',
      '  echo Could not save the setting. Check the extension origin and try again.',
      '  pause',
      '  exit /b 1',
      ')',
      'echo.',
      'echo Setup saved. Now do this manually:',
      'echo  1. Quit Ollama completely from its tray icon near the Windows clock.',
      'echo  2. Open Ollama again from the Windows Start menu.',
      'echo  3. Return to Chrome and refresh Tazino.',
      'echo.',
      'echo Ollama was NOT opened or restarted by this script.',
      'echo.',
      'pause',
      'endlocal',
      ''
    ].join('\r\n');
  }

  global.TazinoPages = { readLang, saveLang, apply, init };
  if (document.body?.dataset?.page) void init();
})(globalThis);
