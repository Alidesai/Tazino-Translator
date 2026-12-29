'use strict';

const $ = id => document.getElementById(id);

const MAX_INPUT_CHARS = 60000;
const UPDATE_METADATA_URL = 'https://raw.githubusercontent.com/lm9198810-design/Tazino-Translator/main/update.json';
const UPDATE_CHECK_KEY = 'tazinoUpdateLastCheck';
const UPDATE_DISMISSED_KEY = 'tazinoDismissedUpdate';
const UPDATE_CHECK_INTERVAL = 7 * 24 * 60 * 60 * 1000;
let availableUpdateUrl = '';
let availableUpdateVersion = '';

function compareVersions(left, right) {
  const a = String(left).split('.').map(Number);
  const b = String(right).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0) ? 1 : -1;
  }
  return 0;
}

async function checkForUpdate() {
  const now = Date.now();
  try {
    const stored = await chrome.storage.local.get([UPDATE_CHECK_KEY, UPDATE_DISMISSED_KEY]);
    if (now - Number(stored[UPDATE_CHECK_KEY] || 0) < UPDATE_CHECK_INTERVAL) return;
    await chrome.storage.local.set({ [UPDATE_CHECK_KEY]: now });
    const response = await fetch(UPDATE_METADATA_URL + '?check=' + now, { cache: 'no-store' });
    if (!response.ok) return;
    const metadata = await response.json();
    const version = String(metadata?.version || '');
    const current = chrome.runtime.getManifest().version;
    if (!/^[0-9]+[.][0-9]+[.][0-9]+$/.test(version) || compareVersions(version, current) <= 0) return;
    const url = new URL(String(metadata?.download_url || ''));
    const expectedPath = '/lm9198810-design/Tazino-Translator/releases/download/v' + version + '/Tazino-Translator-' + version + '.zip';
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.pathname !== expectedPath || url.search || url.hash) return;
    if (!/^[a-f0-9]{64}$/i.test(String(metadata?.sha256 || '')) || stored[UPDATE_DISMISSED_KEY] === version) return;
    availableUpdateVersion = version;
    availableUpdateUrl = url.href;
    $('updateDetail').textContent = tf('updateAvailableBody', version);
    $('updateNotice').hidden = false;
  } catch {
    // Update checks are optional. Network failures never affect translation.
  }
}

async function dismissUpdateNotice() {
  if (!availableUpdateVersion) return;
  await chrome.storage.local.set({ [UPDATE_DISMISSED_KEY]: availableUpdateVersion });
  $('updateNotice').hidden = true;
  availableUpdateUrl = '';
  availableUpdateVersion = '';
}

const READING_SCALE_KEY = 'tazinoReadingScale';
const DRAFT_KEY = 'tazinoDraft';
const HISTORY_KEY = 'tazinoHistory';
const UI_LANG_KEY = 'uiLanguage';
const UI_LANG_SET_KEY = 'uiLanguageSet';
const SETUP_ACCEPTED_KEY = 'tazinoSetupAccepted';

let uiLang = 'fa';
let targetLanguage = 'fa';
let actualTarget = 'fa';
let activePort = null;
let latestRequestNumber = null;
let fullResult = '';
let isTranslating = false;
let lastHealth = null;
let setupAccepted = false;
let resultFrame = 0;
let readingScale = 1;
let savedModel = '';
let healthRequestId = 0;
let sourceTouched = false;
let draftTimer = 0;
let copyResetTimer = 0;

function t(key, fallback) {
  return TAZINO_I18N.t(uiLang, key, fallback);
}

function tf(key, ...args) {
  return TAZINO_I18N.fmt(uiLang, key, ...args);
}

function normalizeTarget(value) {
  return value === 'en' ? 'en' : 'fa';
}

function normalizeModelName(name) {
  return String(name || '').trim().replace(/:latest$/i, '').toLowerCase();
}

function displayModelName(name) {
  return String(name || '').replace(/:latest$/i, '');
}

function modelMatches(models, model) {
  const wanted = normalizeModelName(model);
  if (!wanted) return false;
  return (models || []).some(item => normalizeModelName(item) === wanted);
}

function detectSourceLanguage(text) {
  const value = String(text || '');
  const persian = (value.match(/[\u0600-\u06FF]/g) || []).length;
  const latin = (value.match(/[A-Za-z]/g) || []).length;
  if (persian === 0 && latin === 0) return null;
  if (persian >= 2 && latin === 0) return 'fa';
  if (latin >= 2 && persian === 0) return 'en';
  if (persian >= latin * 1.5 && persian >= 3) return 'fa';
  if (latin >= persian * 1.5 && latin >= 3) return 'en';
  return null;
}

function languageName(code) {
  return code === 'en' ? t('targetLangEn') : t('targetLangFa');
}

function mismatchForDirection(text, target) {
  const detected = detectSourceLanguage(text);
  return detected && detected === target ? detected : null;
}

function sendRuntimeMessage(message) {
  return new Promise((resolve, reject) => {
    try {
      if (!chrome.runtime?.id) {
        reject(new Error('Extension context unavailable'));
        return;
      }
      chrome.runtime.sendMessage(message, response => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });
}

function applyI18n() {
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === 'fa' ? 'rtl' : 'ltr';
  document.title = t('appTitle');

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    const value = t(el.dataset.i18nTitle);
    el.title = value;
    if (!el.hasAttribute('data-i18n-aria')) el.setAttribute('aria-label', value);
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  }

  $('copyLabel').textContent = t('copy');
  $('thinkingSummary').textContent = t('thinkingBox');
  $('historyLabel').textContent = t('history');
  $('retry').textContent = t('retry');

  $('source').dir = 'auto';

  applyDirection(false);
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  renderCurrentStatus();
  if (!$('historyPanel').hidden) void refreshHistory();
}

function setConnection(state, title, detail) {
  const dot = $('connectionDot');
  const titleNode = $('connectionTitle');
  const detailNode = $('connectionDetail');
  dot.className = `status-dot ${state || ''}`.trim();
  titleNode.textContent = title;
  detailNode.textContent = detail || '';
  detailNode.hidden = !detail;
}

function renderCurrentStatus() {
  if (isTranslating) return;
  if (!lastHealth) {
    setConnection('', t('connectionChecking'), t('connectionIdle'));
    return;
  }
  applyHealth(lastHealth);
}

async function initSetupIntro() {
  try {
    const data = await chrome.storage.local.get(SETUP_ACCEPTED_KEY);
    setupAccepted = data?.[SETUP_ACCEPTED_KEY] === true;
    $('setupIntro').hidden = setupAccepted;
  } catch {
    setupAccepted = false;
    $('setupIntro').hidden = false;
  }
}

function renderSetupHelp(health) {
  const card = $('setupHelp');
  if (!health) {
    card.hidden = true;
    $('setupIntro').hidden = setupAccepted;
    return;
  }
  $('setupIntro').hidden = true;

  let state = '';
  let title = '';
  let body = '';
  let steps = [];
  let showModelCode = false;

  if (health.state === 'checking') {
    state = 'checking';
    title = t('setupHelpCheckingTitle');
    body = t('setupHelpCheckingBody');
  } else if (health.state === 'model-missing') {
    state = 'model-missing';
    title = t('setupHelpModelTitle');
    body = t('setupHelpModelBody');
    steps = ['setupHelpModelStep1', 'setupHelpModelStep2', 'setupHelpModelStep3'];
    showModelCode = true;
  } else if (health.state === 'tags-error') {
    state = 'permission';
    title = t('setupHelpPermissionTitle');
    body = t('setupHelpPermissionBody');
    steps = ['setupHelpPermissionStep1', 'setupHelpPermissionStep2', 'setupHelpPermissionStep3'];
  } else if (!health.ok || health.state === 'server-error') {
    state = 'offline';
    title = t('setupHelpOfflineTitle');
    body = t('setupHelpOfflineBody');
    steps = ['setupHelpOfflineStep1', 'setupHelpOfflineStep2', 'setupHelpOfflineStep3'];
  } else {
    card.hidden = true;
    return;
  }

  card.dataset.state = state;
  $('setupHelpTitle').textContent = title;
  $('setupHelpBody').textContent = body;
  const list = $('setupHelpSteps');
  list.replaceChildren();
  for (const key of steps) {
    const item = document.createElement('li');
    item.textContent = t(key);
    list.appendChild(item);
  }
  $('setupHelpCodeWrap').hidden = !showModelCode;
  card.hidden = false;
}

function setResultStatus(value, tone) {
  const node = $('resultStatus');
  node.textContent = value;
  node.className = `result-status ${tone || ''}`.trim();
}

async function readDraft() {
  try {
    const data = await chrome.storage.session.get(DRAFT_KEY);
    return data?.[DRAFT_KEY] || null;
  } catch {
    return null;
  }
}

async function writeDraft() {
  clearTimeout(draftTimer);
  draftTimer = 0;
  try {
    await chrome.storage.session.set({
      [DRAFT_KEY]: {
        text: $('source').value,
        translation: fullResult,
        resultTarget: actualTarget,
        targetLanguage
      }
    });
  } catch { /* ignore */ }
}

async function clearDraft() {
  clearTimeout(draftTimer);
  draftTimer = 0;
  try { await chrome.storage.session.remove(DRAFT_KEY); } catch { /* ignore */ }
}

function scheduleDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(writeDraft, 180);
}

