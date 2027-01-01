import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../extension/', import.meta.url);
const moduleSources = Object.fromEntries(await Promise.all(
  ['migration.js', 'text-utils.js', 'translation-prompts.js'].map(async name => [
    name,
    await readFile(new URL(name, root), 'utf8')
  ])
));
const originalBackground = await readFile(new URL('../extension/background.js', import.meta.url), 'utf8');

function makeEvent() {
  return { listeners: [], addListener(listener) { this.listeners.push(listener); } };
}

function makeStorage(initial = {}) {
  const values = structuredClone(initial);
  return {
    values,
    async get(keys) {
      if (keys === undefined || keys === null) return structuredClone(values);
      if (typeof keys === 'string') keys = [keys];
      if (Array.isArray(keys)) {
        return Object.fromEntries(keys.filter(key => Object.hasOwn(values, key)).map(key => [key, structuredClone(values[key])]));
      }
      if (typeof keys === 'object') {
        return Object.fromEntries(Object.entries(keys).map(([key, fallback]) => [
          key,
          Object.hasOwn(values, key) ? structuredClone(values[key]) : structuredClone(fallback)
        ]));
      }
      return {};
    },
    async set(items) { Object.assign(values, structuredClone(items)); },
    async remove(keys) {
      for (const key of (Array.isArray(keys) ? keys : [keys])) delete values[key];
    }
  };
}

function makeJsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function makeEnvironment({
  installedModels = ['Hy-MT3-1.8B-Q8_0:latest', 'qwen2.5:3b'],
  streamCompleted = true,
  sessionStorage = true,
  initialLocalValues = {},
  initialSessionValues = {},
  runningModels = ['Hy-MT3-1.8B-Q8_0:latest', 'qwen2.5:3b'],
  apiPsStatus = 200,
  doneReasons = [],
  chatResponses = [],
  thinkingValues = ['enabled'],
  thinkingDefault = 'enabled',
  modelMetadata = { details: { family: 'qwen2', families: ['qwen2'], parameter_size: '3B' }, model_info: { 'general.architecture': 'qwen2' } }
} = {}) {
  const local = makeStorage({
    settingsVersion: 1,
    endpoint: 'http://127.0.0.1:11434',
    model: 'Hy-MT3-1.8B-Q8_0:latest',
    keepAlive: '30m',
    targetLanguage: 'fa',
    think: false,
    ...structuredClone(initialLocalValues)
  });
  const session = makeStorage(initialSessionValues);
  const runtimeMessages = makeEvent();
  const calls = [];
  const sentTabMessages = [];
  let chatResponseIndex = 0;
  const chrome = {
    storage: { local, ...(sessionStorage ? { session } : {}), onChanged: makeEvent() },
    runtime: {
      onMessage: runtimeMessages,
      onInstalled: makeEvent(),
      onStartup: makeEvent(),
      onConnect: makeEvent(),
      lastError: null,
      id: 'test-extension-id',
      getURL: path => 'chrome-extension://test-extension-id/' + path
    },
    contextMenus: {
      onClicked: makeEvent(),
      removeAll(callback) { callback?.(); },
      create(_options, callback) { callback?.(); }
    },
    commands: { onCommand: makeEvent() },
    tabs: {
      onRemoved: makeEvent(),
      onUpdated: makeEvent(),
      async sendMessage(tabId, message, options) { sentTabMessages.push({ tabId, message, options }); return {}; },
      async query() { return []; }
    },
    scripting: { async executeScript() { return []; } }
  };

  const fetchMock = async (url, options = {}) => {
    const target = String(url);
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ url: target, method: options.method || 'GET', body });
    if (target.endsWith('/api/version')) return makeJsonResponse({ version: '0.6.1' });
    if (target.endsWith('/api/tags')) {
      return makeJsonResponse({ models: installedModels.map(name => ({ name })) });
    }
    if (target.endsWith('/api/ps')) {
      if (apiPsStatus !== 200) return makeJsonResponse({ error: 'endpoint unavailable' }, apiPsStatus);
      return makeJsonResponse({ models: runningModels.map(name => ({ name })) });
    }
    if (target.endsWith('/api/show')) {
      return makeJsonResponse({ ...structuredClone(modelMetadata), thinking: { values: thinkingValues, default: thinkingDefault } });
    }
    if (target.endsWith('/api/chat')) {
      const responseIndex = chatResponseIndex++;
      const scripted = chatResponses[responseIndex] || {};
      if (scripted.status && scripted.status >= 400) {
        return makeJsonResponse({ error: scripted.error || 'Mocked Ollama failure.' }, scripted.status);
      }
      const doneReason = scripted.doneReason || doneReasons[responseIndex] || 'stop';
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(JSON.stringify({
            message: { content: scripted.firstContent ?? 'سلام' },
            done: false
          }) + '\n'));
          controller.enqueue(encoder.encode(JSON.stringify({
            message: { content: scripted.secondContent ?? ' دنیا' },
            done: streamCompleted,
            ...(streamCompleted ? { done_reason: doneReason } : {})
          }) + '\n'));
          controller.close();
        }
      });
      return new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'application/x-ndjson' }
      });
    }
    throw new Error('Unexpected mocked Ollama request: ' + target);
  };

  const context = {
    chrome,
    fetch: fetchMock,
    URL,
    Response,
    Headers,
    Request,
    AbortController,
    DOMException,
    TextDecoder,
    TextEncoder,
    ReadableStream,
    crypto: globalThis.crypto,
    structuredClone,
    setTimeout,
    clearTimeout,
    console: { log() {}, warn() {}, error() {} },
    importScripts(...names) {
      for (const name of names) {
        vm.runInContext(moduleSources[name], context, { filename: name });
      }
    }
  };
  vm.createContext(context);
  // Firefox and Safari load these classic background scripts in manifest order.
  for (const name of ['migration.js', 'text-utils.js', 'translation-prompts.js']) {
    vm.runInContext(moduleSources[name], context, { filename: name });
  }
  vm.runInContext(
    originalBackground + '\nglobalThis.__tazinoTest = { streamTranslation, translatePartAdaptively, getOllamaHealth, getSettings, getThinkingState, getModelProcessingProfile, classifyModelProfile, chooseProcessingLevel, getMaxInputChars, getMaxChunkChars, getNumCtx, getMaxOutputTokens, isSelectedModelLoaded, runFrameTranslation, parseStreamLine, createThinkFilter, addToHistory, readHistoryRaw, fitHistoryToStorageBudget, pruneExpiredHistory, areBoldMarkersBalanced, areBoldMarkersPreserved, storageMigrationReady, HISTORY_STORAGE_LIMIT_BYTES, HISTORY_RETENTION_MS };',
    context,
    { filename: 'background-mock-test.js' }
  );

  function send(message) {
    return new Promise((resolve, reject) => {
      const listener = runtimeMessages.listeners[0];
      if (!listener) return reject(new Error('Background message listener was not registered.'));
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) reject(new Error('Background response timed out for ' + message.type));
      }, 2000);
      listener(message, {}, payload => {
        settled = true;
        clearTimeout(timer);
        resolve(payload);
      });
    });
  }

  return { context, send, local, session, calls, sentTabMessages, chrome };
}


