'use strict';

const {
  normalizeTarget,
  normalizeSourceText,
  resolveTargetLanguage,
  buildTranslationParts,
  getInputLimit,
  countParts
} = TAZINO_TEXT;
const { getTranslationInstruction, buildTranslationMessages, buildQualityCheckMessages } = TAZINO_PROMPTS;
const storageMigrationReady = TAZINO_MIGRATION.migrateStorage();

const MENU_ID = 'tazino-translate-selection';
const HISTORY_KEY = 'tazinoHistory';
const HISTORY_STORAGE_LIMIT_BYTES = 5 * 1024 * 1024;
const HISTORY_RETENTION_MS = 0; // Deprecated compatibility constant; history never expires by age.
const DEFAULT_SETTINGS = Object.freeze({
  endpoint: 'http://127.0.0.1:11434',
  model: 'Hy-MT3-1.8B-Q8_0:latest',
  targetLanguage: 'fa',
  keepAlive: '30m',
  temperature: 0.7,
  maxTokens: 4096,
  timeoutSeconds: 600,
  think: true,
  inputLimitMode: 'recommended',
  maxInputChars: 0,
  maxChunkChars: 10000,
  customNumCtx: 8192,
  customMaxTokens: 4096
});

const SETTINGS_VERSION = 5;
const HEALTH_TIMEOUT_MS = 7000;
const NUM_CTX = 8192;
const CUSTOM_TOTAL_LIMITS = new Set([0, 60000, 120000, 300000, 600000]);
const CUSTOM_CHUNK_LIMITS = new Set([6000, 10000, 16000, 24000, 40000]);
const CUSTOM_CONTEXT_SIZES = new Set([8192, 16384, 32768, 65536]);
const CUSTOM_OUTPUT_LIMITS = new Set([4096, 8192, 16384]);
const CAPABILITIES_TTL_MS = 60000;
const HY_MT3_MAX_OUTPUT_TOKENS = 4096;

const activeTabRequests = new Map();
const capabilitiesCache = new Map();
let historyQueue = Promise.resolve();

function queueHistoryOp(op) {
  const run = historyQueue.then(op, op);
  historyQueue = run.then(() => {}, () => {});
  return run;
}

function normalizeModelName(name) {
  return String(name || '').trim().replace(/:latest$/i, '').toLowerCase();
}

function isHyMtModel(model) {
  return /hy-mt3/i.test(String(model || '').trim());
}

function modelMatches(models, model) {
  const wanted = normalizeModelName(model);
  if (!wanted) return false;
  return (models || []).some(item => normalizeModelName(item) === wanted);
}

function userError(message, code = null) {
  const error = new Error(message);
  error.userFacing = true;
  if (code) error.code = code;
  return error;
}

function getMaxInputChars() {
  // Total input size is not capped. Requests are split and adapted to model limits.
  return 0;
}

function getMaxChunkChars(settings = DEFAULT_SETTINGS, target = 'fa') {
  // Keep stable, language-aware defaults; model limits are handled adaptively.
  return getInputLimit(target);
}

function getNumCtx(settings = DEFAULT_SETTINGS) {
  if (settings.inputLimitMode !== 'custom') return NUM_CTX;
  const value = Number(settings.customNumCtx);
  return CUSTOM_CONTEXT_SIZES.has(value) ? value : NUM_CTX;
}

function getMaxOutputTokens(settings = DEFAULT_SETTINGS) {
  if (settings.inputLimitMode !== 'custom') return DEFAULT_SETTINGS.maxTokens;
  const value = Number(settings.customMaxTokens);
  return CUSTOM_OUTPUT_LIMITS.has(value) ? value : DEFAULT_SETTINGS.maxTokens;
}

function textLimitError(text, limit) {
  return userError(
    'Text is too long (' + String(text).length.toLocaleString('en-US') + ' characters). The current Tazino limit is ' + Number(limit).toLocaleString('en-US') + ' characters. Change the text-capacity setting or select a shorter passage.',
    'input-limit'
  );
}
function abortError() {
  return new DOMException('Aborted', 'AbortError');
}

function cleanEndpoint(value) {
  const raw = String(value || DEFAULT_SETTINGS.endpoint).trim().replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw userError('The Ollama URL is not valid. The default is http://127.0.0.1:11434.');
  }
  if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
    throw userError('For security, this extension only accepts a local Ollama address (127.0.0.1 or localhost).');
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash || (parsed.pathname && parsed.pathname !== '/')) {
    throw userError('Enter only the base Ollama URL, for example http://127.0.0.1:11434.');
  }
  return parsed.origin;
}

