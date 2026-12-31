'use strict';

const $ = id => document.getElementById(id);
const DEFAULT_ENDPOINT = 'http://127.0.0.1:11434';
const UI_LANGUAGE_KEY = 'uiLanguage';
const UI_LANGUAGE_SET_KEY = 'uiLanguageSet';
const UI_LANGUAGE_CACHE_KEY = 'tazinoUiLang';

let uiLanguage = 'fa';
let thinkSupported = false;
let thinkPreference = false;
let savedEndpoint = DEFAULT_ENDPOINT;
let savedModel = '';
let lastHealth = null;
let healthRequestId = 0;
let savedCapacity = {
  inputLimitMode: 'recommended',
  maxInputChars: 60000,
  maxChunkChars: 10000,
  customNumCtx: 8192,
  customMaxTokens: 4096
};
let capacitySaveQueue = Promise.resolve();
let capacityRevision = 0;

function sendMessage(message) {
  return new Promise(resolve => {
    try {
      chrome.runtime.sendMessage(message, response => {
        let error = null;
        try { error = chrome.runtime.lastError; } catch { error = null; }
        if (error) resolve({ ok: false, error: error.message });
        else resolve(response || { ok: false });
      });
    } catch (error) {
      resolve({ ok: false, error: error?.message || 'Unknown error' });
    }
  });
}

function t(key, fallback) {
  return TAZINO_I18N.t(uiLanguage, key, fallback);
}

function tf(key, ...args) {
  return TAZINO_I18N.fmt(uiLanguage, key, ...args);
}

function normalizeModelName(name) {
  return String(name || '').trim().replace(/:latest$/i, '').toLowerCase();
}

function displayModelName(name) {
  return String(name || '').replace(/:latest$/i, '');
}

function applyLang(lang) {
  uiLanguage = TAZINO_I18N.isLang(lang) ? lang : 'fa';
  document.documentElement.lang = uiLanguage;
  document.documentElement.dir = uiLanguage === 'fa' ? 'rtl' : 'ltr';
  document.title = t('optionsTitle');
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.dataset.i18n;
    if (key in TAZINO_I18N.strings(uiLanguage)) el.textContent = TAZINO_I18N.t(uiLanguage, key);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  // language select labels
  const langSelect = $('uiLanguage');
  if (langSelect) {
    const fa = langSelect.querySelector('option[value="fa"]');
    const en = langSelect.querySelector('option[value="en"]');
    if (fa) fa.textContent = t('targetLangFa', 'فارسی');
    if (en) en.textContent = t('targetLangEn', 'English');
    langSelect.value = uiLanguage;
  }
  // dynamic strings that depend on current state
  if (lastHealth) applyHealth(lastHealth, false);
}

async function loadUiLanguage() {
  try {
    const data = await chrome.storage.local.get([UI_LANGUAGE_KEY, UI_LANGUAGE_SET_KEY]);
    uiLanguage = TAZINO_I18N.isLang(data?.[UI_LANGUAGE_KEY]) ? data[UI_LANGUAGE_KEY] : 'fa';
    try { localStorage.setItem(UI_LANGUAGE_CACHE_KEY, uiLanguage); } catch { /* ignore */ }
  } catch {
    const cached = localStorage.getItem(UI_LANGUAGE_CACHE_KEY);
    uiLanguage = TAZINO_I18N.isLang(cached) ? cached : 'fa';
  }
}

async function saveUiLanguage(lang) {
  const next = TAZINO_I18N.isLang(lang) ? lang : 'fa';
  try { localStorage.setItem(UI_LANGUAGE_CACHE_KEY, next); } catch { /* ignore */ }
  try { await chrome.storage.local.set({ [UI_LANGUAGE_KEY]: next, [UI_LANGUAGE_SET_KEY]: true }); } catch { /* ignore */ }
}

function resolveThinkSupport(health, selectedModel) {
  if (!health?.ok) return { supported: false, help: t('thinkOffline') };
  if (health.state !== 'ready') return { supported: false, help: t('thinkUnavailable') };
  if (normalizeModelName(health.selectedModel) !== normalizeModelName(selectedModel)) {
    return { supported: false, help: t('thinkChecking') };
  }
  if (!Array.isArray(health.capabilities)) return { supported: true, help: t('thinkHelpNormal') };
  const supported = health.capabilities.includes('thinking');
  return { supported, help: supported ? t('thinkHelpNormal') : t('thinkUnavailable') };
}

function updateThinkUi() {
  const input = $('think');
  if (!input) return;
  input.disabled = !thinkSupported;
  input.checked = thinkSupported && thinkPreference;
  $('thinkRow').classList.toggle('disabled', !thinkSupported);
  $('thinkHelp').textContent = thinkSupported ? t('thinkHelpNormal') : t('thinkUnavailable');
}