test('Ollama running-model status distinguishes loaded, cold, and unsupported API states', async () => {
  const loaded = await makeEnvironment({ runningModels: ['Hy-MT3-1.8B-Q8_0'] });
  const cold = await makeEnvironment({ runningModels: [] });
  const unsupported = await makeEnvironment({ apiPsStatus: 404 });
  const loadedSettings = await loaded.context.__tazinoTest.getSettings();
  const coldSettings = await cold.context.__tazinoTest.getSettings();
  const unsupportedSettings = await unsupported.context.__tazinoTest.getSettings();
  assert.equal(await loaded.context.__tazinoTest.isSelectedModelLoaded(loadedSettings), true);
  assert.equal(await cold.context.__tazinoTest.isSelectedModelLoaded(coldSettings), false);
  assert.equal(await unsupported.context.__tazinoTest.isSelectedModelLoaded(unsupportedSettings), null);
  assert.ok(loaded.calls.some(call => call.url.endsWith('/api/ps')));
});

test('cold model emits the warming state before translation chunks, while a loaded model does not', async () => {
  const cold = await makeEnvironment({ runningModels: [] });
  await cold.context.__tazinoTest.runFrameTranslation(44, 'Hello world.', 'fa', false);
  const coldTypes = cold.sentTabMessages.map(item => item.message.type);
  const warmingIndex = coldTypes.indexOf('TAZINO_TRANSLATE_STATUS');
  const chunkIndex = coldTypes.indexOf('TAZINO_TRANSLATE_CHUNK');
  assert.ok(warmingIndex >= 0, 'A cold model should expose its warm-up state.');
  assert.ok(chunkIndex > warmingIndex, 'The warm-up state must appear before the first output chunk.');

  const loaded = await makeEnvironment({ runningModels: ['Hy-MT3-1.8B-Q8_0:latest'] });
  await loaded.context.__tazinoTest.runFrameTranslation(45, 'Hello world.', 'fa', false);
  assert.equal(loaded.sentTabMessages.some(item => item.message.type === 'TAZINO_TRANSLATE_STATUS'), false);
});


test('settings migration preserves the selected model and resets obsolete capacity values safely', async () => {
  const env = await makeEnvironment({
    initialLocalValues: {
      settingsVersion: 3,
      model: 'qwen2.5:3b',
      numCtx: 32768,
      inputLimitMode: 'custom',
      maxInputChars: 300000,
      maxChunkChars: 24000
    }
  });
  const settings = await env.context.__tazinoTest.getSettings();
  assert.equal(settings.model, 'qwen2.5:3b');
  assert.equal(settings.settingsVersion, 5);
  assert.equal(settings.inputLimitMode, 'recommended');
  assert.equal(settings.maxInputChars, 0);
  assert.equal(settings.maxChunkChars, 10000);
  assert.equal(settings.customNumCtx, 8192);
  assert.equal(settings.customMaxTokens, 4096);
  assert.equal(Object.hasOwn(env.local.values, 'numCtx'), false);
});

test('legacy capacity settings are ignored and fixed automatic limits are restored', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { inputLimitMode: 'custom', maxInputChars: 60000, maxChunkChars: 40000, customNumCtx: 65536, customMaxTokens: 16384 }
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.settings.inputLimitMode, 'recommended');
  assert.equal(saved.settings.maxInputChars, 0);
  assert.equal(saved.settings.maxChunkChars, 10000);
  assert.equal(saved.settings.customNumCtx, 8192);
  assert.equal(saved.settings.customMaxTokens, 4096);
  const loaded = await env.send({ type: 'TAZINO_GET_SETTINGS' });
  assert.equal(loaded.maxInputChars, 0);
  assert.equal(env.context.__tazinoTest.getMaxInputChars(loaded), 0);
  assert.equal(env.context.__tazinoTest.getMaxChunkChars(loaded, 'fa'), 10000);
  assert.equal(env.context.__tazinoTest.getMaxChunkChars(loaded, 'en'), 6000);
  assert.equal(env.context.__tazinoTest.getNumCtx(loaded), 8192);
  assert.equal(env.context.__tazinoTest.getMaxOutputTokens(loaded), 4096);
});

test('saving an alternative model persists and is returned by settings', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { model: 'qwen2.5:3b', targetLanguage: 'en' }
  });
  assert.equal(saved.ok, true);
  assert.equal(saved.settings.model, 'qwen2.5:3b');
  assert.equal(saved.settings.targetLanguage, 'en');

  const loaded = await env.send({ type: 'TAZINO_GET_SETTINGS' });
  assert.equal(loaded.model, 'qwen2.5:3b');
  assert.equal(loaded.targetLanguage, 'en');
  assert.equal(env.local.values.model, 'qwen2.5:3b');
});

test('rejects remote Ollama endpoints and preserves the previous local endpoint', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { endpoint: 'https://example.com:11434' }
  });
  assert.equal(saved.ok, false);
  assert.match(saved.error, /only accepts a local Ollama address/i);
  assert.equal(env.local.values.endpoint, 'http://127.0.0.1:11434');
});

test('rejects an empty model name without changing the saved model', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { model: '   ' }
  });
  assert.equal(saved.ok, false);
  assert.match(saved.error, /model name cannot be empty/i);
  assert.equal(env.local.values.model, 'Hy-MT3-1.8B-Q8_0:latest');
});

test('health check reads the selected alternative model and its capabilities from mocked Ollama', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { model: 'qwen2.5:3b' }
  });
  assert.equal(saved.ok, true);

  const health = await env.context.__tazinoTest.getOllamaHealth();
  assert.equal(health.ok, true);
  assert.equal(health.state, 'ready');
  assert.equal(health.selectedModel, 'qwen2.5:3b');
  assert.equal(health.selectedModelFound, true);
  assert.deepEqual(Array.from(health.capabilities), ['thinking']);
  assert.ok(env.calls.some(call => call.url.endsWith('/api/version')));
  assert.ok(env.calls.some(call => call.url.endsWith('/api/tags')));
  const showCall = env.calls.find(call => call.url.endsWith('/api/show'));
  assert.equal(showCall.body.model, 'qwen2.5:3b');
});

test('the strongest advertised thinking level is sent using its exact Ollama value', async () => {
  const env = await makeEnvironment({
    thinkingValues: ['low', 'medium', 'high'],
    thinkingDefault: 'medium'
  });
  const health = await env.context.__tazinoTest.getOllamaHealth();
  assert.equal(health.ok, true);
  const settings = await env.context.__tazinoTest.getSettings();
  const state = await env.context.__tazinoTest.getThinkingState(settings.endpoint, 'qwen2.5:3b', true);
  assert.equal(state.supported, true);
  assert.equal(state.enabled, true);
  assert.equal(state.value, 'high');

  settings.model = 'qwen2.5:3b';
  settings.think = true;
  settings.thinkSupported = true;
  settings.thinkValue = state.value;
  await env.context.__tazinoTest.streamTranslation('Hello world.', settings, 'fa', null, () => {});
  const call = env.calls.find(item => item.url.endsWith('/api/chat'));
  assert.equal(call.body.think, 'high');
});

test('Hy-MT3 is correctly reported as not supporting model thinking', async () => {
  const env = await makeEnvironment();
  const state = await env.context.__tazinoTest.getThinkingState(
    'http://127.0.0.1:11434',
    'Hy-MT3-1.8B-Q8_0:latest',
    true
  );
  assert.deepEqual(
    { supported: state.supported, enabled: state.enabled, value: state.value },
    { supported: false, enabled: false, value: false }
  );
});