async function fetchHistory() {
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_GET_HISTORY' });
    return res?.ok && Array.isArray(res.history) ? res.history : [];
  } catch {
    return [];
  }
}

function renderHistory(history) {
  const list = $('historyList');
  const count = $('historyCount');
  const clearBtn = $('clearHistory');
  list.replaceChildren();
  count.textContent = String(history.length);
  clearBtn.disabled = history.length === 0;
  if (!history.length) {
    const li = document.createElement('li');
    li.className = 'history-empty';
    li.textContent = t('historyEmpty');
    list.appendChild(li);
    return;
  }
  for (const entry of history) {
    const li = document.createElement('li');
    li.className = 'history-row';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';
    btn.title = t('historyRestore');

    const src = document.createElement('span');
    src.className = 'history-src';
    const text = String(entry.text || '').trim();
    src.textContent = text.length > 92 ? `${text.slice(0, 92).trimEnd()}…` : text;

    const meta = document.createElement('span');
    meta.className = 'history-meta';
    const when = entry.ts ? new Date(entry.ts).toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : '';
    meta.textContent = `${languageName(normalizeTarget(entry.target))}${when ? ` · ${when}` : ''}`;
    btn.append(src, meta);
    btn.addEventListener('click', () => restoreHistoryEntry(entry));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'history-delete';
    del.dataset.historyId = String(entry.id || '');
    del.title = t('deleteItem');
    del.setAttribute('aria-label', t('deleteItem'));
    del.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>';
    del.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      void deleteHistoryItem(entry.id, del);
    });

    li.append(btn, del);
    list.appendChild(li);
  }
}

async function refreshHistory() {
  renderHistory(await fetchHistory());
}

function restoreHistoryEntry(entry) {
  if (!entry) return;
  if (isTranslating) cancelTranslation();
  targetLanguage = normalizeTarget(entry.target);
  actualTarget = targetLanguage;
  fullResult = typeof entry.translation === 'string' ? entry.translation : '';
  $('source').value = typeof entry.text === 'string' ? entry.text : '';
  sourceTouched = true;
  applyDirection(false);
  setResultLanguage(targetLanguage);
  const box = $('result');
  box.textContent = fullResult;
  box.className = 'result-content';
  $('copy').disabled = !fullResult;
  setResultStatus(t('restored'), 'ok');
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  writeDraft();
  closeHistoryPanel();
}

function openHistoryPanel() {
  $('historyPanel').hidden = false;
  $('historyToggle').setAttribute('aria-expanded', 'true');
  void refreshHistory();
}

function closeHistoryPanel() {
  $('historyPanel').hidden = true;
  $('historyToggle').setAttribute('aria-expanded', 'false');
}

function toggleHistoryPanel() {
  if ($('historyPanel').hidden) openHistoryPanel();
  else closeHistoryPanel();
}

async function clearHistory() {
  try {
    const result = await sendRuntimeMessage({ type: 'TAZINO_CLEAR_HISTORY' });
    if (result?.ok) {
      renderHistory([]);
      return;
    }
  } catch { /* restore the visible list below */ }
  renderHistory(await fetchHistory());
}

async function deleteHistoryItem(id, buttonEl) {
  if (!id) return;
  if (buttonEl) buttonEl.disabled = true;
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_DELETE_HISTORY_ITEM', id });
    if (res?.ok && Array.isArray(res.history)) {
      renderHistory(res.history);
      return;
    }
  } catch { /* ignore */ }
  renderHistory(await fetchHistory());
}

function resetThinkingView() {
  $('thinking').textContent = '';
  $('thinkingBox').open = false;
  $('thinkingBox').hidden = true;
}

function appendThinking(chunk) {
  const box = $('thinkingBox');
  const node = $('thinking');
  if (box.hidden) {
    box.hidden = false;
    box.open = true;
  }
  node.textContent += chunk;
  if (node.scrollHeight - node.scrollTop - node.clientHeight < 40) node.scrollTop = node.scrollHeight;
}

function collapseThinking() {
  const box = $('thinkingBox');
  if (!box.hidden) box.open = false;
}

function setProgress(visible, ratio = 0) {
  const wrap = $('resultProgress');
  wrap.hidden = !visible;
  wrap.firstElementChild.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
}

function updateCharCount() {
  const count = $('source').value.length;
  $('charCount').textContent = `${count.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US')} / ${MAX_INPUT_CHARS.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US')}`;
  $('charCount').classList.toggle('over-limit', count > MAX_INPUT_CHARS);
}

function updateDirectionHint() {
  const hint = $('directionHint');
  const text = $('directionHintText');
  const detected = mismatchForDirection($('source').value, targetLanguage);
  if (!detected) {
    hint.hidden = true;
    text.textContent = '';
    return;
  }
  text.textContent = detected === 'fa' ? t('directionHintFa') : t('directionHintEn');
  hint.hidden = false;
}

function clearPendingRender() {
  if (resultFrame) {
    cancelAnimationFrame(resultFrame);
    resultFrame = 0;
  }
}

function setResultLanguage(language) {
  const target = normalizeTarget(language);
  const box = $('result');
  box.setAttribute('dir', target === 'fa' ? 'rtl' : 'ltr');
  box.setAttribute('lang', target === 'fa' ? 'fa' : 'en');
  $('resultLabel').textContent = target === 'fa'
    ? (uiLang === 'fa' ? 'ترجمهٔ فارسی' : 'Persian translation')
    : (uiLang === 'fa' ? 'ترجمهٔ انگلیسی' : 'English translation');
}

function updateClearButton() {
  const hasSource = Boolean($('source').value);
  const hasResult = Boolean(fullResult) || $('result').classList.contains('error');
  $('clear').disabled = !hasSource && !hasResult && !isTranslating;
}

function resetResultView() {
  fullResult = '';
  clearPendingRender();
  resetThinkingView();
  setProgress(false, 0);
  const box = $('result');
  box.textContent = t('resultPlaceholder');
  box.className = 'result-content muted';
  setResultLanguage(targetLanguage);
  actualTarget = targetLanguage;
  $('copy').disabled = true;
  $('copy').classList.remove('copied');
  $('copyLabel').textContent = t('copy');
  hideRetry();
  setResultStatus(t('statusReady'), '');
  $('resultMeta').textContent = '';
  updateClearButton();
}

function showStoredResult(translation, target) {
  fullResult = translation;
  actualTarget = target;
  clearPendingRender();
  resetThinkingView();
  setProgress(false, 0);
  setResultLanguage(target);
  const box = $('result');
  box.textContent = translation;
  box.className = 'result-content';
  $('copy').disabled = false;
  $('copy').classList.remove('copied');
  $('copyLabel').textContent = t('copy');
  hideRetry();
  setResultStatus(t('lastTranslation'), 'ok');
  $('resultMeta').textContent = '';
  updateClearButton();
}

function applyReadingScale() {
  document.documentElement.style.setProperty('--reading-scale', readingScale.toFixed(2));
  $('fontSmaller').disabled = readingScale <= 0.9;
  $('fontLarger').disabled = readingScale >= 1.5;
}

function changeReadingScale(delta) {
  readingScale = Math.min(1.5, Math.max(0.9, Math.round((readingScale + delta) * 10) / 10));
  applyReadingScale();
  try { localStorage.setItem(READING_SCALE_KEY, String(readingScale)); } catch { /* ignore */ }
}

function loadReadingScale() {
  try {
    const stored = Number(localStorage.getItem(READING_SCALE_KEY));
    if (Number.isFinite(stored) && stored >= 0.9 && stored <= 1.5) readingScale = Math.round(stored * 10) / 10;
  } catch { /* ignore */ }
  applyReadingScale();
}