function applyHealth(health, rebuildModelList = true) {
  lastHealth = health;
  if (!health?.ok) {
    $('preloadModel').disabled = true;
    thinkSupported = false;
    updateThinkUi();
    setConnection('bad', t('connectionBad'), health?.message || t('keepOllamaRunning'));
    return;
  }
  if (health.state === 'tags-error') {
    $('preloadModel').disabled = true;
    thinkSupported = false;
    updateThinkUi();
    setConnection('warn', t('connectionWarn'), health.message);
    return;
  }
  const models = Array.isArray(health.models) ? health.models : [];
  const currentModel = $('model').value.trim() || savedModel;
  if (rebuildModelList) {
    const options = models.map(name => new Option(displayModelName(name), name));
    const matched = models.find(name => normalizeModelName(name) === normalizeModelName(currentModel));
    if (currentModel && !matched) options.unshift(new Option(`${displayModelName(currentModel)} ${t('notInstalledSuffix')}`, currentModel));
    else if (!options.length) options.push(new Option(t('noModelsInstalled'), ''));
    $('model').replaceChildren(...options);
    if (currentModel) $('model').value = matched || currentModel;
  }
  const selectedModel = $('model').value.trim();
  const modelFound = Boolean(selectedModel) && models.some(name => normalizeModelName(name) === normalizeModelName(selectedModel));
  $('preloadModel').disabled = !modelFound;
  const thinkState = resolveThinkSupport(health, selectedModel);
  thinkSupported = thinkState.supported;
  updateThinkUi();
  const versionText = health.version ? `${t('connectionGood')} · v${health.version}` : t('connectionGood');
  if (modelFound) {
    setConnection('good', versionText, tf('modelsFound', models.length));
  } else {
    setConnection('warn', t('connectionModelMissing'), tf('selectedModelMissing', displayModelName(selectedModel) || '—'));
  }
}

function readCapacityControls() {
  return {
    inputLimitMode: $('inputLimitMode').value === 'custom' ? 'custom' : 'recommended',
    maxInputChars: Number($('maxInputChars').value),
    maxChunkChars: Number($('maxChunkChars').value),
    customNumCtx: Number($('customNumCtx').value),
    customMaxTokens: Number($('customMaxTokens').value)
  };
}

function applyCapacityControls(settings = savedCapacity) {
  $('inputLimitMode').value = settings.inputLimitMode === 'custom' ? 'custom' : 'recommended';
  $('maxInputChars').value = String(settings.maxInputChars);
  $('maxChunkChars').value = String(settings.maxChunkChars);
  $('customNumCtx').value = String(settings.customNumCtx);
  $('customMaxTokens').value = String(settings.customMaxTokens);
  updateCapacityVisibility();
}

function updateCapacityVisibility() {
  const custom = $('inputLimitMode').value === 'custom';
  $('customCapacityFields').hidden = !custom;
  $('customCapacityFields').setAttribute('aria-hidden', String(!custom));
}

function setCapacityStatus(message, failed = false) {
  const status = $('capacityStatus');
  status.hidden = !message;
  status.textContent = message || '';
  status.classList.toggle('error', failed);
}

function setCapacityControlsDisabled(disabled) {
  for (const id of ['inputLimitMode', 'maxInputChars', 'maxChunkChars', 'customNumCtx', 'customMaxTokens']) {
    $(id).disabled = disabled;
  }
}

function onCapacityChange() {
  updateCapacityVisibility();
  const revision = ++capacityRevision;
  const snapshot = readCapacityControls();
  capacitySaveQueue = capacitySaveQueue.catch(() => {}).then(async () => {
    if (revision !== capacityRevision) return;
    setCapacityControlsDisabled(true);
    setCapacityStatus('');
    try {
      const result = await saveSettingsPatch(snapshot);
      if (revision !== capacityRevision) return;
      if (!result?.ok) throw new Error(result?.error || 'Settings could not be saved.');
      savedCapacity = { ...snapshot };
      setCapacityStatus(t('capacitySaved'));
    } catch (error) {
      if (revision !== capacityRevision) return;
      applyCapacityControls(savedCapacity);
      setCapacityStatus(t('capacitySaveFailed') + (error?.message ? ' ' + error.message : ''), true);
    } finally {
      if (revision === capacityRevision) setCapacityControlsDisabled(false);
    }
  });
  return capacitySaveQueue;
}

function setConnection(state, title, detail) {
  $('connectionDot').className = `connection-dot ${state}`.trim();
  $('connectionTitle').textContent = title;
  $('connectionDetail').textContent = detail;
}

async function checkConnection() {
  const reqId = ++healthRequestId;
  $('refreshConnection').disabled = true;
  setConnection('', t('connectionChecking'), t('connectionIdle'));
  try {
    const health = await sendMessage({ type: 'TAZINO_GET_HEALTH' });
    if (reqId !== healthRequestId) return;
    applyHealth(health);
  } catch (error) {
    if (reqId !== healthRequestId) return;
    lastHealth = null;
    $('preloadModel').disabled = true;
    thinkSupported = false;
    updateThinkUi();
    setConnection('bad', t('connectionBad'), error?.message || 'Unknown error');
  } finally {
    if (reqId === healthRequestId) $('refreshConnection').disabled = false;
  }
}