test('model metadata selects specialist, general, and reasoning translation strategies', async () => {
  const hy = await makeEnvironment();
  const specialist = await hy.context.__tazinoTest.getModelProcessingProfile('http://127.0.0.1:11434', 'Hy-MT3-1.8B-Q8_0:latest');
  assert.equal(specialist.kind, 'translation-specialist');
  assert.equal(specialist.supportsThinking, false);

  const general = await makeEnvironment({ thinkingValues: [false] });
  const generalProfile = await general.context.__tazinoTest.getModelProcessingProfile('http://127.0.0.1:11434', 'llama3.2:3b');
  assert.equal(generalProfile.kind, 'general-instruct');
  assert.equal(generalProfile.supportsThinking, false);

  const reasoning = await makeEnvironment({ thinkingValues: ['low', 'medium', 'high'] });
  const reasoningProfile = await reasoning.context.__tazinoTest.getModelProcessingProfile('http://127.0.0.1:11434', 'qwen3:8b');
  assert.equal(reasoningProfile.kind, 'reasoning');
  assert.equal(reasoningProfile.supportsThinking, true);
});

test('four processing levels depend on source complexity, not Thinking capability or model family', async () => {
  const env = await makeEnvironment();
  const choose = (kind, source) => env.context.__tazinoTest.chooseProcessingLevel({ kind }, source);
  for (const kind of ['translation-specialist', 'general-instruct', 'reasoning']) {
    assert.equal(choose(kind, 'A short sentence.'), 'standard');
    assert.equal(choose(kind, 'Two short sentences. Another sentence.'), 'enhanced');
    assert.equal(choose(kind, 'A'.repeat(800)), 'intensive');
    assert.equal(choose(kind, 'A'.repeat(2600)), 'maximum');
  }
});

test('settings migration enables the quality-first thinking preference by default', async () => {
  const env = await makeEnvironment();
  const settings = await env.context.__tazinoTest.getSettings();
  assert.equal(settings.think, true);
  assert.equal(settings.settingsVersion, 5);
});

test('health check treats a malformed Ollama model list as unknown, not as a missing model', async () => {
  const env = await makeEnvironment();
  const originalFetch = env.context.fetch;
  env.context.fetch = async (url, options = {}) => {
    if (String(url).endsWith('/api/tags')) return makeJsonResponse({ models: 'not-an-array' });
    return originalFetch(url, options);
  };

  for (const payload of ['not-an-array', [{}], [null]]) {
    env.context.fetch = async (url, options = {}) => {
      if (String(url).endsWith('/api/tags')) return makeJsonResponse({ models: payload });
      return originalFetch(url, options);
    };
    const health = await env.send({ type: 'TAZINO_GET_HEALTH' });
    assert.equal(health.ok, true);
    assert.equal(health.state, 'tags-error');
    assert.equal(health.selectedModelFound, false);
    assert.match(health.message, /invalid model/i);
  }
});

test('health checks reuse model capabilities within the cache window', async () => {
  const env = await makeEnvironment();
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { model: 'qwen2.5:3b' }
  });
  assert.equal(saved.ok, true);
  const first = await env.send({ type: 'TAZINO_GET_HEALTH' });
  const second = await env.send({ type: 'TAZINO_GET_HEALTH' });
  assert.equal(first.state, 'ready');
  assert.equal(second.state, 'ready');
  assert.equal(env.calls.filter(call => call.url.endsWith('/api/show')).length, 1);
});

test('health check identifies an installed Ollama server with a missing selected model', async () => {
  const env = await makeEnvironment({ installedModels: ['Hy-MT3-1.8B-Q8_0:latest'] });
  const saved = await env.send({
    type: 'TAZINO_SAVE_SETTINGS',
    settings: { model: 'missing-model:7b' }
  });
  assert.equal(saved.ok, true);
  const health = await env.context.__tazinoTest.getOllamaHealth();
  assert.equal(health.ok, true);
  assert.equal(health.state, 'model-missing');
  assert.equal(health.selectedModelFound, false);
  assert.match(health.message, /not installed/i);
});

test('Hy-MT3 requests use Tencent\'s concise English instruction format in both directions', async () => {
  const env = await makeEnvironment();
  const settings = {
    endpoint: 'http://127.0.0.1:11434',
    model: 'Hy-MT3-1.8B-Q8_0:latest',
    keepAlive: '30m',
    temperature: 0.7,
    maxTokens: 4096,
    timeoutSeconds: 10,
    think: false,
    thinkSupported: false
  };
  const samples = [
    { text: 'The train leaves at nine', target: 'fa' },
    { text: 'Are you coming?', target: 'fa' },
    { text: 'Please wait here', target: 'fa' },
    { text: 'این ایده خیلی خوب است', target: 'en' },
    { text: 'A statement without punctuation '.repeat(24).trimEnd(), target: 'fa' }
  ];

  for (const sample of samples) {
    await env.context.__tazinoTest.streamTranslation(sample.text, settings, sample.target, null, () => {});
  }

  const calls = env.calls.filter(call => call.url.endsWith('/api/chat'));
  const translationCalls = calls.filter(call => call.body.messages[0]?.content.startsWith('Translate the following text into'));
  assert.equal(translationCalls.length, samples.length);
  for (let index = 0; index < samples.length; index++) {
    const prompt = translationCalls[index].body.messages;
    assert.deepEqual(prompt.map(message => message.role), ['user']);
    const targetName = samples[index].target === 'en' ? 'English' : 'Persian';
    const instruction = `Translate the following text into ${targetName}. Note that you should only output the translated result without any additional explanation:`;
    assert.ok(
      prompt[0].content.startsWith(instruction + '\n\n'),
      'Hy-MT3 must receive Tencent’s documented task instruction first.'
    );
    assert.match(prompt[0].content, /Translate clear common nouns by meaning/i);
    assert.ok(
      prompt[0].content.endsWith(samples[index].text),
      'The complete source text must remain at the end of the single user message.'
    );
    assert.equal(translationCalls[index].body.options.temperature, 0.7);
    assert.equal(translationCalls[index].body.options.top_p, 0.6);
    assert.equal(translationCalls[index].body.options.top_k, 20);
  }
});

test('translation request uses the selected local model and consumes mocked Ollama streaming output', async () => {
  const env = await makeEnvironment();
  const settings = {
    endpoint: 'http://127.0.0.1:11434',
    model: 'qwen2.5:3b',
    keepAlive: '30m',
    temperature: 0.7,
    maxTokens: 4096,
    timeoutSeconds: 10,
    think: false,
    thinkSupported: false
  };
  let output = '';
  const result = await env.context.__tazinoTest.streamTranslation(
    'Hello world.',
    settings,
    'fa',
    null,
    chunk => { output += chunk; }
  );
  assert.equal(result.text, 'سلام دنیا');
  assert.equal(output, 'سلام دنیا');
  assert.equal(result.doneReason, 'stop');
  const chatCall = env.calls.find(call => call.url.endsWith('/api/chat'));
  assert.ok(chatCall);
  assert.equal(chatCall.body.model, 'qwen2.5:3b');
  assert.equal(chatCall.body.stream, true);
  assert.equal(chatCall.body.messages[1].content, 'Hello world.');
  assert.equal(Object.hasOwn(chatCall.body, 'think'), false);
});