async function getSettings() {
  const stored = await chrome.storage.local.get([...Object.keys(DEFAULT_SETTINGS), 'settingsVersion', 'numCtx']);
  // numCtx was retired; the advanced value now uses a separate storage key.
  delete stored.numCtx;
  if (stored.settingsVersion !== SETTINGS_VERSION) {
    const migrated = {
      ...DEFAULT_SETTINGS,
      ...stored,
      model: typeof stored.model === 'string' && stored.model.trim() ? stored.model : DEFAULT_SETTINGS.model,
      inputLimitMode: 'recommended',
      maxInputChars: 0,
      maxChunkChars: DEFAULT_SETTINGS.maxChunkChars,
      customNumCtx: DEFAULT_SETTINGS.customNumCtx,
      customMaxTokens: DEFAULT_SETTINGS.customMaxTokens,
      think: true,
      settingsVersion: SETTINGS_VERSION
    };
    await chrome.storage.local.set(migrated);
    await chrome.storage.local.remove('numCtx').catch(() => {});
    return migrated;
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

function normalizeKeepAlive(value) {
  const normalized = String(value ?? DEFAULT_SETTINGS.keepAlive).trim();
  return normalized === '-1' ? -1 : normalized;
}

async function isSelectedModelLoaded(settings) {
  const endpoint = cleanEndpoint(settings.endpoint);
  try {
    const response = await fetchWithTimeout(endpoint + '/api/ps', { method: 'GET' }, HEALTH_TIMEOUT_MS);
    if (!response.ok) return null;
    const data = await response.json();
    const models = Array.isArray(data?.models) ? data.models :
      (Array.isArray(data?.running_models) ? data.running_models : null);
    if (!models) return null;
    return models.some(item => normalizeModelName(item?.name || item?.model || '') === normalizeModelName(settings.model));
  } catch {
    // Older Ollama versions may not expose /api/ps; regular chat requests still load the model.
    return null;
  }
}

function friendlyMessage(error, settings = DEFAULT_SETTINGS) {
  const raw = String(error?.message || error || 'Unknown error');
  if (/model .* not found|model not found|pull model manifest/i.test(raw)) {
    return `The model "${settings.model}" is not registered in Ollama yet. Open the extracted Tazino package and run "Tazino Setup.exe" to download or import the model with the graphical assistant, then refresh the connection.`;
  }
  if (/failed to fetch|networkerror|load failed|fetch failed|econnrefused|connection refused|err_connection/i.test(raw)) {
    return 'Could not reach local Ollama. Open the Ollama app and leave it running. If connection permission was just changed, fully quit Ollama from its system tray, reopen it, and refresh Tazino.';
  }
  if (/context length|maximum context|too many tokens|exceeds the available context|context window|requires more than the context|prompt input length|numeric is out of range/i.test(raw)) {
    return 'The text is longer than the model\'s context window. Split it into shorter parts and try again.';
  }
  if (/out of memory|insufficient memory|not enough memory|\b503\b|overloaded|server busy/i.test(raw)) {
    return 'Ollama is busy or does not have enough memory. Wait a moment and try again.';
  }
  if (/timed out|timeout/i.test(raw)) {
    return 'The model may still be loading or your system may be busy. Keep Ollama open, wait a little longer, and try again.';
  }
  return `Translation failed: ${raw.slice(0, 420)}`;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = options.signal ? null : new AbortController();
  const signal = options.signal || controller.signal;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, { ...options, signal });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function capabilityKey(endpoint, model) {
  return `${endpoint}|${normalizeModelName(model)}`;
}

function chooseThinkingValue(values, defaultValue) {
  if (!Array.isArray(values)) return null;
  if (values.includes(true)) return true;
  const strings = values.filter(value => typeof value === 'string' && value.trim());
  if (!strings.length) return null;

  // Send named values exactly as Ollama advertises them.
  // High is the default quality/performance balance; max remains an explicit opt-in.
  const priority = ['high', 'medium', 'max', 'xhigh', 'low', 'enabled', 'on'];
  for (const level of priority) {
    const match = strings.find(value => value.trim().toLowerCase() === level);
    if (match) return match;
  }
  if (typeof defaultValue === 'string' && strings.includes(defaultValue)) return defaultValue;
  return strings[0];
}

async function fetchModelCapabilities(endpoint, model) {
  const key = capabilityKey(endpoint, model);
  // Hy-MT3 is a translation-only model and does not expose Ollama thinking controls.
  if (isHyMtModel(model)) {
    const capabilities = [];
    capabilitiesCache.set(key, { capabilities, thinkValue: null, at: Date.now() });
    return capabilities;
  }
  try {
    const response = await fetchWithTimeout(`${endpoint}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model })
    }, HEALTH_TIMEOUT_MS);
    if (!response.ok) {
      capabilitiesCache.delete(key);
      return null;
    }
    const data = await response.json();
    let capabilities = Array.isArray(data?.capabilities) ? [...data.capabilities] : null;
    let thinkValue = null;
    if (Array.isArray(data?.thinking?.values)) {
      thinkValue = chooseThinkingValue(data.thinking.values, data.thinking.default);
      capabilities = capabilities || [];
      if (thinkValue !== null && !capabilities.includes('thinking')) capabilities.push('thinking');
      if (thinkValue === null) capabilities = capabilities.filter(value => value !== 'thinking');
    } else if (capabilities) {
      thinkValue = capabilities.includes('thinking') ? true : null;
    }
    const modelProfile = classifyModelProfile(model, data);
    if (capabilities !== null || modelProfile.kind !== 'unknown') {
      capabilitiesCache.set(key, { capabilities: capabilities || [], thinkValue, modelProfile, at: Date.now() });
    } else {
      capabilitiesCache.delete(key);
    }
    return capabilities;
  } catch {
    return null;
  }
}

async function getModelCapabilities(endpoint, model) {
  const cached = capabilitiesCache.get(capabilityKey(endpoint, model));
  if (cached && Date.now() - cached.at < CAPABILITIES_TTL_MS) return cached.capabilities;
  return fetchModelCapabilities(endpoint, model);
}

function classifyModelProfile(model, metadata = {}) {
  if (isHyMtModel(model)) return { kind: 'translation-specialist', family: 'hy-mt3', supportsThinking: false, source: 'known-model' };
  const values = metadata?.thinking?.values;
  const supportsThinking = Array.isArray(values)
    ? values.some(value => value === true || (typeof value === 'string' && value.trim()))
    : Array.isArray(metadata?.capabilities) && metadata.capabilities.includes('thinking');
  const family = String(metadata?.details?.family || '').toLowerCase();
  const families = Array.isArray(metadata?.details?.families) ? metadata.details.families.map(v => String(v).toLowerCase()) : [];
  const architectures = Object.entries(metadata?.model_info || {})
    .filter(([key]) => /(?:^|\\.)architecture$/i.test(key)).map(([, value]) => String(value).toLowerCase());
  const familyText = [family, ...families, ...architectures].join(' ');
  if (/(?:nllb|m2m|madlad|marian|opus-mt|seamless)/i.test(familyText)) {
    return { kind: 'translation-specialist', family: family || families[0] || 'metadata', supportsThinking: false, source: 'model-metadata' };
  }
  if (supportsThinking) return { kind: 'reasoning', family: family || families[0] || 'unknown', supportsThinking: true, source: 'ollama-thinking-metadata' };
  if (family || families.length || architectures.length) return { kind: 'general-instruct', family: family || families[0] || 'unknown', supportsThinking: false, source: 'model-metadata' };
  return { kind: 'general-instruct', family: 'unknown', supportsThinking: false, source: 'safe-fallback' };
}

async function getModelProcessingProfile(endpoint, model) {
  const key = capabilityKey(endpoint, model);
  const cached = capabilitiesCache.get(key);
  if (cached && Date.now() - cached.at < CAPABILITIES_TTL_MS && cached.modelProfile) return cached.modelProfile;
  await getModelCapabilities(endpoint, model);
  return capabilitiesCache.get(key)?.modelProfile || classifyModelProfile(model);
}

function chooseProcessingLevel(profile, sourceText) {
  const source = String(sourceText || '').trim();
  const sentenceCount = (source.match(/[.!?؟。！？](?:[”’"')\]]*)?(?:\s|$)/g) || []).length;
  const complex = /\b(?:although|whereas|unless|despite|nevertheless|therefore|however|meanwhile|provided that|even though)\b/i.test(source) ||
    /(?:اگرچه|هرچند|بااین‌حال|درحالی‌که|بنابراین|مگراینکه)/.test(source) || /[«»“”‘’]/.test(source);
  // Processing effort is independent of model family and Thinking support.
  if (source.length >= 2400 || sentenceCount >= 12 || (source.length >= 1500 && complex)) return 'maximum';
  if (source.length >= 700 || sentenceCount >= 5 || complex) return 'intensive';
  if (source.length >= 100 || sentenceCount >= 2) return 'enhanced';
  return 'standard';
}

// Older Ollama builds do not report capabilities. In that case nothing is blocked.
async function getThinkingState(endpoint, model, wanted) {
  const capabilities = await getModelCapabilities(endpoint, model);
  const supported = capabilities ? capabilities.includes('thinking') : true;
  const cached = capabilitiesCache.get(capabilityKey(endpoint, model));
  const advertisedValue = supported ? (cached?.thinkValue ?? true) : null;
  return {
    supported,
    enabled: wanted === true && supported,
    value: wanted === true && supported ? advertisedValue : false
  };
}

async function getOllamaHealth() {
  const settings = await getSettings();
  const endpoint = cleanEndpoint(settings.endpoint);
  const emptyResult = { version: null, models: [], selectedModel: settings.model, selectedModelFound: false, capabilities: null };

  let versionResponse;
  try {
    versionResponse = await fetchWithTimeout(`${endpoint}/api/version`, { method: 'GET' }, HEALTH_TIMEOUT_MS);
  } catch (error) {
    return {
      ok: false,
      state: 'offline',
      message: error?.name === 'AbortError'
        ? 'Checking the connection took more than 7 seconds. Make sure Ollama is running and check again.'
        : friendlyMessage(error, settings),
      ...emptyResult
    };
  }
  if (!versionResponse.ok) {
    return {
      ok: false,
      state: 'server-error',
      message: `Ollama returned an unexpected response (${versionResponse.status}).`,
      ...emptyResult
    };
  }
  let versionData = {};
  try { versionData = await versionResponse.json(); } catch { /* version field is optional */ }
  const version = versionData.version || null;

  try {
    const tagsResponse = await fetchWithTimeout(`${endpoint}/api/tags`, { method: 'GET' }, HEALTH_TIMEOUT_MS);
    if (!tagsResponse.ok) throw new Error(`Ollama returned status ${tagsResponse.status}`);
    const tagsData = await tagsResponse.json();
    if (!tagsData || !Array.isArray(tagsData.models)) {
      throw new Error('Ollama returned an invalid model list.');
    }
    const models = tagsData.models.map(item => {
      if (!item || typeof item.name !== 'string' || !item.name.trim()) {
        throw new Error('Ollama returned an invalid model entry.');
      }
      return item.name;
    });
    const selectedModelFound = modelMatches(models, settings.model);
    const capabilities = selectedModelFound ? await getModelCapabilities(endpoint, settings.model) : null;
    const modelProfile = selectedModelFound ? await getModelProcessingProfile(endpoint, settings.model) : null;
    return {
      ok: true,
      state: selectedModelFound ? 'ready' : 'model-missing',
      message: selectedModelFound
        ? 'Ollama is connected and the selected model is available.'
        : `Ollama is running, but the model "${settings.model}" is not installed.`,
      version,
      models,
      selectedModel: settings.model,
      selectedModelFound,
      capabilities,
      modelProfile
    };
  } catch (error) {
    const detail = error?.name === 'AbortError' ? 'request timed out' : error.message;
    return {
      ok: true,
      state: 'tags-error',
      message: `Ollama is running but the model list could not be read (${detail}). If Ollama just started, wait a moment and refresh.`,
      version,
      models: [],
      selectedModel: settings.model,
      selectedModelFound: false,
      capabilities: null
    };
  }
}

async function preloadOllamaModel() {
  const settings = await getSettings();
  const endpoint = cleanEndpoint(settings.endpoint);
  const health = await getOllamaHealth();
  if (!health.ok || !health.selectedModelFound) throw userError(health.message);

  const timeoutMs = Math.max(600000, Number(settings.timeoutSeconds || DEFAULT_SETTINGS.timeoutSeconds) * 1000);
  let response;
  try {
    // An empty /api/generate request is the documented way to load a model into memory.
    response = await fetchWithTimeout(`${endpoint}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.model,
        prompt: '',
        stream: false,
        keep_alive: normalizeKeepAlive(settings.keepAlive),
        options: { num_ctx: getNumCtx(settings) }
      })
    }, timeoutMs);
  } catch (error) {
    if (error?.name === 'AbortError') throw userError('Loading the model took too long. Check Ollama and try again.');
    throw userError(friendlyMessage(error, settings));
  }

  if (!response.ok) {
    let detail = '';
    try { detail = (await response.json()).error || ''; } catch { /* ignore body parse failure */ }
    throw userError(friendlyMessage(new Error(detail || `HTTP ${response.status}`), settings));
  }
  return { ok: true, model: settings.model, keepAlive: settings.keepAlive };
}