async function loadSettings() {
  try {
    const settings = await sendMessage({ type: 'TAZINO_GET_SETTINGS' });
    if (settings?.error) throw new Error(settings.error);
    savedEndpoint = settings.endpoint;
    savedModel = settings.model;
    thinkPreference = settings.think === true;
    savedCapacity = {
      inputLimitMode: settings.inputLimitMode === 'custom' ? 'custom' : 'recommended',
      maxInputChars: Number.isInteger(Number(settings.maxInputChars)) ? Number(settings.maxInputChars) : 60000,
      maxChunkChars: Number.isInteger(Number(settings.maxChunkChars)) ? Number(settings.maxChunkChars) : 10000,
      customNumCtx: Number.isInteger(Number(settings.customNumCtx)) ? Number(settings.customNumCtx) : 8192,
      customMaxTokens: Number.isInteger(Number(settings.customMaxTokens)) ? Number(settings.customMaxTokens) : 4096
    };
    applyCapacityControls(savedCapacity);
    setCapacityStatus('');
    $('endpoint').value = savedEndpoint;
    await checkConnection();
  } catch (error) {
    setConnection('bad', t('connectionBad'), error?.message || 'Unknown error');
  }
}

async function onEndpointChange() {
  const value = $('endpoint').value.trim();
  if (value === savedEndpoint && lastHealth?.ok) return;
  const previous = savedEndpoint;
  const result = await saveSettingsPatch({ endpoint: value });
  if (!result.ok) {
    $('endpoint').value = previous;
    setConnection('bad', t('saveFailedUrl'), result.error);
    return;
  }
  savedEndpoint = result.settings?.endpoint || value;
  $('endpoint').value = savedEndpoint;
  await checkConnection();
}

async function onModelChange() {
  const chosen = $('model').value.trim();
  if (!chosen || chosen === savedModel) return;
  const previous = savedModel;
  $('model').disabled = true;
  thinkSupported = false;
  updateThinkUi();
  const result = await saveSettingsPatch({ model: chosen });
  $('model').disabled = false;
  if (!result.ok) {
    $('model').value = previous;
    if (lastHealth) applyHealth(lastHealth, false);
    setConnection('bad', t('saveFailedModel'), result.error);
    return;
  }
  savedModel = result.settings?.model || chosen;
  await checkConnection();
}

async function onThinkChange() {
  if (!thinkSupported) return;
  const next = $('think').checked;
  const previous = thinkPreference;
  thinkPreference = next;
  const result = await saveSettingsPatch({ think: next });
  if (!result.ok) {
    thinkPreference = previous;
    $('think').checked = previous;
    setConnection('bad', t('saveFailedThink'), result.error);
  }
}

async function saveSettingsPatch(patch) {
  const result = await sendMessage({ type: 'TAZINO_SAVE_SETTINGS', settings: patch });
  return result;
}

async function preloadModel() {
  $('preloadModel').disabled = true;
  $('preloadModel').textContent = t('loadingModel');
  setConnection('', t('connectionLoading'), t('connectionKeepOllama'));
  try {
    const result = await sendMessage({ type: 'TAZINO_PRELOAD_MODEL' });
    if (!result?.ok) throw new Error(result?.error || t('connectionLoadFail'));
    setConnection('good', t('connectionReady'), tf('modelReadyDetail', displayModelName(result.model)));
  } catch (error) {
    setConnection('bad', t('connectionLoadFail'), error?.message || t('connectionLoadFail'));
  } finally {
    $('preloadModel').disabled = false;
    $('preloadModel').textContent = t('loadModel');
    await checkConnection();
  }
}

$('endpoint').addEventListener('change', onEndpointChange);
$('model').addEventListener('change', onModelChange);
$('think').addEventListener('change', onThinkChange);
for (const id of ['inputLimitMode', 'maxInputChars', 'maxChunkChars', 'customNumCtx', 'customMaxTokens']) {
  $(id).addEventListener('change', onCapacityChange);
}
$('refreshConnection').addEventListener('click', checkConnection);
$('preloadModel').addEventListener('click', preloadModel);
$('uiLanguage').addEventListener('change', async event => {
  await saveUiLanguage(event.target.value);
  applyLang(event.target.value);
});
const openPage = name => { chrome.tabs.create({ url: chrome.runtime.getURL(name) }).catch(() => {}); };
$('openSetup').addEventListener('click', () => openPage('setup.html'));
$('openGuide').addEventListener('click', () => openPage('guide.html'));
$('openAbout').addEventListener('click', () => openPage('about.html'));

(function bootstrap() {
  try {
    const cached = localStorage.getItem(UI_LANGUAGE_CACHE_KEY);
    if (TAZINO_I18N.isLang(cached)) uiLanguage = cached;
  } catch { /* ignore */ }
  applyLang(uiLanguage);
})();
(async () => {
  await TAZINO_MIGRATION.migrateStorage();
  await loadUiLanguage();
  applyLang(uiLanguage);
  await loadSettings();
})();