test('automatically retries output-limited chunks and publishes only complete subtranslations', async () => {
  const env = await makeEnvironment({ doneReasons: ['length', 'stop', 'stop'] });
  let output = '';
  const result = await env.context.__tazinoTest.streamTranslation(
    'A'.repeat(300),
    testTranslationSettings(),
    'fa',
    null,
    chunk => { output += chunk; }
  );
  assert.equal(env.calls.filter(call => call.url.endsWith('/api/chat')).length, 3);
  assert.equal(result.doneReason, 'stop');
  assert.equal(result.parts, 1);
  assert.equal(result.text, 'سلام دنیاسلام دنیا');
  assert.equal(output, result.text);
});



test('long-text chunks receive the previous completed translation as reference context without duplicating it', async () => {
  const env = await makeEnvironment();
  const result = await env.context.__tazinoTest.streamTranslation(
    'A'.repeat(11000),
    testTranslationSettings(),
    'fa',
    null,
    () => {}
  );
  const requests = env.calls.filter(call => call.url.endsWith('/api/chat') && (
    call.body.messages.some(message => message.role === 'system' &&
      message.content.startsWith("Translate the user's text into natural, fluent")) ||
    call.body.messages.some(message => message.content.startsWith('Translate the following text into'))
  ));
  assert.equal(requests.length, 2);
  const first = requests[0].body.messages;
  const second = requests[1].body.messages;
  assert.doesNotMatch(first[0].content, /Previous source\/translation pair/);
  assert.equal(first[1].content, 'A'.repeat(10000));
  assert.match(second[0].content, /earlier user message contains reference-only context/i);
  assert.match(second[1].content, /Previous source\/translation pair \(reference only/);
  assert.match(second[1].content, /Source:\nA{1200}\nTranslation:\nسلام دنیا/);
  assert.equal(second[2].content, 'A'.repeat(1000));
  assert.match(second[0].content, /Translate only the final user message/i);
  assert.equal(result.text, 'سلام دنیاسلام دنیا');
});

test('history budget evicts the first non-fitting entry and every older entry', async () => {
  const env = await makeEnvironment();
  const now = Date.now();
  const entries = [
    { id: 'newest', text: 'a', target: 'fa', translation: 'b', ts: now },
    { id: 'too-large', text: 'x'.repeat(2700000), target: 'fa', translation: 'y'.repeat(2700000), ts: now - 1 },
    { id: 'older-small', text: 'c', target: 'fa', translation: 'd', ts: now - 2 }
  ];
  const kept = env.context.__tazinoTest.fitHistoryToStorageBudget(entries);
  assert.equal(JSON.stringify(kept.map(item => item.id)), JSON.stringify(['newest']));
});

test('history normalization reports a failed persistence write instead of silently hiding it', async () => {
  const env = await makeEnvironment();
  await env.context.__tazinoTest.storageMigrationReady;
  env.local.values.tazinoHistory = [
    { id: 'older', text: 'older', target: 'fa', translation: 'قدیمی', ts: 1 },
    { id: 'newer', text: 'newer', target: 'fa', translation: 'جدید', ts: 2 }
  ];
  env.local.set = async () => { throw new Error('simulated storage failure'); };
  await assert.rejects(env.context.__tazinoTest.readHistoryRaw(), /Could not normalize persistent translation history/i);
});

test('future-dated history entries from a clock change do not block saving a new translation', async () => {
  const env = await makeEnvironment();
  await env.context.__tazinoTest.storageMigrationReady;
  env.local.values.tazinoHistory = [
    {
      id: 'clock-skewed-entry',
      text: 'An earlier source',
      target: 'fa',
      translation: 'ترجمهٔ قبلی',
      ts: Date.now() + 24 * 60 * 60 * 1000
    }
  ];

  const saved = await env.context.__tazinoTest.addToHistory('New source', 'fa', 'ترجمهٔ تازه');
  const history = env.local.values.tazinoHistory;
  assert.equal(saved.saved, true);
  assert.equal(history.length, 2);
  assert.equal(history[0].text, 'New source', 'the new translation must remain the newest entry');
  assert.equal(history[1].id, 'clock-skewed-entry', 'the existing complete record must be preserved');
  assert.ok(history[1].ts <= Date.now(), 'future timestamps are normalized to the current clock');
  assert.ok(history[0].ts >= history[1].ts, 'history order must remain newest-first');
});

test('history evicts the oldest records to make room for a new complete translation', async () => {
  const env = await makeEnvironment();
  const now = Date.now();
  env.local.values.tazinoHistory = [
    { id: 'oldest', text: 'a'.repeat(1250000), target: 'fa', translation: 'b'.repeat(1250000), ts: now - 2000 },
    { id: 'newer', text: 'c'.repeat(1250000), target: 'fa', translation: 'd'.repeat(1250000), ts: now - 1000 }
  ];
  await env.context.__tazinoTest.addToHistory('n'.repeat(600000), 'fa', 't'.repeat(600000));
  const ids = env.local.values.tazinoHistory.map(item => item.id);
  assert.ok(ids.includes('newer'));
  assert.ok(ids.some(id => id !== 'newer' && id !== 'oldest'));
  assert.equal(ids.includes('oldest'), false);
  assert.ok(ids[0] !== 'newer', 'the new translation must be the newest saved item');
});

test('failed recursive retries do not leak successful child translations into the next context', async () => {
  const env = await makeEnvironment({
    chatResponses: [
      { doneReason: 'length' },
      { doneReason: 'stop' },
      { status: 400, error: 'fatal test failure' }
    ]
  });
  const settings = await env.context.__tazinoTest.getSettings();
  const context = {
    endpoint: settings.endpoint,
    settings,
    target: 'fa',
    previousTranslation: 'stable prior context',
    previousSource: 'stable prior source'
  };
  await assert.rejects(
    env.context.__tazinoTest.translatePartAdaptively('A'.repeat(1000), context, null, null),
    /fatal test failure/i
  );
  assert.equal(context.previousTranslation, 'stable prior context');
  assert.equal(context.previousSource, 'stable prior source');
});

test('withholds a completed chunk when its bold markers are missing before publishing it', async () => {
  const env = await makeEnvironment();
  const settings = await env.context.__tazinoTest.getSettings();
  const source = 'A'.repeat(10000) + ' ⟦TZB1⟧bold⟦/TZB1⟧';
  const published = [];
  await assert.rejects(
    env.context.__tazinoTest.streamTranslation(source, settings, 'fa', null, chunk => published.push(chunk)),
    /bold-format marker/i
  );
  assert.equal(published.length, 1, 'only the earlier validated part may be published');
  assert.equal(published[0], 'سلام دنیا');
});

test('rejects a completed stream that silently drops a complete bold marker pair', async () => {
  const env = await makeEnvironment();
  const settings = await env.context.__tazinoTest.getSettings();
  const source = 'Keep this ⟦TZB7⟧important phrase⟦/TZB7⟧ emphasized.';
  await assert.rejects(
    env.context.__tazinoTest.streamTranslation(source, settings, 'fa', null, () => {}),
    /bold-format marker/i
  );
});

test('bold marker validation detects missing, duplicated, reordered, and unbalanced markers', async () => {
  const env = await makeEnvironment();
  const tools = env.context.__tazinoTest;
  const parts = [{ text: 'A ⟦TZB2⟧bold⟦/TZB2⟧ phrase.' }];
  assert.equal(tools.areBoldMarkersPreserved(parts, 'A ⟦TZB2⟧bold⟦/TZB2⟧ phrase.'), true);
  assert.equal(tools.areBoldMarkersPreserved(parts, 'A bold phrase.'), false);
  assert.equal(tools.areBoldMarkersPreserved(parts, 'A ⟦TZB2⟧bold⟦/TZB2⟧ ⟦TZB2⟧phrase⟦/TZB2⟧.'), false);
  assert.equal(tools.areBoldMarkersPreserved(parts, 'A ⟦/TZB2⟧bold⟦TZB2⟧ phrase.'), false);
  assert.equal(tools.areBoldMarkersBalanced('A ⟦TZB2⟧bold⟦/TZB2⟧ phrase.'), true);
  assert.equal(tools.areBoldMarkersBalanced('A ⟦TZB2⟧bold phrase.'), false);
});

test('rejects a stream that closes after partial output without a terminal completion event', async () => {
  const env = await makeEnvironment({ streamCompleted: false });
  const settings = {
    endpoint: 'http://127.0.0.1:11434',
    model: 'qwen2.5:3b',
    keepAlive: '30m',
    temperature: 0.7,
    maxTokens: 4096,
    timeoutSeconds: 10,
    think: false,
    thinkSupported: false
  };
  await assert.rejects(
    env.context.__tazinoTest.streamTranslation('Hello world.', settings, 'fa', null, () => {}),
    /ended the response before confirming/i
  );
});


test('a replaced request cannot send a stale completion while history storage is pending', async () => {
  const env = await makeEnvironment();

  let releaseHistoryWrite;
  let enteredHistoryWriteResolve;
  let finishedHistoryWriteResolve;
  const historyWriteEntered = new Promise(resolve => { enteredHistoryWriteResolve = resolve; });
  const historyWriteFinished = new Promise(resolve => { finishedHistoryWriteResolve = resolve; });
  const historyWriteGate = new Promise(resolve => { releaseHistoryWrite = resolve; });
  const originalLocalSet = env.local.set.bind(env.local);
  let holdFirstHistoryWrite = true;
  env.local.set = async items => {
    if (holdFirstHistoryWrite && Object.hasOwn(items, 'tazinoHistory')) {
      holdFirstHistoryWrite = false;
      enteredHistoryWriteResolve();
      await historyWriteGate;
      const result = await originalLocalSet(items);
      finishedHistoryWriteResolve();
      return result;
    }
    return originalLocalSet(items);
  };

  let releaseSecondSettingsRead;
  let secondSettingsReadResolve;
  const secondSettingsReadStarted = new Promise(resolve => { secondSettingsReadResolve = resolve; });
  const secondSettingsReadGate = new Promise(resolve => { releaseSecondSettingsRead = resolve; });
  const originalLocalGet = env.local.get.bind(env.local);
  let blockNextSettingsRead = false;
  env.local.get = async keys => {
    if (blockNextSettingsRead) {
      blockNextSettingsRead = false;
      secondSettingsReadResolve();
      await secondSettingsReadGate;
    }
    return originalLocalGet(keys);
  };

  let latestRequestNumber = null;
  const port = {
    name: 'tazino-translation',
    onDisconnect: makeEvent(),
    onMessage: makeEvent(),
    messages: [],
    disconnected: false,
    postMessage(message) {
      if (this.disconnected) throw new Error('Port is disconnected.');
      this.messages.push(message);
      if (message.type === 'start') latestRequestNumber = message.requestNumber;
      // Model the popup's behavior: a completion for its current request closes the port.
      if (message.type === 'done' && message.requestNumber === latestRequestNumber) this.disconnect();
    },
    disconnect() {
      if (this.disconnected) return;
      this.disconnected = true;
      for (const listener of this.onDisconnect.listeners) listener();
    }
  };

  env.chrome.runtime.onConnect.listeners[0](port);
  const sendPortMessage = message => {
    for (const listener of port.onMessage.listeners) listener(message);
  };
  const waitFor = async (predicate, description) => {
    const deadline = Date.now() + 2000;
    while (Date.now() < deadline) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    throw new Error('Timed out waiting for ' + description);
  };

  try {
    sendPortMessage({ type: 'translate', text: 'First request', target: 'fa', auto: false });
    await waitFor(() => port.messages.some(message => message.type === 'start' && message.requestNumber === 1), 'first request start');
    await historyWriteEntered;

    // The second message replaces the first controller, but its settings read is held
    // so the popup has not yet received the second request's start event.
    blockNextSettingsRead = true;
    sendPortMessage({ type: 'translate', text: 'Second request', target: 'fa', auto: false });
    await secondSettingsReadStarted;

    releaseHistoryWrite();
    await historyWriteFinished;
    await new Promise(resolve => setTimeout(resolve, 0));

    assert.equal(port.disconnected, false, 'the old completion must not disconnect the active port');
    assert.equal(
      port.messages.some(message => message.type === 'done' && message.requestNumber === 1),
      false,
      'the replaced request must not publish a stale completion'
    );

    releaseSecondSettingsRead();
    await waitFor(() => port.messages.some(message => message.type === 'done' && message.requestNumber === 2), 'second request completion');
    assert.equal(port.disconnected, true, 'the current request should complete and close the port');
    assert.ok(port.messages.some(message => message.type === 'start' && message.requestNumber === 2));
    assert.deepEqual(
      port.messages.filter(message => message.type === 'done').map(message => message.requestNumber),
      [2]
    );
  } finally {
    releaseHistoryWrite();
    releaseSecondSettingsRead();
    port.disconnect();
  }
});


test('a replaced page-selection request cannot publish a stale completion while history storage is pending', async () => {
  const env = await makeEnvironment();

  const messages = [];
  let visibleRequestId = null;
  env.chrome.tabs.sendMessage = async (_tabId, message) => {
    messages.push(message);
    if (message.type === 'TAZINO_TRANSLATE_START') visibleRequestId = message.requestId;
    return {};
  };

  let releaseHistoryWrite;
  let enteredHistoryWriteResolve;
  let finishedHistoryWriteResolve;
  const historyWriteEntered = new Promise(resolve => { enteredHistoryWriteResolve = resolve; });
  const historyWriteFinished = new Promise(resolve => { finishedHistoryWriteResolve = resolve; });
  const historyWriteGate = new Promise(resolve => { releaseHistoryWrite = resolve; });
  const originalLocalSet = env.local.set.bind(env.local);
  let holdFirstHistoryWrite = true;
  env.local.set = async items => {
    if (holdFirstHistoryWrite && Object.hasOwn(items, 'tazinoHistory')) {
      holdFirstHistoryWrite = false;
      enteredHistoryWriteResolve();
      await historyWriteGate;
      const result = await originalLocalSet(items);
      finishedHistoryWriteResolve();
      return result;
    }
    return originalLocalSet(items);
  };

  let releaseSecondSettingsRead;
  let secondSettingsReadResolve;
  const secondSettingsReadStarted = new Promise(resolve => { secondSettingsReadResolve = resolve; });
  const secondSettingsReadGate = new Promise(resolve => { releaseSecondSettingsRead = resolve; });
  const originalLocalGet = env.local.get.bind(env.local);
  let blockNextSettingsRead = false;
  env.local.get = async keys => {
    if (blockNextSettingsRead) {
      blockNextSettingsRead = false;
      secondSettingsReadResolve();
      await secondSettingsReadGate;
    }
    return originalLocalGet(keys);
  };

  const waitFor = async (predicate, description) => {
    const deadline = Date.now() + 2000;
    while (Date.now() < deadline) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    throw new Error('Timed out waiting for ' + description);
  };

  try {
    const firstRequest = env.context.__tazinoTest.runFrameTranslation(44, 'First page selection', 'fa', false);
    await waitFor(() => messages.some(message => message.type === 'TAZINO_TRANSLATE_START'), 'first page request start');
    await historyWriteEntered;

    // The second request owns the tab now, but its settings lookup is held
    // before it can send a new start message to the content panel.
    blockNextSettingsRead = true;
    const secondRequest = env.context.__tazinoTest.runFrameTranslation(44, 'Second page selection', 'fa', false);
    await secondSettingsReadStarted;

    releaseHistoryWrite();
    await historyWriteFinished;
    await firstRequest;

    assert.equal(
      messages.some(message => message.type === 'TAZINO_TRANSLATE_DONE' && message.requestId === visibleRequestId),
      false,
      'the replaced page request must not publish a completion for the still-visible old request'
    );

    releaseSecondSettingsRead();
    await secondRequest;

    const doneMessages = messages.filter(message => message.type === 'TAZINO_TRANSLATE_DONE');
    assert.equal(doneMessages.length, 1, 'only the active page request should publish a completion');
    assert.equal(doneMessages[0].requestId, visibleRequestId);
  } finally {
    releaseHistoryWrite();
    releaseSecondSettingsRead();
  }
});


test('clearing history removes persistent history and old session copies', async () => {
  const env = await makeEnvironment();
  env.session.values.tazinoHistory = [
    { id: 'session-entry', text: 'Current history', target: 'fa', translation: 'سابقهٔ فعلی', ts: Date.now() - 1000 }
  ];
  env.local.values.tazinoHistory = [
    { id: 'current-backup', text: 'Current backup', target: 'fa', translation: 'پشتیبان فعلی', ts: Date.now() - 2000 }
  ];
  env.local.values.tarjomanHistory = [
    { id: 'legacy-backup', text: 'Legacy backup', target: 'en', translation: 'Old history', ts: Date.now() - 3000 }
  ];
  const result = await env.send({ type: 'TAZINO_CLEAR_HISTORY' });
  assert.equal(result.ok, true);
  assert.equal(env.session.values.tazinoHistory, undefined);
  assert.equal(env.local.values.tazinoHistory, undefined);
  assert.equal(env.local.values.tarjomanHistory, undefined);
});

test('legacy history migrates to persistent storage and is not limited to 15 entries', async () => {
  const env = await makeEnvironment();
  env.session.values.tazinoHistory = Array.from({ length: 20 }, (_, index) => ({
    id: 'session-' + index, text: 'Session source ' + index, target: 'fa',
    translation: 'Session result ' + index, ts: Date.now() - index * 1000
  }));
  env.local.values.tarjomanHistory = [
    { id: 'legacy-duplicate', text: 'Session source 0', target: 'fa', translation: 'Duplicate', ts: Date.now() - 1000 },
    { id: 'legacy-older', text: 'Legacy only', target: 'en', translation: 'Older result', ts: Date.now() - 2000 }
  ];
  const first = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(first.ok, true);
  assert.equal(first.history.length, 21);
  assert.equal(env.local.values.tazinoHistory.length, 21);
  assert.equal(env.local.values.tarjomanHistory, undefined);
  assert.equal(env.session.values.tazinoHistory, undefined);
  const second = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(second.history.length, 21);
  assert.equal(second.history[0].text, 'Session source 0');
});

test('history migration keeps the newest duplicate even when the session copy is older', async () => {
  const now = Date.now();
  const env = await makeEnvironment({
    initialSessionValues: {
      tazinoHistory: [
        { id: 'session-old', text: 'Repeated source', target: 'fa', translation: 'ترجمهٔ قدیمی', ts: now - 3000 }
      ]
    },
    initialLocalValues: {
      tazinoHistory: [
        { id: 'local-new', text: 'Repeated source', target: 'fa', translation: 'ترجمهٔ جدید', ts: now - 1000 },
        { id: 'local-incomplete', text: 'Unfinished source', target: 'fa', translation: '   ', ts: now - 500 },
        { id: 'local-blank', text: '   ', target: 'fa', translation: 'Invalid source', ts: now - 400 }
      ]
    }
  });

  const result = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(result.ok, true);
  assert.equal(result.history.length, 1);
  assert.equal(result.history[0].id, 'local-new');
  assert.equal(result.history[0].translation, 'ترجمهٔ جدید');
  assert.deepEqual(JSON.parse(JSON.stringify(env.local.values.tazinoHistory.map(item => item.id))), ['local-new']);
  assert.equal(env.session.values.tazinoHistory, undefined);
});

test('history reads discard incomplete records and prefer the newest duplicate in unsorted storage', async () => {
  const env = await makeEnvironment();
  await env.context.TAZINO_MIGRATION.migrateStorage();
  const now = Date.now();
  env.local.values.tazinoHistory = [
    { id: 'older', text: 'Same source', target: 'fa', translation: 'Older translation', ts: now - 3000 },
    { id: 'incomplete', text: 'Incomplete source', target: 'fa', translation: '   ', ts: now - 500 },
    { id: 'newer', text: 'Same source', target: 'fa', translation: 'Newer translation', ts: now - 1000 }
  ];

  const result = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(result.ok, true);
  assert.equal(result.history.length, 1);
  assert.equal(result.history[0].id, 'newer');
  assert.equal(result.history[0].translation, 'Newer translation');
  assert.deepEqual(JSON.parse(JSON.stringify(env.local.values.tazinoHistory.map(item => item.id))), ['newer']);
});

test('history still loads when the browser does not expose storage.session', async () => {
  const env = await makeEnvironment({ sessionStorage: false });
  env.local.values.tazinoHistory = [
    { id: 'persistent', text: 'Survives', target: 'fa', translation: 'ماندگار', ts: Date.now() - 1000 }
  ];
  const result = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(result.ok, true);
  assert.equal(result.history.length, 1);
  assert.equal(result.history[0].id, 'persistent');
});

test('history uses a storage-size budget instead of a fixed item count', async () => {
  const env = await makeEnvironment();
  const largeText = 'x'.repeat(1800000);
  const items = [0, 1, 2].map(index => ({
    id: 'large-' + index, text: largeText + index, target: 'fa',
    translation: 'result', ts: Date.now() - index * 1000
  }));
  const kept = env.context.__tazinoTest.fitHistoryToStorageBudget(items);
  assert.equal(kept.length, 2);
  assert.equal(env.context.__tazinoTest.HISTORY_STORAGE_LIMIT_BYTES, 5 * 1024 * 1024);
});


test('history has no age-based expiry and preserves old complete entries', async () => {
  const env = await makeEnvironment();
  const now = Date.now();
  env.local.values.tazinoHistory = [
    { id: 'fresh', text: 'recent source', target: 'fa', translation: 'تازه', ts: now - 89 * 24 * 60 * 60 * 1000 },
    { id: 'expired', text: 'old source', target: 'fa', translation: 'قدیمی', ts: now - 91 * 24 * 60 * 60 * 1000 },
    { id: 'future', text: 'future source', target: 'fa', translation: 'آینده', ts: now + 60 * 60 * 1000 }
  ];

  const result = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.history.map(item => item.id))), ['future', 'fresh', 'expired']);
  assert.deepEqual(JSON.parse(JSON.stringify(env.local.values.tazinoHistory.map(item => item.id))), ['future', 'fresh', 'expired']);
});