// Strips inline thinking blocks from the stream, even when a tag is split across chunks.
function createThinkFilter(emit) {
  const OPEN = '<' + 'think' + '>';
  const CLOSE = '<' + '/' + 'think' + '>';
  let pending = '';
  let inThink = false;

  function drain(final) {
    let output = '';
    while (pending) {
      if (inThink) {
        const end = pending.indexOf(CLOSE);
        if (end === -1) {
          if (final) { pending = ''; break; }
          if (pending.length > CLOSE.length) pending = pending.slice(-CLOSE.length);
          break;
        }
        pending = pending.slice(end + CLOSE.length);
        inThink = false;
      } else {
        const start = pending.indexOf(OPEN);
        if (start === -1) {
          if (final) { output += pending; pending = ''; break; }
          if (pending.length > OPEN.length) {
            output += pending.slice(0, pending.length - OPEN.length);
            pending = pending.slice(-OPEN.length);
          }
          break;
        }
        output += pending.slice(0, start);
        pending = pending.slice(start + OPEN.length);
        inThink = true;
      }
    }
    if (output) emit(output);
  }

  return {
    push(chunk) {
      pending += chunk;
      drain(false);
    },
    flush() {
      drain(true);
    },
    flushVisible() {
      if (inThink) {
        pending = '';
        return;
      }

      // Keep only a suffix that could still become the start of a split <think> tag.
      // All preceding characters are definitely user-visible translation text.
      const maxPrefix = Math.min(pending.length, OPEN.length - 1);
      let retained = 0;
      for (let size = maxPrefix; size > 0; size--) {
        if (OPEN.startsWith(pending.slice(-size))) {
          retained = size;
          break;
        }
      }

      const visible = pending.slice(0, pending.length - retained);
      pending = '';
      if (visible) emit(visible);
    }
  };
}

function parseStreamLine(line, onChunk, onThinking) {
  const trimmed = line.trim();
  if (!trimmed) return { done: false };
  let item;
  try {
    item = JSON.parse(trimmed);
  } catch {
    throw userError('Ollama returned an invalid streaming response. Check your Ollama installation and try again.');
  }
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw userError('Ollama returned an invalid streaming response. Check your Ollama installation and try again.');
  }
  if (item.error) throw new Error(item.error);
  const message = item?.message || {};
  if (typeof message.thinking === 'string' && message.thinking) onThinking?.(message.thinking);
  if (typeof message.content === 'string' && message.content) onChunk(message.content);
  return { done: Boolean(item?.done), doneReason: item?.done_reason || null,
    promptEvalCount: Number.isFinite(item?.prompt_eval_count) ? item.prompt_eval_count : null,
    evalCount: Number.isFinite(item?.eval_count) ? item.eval_count : null };
}

function estimateTokens(text) {
  // Conservative estimate: Persian and mixed text need more tokens per character.
  return Math.ceil(String(text || '').length / 2.6);
}

// Leaves enough room in the context window for the source, the instructions and the answer.
function fitOutputTokens(settings, instruction, text, maxOutputTokens = Infinity, referenceContext = '') {
  const requested = getMaxOutputTokens(settings);
  const preferred = Number.isFinite(requested) && requested > 0
    ? Math.floor(requested)
    : DEFAULT_SETTINGS.maxTokens;
  const promptTokens = estimateTokens(instruction) + estimateTokens(text) + estimateTokens(referenceContext) + 64;
  const available = getNumCtx(settings) - promptTokens - 128;
  if (available < 128) {
    throw userError('This text leaves too little room for a complete translation in the model context. Select a shorter part and try again.');
  }
  const ceiling = Number.isFinite(maxOutputTokens) && maxOutputTokens > 0
    ? Math.floor(maxOutputTokens)
    : Infinity;
  return Math.min(preferred, Math.floor(available), ceiling);
}