function applyDirection(resetResult) {
  const targetFa = targetLanguage === 'fa';
  $('sourceLang').textContent = languageName(targetFa ? 'en' : 'fa');
  $('targetLang').textContent = languageName(targetFa ? 'fa' : 'en');
  const placeholder = targetFa
    ? (uiLang === 'fa' ? 'متن انگلیسی را اینجا بنویسید یا بچسبانید…' : 'Type or paste English text here…')
    : (uiLang === 'fa' ? 'متن فارسی را اینجا بنویسید یا بچسبانید…' : 'Type or paste Persian text here…');
  $('source').setAttribute('placeholder', placeholder);
  const swapTitle = targetFa ? t('swapTitleFa') : t('swapTitleEn');
  $('swapDirection').title = swapTitle;
  $('swapDirection').setAttribute('aria-label', swapTitle);
  if (resetResult && !isTranslating) resetResultView();
  else if (!fullResult && !isTranslating) setResultLanguage(targetLanguage);
  updateDirectionHint();
  updateCharCount();
  updateClearButton();
}

function setTranslating(active) {
  isTranslating = active;
  const button = $('translate');
  button.classList.toggle('cancel', active);
  $('translateLabel').textContent = active ? t('cancel') : t('translate');
  $('translateShortcut').textContent = active ? t('shortcutStop') : t('shortcutTranslate');
  button.disabled = false;
  updateClearButton();
}

async function loadSettings() {
  try {
    const settings = await sendRuntimeMessage({ type: 'TAZINO_GET_SETTINGS' });
    if (settings?.error) throw new Error(settings.error);
    savedModel = settings.model || '';
    targetLanguage = normalizeTarget(settings.targetLanguage);
    applyDirection(false);
  } catch (error) {
    setConnection('bad', t('settingsCouldNotLoad'), error.message || String(error));
  }
}

function applyHealth(health) {
  lastHealth = health;
  const loadBtn = $('loadModel');
  if (!health?.ok) {
    loadBtn.disabled = true;
    renderSetupHelp(health);
    setConnection('bad', t('connectionBad'), health?.message || t('keepOllamaRunning'));
    return;
  }
  if (health.state === 'tags-error') {
    loadBtn.disabled = true;
    renderSetupHelp(health);
    setConnection('warn', t('connectionWarn'), health.message);
    return;
  }
  const models = Array.isArray(health.models) ? health.models : [];
  const versionText = health.version ? `Ollama v${health.version}` : t('connectionGood');
  const modelFound = Boolean(savedModel) && modelMatches(models, savedModel);
  loadBtn.disabled = !modelFound;
  if (modelFound) {
    renderSetupHelp(null);
    setConnection('good', versionText, tf('modelsFound', models.length));
  } else {
    renderSetupHelp(health);
    setConnection('warn', t('connectionModelMissing'), tf('selectedModelMissing', displayModelName(savedModel) || '—'));
  }
}

async function checkConnection() {
  const reqId = ++healthRequestId;
  $('refreshConnection').disabled = true;
  setConnection('', t('checkingOllama'), t('keepOllamaRunning'));
  try {
    const health = await sendRuntimeMessage({ type: 'TAZINO_GET_HEALTH' });
    if (reqId !== healthRequestId) return;
    applyHealth(health);
  } catch (error) {
    if (reqId !== healthRequestId) return;
    lastHealth = { ok: false, state: 'offline', message: error?.message || '' };
    $('loadModel').disabled = true;
    renderSetupHelp(lastHealth);
    setConnection('bad', t('connectionFailed'), error?.message || t('keepOllamaRunning'));
  } finally {
    if (reqId === healthRequestId) $('refreshConnection').disabled = false;
  }
}

async function preloadModel() {
  const btn = $('loadModel');
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = t('loadingModel');
  setConnection('', t('connectionLoading'), t('connectionKeepOllama'));
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_PRELOAD_MODEL' });
    if (res?.ok) {
      setConnection('good', t('connectionReady'), tf('modelReadyDetail', displayModelName(res.model) || displayModelName(savedModel)));
    } else {
      setConnection('bad', t('connectionLoadFail'), res?.error || t('connectionBad'));
    }
  } catch (error) {
    setConnection('bad', t('connectionLoadFail'), error?.message || String(error));
  } finally {
    btn.textContent = original;
    await checkConnection();
  }
}

function stopCurrentRequest() {
  if (!activePort) return;
  const port = activePort;
  activePort = null;
  try { port.postMessage({ type: 'cancel' }); } catch { /* ignore */ }
  try { port.disconnect(); } catch { /* ignore */ }
}

function finishPort(port) {
  if (activePort === port) activePort = null;
  try { port.disconnect(); } catch { /* ignore */ }
  setTranslating(false);
}

function flushResultRender() {
  resultFrame = 0;
  const box = $('result');
  box.textContent = fullResult;
  box.className = 'result-content';
  if (box.scrollHeight - box.scrollTop - box.clientHeight < 70) box.scrollTop = box.scrollHeight;
}

function scheduleResultRender() {
  if (!resultFrame) resultFrame = requestAnimationFrame(flushResultRender);
}

function cancelTranslation() {
  stopCurrentRequest();
  setTranslating(false);
  clearPendingRender();
  collapseThinking();
  setProgress(false, 0);
  if (fullResult) {
    $('result').textContent = fullResult;
    $('result').className = 'result-content';
    $('copy').disabled = false;
    setResultStatus(t('interruptedPartial'), 'warn');
  } else {
    resetResultView();
    setResultStatus(t('statusInterrupted'), 'warn');
  }
  hideRetry();
  writeDraft();
}

function hideRetry() { $('retry').hidden = true; }
function showRetry() { $('retry').hidden = false; }

async function beginTranslation() {
  if (isTranslating) return;
  if (!setupAccepted) {
    $('setupIntro').hidden = false;
    $('result').textContent = t('setupGuideRequired');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('setupIntroEyebrow'), 'warn');
    return;
  }
  if (!lastHealth) {
    renderSetupHelp({ ok: false, state: 'checking' });
    $('result').textContent = t('setupBlockedResult');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('checkingOllama'), 'warn');
    void checkConnection();
    return;
  }
  if (!lastHealth.ok || lastHealth.state !== 'ready') {
    renderSetupHelp(lastHealth);
    $('result').textContent = t('setupBlockedResult');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('failed'), 'error');
    return;
  }
  const text = $('source').value.trim();
  if (!text) {
    $('result').textContent = t('noText');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('statusReady'), 'warn');
    updateClearButton();
    return;
  }
  if (text.length > MAX_INPUT_CHARS) {
    $('result').textContent = tf('tooLong', MAX_INPUT_CHARS.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US'));
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('failed'), 'error');
    updateClearButton();
    return;
  }

  const detected = mismatchForDirection(text, targetLanguage);
  if (detected) {
    updateDirectionHint();
    $('result').textContent = detected === 'fa' ? t('directionHintFa') : t('directionHintEn');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('statusReady'), 'warn');
    updateClearButton();
    return;
  }

  stopCurrentRequest();
  clearPendingRender();
  fullResult = '';
  latestRequestNumber = null;
  actualTarget = targetLanguage;
  resetThinkingView();
  setTranslating(true);
  const box = $('result');
  box.textContent = t('preparing');
  box.className = 'result-content muted loading';
  box.scrollTop = 0;
  hideRetry();
  setResultLanguage(targetLanguage);
  setProgress(false, 0);
  $('copy').disabled = true;
  setResultStatus(t('translating'), 'loading');
  $('resultMeta').textContent = '';
  writeDraft();

  try {
    const port = chrome.runtime.connect({ name: 'tazino-translation' });
    activePort = port;
    port.onMessage.addListener(message => {
      if (activePort !== port) return;
      if (message.type === 'start') {
        latestRequestNumber = message.requestNumber;
        actualTarget = normalizeTarget(message.target);
        fullResult = '';
        box.textContent = '';
        box.className = 'result-content loading';
        setResultLanguage(actualTarget);
        setProgress((message.parts || 1) > 1, 0);
        setResultStatus(tf('translatingTo', languageName(actualTarget)), 'loading');
      } else if (message.requestNumber === latestRequestNumber && message.type === 'progress') {
        const total = Math.max(1, Number(message.total) || 1);
        const part = Math.min(total, Math.max(1, Number(message.part) || 1));
        if (total > 1) {
          setProgress(true, (part - 1) / total);
          setResultStatus(tf('translatingPart', part, total, languageName(actualTarget)), 'loading');
        }
      } else if (message.requestNumber === latestRequestNumber && message.type === 'thinking') {
        appendThinking(message.chunk || '');
      } else if (message.requestNumber === latestRequestNumber && message.type === 'chunk') {
        collapseThinking();
        fullResult += message.chunk || '';
        scheduleResultRender();
      } else if (message.requestNumber === latestRequestNumber && message.type === 'done') {
        clearPendingRender();
        collapseThinking();
        if (message.translation) fullResult = message.translation;
        const parts = Number(message.parts) || 1;
        if (message.target) {
          actualTarget = normalizeTarget(message.target);
          setResultLanguage(actualTarget);
        }
        box.textContent = fullResult;
        box.className = 'result-content';
        if (parts > 1) setProgress(true, 1); else setProgress(false, 0);
        $('copy').disabled = !fullResult;
        if (message.doneReason === 'length') {
          setResultStatus(t('outputLimit'), 'warn');
        } else {
          setResultStatus(parts > 1 ? tf('completeParts', parts) : t('complete'), 'ok');
        }
        $('resultMeta').textContent = parts > 1 ? tf('completeParts', parts) : '';
        finishPort(port);
        writeDraft();
        void refreshHistory();
        hideRetry();
      } else if (message.requestNumber === latestRequestNumber && message.type === 'error') {
        clearPendingRender();
        collapseThinking();
        fullResult = '';
        setProgress(false, 0);
        setResultLanguage(targetLanguage);
        box.textContent = message.error || t('failed');
        box.className = 'result-content error';
        $('copy').disabled = true;
        showRetry();
        setResultStatus(t('failed'), 'error');
        updateClearButton();
        finishPort(port);
        writeDraft();
      }
    });
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;
      if (activePort !== port) return;
      activePort = null;
      if (isTranslating) {
        setTranslating(false);
        setProgress(false, 0);
        collapseThinking();
        if (fullResult) {
          flushResultRender();
          $('copy').disabled = false;
          setResultStatus(t('interruptedPartial'), 'warn');
          updateClearButton();
        } else {
          box.textContent = t('connectionLost');
          box.className = 'result-content error';
          $('copy').disabled = true;
          showRetry();
          setResultStatus(t('connectionLost'), 'error');
          updateClearButton();
        }
        writeDraft();
      }
    });
    port.postMessage({ type: 'translate', text, target: targetLanguage, auto: false });
  } catch (error) {
    activePort = null;
    setTranslating(false);
    setProgress(false, 0);
    box.textContent = error.message || t('failed');
    box.className = 'result-content error';
    $('copy').disabled = true;
    showRetry();
    setResultStatus(t('failed'), 'error');
    updateClearButton();
    writeDraft();
  }
}