test('deleting one persistent history item leaves other translations intact', async () => {
  const env = await makeEnvironment();
  env.local.values.tazinoHistory = [
    { id: 'delete-me', text: 'remove-me', target: 'fa', translation: 'حذف شود', ts: Date.now() - 3000 },
    { id: 'keep-one', text: 'keep-one', target: 'fa', translation: 'باقی بماند', ts: Date.now() - 1000 },
    { id: 'keep-two', text: 'keep-two', target: 'en', translation: 'Keep', ts: Date.now() - 2000 }
  ];
  const result = await env.send({ type: 'TAZINO_DELETE_HISTORY_ITEM', id: 'delete-me' });
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result.history.map(item => item.id))), ['keep-one', 'keep-two']);
  assert.deepEqual(JSON.parse(JSON.stringify(env.local.values.tazinoHistory.map(item => item.id))), ['keep-one', 'keep-two']);
});

test('a transient history read failure never overwrites the previously saved list', async () => {
  const env = await makeEnvironment();
  const original = [
    { id: 'preserve-one', text: 'Existing source one', target: 'fa', translation: 'باقی بماند یک', ts: Date.now() - 2000 },
    { id: 'preserve-two', text: 'Existing source two', target: 'en', translation: 'Keep two', ts: Date.now() - 1000 }
  ];
  env.local.values.tazinoHistory = structuredClone(original);
  const originalGet = env.local.get.bind(env.local);
  env.local.get = async keys => {
    if (keys === 'tazinoHistory') throw new Error('Injected history read failure.');
    return originalGet(keys);
  };

  const result = await env.send({ type: 'TAZINO_GET_HISTORY' });
  assert.equal(result.ok, false);
  await assert.rejects(env.context.__tazinoTest.addToHistory('New source', 'fa', 'ترجمهٔ جدید'), /Could not read persistent translation history/);
  const sortById = entries => entries.slice().sort((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(
    JSON.parse(JSON.stringify(sortById(env.local.values.tazinoHistory))),
    sortById(original),
    'a failed read must not be interpreted as an empty list and overwrite stored entries'
  );

  const deleted = await env.send({ type: 'TAZINO_DELETE_HISTORY_ITEM', id: 'preserve-one' });
  assert.equal(deleted.ok, false);
  assert.deepEqual(
    JSON.parse(JSON.stringify(sortById(env.local.values.tazinoHistory))),
    sortById(original)
  );
});

test('failed history deletion preserves the saved list', async () => {
  const env = await makeEnvironment();
  env.local.values.tazinoHistory = [
    { id: 'keep-delete', text: 'delete-me', target: 'fa', translation: 'حذف نشود', ts: Date.now() - 1000 },
    { id: 'keep-other', text: 'keep-me', target: 'en', translation: 'Keep', ts: Date.now() - 2000 }
  ];
  const originalLocalSet = env.local.set.bind(env.local);
  env.local.set = async () => { throw new Error('Injected history storage failure.'); };
  const result = await env.send({ type: 'TAZINO_DELETE_HISTORY_ITEM', id: 'keep-delete' });
  assert.equal(result.ok, false);
  assert.equal(env.local.values.tazinoHistory.length, 2);
  assert.equal(env.local.values.tazinoHistory[0].id, 'keep-delete');
  env.local.set = originalLocalSet;
});

test('parses complete NDJSON records with CRLF and ignores blank records', async () => {
  const env = await makeEnvironment();
  const chunks = [];
  const record = JSON.stringify({ message: { content: 'ترجمه' }, done: false });
  const result = env.context.__tazinoTest.parseStreamLine('  ' + record + '\r  ', chunk => chunks.push(chunk));
  assert.deepEqual(chunks, ['ترجمه']);
  assert.equal(result.done, false);
  assert.equal(result.doneReason, null);
  const blank = env.context.__tazinoTest.parseStreamLine(' \r\t ', chunk => chunks.push(chunk));
  assert.equal(blank.done, false);
  assert.equal(chunks.length, 1);
});

test('rejects malformed or structurally invalid NDJSON records instead of treating protocol text as translation', async () => {
  const env = await makeEnvironment();
  const parse = env.context.__tazinoTest.parseStreamLine;
  assert.throws(
    () => parse('{"message":', () => {}),
    error => error.userFacing === true && /invalid streaming response/i.test(error.message)
  );
  assert.throws(
    () => parse('[]', () => {}),
    error => error.userFacing === true && /invalid streaming response/i.test(error.message)
  );
});

test('keeps already parsed chunks available when a later NDJSON record reports a server error', async () => {
  const env = await makeEnvironment();
  const parse = env.context.__tazinoTest.parseStreamLine;
  const received = [];
  parse(JSON.stringify({ message: { content: 'partial translation' }, done: false }), chunk => received.push(chunk));
  assert.throws(
    () => parse(JSON.stringify({ error: 'Ollama is shutting down' }), chunk => received.push(chunk)),
    /Ollama is shutting down/
  );
  assert.equal(received.join(''), 'partial translation');
});

test('removes think blocks even when protocol content splits the tags across chunks', async () => {
  const env = await makeEnvironment();
  const output = [];
  const filter = env.context.__tazinoTest.createThinkFilter(chunk => output.push(chunk));
  filter.push('visible start<thi');
  filter.push('nk>private reasoning</thi');
  filter.push('nk>visible end');
  filter.flush();
  assert.equal(output.join(''), 'visible startvisible end');
});


function makeFragmentedNdjsonResponse(records) {
  const bytes = new TextEncoder().encode(records.join('\r\n') + '\r\n');
  const sizes = [1, 4, 2, 7, 3, 11];
  const body = new ReadableStream({
    start(controller) {
      let offset = 0;
      let index = 0;
      while (offset < bytes.length) {
        const end = Math.min(bytes.length, offset + sizes[index % sizes.length]);
        controller.enqueue(bytes.slice(offset, end));
        offset = end;
        index++;
      }
      controller.close();
    }
  });
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'application/x-ndjson' }
  });
}

