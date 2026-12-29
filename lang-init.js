'use strict';

try {
  globalThis.TAZINO_MIGRATION?.migrateLocalCache?.();
  void globalThis.TAZINO_MIGRATION?.migrateStorage?.();
  const lang = localStorage.getItem('tazinoUiLang');
  if (lang === 'en' || lang === 'fa') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }
} catch { /* ignore storage restrictions */ }