async function swapDirection() {
  if (isTranslating) cancelTranslation();
  targetLanguage = targetLanguage === 'fa' ? 'en' : 'fa';
  applyDirection(false);
  writeDraft();
  try {
    await sendRuntimeMessage({ type: 'TAZINO_SET_TARGET', target: targetLanguage });
  } catch { /* local UI state is enough */ }
}

async function copyResult() {
  const text = fullResult;
  if (!text.trim()) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    let helper = null;
    try {
      helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(helper);
      helper.select();
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      helper?.remove();
    }
  }
  clearTimeout(copyResetTimer);
  const label = $('copyLabel');
  const btn = $('copy');
  btn.classList.toggle('copied', copied);
  label.textContent = copied ? t('copied') : t('copyFailed');
  copyResetTimer = setTimeout(() => {
    copyResetTimer = 0;
    if (!document.getElementById('copyLabel')) return;
    label.textContent = t('copy');
    btn.classList.remove('copied');
  }, 1400);
}

async function clearAll() {
  if (isTranslating) {
    stopCurrentRequest();
    setTranslating(false);
  }
  sourceTouched = true;
  $('source').value = '';
  resetResultView();
  await clearDraft();
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  $('source').focus();
}

async function restoreDraft() {
  const draft = await readDraft();
  const text = typeof draft?.text === 'string' ? draft.text : '';
  const translation = typeof draft?.translation === 'string' ? draft.translation : '';
  if (!sourceTouched && text) $('source').value = text;
  if (!isTranslating) {
    if (translation) showStoredResult(translation, normalizeTarget(draft.resultTarget));
    else resetResultView();
  }
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
}

function showLanguageGate() {
  const gate = $('langGate');
  gate.hidden = false;
  document.body.classList.add('gate-open');
}

function hideLanguageGate() {
  $('langGate').hidden = true;
  document.body.classList.remove('gate-open');
}

async function chooseLanguage(lang) {
  uiLang = TAZINO_I18N.isLang(lang) ? lang : 'fa';
  try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
  try {
    await chrome.storage.local.set({ [UI_LANG_KEY]: uiLang, [UI_LANG_SET_KEY]: true });
  } catch { /* ignore */ }
  hideLanguageGate();
  applyI18n();
}

async function initLanguage() {
  let stored = {};
  try {
    stored = await chrome.storage.local.get([UI_LANG_KEY, UI_LANG_SET_KEY]);
  } catch { /* ignore */ }
  const hasExplicit = stored[UI_LANG_SET_KEY] === true || TAZINO_I18N.isLang(stored[UI_LANG_KEY]);
  if (hasExplicit) {
    uiLang = TAZINO_I18N.isLang(stored[UI_LANG_KEY]) ? stored[UI_LANG_KEY] : 'fa';
    try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
    if (stored[UI_LANG_SET_KEY] !== true) {
      try { await chrome.storage.local.set({ [UI_LANG_SET_KEY]: true, [UI_LANG_KEY]: uiLang }); } catch { /* ignore */ }
    }
    return false;
  }
  uiLang = 'en';
  try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
  applyI18n();
  showLanguageGate();
  return true;
}

function bindEvents() {
  $('source').addEventListener('input', () => {
    sourceTouched = true;
    updateCharCount();
    updateDirectionHint();
    updateClearButton();
    scheduleDraftSave();
  });
  $('source').addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (isTranslating) cancelTranslation();
      else beginTranslation();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isTranslating) {
      event.preventDefault();
      cancelTranslation();
    }
  });
  $('translate').addEventListener('click', () => {
    if (isTranslating) cancelTranslation();
    else beginTranslation();
  });
  $('clear').addEventListener('click', clearAll);
  $('copy').addEventListener('click', copyResult);
  $('historyToggle').addEventListener('click', toggleHistoryPanel);
  $('clearHistory').addEventListener('click', () => { void clearHistory(); });
  $('refreshConnection').addEventListener('click', checkConnection);
  $('connectionPill').addEventListener('click', checkConnection);
  $('loadModel').addEventListener('click', preloadModel);
  $('swapDirection').addEventListener('click', swapDirection);
  $('directionHintAction').addEventListener('click', swapDirection);
  $('fontSmaller').addEventListener('click', () => changeReadingScale(-0.1));
  $('fontLarger').addEventListener('click', () => changeReadingScale(0.1));
  $('retry').addEventListener('click', () => { hideRetry(); beginTranslation(); });
  const openPage = name => { chrome.tabs.create({ url: chrome.runtime.getURL(name) }).catch(() => {}); };
  const openSetupPage = () => openPage('setup.html');
  $('openGuide').addEventListener('click', () => openPage('guide.html'));
  $('openPrivacy').addEventListener('click', () => openPage('privacy.html'));
  $('openSettings').addEventListener('click', () => openPage('options.html'));
  $('openAbout').addEventListener('click', () => openPage('about.html'));
  $('openSetup').addEventListener('click', openSetupPage);
  $('openSetupFromIntro').addEventListener('click', openSetupPage);
  $('openSetupFromHelp').addEventListener('click', openSetupPage);
  $('openSettingsFromHelp').addEventListener('click', () => openPage('options.html'));
  $('refreshFromHelp').addEventListener('click', checkConnection);
  $('updateOpen').addEventListener('click', () => { if (availableUpdateUrl) chrome.tabs.create({ url: availableUpdateUrl }); });
  $('updateDismiss').addEventListener('click', () => { void dismissUpdateNotice(); });

  for (const btn of document.querySelectorAll('[data-lang-pick]')) {
    btn.addEventListener('click', () => chooseLanguage(btn.getAttribute('data-lang-pick')));
  }

  if (chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[SETUP_ACCEPTED_KEY]) {
        setupAccepted = changes[SETUP_ACCEPTED_KEY].newValue === true;
        $('setupIntro').hidden = setupAccepted;
      }
      if (area === 'session' && changes[HISTORY_KEY]) {
        const next = changes[HISTORY_KEY].newValue;
        renderHistory(Array.isArray(next) ? next : []);
      }
    });
  }

  window.addEventListener('pagehide', () => {
    const shouldFlush = Boolean(draftTimer || isTranslating || fullResult);
    clearTimeout(copyResetTimer);
    copyResetTimer = 0;
    stopCurrentRequest();
    if (shouldFlush) writeDraft();
  });
}