function testTranslationSettings() {
  return {
    endpoint: 'http://127.0.0.1:11434',
    model: 'qwen2.5:3b',
    keepAlive: '30m',
    temperature: 0.7,
    maxTokens: 4096,
    timeoutSeconds: 10,
    think: false,
    thinkSupported: false
  };
}

test('reads fragmented UTF-8 NDJSON responses across arbitrary byte and CRLF boundaries', async () => {
  const env = await makeEnvironment();
  const originalFetch = env.context.fetch;
  env.context.fetch = async (url, options = {}) => {
    if (String(url).endsWith('/api/chat')) {
      return makeFragmentedNdjsonResponse([
        JSON.stringify({ message: { content: 'سلام' }, done: false }),
        JSON.stringify({ message: { content: ' دنیا' }, done: true, done_reason: 'stop' })
      ]);
    }
    return originalFetch(url, options);
  };

  let emitted = '';
  const result = await env.context.__tazinoTest.streamTranslation(
    'Hello world.',
    testTranslationSettings(),
    'fa',
    null,
    chunk => { emitted += chunk; }
  );
  assert.equal(result.text, 'سلام دنیا');
  assert.equal(emitted, 'سلام دنیا');
  assert.equal(result.doneReason, 'stop');
});

test('preserves the final visible characters when an NDJSON error interrupts streaming', async () => {
  const env = await makeEnvironment();
  const originalFetch = env.context.fetch;
  env.context.fetch = async (url, options = {}) => {
    if (String(url).endsWith('/api/chat')) {
      return makeFragmentedNdjsonResponse([
        JSON.stringify({ message: { content: 'visible partial text' }, done: false }),
        JSON.stringify({ error: 'Ollama is shutting down' })
      ]);
    }
    return originalFetch(url, options);
  };

  let emitted = '';
  await assert.rejects(
    env.context.__tazinoTest.streamTranslation(
      'Hello world.',
      testTranslationSettings(),
      'fa',
      null,
      chunk => { emitted += chunk; }
    ),
    /Ollama is shutting down/
  );
  assert.equal(emitted, '', 'unverified partial output must not be published to the final translation stream');
});