async function streamSinglePart(text, context, externalSignal, emit, onThinking, requestOptions = {}) {
  const { endpoint, settings, target } = context;
  const thinkEnabled = settings.think === true;
  const thoughtSink = thinkEnabled && typeof onThinking === 'function' ? onThinking : null;
  const hyMt = isHyMtModel(settings.model);
  const mayUseThinkField = settings.thinkSupported !== false && !hyMt;
  // Hy-MT3 gets its task instruction and source in one user message, matching
  // Tencent's documented inference format. Other models keep the system prompt.
  const modelProfile = context.processingProfile || classifyModelProfile(settings.model);
  const processingLevel = requestOptions.processingLevel || chooseProcessingLevel(modelProfile, text);
  const instruction = requestOptions.instruction || getTranslationInstruction(settings.model, target, processingLevel);
  const messages = requestOptions.messages || buildTranslationMessages(
    settings.model, target, text, context.previousTranslation || '', context.previousSource || '', processingLevel
  );
  const outputCeiling = Number.isFinite(requestOptions.maxOutputTokens) && requestOptions.maxOutputTokens > 0
    ? Math.floor(requestOptions.maxOutputTokens) : (hyMt ? HY_MT3_MAX_OUTPUT_TOKENS : Infinity);
  // Review/correction messages already contain their source, draft, and feedback.
  // Count that assembled prompt once instead of double-counting the source argument.
  const budgetInstruction = requestOptions.messages
    ? messages.map(message => String(message.content || '')).join('\n\n') : instruction;
  const budgetText = requestOptions.messages ? '' : text;
  const budgetContext = requestOptions.messages ? '' :
    [context.previousSource || '', context.previousTranslation || ''].filter(Boolean).join('\n');
  const buildBody = useThinkField => {
    const body = {
      model: settings.model || DEFAULT_SETTINGS.model,
      messages,
      stream: true,
      keep_alive: normalizeKeepAlive(settings.keepAlive),
      options: {
        // Match Tencent's published Hy-MT3 1.8B/7B inference settings.
        temperature: Number.isFinite(requestOptions.temperature) ? requestOptions.temperature : (hyMt ? 0.7 : Number(settings.temperature ?? DEFAULT_SETTINGS.temperature)),
        ...(hyMt ? { top_p: 0.6, top_k: 20, repeat_penalty: 1.05 } : {}),
        num_ctx: getNumCtx(settings),
        num_predict: fitOutputTokens(
          settings,
          budgetInstruction,
          budgetText,
          outputCeiling,
          budgetContext
        )
      }
    };
    if (useThinkField && mayUseThinkField && requestOptions.allowThinking !== false) body.think = settings.thinkValue ?? thinkEnabled;
    return body;
  };

  const requestController = new AbortController();
  const abortFromCaller = () => requestController.abort();
  if (externalSignal?.aborted) requestController.abort();
  else externalSignal?.addEventListener('abort', abortFromCaller, { once: true });

  // Inactivity timeout: the timer restarts whenever the model sends more output.
  let timedOut = false;
  const timeoutMs = Number(settings.timeoutSeconds || DEFAULT_SETTINGS.timeoutSeconds) * 1000;
  let idleTimer = null;
  const armIdleTimer = () => {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = true;
      requestController.abort();
    }, timeoutMs);
  };
  armIdleTimer();

  let fullText = '';
  let started = false;
  let doneReason = null;
  let streamCompleted = false;
  let promptEvalCount = 0;
  let evalCount = 0;
  let requestStartedAt = 0;
  const thinkFilter = createThinkFilter(rawChunk => {
    let chunk = TAZINO_TEXT.normalizeDigits(rawChunk);
    if (!started) {
      chunk = chunk.replace(/^\s+/, '');
      if (!chunk) return;
      started = true;
    }
    fullText += chunk;
    emit(chunk);
  });

  try {
    let response = null;
    // Unsupported models never receive the optional field. Older compatible models
    // may reject it, so supported/unknown models get one retry without it.
    const thinkAttempts = mayUseThinkField ? [true, false] : [false];
    for (const useThinkField of thinkAttempts) {
      armIdleTimer();
      if (context.processingStats) context.processingStats.inferenceCalls++;
      requestStartedAt = Date.now();
      response = await fetch(`${endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildBody(useThinkField)),
        signal: requestController.signal
      });
      if (response.ok) break;
      let detail = '';
      try {
        const payload = await response.json();
        detail = payload.error || JSON.stringify(payload);
      } catch {
        try { detail = (await response.text()).slice(0, 300); } catch { /* no body */ }
      }
      if (useThinkField && response.status === 400 && /think/i.test(detail)) continue;
      throw userError(friendlyMessage(new Error(detail || `HTTP ${response.status}`), settings));
    }
    if (!response?.ok) throw userError('Ollama did not accept the translation request.');
    if (!response.body) throw userError('Ollama did not return a streaming response. Check your Ollama installation and try again.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    const receiveLine = line => {
      const result = parseStreamLine(line, chunk => {
        armIdleTimer();
        thinkFilter.push(chunk);
      }, thoughtSink ? thought => {
        armIdleTimer();
        thoughtSink(thought);
      } : null);
      if (result.done) streamCompleted = true;
      if (result.doneReason) doneReason = result.doneReason;
      if (Number.isFinite(result.promptEvalCount)) promptEvalCount += result.promptEvalCount;
      if (Number.isFinite(result.evalCount)) evalCount += result.evalCount;
    };

    try {
      while (true) {
        if (requestController.signal.aborted) throw abortError();
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) receiveLine(line);
      }
      buffer += decoder.decode();
      if (buffer.trim()) receiveLine(buffer);
      thinkFilter.flush();
      if (!streamCompleted) {
        throw userError('Ollama ended the response before confirming that the translation was complete. Please try again.');
      }
    } finally {
      try { reader.releaseLock(); } catch { /* already released */ }
    }

    if (!fullText.trim()) throw userError('The model returned an empty response. Check the model and Ollama status.');
    if (context.processingStats) {
      context.processingStats.promptTokens += promptEvalCount;
      context.processingStats.outputTokens += evalCount;
      if (requestStartedAt) context.processingStats.elapsedMs += Date.now() - requestStartedAt;
    }
    return { text: fullText, doneReason, promptEvalCount, evalCount };
  } catch (error) {
    // Preserve visible text held back for split-tag detection without exposing
    // an unfinished or partially received <think> block.
    thinkFilter.flushVisible();
    if (externalSignal?.aborted) throw abortError();
    if (timedOut) throw userError('The model may still be loading or your system may be busy. Keep Ollama open, wait a little longer, and try again.', 'timeout');
    if (error?.name === 'AbortError') throw error;
    if (error?.userFacing) throw error;
    throw userError(friendlyMessage(error, settings));
  } finally {
    clearTimeout(idleTimer);
    externalSignal?.removeEventListener('abort', abortFromCaller);
  }
}

function isCompleteTranslationResult(result) {
  return Boolean(
    result &&
    typeof result.text === 'string' &&
    result.text.trim() &&
    result.doneReason !== 'length'
  );
}

function areBoldMarkersBalanced(text) {
  const stack = [];
  const pattern = /⟦(\/?)TZB(\d+)⟧/g;
  let match;
  while ((match = pattern.exec(String(text || ''))) !== null) {
    const id = match[2];
    if (match[1]) {
      if (stack.pop() !== id) return false;
    } else {
      stack.push(id);
    }
  }
  return stack.length === 0;
}

function getBoldMarkerSequence(text) {
  return Array.from(String(text || '').matchAll(/⟦\/?TZB\d+⟧/g), match => match[0]);
}

function areBoldMarkersPreserved(sourceParts, translatedText) {
  const expected = sourceParts.flatMap(part => getBoldMarkerSequence(part.text));
  const actual = getBoldMarkerSequence(translatedText);
  return expected.length === actual.length && expected.every((marker, index) => marker === actual[index]);
}

function shouldRetrySmaller(error, text, depth) {
  if (depth >= 8 || text.length < 128) return false;
  if (error?.name === 'AbortError') return false;
  if (error?.code === 'input-limit') return false;
  return error?.message === 'The model output reached its limit.' ||
    /text is longer than the model.?s context window|too little room for a complete translation|context length|maximum context|too many tokens|exceeds the available context|context window|prompt input length/i.test(String(error?.message || ''));
}

function isLikelyInstructionLeak(source, candidate) {
  const src = String(source || '').toLowerCase(), out = String(candidate || '').toLowerCase();
  return [
    'translate clear common nouns by meaning',
    'you are a strict bilingual translation quality reviewer',
    'translate the following text into persian',
    'translate the following text into english',
    "translate the user's text into natural, fluent persian",
    "translate the user's text into natural, fluent english",
    'عبارات را با استفاده از جمله کامل',
    'حروف بزرگ‌نویسی سرنخ است',
    'فقط ترجمه را بازگردانید',
    'اصطلاحات توصیفی معمولی'
  ].some(signature => out.includes(signature) && !src.includes(signature));
}
function isSafeTranslationCandidate(source, candidate) {
  return typeof candidate === 'string' && candidate.trim() && !isLikelyInstructionLeak(source, candidate) &&
    areBoldMarkersBalanced(candidate) && areBoldMarkersPreserved([{ text: source }], candidate);
}
function isReviewPass(value) { return /^\s*PASS[.\s]*$/i.test(String(value || '')); }
function isActionableReview(value) {
  return /^\s*(?:(?:\d{1,2}[.)])|[-*•]\s+|(?:ISSUE|ERROR|CORRECTION|FINDING|CRITICAL ISSUE)\s*:)/i.test(String(value || ''));
}

async function runQualityPass(text, draft, context, signal, level) {
  if (level !== 'intensive' && level !== 'maximum') return draft;
  const model = context.settings.model;
  const isolated = { ...context, previousTranslation: '', previousSource: '' };
  const stats = context.processingStats;
  let review = '';
  try {
    const messages = buildQualityCheckMessages(model, context.target, 'review', text, draft);
    const response = await streamSinglePart(text, isolated, signal, chunk => { review += chunk; }, null, {
      messages, instruction: messages.map(m => m.content).join('\n'), maxOutputTokens: 512, temperature: 0.1
    });
    if (response.doneReason === 'length' || !review.trim() || review.length > 1400) {
      if (stats) stats.reviewOutcomes.push(!review.trim() ? 'empty' : 'inconclusive');
      return draft;
    }
    if (isReviewPass(review)) {
      if (stats) stats.reviewOutcomes.push('pass');
      if (level !== 'maximum') return draft;
      let check = '';
      try {
        const verify = buildQualityCheckMessages(model, context.target, 'verify', text, draft);
        const result = await streamSinglePart(text, isolated, signal, chunk => { check += chunk; }, null, {
          messages: verify, instruction: verify.map(m => m.content).join('\n'), maxOutputTokens: 384, temperature: 0.05
        });
        if (result.doneReason !== 'length' && isReviewPass(check)) {
          if (stats) stats.verificationOutcomes.push('pass-original');
          return draft;
        }
        if (!/^\s*CRITICAL ISSUE:/i.test(check)) {
          if (stats) stats.verificationOutcomes.push('not-confirmed');
          return draft;
        }
        review = check;
      } catch (error) {
        if (signal?.aborted) throw abortError();
        if (stats) stats.verificationOutcomes.push('verification-error');
        return draft;
      }
    } else {
      if (!isActionableReview(review)) {
        if (stats) stats.reviewOutcomes.push('inconclusive');
        return draft;
      }
      if (stats) stats.reviewOutcomes.push('findings');
    }
  } catch (error) {
    if (signal?.aborted) throw abortError();
    if (stats) stats.reviewOutcomes.push('review-error');
    return draft;
  }

  let revised = '';
  try {
    const messages = buildQualityCheckMessages(model, context.target, 'correct', text, draft, review.trim());
    const result = await streamSinglePart(text, isolated, signal, chunk => { revised += chunk; }, null, {
      messages, instruction: messages.map(m => m.content).join('\n'), temperature: 0.15
    });
    if (result.doneReason === 'length' || !isSafeTranslationCandidate(text, revised)) {
      if (stats) stats.revisionOutcomes.push('rejected');
      return draft;
    }
    if (stats) stats.revisionOutcomes.push('candidate');
  } catch (error) {
    if (signal?.aborted) throw abortError();
    if (stats) stats.revisionOutcomes.push('revision-error');
    return draft;
  }

  if (level === 'maximum') {
    let check = '';
    try {
      const verify = buildQualityCheckMessages(model, context.target, 'verify', text, revised);
      const result = await streamSinglePart(text, isolated, signal, chunk => { check += chunk; }, null, {
        messages: verify, instruction: verify.map(m => m.content).join('\n'), maxOutputTokens: 384, temperature: 0.05
      });
      if (result.doneReason !== 'length' && isReviewPass(check)) {
        if (stats) stats.verificationOutcomes.push('pass-revision');
        return revised;
      }
      if (stats) stats.verificationOutcomes.push('not-confirmed');
      return draft;
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (stats) stats.verificationOutcomes.push('verification-error');
      return draft;
    }
  }
  return revised;
}

async function translatePartAdaptively(text, context, signal, onThinking, depth = 0) {
  if (signal?.aborted) throw abortError();
  const oldTranslation = String(context.previousTranslation || '');
  const oldSource = String(context.previousSource || '');
  let buffered = '';
  try {
    const profile = context.processingProfile || classifyModelProfile(context.settings.model);
    const level = chooseProcessingLevel(profile, text);
    if (context.processingStats) context.processingStats.levels[level]++;
    const result = await streamSinglePart(text, context, signal, chunk => { buffered += chunk; }, onThinking, { processingLevel: level });
    if (result.doneReason === 'length') {
      const limited = userError('The model output reached its limit.');
      if (!shouldRetrySmaller(limited, text, depth)) throw userError('The model repeatedly reached its output limit. The translation could not be completed safely.');
      throw limited;
    }
    if (!buffered.trim()) throw userError('The model returned an empty response. Check the model and Ollama status.');
    if (isLikelyInstructionLeak(text, buffered)) {
      throw userError('The model returned its translation instructions instead of a translation. That output was withheld; try again or select another model.');
    }
    buffered = await runQualityPass(text, buffered, context, signal, level);
    if (!isSafeTranslationCandidate(text, buffered)) throw userError('The model changed, removed, duplicated, or reordered a bold-format marker. This part was withheld.');
    context.previousTranslation = ((oldTranslation ? oldTranslation + '\n' : '') + buffered.replace(/⟦\/?TZB\d+⟧/g, '')).slice(-1200);
    context.previousSource = ((oldSource ? oldSource + '\n' : '') + text.replace(/⟦\/?TZB\d+⟧/g, '')).slice(-1200);
    return buffered;
  } catch (error) {
    context.previousTranslation = oldTranslation;
    context.previousSource = oldSource;
    if (!shouldRetrySmaller(error, text, depth)) throw error;
    const smaller = buildTranslationParts(text, Math.max(64, Math.floor(text.length / 2)));
    if (smaller.length < 2 || smaller.some(part => part.text.length >= text.length)) {
      throw userError('The model cannot fit even a smaller part of this text in its context. No incomplete translation was added.');
    }
    const retry = { ...context, previousTranslation: oldTranslation, previousSource: oldSource };
    let combined = smaller[0]?.joiner || '';
    for (let i = 0; i < smaller.length; i++) {
      if (signal?.aborted) throw abortError();
      if (i > 0) combined += smaller[i].joiner || '';
      combined += await translatePartAdaptively(smaller[i].text, retry, signal, onThinking, depth + 1);
    }
    context.previousTranslation = retry.previousTranslation;
    context.previousSource = retry.previousSource;
    return combined;
  }
}

async function streamTranslation(text, settings, targetLanguage, externalSignal, onChunk, events = {}) {
  const target = normalizeTarget(targetLanguage);
  const source = normalizeSourceText(text);
  if (!source.trim()) throw userError('No text to translate.');

  const endpoint = cleanEndpoint(settings.endpoint);
  const parts = buildTranslationParts(source, getMaxChunkChars(settings, target));
  if (!parts.length) throw userError('No text to translate.');
  const total = parts.length;
  const translatedParts = [];
  const translationContext = {
    endpoint, settings, target,
    processingProfile: settings.processingProfile || classifyModelProfile(settings.model),
    previousTranslation: '', previousSource: '',
    processingStats: { inferenceCalls: 0, promptTokens: 0, outputTokens: 0, elapsedMs: 0,
      levels: { standard: 0, enhanced: 0, intensive: 0, maximum: 0 },
      reviewOutcomes: [], revisionOutcomes: [], verificationOutcomes: [] }
  };

  for (let index = 0; index < parts.length; index++) {
    if (externalSignal?.aborted) throw abortError();
    if (typeof events.onProgress === 'function') events.onProgress(index + 1, total);
    const translated = await translatePartAdaptively(
      parts[index].text,
      translationContext,
      externalSignal,
      events.onThinking || null
    );
    // Validate this complete source part before publishing it to the UI. A later
    // final-output check alone would be too late because the chunk is already visible.
    if (!areBoldMarkersBalanced(translated) || !areBoldMarkersPreserved([parts[index]], translated)) {
      throw userError('The model changed, removed, duplicated, or reordered a bold-format marker. This part was withheld to preserve the original emphasis.');
    }
    translatedParts.push(translated);
    // Publish only verified-complete chunks. Failed/limited partial output is never exposed.
    if (parts[index].joiner) onChunk(parts[index].joiner);
    onChunk(translated);
  }

  const finalText = translatedParts.reduce((output, partText, index) =>
    output + (index === 0 ? (parts[index].joiner || '') : (parts[index].joiner || '')) + partText, '');
  if (!finalText.trim()) throw userError('The model returned an empty response. Check the model and Ollama status.');
  if (!areBoldMarkersBalanced(finalText) || !areBoldMarkersPreserved(parts, finalText)) {
    throw userError('The model changed, removed, duplicated, or reordered a bold-format marker. The translation was not finalized to avoid losing the original emphasis.');
  }
  return { text: finalText, doneReason: 'stop', parts: total, processing: { ...translationContext.processingStats } };
}

async function sendToFrame(tabId, frameId, message) {
  return chrome.tabs.sendMessage(tabId, message, { frameId });
}

async function runFrameTranslation(tabId, text, targetLanguage, auto = true) {
  await storageMigrationReady;
  const cleanSource = normalizeSourceText(text);
  if (!cleanSource) return;
  // Render in the top document so the panel is never clipped by a small iframe.
  const displayFrameId = 0;
  const key = String(tabId);
  const previous = activeTabRequests.get(key);
  if (previous) previous.controller.abort();

  const controller = new AbortController();
  const requestId = crypto.randomUUID();
  const requestRecord = { controller, requestId };
  activeTabRequests.set(key, requestRecord);
  const isCurrent = () => activeTabRequests.get(key) === requestRecord;
  let settings = DEFAULT_SETTINGS;
  let frameSendQueue = Promise.resolve();
  let sendFrame = null;

  try {
    settings = await getSettings();
    if (!isCurrent()) return;
    const endpoint = cleanEndpoint(settings.endpoint);
    const requested = normalizeTarget(targetLanguage || settings.targetLanguage);
    const target = resolveTargetLanguage(cleanSource, requested, auto !== false);
    const parts = countParts(cleanSource, target);
    const thinking = await getThinkingState(endpoint, settings.model, settings.think);
    if (!isCurrent()) return;
    const modelProfile = await getModelProcessingProfile(endpoint, settings.model);
    const effectiveSettings = {
      ...settings,
      think: thinking.enabled,
      thinkSupported: thinking.supported,
      thinkValue: thinking.value,
      processingProfile: modelProfile
    };
    const startMessage = {
      type: 'TAZINO_TRANSLATE_START',
      requestId,
      text: cleanSource,
      target,
      model: effectiveSettings.model,
      parts,
      think: effectiveSettings.think,
      thinkSupported: thinking.supported
    };

    try {
      await sendToFrame(tabId, displayFrameId, startMessage);
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId, frameIds: [displayFrameId] },
        files: ['migration.js', 'content.js']
      });
      if (!isCurrent()) return;
      await sendToFrame(tabId, displayFrameId, startMessage);
    }
    if (!isCurrent()) return;

    sendFrame = message => {
      const queued = frameSendQueue.then(async () => {
        if (isCurrent()) await sendToFrame(tabId, displayFrameId, message);
      });
      frameSendQueue = queued.catch(() => {});
      return frameSendQueue;
    };
    const loaded = await isSelectedModelLoaded(effectiveSettings);
    if (!isCurrent()) return;
    if (loaded === false) await sendFrame({ type: 'TAZINO_TRANSLATE_STATUS', requestId, status: 'warming' });
    const result = await streamTranslation(cleanSource, effectiveSettings, target, controller.signal, chunk => {
      sendFrame({ type: 'TAZINO_TRANSLATE_CHUNK', requestId, chunk });
    }, {
      onProgress: (part, total) => {
        sendFrame({ type: 'TAZINO_TRANSLATE_PROGRESS', requestId, part, total });
      },
      onThinking: chunk => {
        sendFrame({ type: 'TAZINO_TRANSLATE_THINKING', requestId, chunk });
      }
    });
    await frameSendQueue;
    if (!isCurrent()) return;

    let historySaved = false;
    if (isCompleteTranslationResult(result)) {
      try { await addToHistory(cleanSource, target, result.text); historySaved = true; }
      catch (historyError) { console.warn('Tazino translation completed but history could not be saved.', historyError); }
    }
    if (!isCurrent()) return;

    await sendFrame({
      type: 'TAZINO_TRANSLATE_DONE',
      requestId,
      translation: result.text,
      doneReason: result.doneReason,
      target,
      parts: result.parts,
      historySaved
    });
  } catch (error) {
    if (error?.name !== 'AbortError' && isCurrent()) {
      const message = error?.userFacing ? error.message : friendlyMessage(error, settings);
      const errorMessage = {
        type: 'TAZINO_TRANSLATE_ERROR',
        requestId,
        error: message || 'Unknown error',
        code: error?.code || null
      };
      if (sendFrame) await sendFrame(errorMessage);
      else await sendToFrame(tabId, displayFrameId, errorMessage).catch(() => {});
    }
  } finally {
    if (isCurrent()) activeTabRequests.delete(key);
  }
}

async function buildContextMenuTitle() {
  try {
    const settings = await getSettings();
    return normalizeTarget(settings.targetLanguage) === 'en'
      ? 'Translate selection to English'
      : 'Translate selection to Persian';
  } catch {
    return 'Translate selection';
  }
}

let menuQueue = Promise.resolve();

function createContextMenu() {
  if (!chrome.contextMenus?.removeAll || !chrome.contextMenus?.create) return;
  menuQueue = menuQueue.then(async () => {
    const title = await buildContextMenuTitle();
    await new Promise(resolve => {
      chrome.contextMenus.removeAll(() => {
        void chrome.runtime.lastError;
        chrome.contextMenus.create({
          id: MENU_ID,
          title,
          contexts: ['selection']
        }, () => {
          void chrome.runtime.lastError;
          resolve();
        });
      });
    });
  }).catch(() => {});
}

function clearPersistedHistory() {
  return queueHistoryOp(async () => {
    await storageMigrationReady;
    const store = getHistoryStore();
    if (!store?.remove) throw new Error('History storage is unavailable.');
    await store.remove([HISTORY_KEY, 'tarjomanHistory']);
    // Remove any leftover copy from builds that stored history in session storage.
    if (chrome.storage?.session?.remove) await chrome.storage.session.remove(HISTORY_KEY).catch(() => {});
  });
}

chrome.runtime.onInstalled.addListener(() => {
  createContextMenu();
});

chrome.runtime.onStartup.addListener(() => {
  createContextMenu();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.targetLanguage) createContextMenu();
});

chrome.tabs.onRemoved.addListener(tabId => {
  const key = String(tabId);
  const active = activeTabRequests.get(key);
  if (active) active.controller.abort();
  activeTabRequests.delete(key);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status !== 'loading') return;
  const key = String(tabId);
  const active = activeTabRequests.get(key);
  if (active) active.controller.abort();
  activeTabRequests.delete(key);
});

// Runs inside the page via chrome.scripting.executeScript, so it must stay self-contained.
// Unlike chrome.contextMenus info.selectionText, DOM selection keeps line breaks,
// paragraph breaks, indentation, and text longer than Chromium's menu truncation limit.
function readSelectionInPage() {
  const readFromRoot = root => {
    const active = root?.activeElement;
    if (active?.shadowRoot) {
      const nested = readFromRoot(active.shadowRoot);
      if (nested) return nested;
    }
    if (active && typeof active.selectionStart === 'number' && typeof active.selectionEnd === 'number' && active.selectionEnd > active.selectionStart) {
      try {
        const text = String(active.value || '').slice(active.selectionStart, active.selectionEnd);
        if (text.trim()) return text;
      } catch { /* input type does not support text selection */ }
    }
    const selection = typeof root?.getSelection === 'function' ? root.getSelection() : window.getSelection?.();
    const pageText = selection ? selection.toString() : '';
    if (pageText.trim()) {
      try {
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const common = range.commonAncestorContainer;
          const nodes = [];
          if (common.nodeType === 3) nodes.push(common);
          else {
            const walker = (root.ownerDocument || root).createTreeWalker(common, 4);
            let node;
            while ((node = walker.nextNode())) nodes.push(node);
          }
          const segments = [];
          for (const node of nodes) {
            try { if (!range.intersectsNode(node)) continue; } catch { continue; }
            const start = node === range.startContainer ? range.startOffset : 0;
            const end = node === range.endContainer ? range.endOffset : node.nodeValue.length;
            if (end <= start) continue;
            const value = node.nodeValue.slice(start, end);
            let bold = false;
            let element = node.parentElement;
            while (element) {
              const tag = String(element.tagName || '').toLowerCase();
              const weight = window.getComputedStyle(element).fontWeight;
              if (tag === 'b' || tag === 'strong' || weight === 'bold' || Number.parseInt(weight, 10) >= 600) {
                bold = true;
                break;
              }
              if (element === common) break;
              element = element.parentElement;
            }
            segments.push({ value, bold });
          }
          if (segments.length) {
            const mapped = [];
            let cursor = 0;
            let exactMapping = true;
            for (const segment of segments) {
              const index = pageText.indexOf(segment.value, cursor);
              if (index < 0) { exactMapping = false; break; }
              if (index > cursor) mapped.push({ value: pageText.slice(cursor, index), bold: false });
              mapped.push(segment);
              cursor = index + segment.value.length;
            }
            if (exactMapping) {
              if (cursor < pageText.length) mapped.push({ value: pageText.slice(cursor), bold: false });
              let marked = '';
              let activeBold = false;
              let markerId = 0;
              for (const segment of mapped) {
                if (segment.bold && !activeBold) {
                  marked += '⟦TZB' + markerId + '⟧';
                  activeBold = true;
                } else if (!segment.bold && activeBold) {
                  marked += '⟦/TZB' + markerId + '⟧';
                  markerId++;
                  activeBold = false;
                }
                marked += segment.value;
              }
              if (activeBold) marked += '⟦/TZB' + markerId + '⟧';
              if (markerId || activeBold) return marked;
            }
          }
        }
      } catch { /* If exact range mapping is unavailable, retain the original plain selection. */ }
      return pageText;
    }

    // Only scan other fields after checking the page selection. A blurred input can
    // retain an old selection and must not override text the user selected on the page.
    try {
      for (const field of root?.querySelectorAll?.('input, textarea') || []) {
        if (typeof field.selectionStart === 'number' && typeof field.selectionEnd === 'number' && field.selectionEnd > field.selectionStart) {
          try {
            const text = String(field.value || '').slice(field.selectionStart, field.selectionEnd);
            if (text.trim()) return text;
          } catch { /* skip unsupported input types */ }
        }
      }
    } catch { /* ignore */ }
    return '';
  };
  return readFromRoot(document);
}

async function resolveContextSelection(tabId, info) {
  const frameId = Number.isInteger(info.frameId) ? info.frameId : 0;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, frameIds: [frameId] },
      func: readSelectionInPage
    });
    const text = typeof results?.[0]?.result === 'string' ? results[0].result : '';
    if (text.trim()) return text;
  } catch { /* restricted frame; try allFrames or info.selectionText */ }
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: readSelectionInPage
    });
    const best = (results || [])
      .filter(item => typeof item.result === 'string' && item.result.trim())
      .sort((a, b) => b.result.length - a.result.length)[0];
    if (best) return best.result;
  } catch { /* restricted pages and built-in PDF viewers fall back below */ }
  return String(info.selectionText || '');
}

if (chrome.contextMenus?.onClicked?.addListener) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== MENU_ID || !tab?.id) return;
    (async () => {
      const selectedText = await resolveContextSelection(tab.id, info);
      if (!selectedText.trim()) return;
      const settings = await getSettings();
      await runFrameTranslation(tab.id, selectedText, settings.targetLanguage, true);
    })().catch(() => {
      // Ignore restricted tab or storage errors on context-menu click.
    });
  });
}

if (chrome.commands?.onCommand?.addListener) {
  chrome.commands.onCommand.addListener(command => {
    if (command !== 'translate-selection') return;
    (async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (!tab?.id) return;
      let results;
      try {
        results = await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          func: readSelectionInPage
        });
      } catch {
        results = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readSelectionInPage });
      }
      const selected = (results || [])
        .filter(item => typeof item.result === 'string' && item.result.trim())
        .sort((a, b) => b.result.length - a.result.length)[0];
      if (selected) {
        const settings = await getSettings();
        await runFrameTranslation(tab.id, selected.result, settings.targetLanguage, true);
      }
    })().catch(() => {
      // Restricted browser pages cannot be scripted; Chrome keeps those pages protected.
    });
  });
}

chrome.runtime.onConnect.addListener(port => {
  if (port.name !== 'tazino-translation') return;
  let controller = null;
  let requestNumber = 0;
  let disconnected = false;

  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    disconnected = true;
    controller?.abort();
  });

  const safePost = message => {
    if (disconnected) return false;
    try {
      port.postMessage(message);
      return true;
    } catch {
      disconnected = true;
      controller?.abort();
      return false;
    }
  };

  port.onMessage.addListener(async message => {
    if (message?.type === 'cancel') {
      controller?.abort();
      return;
    }
    if (message?.type !== 'translate') return;

    controller?.abort();
    controller = new AbortController();
    const thisController = controller;
    const currentRequest = ++requestNumber;
    let settings = DEFAULT_SETTINGS;
    try {
      settings = await getSettings();
      if (controller !== thisController || disconnected) return;
      const endpoint = cleanEndpoint(settings.endpoint);
      const source = normalizeSourceText(message.text);
      if (!source) return;
      const requested = message.target || settings.targetLanguage;
      const target = resolveTargetLanguage(source, requested, message.auto !== false);
      const parts = countParts(source, target);
      const thinking = await getThinkingState(endpoint, settings.model, settings.think);
      if (controller !== thisController || disconnected) return;
      const effectiveSettings = {
      ...settings,
      think: thinking.enabled,
      thinkSupported: thinking.supported,
      thinkValue: thinking.value
    };
      safePost({ type: 'start', requestNumber: currentRequest, target, parts });
      const loaded = await isSelectedModelLoaded(effectiveSettings);
      if (controller !== thisController || disconnected) return;
      if (loaded === false) safePost({ type: 'status', requestNumber: currentRequest, status: 'warming' });
      const result = await streamTranslation(source, effectiveSettings, target, thisController.signal, chunk => {
        if (controller === thisController) safePost({ type: 'chunk', requestNumber: currentRequest, chunk });
      }, {
        onProgress: (part, total) => {
          if (controller === thisController) safePost({ type: 'progress', requestNumber: currentRequest, part, total });
        },
        onThinking: chunk => {
          if (controller === thisController) safePost({ type: 'thinking', requestNumber: currentRequest, chunk });
        }
      });
      if (controller === thisController) {
        let historySaved = false;
        if (isCompleteTranslationResult(result)) {
          try { await addToHistory(source, target, result.text); historySaved = true; }
          catch (historyError) { console.warn('Tazino translation completed but history could not be saved.', historyError); }
        }
        // A newer message can replace this request while history storage is pending.
        if (controller !== thisController || disconnected) return;
        safePost({
          type: 'done',
          requestNumber: currentRequest,
          translation: result.text,
          doneReason: result.doneReason,
          target,
          parts: result.parts,
          historySaved
        });
      }
    } catch (error) {
      if (error?.name !== 'AbortError' && controller === thisController) {
        safePost({
          type: 'error',
          requestNumber: currentRequest,
          error: error?.userFacing ? error.message : friendlyMessage(error, settings),
          code: error?.code || null
        });
      }
    }
  });
});

function getHistoryStore() {
  return chrome.storage?.local || null;
}

function estimateHistoryEntryBytes(entry) {
  const serialized = JSON.stringify(entry);
  return typeof TextEncoder === 'function'
    ? new TextEncoder().encode(serialized).length
    : serialized.length * 2;
}

function pruneExpiredHistory(history) {
  // History has no age-based expiry; only the 5 MB rolling size limit applies.
  return history;
}

function fitHistoryToStorageBudget(history) {
  const newestFirst = [...history].sort((a, b) => Number(b.ts) - Number(a.ts));
  const kept = [];
  let usedBytes = 2;
  for (const entry of newestFirst) {
    const entryBytes = estimateHistoryEntryBytes(entry) + (kept.length ? 1 : 0);
    // Keep a contiguous newest-first history: once an entry no longer fits,
    // every remaining entry is older and must be evicted as well.
    if (usedBytes + entryBytes > HISTORY_STORAGE_LIMIT_BYTES) break;
    kept.push(entry);
    usedBytes += entryBytes;
  }
  return kept;
}

function normalizeHistoryEntry(item, index) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const text = typeof item.text === 'string' ? item.text : '';
  const translation = typeof item.translation === 'string' ? item.translation : '';
  if (!text.trim() || !translation.trim()) return null;
  const id = typeof item.id === 'string' && item.id
    ? item.id
    : `legacy-${Number(item.ts) || 0}-${index}`;
  return {
    id,
    text,
    target: normalizeTarget(item.target),
    translation,
    ts: Number(item.ts) || 0
  };
}

function createHistoryId() {
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function readHistoryRaw() {
  await storageMigrationReady;
  const store = getHistoryStore();
  if (!store) return [];
  let data;
  try {
    data = await store.get(HISTORY_KEY);
  } catch (error) {
    throw new Error('Could not read persistent translation history.', { cause: error });
  }

  const raw = data?.[HISTORY_KEY];
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  // Clock changes can leave persisted entries dated in the future. Normalize those
  // timestamps before sorting so a newly saved translation can still be newest.
  const newestFirst = raw.map(normalizeHistoryEntry).filter(Boolean)
    .sort((a, b) => b.ts - a.ts)
    .map(item => item.ts > now ? { ...item, ts: now } : item);
  const seen = new Set();
  const unique = newestFirst.filter(item => {
    const identity = JSON.stringify([item.target, item.text]);
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
  const history = fitHistoryToStorageBudget(unique);
  const needsMigration = history.length !== raw.length || history.some((item, i) =>
    item.id !== raw[i]?.id || item.text !== raw[i]?.text || item.target !== raw[i]?.target ||
    item.translation !== raw[i]?.translation || item.ts !== raw[i]?.ts
  );
  if (needsMigration) {
    try {
      await store.set({ [HISTORY_KEY]: history });
    } catch (error) {
      throw new Error('Could not normalize persistent translation history.', { cause: error });
    }
  }
  return history;
}

function getHistory() {
  return queueHistoryOp(readHistoryRaw);
}

function addToHistory(text, target, translation) {
  return queueHistoryOp(async () => {
    const store = getHistoryStore();
    if (!store?.set || !text || !translation) throw new Error('Translation history storage is unavailable.');
    const normalizedTarget = normalizeTarget(target);
    const existing = await readHistoryRaw();
    const entry = {
      id: createHistoryId(),
      text,
      target: normalizedTarget,
      translation,
      ts: Date.now()
    };
    const filtered = existing.filter(item => !(item.text === text && item.target === normalizedTarget));
    filtered.unshift(entry);
    let next = fitHistoryToStorageBudget(filtered);
    if (next[0]?.id !== entry.id) {
      throw userError('This translation is larger than the 5 MB history limit, so it cannot be stored as one history item.', 'history-entry-too-large');
    }
    while (true) {
      try {
        await store.set({ [HISTORY_KEY]: next });
        return { saved: true, removedOldEntries: Math.max(0, filtered.length - next.length) };
      } catch (error) {
        if (!/quota|exceed.*storage|storage.*full|bytes/i.test(String(error?.message || error))) throw error;
        if (next.length <= 1) throw new Error('The browser storage quota is full; Tazino could not save this translation even after clearing older history.');
        next = next.slice(0, -1);
      }
    }
  });
}

function removeHistoryItem(id) {
  return queueHistoryOp(async () => {
    await storageMigrationReady;
    const store = getHistoryStore();
    if (!store?.get || !store?.set) throw new Error('History storage is unavailable.');
    const history = await readHistoryRaw();
    if (!id) return history;
    const next = history.filter(item => item.id !== id);
    if (next.length !== history.length) await store.set({ [HISTORY_KEY]: next });
    return next;
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;
  const reply = payload => { try { sendResponse(payload); } catch { /* port closed */ } };
  const tabId = sender.tab?.id;

  if (message.type === 'TAZINO_CANCEL_TAB' && sender.frameId === 0 && Number.isInteger(tabId)) {
    const active = activeTabRequests.get(String(tabId));
    if (active && active.requestId === message.requestId) active.controller.abort();
    reply({ ok: true });
    return false;
  }

  if (message.type === 'TAZINO_RETRANSLATE' && sender.frameId === 0 && Number.isInteger(tabId)) {
    const text = normalizeSourceText(message.text);
    if (!text) {
      reply({ ok: false, error: 'No text to translate.' });
      return false;
    }
    const target = normalizeTarget(message.target);
    chrome.storage.local.set({ targetLanguage: target }).catch(() => {});
    runFrameTranslation(tabId, text, target, message.auto !== false).catch(() => {});
    reply({ ok: true });
    return false;
  }

  if (message.type === 'TAZINO_GET_HEALTH') {
    getOllamaHealth().then(
      reply,
      error => reply({ ok: false, state: 'error', message: error?.message || 'Unknown error', version: null, models: [], selectedModel: null, selectedModelFound: false, capabilities: null })
    );
    return true;
  }

  if (message.type === 'TAZINO_GET_SETTINGS') {
    getSettings().then(
      settings => reply({ ...settings, maxInputChars: getMaxInputChars(settings) }),
      error => reply({ error: error?.message || 'Unknown error' })
    );
    return true;
  }

  if (message.type === 'TAZINO_SET_THINK') {
    const think = message.think === true;
    chrome.storage.local.set({ think }).then(
      () => reply({ ok: true, think }),
      error => reply({ ok: false, error: error?.message || 'Unknown error' })
    );
    return true;
  }

  if (message.type === 'TAZINO_SET_TARGET') {
    if (message.target !== 'fa' && message.target !== 'en') {
      reply({ ok: false, error: 'Target language is not valid.' });
      return false;
    }
    chrome.storage.local.set({ targetLanguage: message.target }).then(
      () => reply({ ok: true, targetLanguage: message.target }),
      error => reply({ ok: false, error: error?.message || 'Unknown error' })
    );
    return true;
  }

  if (message.type === 'TAZINO_PRELOAD_MODEL') {
    preloadOllamaModel().then(
      reply,
      async error => {
        const settings = await getSettings().catch(() => DEFAULT_SETTINGS);
        reply({ ok: false, error: error?.userFacing ? error.message : friendlyMessage(error, settings) });
      }
    );
    return true;
  }

  if (message.type === 'TAZINO_SAVE_SETTINGS') {
    (async () => {
      const stored = await getSettings();
      const incoming = message.settings || {};
      const next = { ...stored, ...incoming };
      next.endpoint = cleanEndpoint(next.endpoint);

      const model = String(next.model || '').trim();
      if (!model) throw userError('Model name cannot be empty.');

      if (incoming.keepAlive !== undefined && !['5m', '30m', '2h', '-1'].includes(String(incoming.keepAlive))) {
        throw userError('The keep-alive value is not valid.');
      }
      const keepAlive = incoming.keepAlive !== undefined ? String(incoming.keepAlive) : stored.keepAlive;

      if (incoming.targetLanguage !== undefined && !['fa', 'en'].includes(incoming.targetLanguage)) {
        throw userError('Target language is not valid.');
      }
      if (incoming.think !== undefined && typeof incoming.think !== 'boolean') {
        throw userError('The thinking setting is not valid.');
      }
      const targetLanguage = normalizeTarget(next.targetLanguage);
      const think = next.think === true;
      // Capacity is automatic and fixed; ignore obsolete controls sent by older popup versions.
      const inputLimitMode = 'recommended';
      const maxInputChars = 0;
      const maxChunkChars = DEFAULT_SETTINGS.maxChunkChars;
      const customNumCtx = DEFAULT_SETTINGS.customNumCtx;
      const customMaxTokens = DEFAULT_SETTINGS.customMaxTokens;
      const saved = { endpoint: next.endpoint, model, keepAlive, targetLanguage, think, inputLimitMode, maxInputChars, maxChunkChars, customNumCtx, customMaxTokens };
      await chrome.storage.local.set(saved);
      return { ok: true, settings: saved };
    })().then(
      reply,
      error => reply({ ok: false, error: error?.userFacing ? error.message : (error?.message || 'Unknown error') })
    );
    return true;
  }

  if (message.type === 'TAZINO_GET_HISTORY') {
    (async () => reply({ ok: true, history: await getHistory() }))()
      .catch(() => reply({ ok: false, history: [] }));
    return true;
  }

  if (message.type === 'TAZINO_CLEAR_HISTORY') {
    (async () => {
      await clearPersistedHistory();
      reply({ ok: true });
    })().catch(() => reply({ ok: false }));
    return true;
  }

  if (message.type === 'TAZINO_DELETE_HISTORY_ITEM') {
    (async () => {
      const history = await removeHistoryItem(String(message.id || ''));
      reply({ ok: true, history });
    })().catch(() => reply({ ok: false }));
    return true;
  }

  return false;
});