loadReadingScale();
bindEvents();
(async () => {
  await TAZINO_MIGRATION.migrateStorage();
  const gateShown = await initLanguage();
  if (!gateShown) applyI18n();
  await initSetupIntro();
  await loadSettings();
  void checkForUpdate();
  await restoreDraft();
  void refreshHistory();
  try { $('source').focus(); } catch { /* ignore */ }
  void checkConnection();
})();
);
    if (!/^\\d+\\.\\d+\\.\\d+$/.test(version) || !expectedUrl.test(String(metadata?.download_url || '')) ||
        !/^[a-f0-9]{64}$/i.test(String(metadata?.sha256 || '')) || compareVersions(version, current) <= 0) return;
    if (stored[UPDATE_DISMISSED_KEY] === version) return;
    availableUpdateUrl = metadata.download_url;
    $('updateDetail').textContent = tf('updateAvailableBody', version);
    $('updateNotice').hidden = false;
  } catch {
    // Update checks are optional. Network failures never affect translation.
  }
}

async function dismissUpdateNotice() {
  if (!availableUpdateUrl) return;
  const detail = $('updateDetail').textContent;
  const match = detail.match(/\\d+\\.\\d+\\.\\d+/);
  if (match) await chrome.storage.local.set({ [UPDATE_DISMISSED_KEY]: match[0] });
  $('updateNotice').hidden = true;
  availableUpdateUrl = '';
}

const READING_SCALE_KEY = 'tazinoReadingScale';
const DRAFT_KEY = 'tazinoDraft';
const HISTORY_KEY = 'tazinoHistory';
const UI_LANG_KEY = 'uiLanguage';
const UI_LANG_SET_KEY = 'uiLanguageSet';
const SETUP_ACCEPTED_KEY = 'tazinoSetupAccepted';

let uiLang = 'fa';
let targetLanguage = 'fa';
let actualTarget = 'fa';
let activePort = null;
let latestRequestNumber = null;
let fullResult = '';
let isTranslating = false;
let lastHealth = null;
let setupAccepted = false;
let resultFrame = 0;
let readingScale = 1;
let savedModel = '';
let healthRequestId = 0;
let sourceTouched = false;
let draftTimer = 0;
let copyResetTimer = 0;

function t(key, fallback) {
  return TAZINO_I18N.t(uiLang, key, fallback);
}

function tf(key, ...args) {
  return TAZINO_I18N.fmt(uiLang, key, ...args);
}

function normalizeTarget(value) {
  return value === 'en' ? 'en' : 'fa';
}

function normalizeModelName(name) {
  return String(name || '').trim().replace(/:latest$/i, '').toLowerCase();
}

function displayModelName(name) {
  return String(name || '').replace(/:latest$/i, '');
}

function modelMatches(models, model) {
  const wanted = normalizeModelName(model);
  if (!wanted) return false;
  return (models || []).some(item => normalizeModelName(item) === wanted);
}

function detectSourceLanguage(text) {
  const value = String(text || '');
  const persian = (value.match(/[\u0600-\u06FF]/g) || []).length;
  const latin = (value.match(/[A-Za-z]/g) || []).length;
  if (persian === 0 && latin === 0) return null;
  if (persian >= 2 && latin === 0) return 'fa';
  if (latin >= 2 && persian === 0) return 'en';
  if (persian >= latin * 1.5 && persian >= 3) return 'fa';
  if (latin >= persian * 1.5 && latin >= 3) return 'en';
  return null;
}

function languageName(code) {
  return code === 'en' ? t('targetLangEn') : t('targetLangFa');
}

function mismatchForDirection(text, target) {
  const detected = detectSourceLanguage(text);
  return detected && detected === target ? detected : null;
}

function sendRuntimeMessage(message) {
  return new Promise((resolve, reject) => {
    try {
      if (!chrome.runtime?.id) {
        reject(new Error('Extension context unavailable'));
        return;
      }
      chrome.runtime.sendMessage(message, response => {
        const error = chrome.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });
}

function applyI18n() {
  document.documentElement.lang = uiLang;
  document.documentElement.dir = uiLang === 'fa' ? 'rtl' : 'ltr';
  document.title = t('appTitle');

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.dataset.i18n;
    el.textContent = t(key);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    const value = t(el.dataset.i18nTitle);
    el.title = value;
    if (!el.hasAttribute('data-i18n-aria')) el.setAttribute('aria-label', value);
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  }

  $('copyLabel').textContent = t('copy');
  $('thinkingSummary').textContent = t('thinkingBox');
  $('historyLabel').textContent = t('history');
  $('retry').textContent = t('retry');

  $('source').dir = 'auto';

  applyDirection(false);
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  renderCurrentStatus();
  if (!$('historyPanel').hidden) void refreshHistory();
}

function setConnection(state, title, detail) {
  const dot = $('connectionDot');
  const titleNode = $('connectionTitle');
  const detailNode = $('connectionDetail');
  dot.className = `status-dot ${state || ''}`.trim();
  titleNode.textContent = title;
  detailNode.textContent = detail || '';
  detailNode.hidden = !detail;
}

function renderCurrentStatus() {
  if (isTranslating) return;
  if (!lastHealth) {
    setConnection('', t('connectionChecking'), t('connectionIdle'));
    return;
  }
  applyHealth(lastHealth);
}

async function initSetupIntro() {
  try {
    const data = await chrome.storage.local.get(SETUP_ACCEPTED_KEY);
    setupAccepted = data?.[SETUP_ACCEPTED_KEY] === true;
    $('setupIntro').hidden = setupAccepted;
  } catch {
    setupAccepted = false;
    $('setupIntro').hidden = false;
  }
}

function renderSetupHelp(health) {
  const card = $('setupHelp');
  if (!health) {
    card.hidden = true;
    $('setupIntro').hidden = setupAccepted;
    return;
  }
  $('setupIntro').hidden = true;

  let state = '';
  let title = '';
  let body = '';
  let steps = [];
  let showModelCode = false;

  if (health.state === 'checking') {
    state = 'checking';
    title = t('setupHelpCheckingTitle');
    body = t('setupHelpCheckingBody');
  } else if (health.state === 'model-missing') {
    state = 'model-missing';
    title = t('setupHelpModelTitle');
    body = t('setupHelpModelBody');
    steps = ['setupHelpModelStep1', 'setupHelpModelStep2', 'setupHelpModelStep3'];
    showModelCode = true;
  } else if (health.state === 'tags-error') {
    state = 'permission';
    title = t('setupHelpPermissionTitle');
    body = t('setupHelpPermissionBody');
    steps = ['setupHelpPermissionStep1', 'setupHelpPermissionStep2', 'setupHelpPermissionStep3'];
  } else if (!health.ok || health.state === 'server-error') {
    state = 'offline';
    title = t('setupHelpOfflineTitle');
    body = t('setupHelpOfflineBody');
    steps = ['setupHelpOfflineStep1', 'setupHelpOfflineStep2', 'setupHelpOfflineStep3'];
  } else {
    card.hidden = true;
    return;
  }

  card.dataset.state = state;
  $('setupHelpTitle').textContent = title;
  $('setupHelpBody').textContent = body;
  const list = $('setupHelpSteps');
  list.replaceChildren();
  for (const key of steps) {
    const item = document.createElement('li');
    item.textContent = t(key);
    list.appendChild(item);
  }
  $('setupHelpCodeWrap').hidden = !showModelCode;
  card.hidden = false;
}

function setResultStatus(value, tone) {
  const node = $('resultStatus');
  node.textContent = value;
  node.className = `result-status ${tone || ''}`.trim();
}

async function readDraft() {
  try {
    const data = await chrome.storage.session.get(DRAFT_KEY);
    return data?.[DRAFT_KEY] || null;
  } catch {
    return null;
  }
}

async function writeDraft() {
  clearTimeout(draftTimer);
  draftTimer = 0;
  try {
    await chrome.storage.session.set({
      [DRAFT_KEY]: {
        text: $('source').value,
        translation: fullResult,
        resultTarget: actualTarget,
        targetLanguage
      }
    });
  } catch { /* ignore */ }
}

async function clearDraft() {
  clearTimeout(draftTimer);
  draftTimer = 0;
  try { await chrome.storage.session.remove(DRAFT_KEY); } catch { /* ignore */ }
}

function scheduleDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(writeDraft, 180);
}

async function fetchHistory() {
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_GET_HISTORY' });
    return res?.ok && Array.isArray(res.history) ? res.history : [];
  } catch {
    return [];
  }
}