test('error flushing does not expose an incomplete think tag or hidden reasoning', async () => {
  const env = await makeEnvironment();
  const output = [];
  const filter = env.context.__tazinoTest.createThinkFilter(chunk => output.push(chunk));
  filter.push('visible text<thi');
  filter.flushVisible();
  assert.equal(output.join(''), 'visible text');

  const hiddenOutput = [];
  const hiddenFilter = env.context.__tazinoTest.createThinkFilter(chunk => hiddenOutput.push(chunk));
  hiddenFilter.push('visible text<think>private reasoning');
  hiddenFilter.flushVisible();
  assert.equal(hiddenOutput.join(''), 'visible text');
});


test('page-panel stream messages are delivered in order when chunk delivery is delayed', async () => {
  const env = await makeEnvironment();
  const originalFetch = env.context.fetch;
  env.context.fetch = async (url, options = {}) => {
    if (String(url).endsWith('/api/chat')) {
      return makeFragmentedNdjsonResponse([
        JSON.stringify({ message: { content: 'visible partial text' }, done: false }),
        JSON.stringify({ error: 'Ollama is shutting down' })
      ]);
    }
    return originalFetch(url, options);
  };

  const delivered = [];
  env.chrome.tabs.sendMessage = async (_tabId, message) => {
    if (message.type === 'TAZINO_TRANSLATE_CHUNK') {
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    delivered.push(message.type);
    return {};
  };

  await env.context.__tazinoTest.runFrameTranslation(44, 'Hello world.', 'fa', false);
  const startIndex = delivered.indexOf('TAZINO_TRANSLATE_START');
  const progressIndex = delivered.indexOf('TAZINO_TRANSLATE_PROGRESS');
  const errorIndex = delivered.indexOf('TAZINO_TRANSLATE_ERROR');
  const chunkIndices = delivered
    .map((type, index) => type === 'TAZINO_TRANSLATE_CHUNK' ? index : -1)
    .filter(index => index >= 0);
  assert.equal(startIndex, 0);
  assert.ok(progressIndex > startIndex, 'progress must follow the start event');
  assert.equal(chunkIndices.length, 0, 'incomplete model output must remain buffered and never be published as a completed translation chunk');
  assert.equal(errorIndex, delivered.length - 1, 'the error must be the final event');
});


test('intensive processing performs a separate review pass without exposing it in translation output', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'ترجمهٔ اولیه', secondContent: '' }, { firstContent: 'PASS', secondContent: '' }
  ] });
  const emitted = [];
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(800), testTranslationSettings(), 'fa', null, chunk => emitted.push(chunk));
  const calls = env.calls.filter(call => call.url.endsWith('/api/chat'));
  assert.equal(calls.length, 2);
  assert.equal(result.text, 'ترجمهٔ اولیه');
  assert.deepEqual(emitted, ['ترجمهٔ اولیه']);
  assert.match(calls[1].body.messages[0].content, /strict bilingual translation quality reviewer/i);
  assert.equal(result.processing.inferenceCalls, 2);
  assert.equal(result.processing.levels.intensive, 1);
});
test('maximum processing revises reviewed issues and verifies the corrected result', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'دمیگود رسید.', secondContent: '' },
    { firstContent: '1. Translate the common noun demigod as نیمه‌خدا.', secondContent: '' },
    { firstContent: 'یک نیمه‌خدا رسید.', secondContent: '' },
    { firstContent: 'PASS', secondContent: '' }
  ] });
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(2600), testTranslationSettings(), 'fa', null, () => {});
  assert.equal(env.calls.filter(call => call.url.endsWith('/api/chat')).length, 4);
  assert.equal(result.text, 'یک نیمه‌خدا رسید.');
  assert.equal(result.processing.inferenceCalls, 4);
  assert.deepEqual(Array.from(result.processing.verificationOutcomes), ['pass-revision']);
});
test('maximum processing verifies a clean draft independently', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'ترجمهٔ درست', secondContent: '' }, { firstContent: 'PASS', secondContent: '' }, { firstContent: 'PASS', secondContent: '' }
  ] });
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(2600), testTranslationSettings(), 'fa', null, () => {});
  assert.equal(result.text, 'ترجمهٔ درست');
  assert.equal(result.processing.inferenceCalls, 3);
  assert.deepEqual(Array.from(result.processing.verificationOutcomes), ['pass-original']);
});
test('unverified maximum-level corrections are discarded in favor of the original draft', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'پیش‌نویس', secondContent: '' }, { firstContent: '1. Minor issue.', secondContent: '' },
    { firstContent: 'بازنویسی', secondContent: '' }, { firstContent: 'CRITICAL ISSUE: unsupported change.', secondContent: '' }
  ] });
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(2600), testTranslationSettings(), 'fa', null, () => {});
  assert.equal(result.text, 'پیش‌نویس');
  assert.deepEqual(Array.from(result.processing.verificationOutcomes), ['not-confirmed']);
});
test('instruction-like model output is withheld rather than shown as a translation', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'Translate clear common nouns by meaning. Return only the translation.', secondContent: '' }
  ] });
  const emitted = [];
  await assert.rejects(env.context.__tazinoTest.streamTranslation('A demigod arrived.', testTranslationSettings(), 'fa', null, chunk => emitted.push(chunk)), /returned its translation instructions/i);
  assert.deepEqual(emitted, []);
});