function renderHistory(history) {
  const list = $('historyList');
  const count = $('historyCount');
  const clearBtn = $('clearHistory');
  list.replaceChildren();
  count.textContent = String(history.length);
  clearBtn.disabled = history.length === 0;
  if (!history.length) {
    const li = document.createElement('li');
    li.className = 'history-empty';
    li.textContent = t('historyEmpty');
    list.appendChild(li);
    return;
  }
  for (const entry of history) {
    const li = document.createElement('li');
    li.className = 'history-row';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item';
    btn.title = t('historyRestore');

    const src = document.createElement('span');
    src.className = 'history-src';
    const text = String(entry.text || '').trim();
    src.textContent = text.length > 92 ? `${text.slice(0, 92).trimEnd()}…` : text;

    const meta = document.createElement('span');
    meta.className = 'history-meta';
    const when = entry.ts ? new Date(entry.ts).toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : '';
    meta.textContent = `${languageName(normalizeTarget(entry.target))}${when ? ` · ${when}` : ''}`;
    btn.append(src, meta);
    btn.addEventListener('click', () => restoreHistoryEntry(entry));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'history-delete';
    del.dataset.historyId = String(entry.id || '');
    del.title = t('deleteItem');
    del.setAttribute('aria-label', t('deleteItem'));
    del.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>';
    del.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      void deleteHistoryItem(entry.id, del);
    });

    li.append(btn, del);
    list.appendChild(li);
  }
}

async function refreshHistory() {
  renderHistory(await fetchHistory());
}

function restoreHistoryEntry(entry) {
  if (!entry) return;
  if (isTranslating) cancelTranslation();
  targetLanguage = normalizeTarget(entry.target);
  actualTarget = targetLanguage;
  fullResult = typeof entry.translation === 'string' ? entry.translation : '';
  $('source').value = typeof entry.text === 'string' ? entry.text : '';
  sourceTouched = true;
  applyDirection(false);
  setResultLanguage(targetLanguage);
  const box = $('result');
  box.textContent = fullResult;
  box.className = 'result-content';
  $('copy').disabled = !fullResult;
  setResultStatus(t('restored'), 'ok');
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  writeDraft();
  closeHistoryPanel();
}

function openHistoryPanel() {
  $('historyPanel').hidden = false;
  $('historyToggle').setAttribute('aria-expanded', 'true');
  void refreshHistory();
}

function closeHistoryPanel() {
  $('historyPanel').hidden = true;
  $('historyToggle').setAttribute('aria-expanded', 'false');
}

function toggleHistoryPanel() {
  if ($('historyPanel').hidden) openHistoryPanel();
  else closeHistoryPanel();
}

async function clearHistory() {
  try {
    const result = await sendRuntimeMessage({ type: 'TAZINO_CLEAR_HISTORY' });
    if (result?.ok) {
      renderHistory([]);
      return;
    }
  } catch { /* restore the visible list below */ }
  renderHistory(await fetchHistory());
}

async function deleteHistoryItem(id, buttonEl) {
  if (!id) return;
  if (buttonEl) buttonEl.disabled = true;
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_DELETE_HISTORY_ITEM', id });
    if (res?.ok && Array.isArray(res.history)) {
      renderHistory(res.history);
      return;
    }
  } catch { /* ignore */ }
  renderHistory(await fetchHistory());
}

function resetThinkingView() {
  $('thinking').textContent = '';
  $('thinkingBox').open = false;
  $('thinkingBox').hidden = true;
}

function appendThinking(chunk) {
  const box = $('thinkingBox');
  const node = $('thinking');
  if (box.hidden) {
    box.hidden = false;
    box.open = true;
  }
  node.textContent += chunk;
  if (node.scrollHeight - node.scrollTop - node.clientHeight < 40) node.scrollTop = node.scrollHeight;
}

function collapseThinking() {
  const box = $('thinkingBox');
  if (!box.hidden) box.open = false;
}

function setProgress(visible, ratio = 0) {
  const wrap = $('resultProgress');
  wrap.hidden = !visible;
  wrap.firstElementChild.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
}

function updateCharCount() {
  const count = $('source').value.length;
  $('charCount').textContent = `${count.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US')} / ${MAX_INPUT_CHARS.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US')}`;
  $('charCount').classList.toggle('over-limit', count > MAX_INPUT_CHARS);
}

function updateDirectionHint() {
  const hint = $('directionHint');
  const text = $('directionHintText');
  const detected = mismatchForDirection($('source').value, targetLanguage);
  if (!detected) {
    hint.hidden = true;
    text.textContent = '';
    return;
  }
  text.textContent = detected === 'fa' ? t('directionHintFa') : t('directionHintEn');
  hint.hidden = false;
}

function clearPendingRender() {
  if (resultFrame) {
    cancelAnimationFrame(resultFrame);
    resultFrame = 0;
  }
}

function setResultLanguage(language) {
  const target = normalizeTarget(language);
  const box = $('result');
  box.setAttribute('dir', target === 'fa' ? 'rtl' : 'ltr');
  box.setAttribute('lang', target === 'fa' ? 'fa' : 'en');
  $('resultLabel').textContent = target === 'fa'
    ? (uiLang === 'fa' ? 'ترجمهٔ فارسی' : 'Persian translation')
    : (uiLang === 'fa' ? 'ترجمهٔ انگلیسی' : 'English translation');
}

function updateClearButton() {
  const hasSource = Boolean($('source').value);
  const hasResult = Boolean(fullResult) || $('result').classList.contains('error');
  $('clear').disabled = !hasSource && !hasResult && !isTranslating;
}

function resetResultView() {
  fullResult = '';
  clearPendingRender();
  resetThinkingView();
  setProgress(false, 0);
  const box = $('result');
  box.textContent = t('resultPlaceholder');
  box.className = 'result-content muted';
  setResultLanguage(targetLanguage);
  actualTarget = targetLanguage;
  $('copy').disabled = true;
  $('copy').classList.remove('copied');
  $('copyLabel').textContent = t('copy');
  hideRetry();
  setResultStatus(t('statusReady'), '');
  $('resultMeta').textContent = '';
  updateClearButton();
}

function showStoredResult(translation, target) {
  fullResult = translation;
  actualTarget = target;
  clearPendingRender();
  resetThinkingView();
  setProgress(false, 0);
  setResultLanguage(target);
  const box = $('result');
  box.textContent = translation;
  box.className = 'result-content';
  $('copy').disabled = false;
  $('copy').classList.remove('copied');
  $('copyLabel').textContent = t('copy');
  hideRetry();
  setResultStatus(t('lastTranslation'), 'ok');
  $('resultMeta').textContent = '';
  updateClearButton();
}

function applyReadingScale() {
  document.documentElement.style.setProperty('--reading-scale', readingScale.toFixed(2));
  $('fontSmaller').disabled = readingScale <= 0.9;
  $('fontLarger').disabled = readingScale >= 1.5;
}

function changeReadingScale(delta) {
  readingScale = Math.min(1.5, Math.max(0.9, Math.round((readingScale + delta) * 10) / 10));
  applyReadingScale();
  try { localStorage.setItem(READING_SCALE_KEY, String(readingScale)); } catch { /* ignore */ }
}

function loadReadingScale() {
  try {
    const stored = Number(localStorage.getItem(READING_SCALE_KEY));
    if (Number.isFinite(stored) && stored >= 0.9 && stored <= 1.5) readingScale = Math.round(stored * 10) / 10;
  } catch { /* ignore */ }
  applyReadingScale();
}

function applyDirection(resetResult) {
  const targetFa = targetLanguage === 'fa';
  $('sourceLang').textContent = languageName(targetFa ? 'en' : 'fa');
  $('targetLang').textContent = languageName(targetFa ? 'fa' : 'en');
  const placeholder = targetFa
    ? (uiLang === 'fa' ? 'متن انگلیسی را اینجا بنویسید یا بچسبانید…' : 'Type or paste English text here…')
    : (uiLang === 'fa' ? 'متن فارسی را اینجا بنویسید یا بچسبانید…' : 'Type or paste Persian text here…');
  $('source').setAttribute('placeholder', placeholder);
  const swapTitle = targetFa ? t('swapTitleFa') : t('swapTitleEn');
  $('swapDirection').title = swapTitle;
  $('swapDirection').setAttribute('aria-label', swapTitle);
  if (resetResult && !isTranslating) resetResultView();
  else if (!fullResult && !isTranslating) setResultLanguage(targetLanguage);
  updateDirectionHint();
  updateCharCount();
  updateClearButton();
}

function setTranslating(active) {
  isTranslating = active;
  const button = $('translate');
  button.classList.toggle('cancel', active);
  $('translateLabel').textContent = active ? t('cancel') : t('translate');
  $('translateShortcut').textContent = active ? t('shortcutStop') : t('shortcutTranslate');
  button.disabled = false;
  updateClearButton();
}

async function loadSettings() {
  try {
    const settings = await sendRuntimeMessage({ type: 'TAZINO_GET_SETTINGS' });
    if (settings?.error) throw new Error(settings.error);
    savedModel = settings.model || '';
    targetLanguage = normalizeTarget(settings.targetLanguage);
    applyDirection(false);
  } catch (error) {
    setConnection('bad', t('settingsCouldNotLoad'), error.message || String(error));
  }
}

function applyHealth(health) {
  lastHealth = health;
  const loadBtn = $('loadModel');
  if (!health?.ok) {
    loadBtn.disabled = true;
    renderSetupHelp(health);
    setConnection('bad', t('connectionBad'), health?.message || t('keepOllamaRunning'));
    return;
  }
  if (health.state === 'tags-error') {
    loadBtn.disabled = true;
    renderSetupHelp(health);
    setConnection('warn', t('connectionWarn'), health.message);
    return;
  }
  const models = Array.isArray(health.models) ? health.models : [];
  const versionText = health.version ? `Ollama v${health.version}` : t('connectionGood');
  const modelFound = Boolean(savedModel) && modelMatches(models, savedModel);
  loadBtn.disabled = !modelFound;
  if (modelFound) {
    renderSetupHelp(null);
    setConnection('good', versionText, tf('modelsFound', models.length));
  } else {
    renderSetupHelp(health);
    setConnection('warn', t('connectionModelMissing'), tf('selectedModelMissing', displayModelName(savedModel) || '—'));
  }
}

async function checkConnection() {
  const reqId = ++healthRequestId;
  $('refreshConnection').disabled = true;
  setConnection('', t('checkingOllama'), t('keepOllamaRunning'));
  try {
    const health = await sendRuntimeMessage({ type: 'TAZINO_GET_HEALTH' });
    if (reqId !== healthRequestId) return;
    applyHealth(health);
  } catch (error) {
    if (reqId !== healthRequestId) return;
    lastHealth = { ok: false, state: 'offline', message: error?.message || '' };
    $('loadModel').disabled = true;
    renderSetupHelp(lastHealth);
    setConnection('bad', t('connectionFailed'), error?.message || t('keepOllamaRunning'));
  } finally {
    if (reqId === healthRequestId) $('refreshConnection').disabled = false;
  }
}

async function preloadModel() {
  const btn = $('loadModel');
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = t('loadingModel');
  setConnection('', t('connectionLoading'), t('connectionKeepOllama'));
  try {
    const res = await sendRuntimeMessage({ type: 'TAZINO_PRELOAD_MODEL' });
    if (res?.ok) {
      setConnection('good', t('connectionReady'), tf('modelReadyDetail', displayModelName(res.model) || displayModelName(savedModel)));
    } else {
      setConnection('bad', t('connectionLoadFail'), res?.error || t('connectionBad'));
    }
  } catch (error) {
    setConnection('bad', t('connectionLoadFail'), error?.message || String(error));
  } finally {
    btn.textContent = original;
    await checkConnection();
  }
}

function stopCurrentRequest() {
  if (!activePort) return;
  const port = activePort;
  activePort = null;
  try { port.postMessage({ type: 'cancel' }); } catch { /* ignore */ }
  try { port.disconnect(); } catch { /* ignore */ }
}

function finishPort(port) {
  if (activePort === port) activePort = null;
  try { port.disconnect(); } catch { /* ignore */ }
  setTranslating(false);
}

function flushResultRender() {
  resultFrame = 0;
  const box = $('result');
  box.textContent = fullResult;
  box.className = 'result-content';
  if (box.scrollHeight - box.scrollTop - box.clientHeight < 70) box.scrollTop = box.scrollHeight;
}

function scheduleResultRender() {
  if (!resultFrame) resultFrame = requestAnimationFrame(flushResultRender);
}

function cancelTranslation() {
  stopCurrentRequest();
  setTranslating(false);
  clearPendingRender();
  collapseThinking();
  setProgress(false, 0);
  if (fullResult) {
    $('result').textContent = fullResult;
    $('result').className = 'result-content';
    $('copy').disabled = false;
    setResultStatus(t('interruptedPartial'), 'warn');
  } else {
    resetResultView();
    setResultStatus(t('statusInterrupted'), 'warn');
  }
  hideRetry();
  writeDraft();
}

function hideRetry() { $('retry').hidden = true; }
function showRetry() { $('retry').hidden = false; }

async function beginTranslation() {
  if (isTranslating) return;
  if (!setupAccepted) {
    $('setupIntro').hidden = false;
    $('result').textContent = t('setupGuideRequired');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('setupIntroEyebrow'), 'warn');
    return;
  }
  if (!lastHealth) {
    renderSetupHelp({ ok: false, state: 'checking' });
    $('result').textContent = t('setupBlockedResult');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('checkingOllama'), 'warn');
    void checkConnection();
    return;
  }
  if (!lastHealth.ok || lastHealth.state !== 'ready') {
    renderSetupHelp(lastHealth);
    $('result').textContent = t('setupBlockedResult');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('failed'), 'error');
    return;
  }
  const text = $('source').value.trim();
  if (!text) {
    $('result').textContent = t('noText');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('statusReady'), 'warn');
    updateClearButton();
    return;
  }
  if (text.length > MAX_INPUT_CHARS) {
    $('result').textContent = tf('tooLong', MAX_INPUT_CHARS.toLocaleString(uiLang === 'fa' ? 'fa-IR' : 'en-US'));
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('failed'), 'error');
    updateClearButton();
    return;
  }

  const detected = mismatchForDirection(text, targetLanguage);
  if (detected) {
    updateDirectionHint();
    $('result').textContent = detected === 'fa' ? t('directionHintFa') : t('directionHintEn');
    $('result').className = 'result-content error';
    $('copy').disabled = true;
    setResultStatus(t('statusReady'), 'warn');
    updateClearButton();
    return;
  }

  stopCurrentRequest();
  clearPendingRender();
  fullResult = '';
  latestRequestNumber = null;
  actualTarget = targetLanguage;
  resetThinkingView();
  setTranslating(true);
  const box = $('result');
  box.textContent = t('preparing');
  box.className = 'result-content muted loading';
  box.scrollTop = 0;
  hideRetry();
  setResultLanguage(targetLanguage);
  setProgress(false, 0);
  $('copy').disabled = true;
  setResultStatus(t('translating'), 'loading');
  $('resultMeta').textContent = '';
  writeDraft();

  try {
    const port = chrome.runtime.connect({ name: 'tazino-translation' });
    activePort = port;
    port.onMessage.addListener(message => {
      if (activePort !== port) return;
      if (message.type === 'start') {
        latestRequestNumber = message.requestNumber;
        actualTarget = normalizeTarget(message.target);
        fullResult = '';
        box.textContent = '';
        box.className = 'result-content loading';
        setResultLanguage(actualTarget);
        setProgress((message.parts || 1) > 1, 0);
        setResultStatus(tf('translatingTo', languageName(actualTarget)), 'loading');
      } else if (message.requestNumber === latestRequestNumber && message.type === 'progress') {
        const total = Math.max(1, Number(message.total) || 1);
        const part = Math.min(total, Math.max(1, Number(message.part) || 1));
        if (total > 1) {
          setProgress(true, (part - 1) / total);
          setResultStatus(tf('translatingPart', part, total, languageName(actualTarget)), 'loading');
        }
      } else if (message.requestNumber === latestRequestNumber && message.type === 'thinking') {
        appendThinking(message.chunk || '');
      } else if (message.requestNumber === latestRequestNumber && message.type === 'chunk') {
        collapseThinking();
        fullResult += message.chunk || '';
        scheduleResultRender();
      } else if (message.requestNumber === latestRequestNumber && message.type === 'done') {
        clearPendingRender();
        collapseThinking();
        if (message.translation) fullResult = message.translation;
        const parts = Number(message.parts) || 1;
        if (message.target) {
          actualTarget = normalizeTarget(message.target);
          setResultLanguage(actualTarget);
        }
        box.textContent = fullResult;
        box.className = 'result-content';
        if (parts > 1) setProgress(true, 1); else setProgress(false, 0);
        $('copy').disabled = !fullResult;
        if (message.doneReason === 'length') {
          setResultStatus(t('outputLimit'), 'warn');
        } else {
          setResultStatus(parts > 1 ? tf('completeParts', parts) : t('complete'), 'ok');
        }
        $('resultMeta').textContent = parts > 1 ? tf('completeParts', parts) : '';
        finishPort(port);
        writeDraft();
        void refreshHistory();
        hideRetry();
      } else if (message.requestNumber === latestRequestNumber && message.type === 'error') {
        clearPendingRender();
        collapseThinking();
        fullResult = '';
        setProgress(false, 0);
        setResultLanguage(targetLanguage);
        box.textContent = message.error || t('failed');
        box.className = 'result-content error';
        $('copy').disabled = true;
        showRetry();
        setResultStatus(t('failed'), 'error');
        updateClearButton();
        finishPort(port);
        writeDraft();
      }
    });
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;
      if (activePort !== port) return;
      activePort = null;
      if (isTranslating) {
        setTranslating(false);
        setProgress(false, 0);
        collapseThinking();
        if (fullResult) {
          flushResultRender();
          $('copy').disabled = false;
          setResultStatus(t('interruptedPartial'), 'warn');
          updateClearButton();
        } else {
          box.textContent = t('connectionLost');
          box.className = 'result-content error';
          $('copy').disabled = true;
          showRetry();
          setResultStatus(t('connectionLost'), 'error');
          updateClearButton();
        }
        writeDraft();
      }
    });
    port.postMessage({ type: 'translate', text, target: targetLanguage, auto: false });
  } catch (error) {
    activePort = null;
    setTranslating(false);
    setProgress(false, 0);
    box.textContent = error.message || t('failed');
    box.className = 'result-content error';
    $('copy').disabled = true;
    showRetry();
    setResultStatus(t('failed'), 'error');
    updateClearButton();
    writeDraft();
  }
}