test('inconclusive reviewer prose cannot trigger an unnecessary rewrite', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'ترجمهٔ اولیه', secondContent: '' },
    { firstContent: 'The translation seems fine to me.', secondContent: '' }
  ] });
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(800), testTranslationSettings(), 'fa', null, () => {});
  assert.equal(env.calls.filter(call => call.url.endsWith('/api/chat')).length, 2);
  assert.equal(result.text, 'ترجمهٔ اولیه');
  assert.deepEqual(Array.from(result.processing.reviewOutcomes), ['inconclusive']);
  assert.ok(result.processing.elapsedMs >= 0);
});

test('Persian prompt echoes are withheld as well as English instruction echoes', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'عبارات را با استفاده از جمله کامل و متن اطراف ترجمه کنید.', secondContent: '' }
  ] });
  const emitted = [];
  await assert.rejects(
    env.context.__tazinoTest.streamTranslation('A demigod arrived.', testTranslationSettings(), 'fa', null, chunk => emitted.push(chunk)),
    /returned its translation instructions/i
  );
  assert.deepEqual(emitted, []);
});


test('maximum review keeps a near-limit source inside the context budget without double-counting it', async () => {
  const env = await makeEnvironment({ chatResponses: [
    { firstContent: 'ترجمهٔ اولیه', secondContent: '' },
    { firstContent: 'PASS', secondContent: '' },
    { firstContent: 'PASS', secondContent: '' }
  ] });
  const result = await env.context.__tazinoTest.streamTranslation('A'.repeat(9500), testTranslationSettings(), 'fa', null, () => {});
  assert.equal(result.parts, 1);
  assert.equal(result.processing.inferenceCalls, 3);
  assert.deepEqual(Array.from(result.processing.verificationOutcomes), ['pass-original']);
});