async function swapDirection() {
  if (isTranslating) cancelTranslation();
  targetLanguage = targetLanguage === 'fa' ? 'en' : 'fa';
  applyDirection(false);
  writeDraft();
  try {
    await sendRuntimeMessage({ type: 'TAZINO_SET_TARGET', target: targetLanguage });
  } catch { /* local UI state is enough */ }
}

async function copyResult() {
  const text = fullResult;
  if (!text.trim()) return;
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    let helper = null;
    try {
      helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(helper);
      helper.select();
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      helper?.remove();
    }
  }
  clearTimeout(copyResetTimer);
  const label = $('copyLabel');
  const btn = $('copy');
  btn.classList.toggle('copied', copied);
  label.textContent = copied ? t('copied') : t('copyFailed');
  copyResetTimer = setTimeout(() => {
    copyResetTimer = 0;
    if (!document.getElementById('copyLabel')) return;
    label.textContent = t('copy');
    btn.classList.remove('copied');
  }, 1400);
}

async function clearAll() {
  if (isTranslating) {
    stopCurrentRequest();
    setTranslating(false);
  }
  sourceTouched = true;
  $('source').value = '';
  resetResultView();
  await clearDraft();
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
  $('source').focus();
}

async function restoreDraft() {
  const draft = await readDraft();
  const text = typeof draft?.text === 'string' ? draft.text : '';
  const translation = typeof draft?.translation === 'string' ? draft.translation : '';
  if (!sourceTouched && text) $('source').value = text;
  if (!isTranslating) {
    if (translation) showStoredResult(translation, normalizeTarget(draft.resultTarget));
    else resetResultView();
  }
  updateCharCount();
  updateDirectionHint();
  updateClearButton();
}

function showLanguageGate() {
  const gate = $('langGate');
  gate.hidden = false;
  document.body.classList.add('gate-open');
}

function hideLanguageGate() {
  $('langGate').hidden = true;
  document.body.classList.remove('gate-open');
}

async function chooseLanguage(lang) {
  uiLang = TAZINO_I18N.isLang(lang) ? lang : 'fa';
  try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
  try {
    await chrome.storage.local.set({ [UI_LANG_KEY]: uiLang, [UI_LANG_SET_KEY]: true });
  } catch { /* ignore */ }
  hideLanguageGate();
  applyI18n();
}

async function initLanguage() {
  let stored = {};
  try {
    stored = await chrome.storage.local.get([UI_LANG_KEY, UI_LANG_SET_KEY]);
  } catch { /* ignore */ }
  const hasExplicit = stored[UI_LANG_SET_KEY] === true || TAZINO_I18N.isLang(stored[UI_LANG_KEY]);
  if (hasExplicit) {
    uiLang = TAZINO_I18N.isLang(stored[UI_LANG_KEY]) ? stored[UI_LANG_KEY] : 'fa';
    try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
    if (stored[UI_LANG_SET_KEY] !== true) {
      try { await chrome.storage.local.set({ [UI_LANG_SET_KEY]: true, [UI_LANG_KEY]: uiLang }); } catch { /* ignore */ }
    }
    return false;
  }
  uiLang = 'en';
  try { localStorage.setItem('tazinoUiLang', uiLang); } catch { /* ignore */ }
  applyI18n();
  showLanguageGate();
  return true;
}

function bindEvents() {
  $('source').addEventListener('input', () => {
    sourceTouched = true;
    updateCharCount();
    updateDirectionHint();
    updateClearButton();
    scheduleDraftSave();
  });
  $('source').addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (isTranslating) cancelTranslation();
      else beginTranslation();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isTranslating) {
      event.preventDefault();
      cancelTranslation();
    }
  });
  $('translate').addEventListener('click', () => {
    if (isTranslating) cancelTranslation();
    else beginTranslation();
  });
  $('clear').addEventListener('click', clearAll);
  $('copy').addEventListener('click', copyResult);
  $('historyToggle').addEventListener('click', toggleHistoryPanel);
  $('clearHistory').addEventListener('click', () => { void clearHistory(); });
  $('refreshConnection').addEventListener('click', checkConnection);
  $('connectionPill').addEventListener('click', checkConnection);
  $('loadModel').addEventListener('click', preloadModel);
  $('swapDirection').addEventListener('click', swapDirection);
  $('directionHintAction').addEventListener('click', swapDirection);
  $('fontSmaller').addEventListener('click', () => changeReadingScale(-0.1));
  $('fontLarger').addEventListener('click', () => changeReadingScale(0.1));
  $('retry').addEventListener('click', () => { hideRetry(); beginTranslation(); });
  const openPage = name => { chrome.tabs.create({ url: chrome.runtime.getURL(name) }).catch(() => {}); };
  const openSetupPage = () => openPage('setup.html');
  $('openGuide').addEventListener('click', () => openPage('guide.html'));
  $('openPrivacy').addEventListener('click', () => openPage('privacy.html'));
  $('openSettings').addEventListener('click', () => openPage('options.html'));
  $('openAbout').addEventListener('click', () => openPage('about.html'));
  $('openSetup').addEventListener('click', openSetupPage);
  $('openSetupFromIntro').addEventListener('click', openSetupPage);
  $('openSetupFromHelp').addEventListener('click', openSetupPage);
  $('openSettingsFromHelp').addEventListener('click', () => openPage('options.html'));
  $('refreshFromHelp').addEventListener('click', checkConnection);

  for (const btn of document.querySelectorAll('[data-lang-pick]')) {
    btn.addEventListener('click', () => chooseLanguage(btn.getAttribute('data-lang-pick')));
  }

  if (chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[SETUP_ACCEPTED_KEY]) {
        setupAccepted = changes[SETUP_ACCEPTED_KEY].newValue === true;
        $('setupIntro').hidden = setupAccepted;
      }
      if (area === 'session' && changes[HISTORY_KEY]) {
        const next = changes[HISTORY_KEY].newValue;
        renderHistory(Array.isArray(next) ? next : []);
      }
    });
  }

  window.addEventListener('pagehide', () => {
    const shouldFlush = Boolean(draftTimer || isTranslating || fullResult);
    clearTimeout(copyResetTimer);
    copyResetTimer = 0;
    stopCurrentRequest();
    if (shouldFlush) writeDraft();
  });
}

loadReadingScale();
bindEvents();
(async () => {
  await TAZINO_MIGRATION.migrateStorage();
  const gateShown = await initLanguage();
  if (!gateShown) applyI18n();
  await initSetupIntro();
  await loadSettings();
  await restoreDraft();
  void refreshHistory();
  try { $('source').focus(); } catch { /* ignore */ }
  void checkConnection();
})();
