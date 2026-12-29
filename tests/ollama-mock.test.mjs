import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const moduleSources = Object.fromEntries(await Promise.all(
  ['migration.js', 'text-utils.js', 'translation-prompts.js'].map(async name => [
    name,
    await readFile(new URL(name, root), 'utf8')
  ])
));
const originalBackground = await readFile(new URL('../background.js', import.meta.url), 'utf8');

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

async function makeEnvironment({ installedModels = ['Hy-MT3-1.8B-Q8_0:latest', 'qwen2.5:3b'], streamCompleted = true } = {}) {
  const local = makeStorage({
    settingsVersion: 1,
    endpoint: 'http://127.0.0.1:11434',
    model: 'Hy-MT3-1.8B-Q8_0:latest',
    keepAlive: '30m',
    targetLanguage: 'fa',
    think: false
  });
  const session = makeStorage();
  const runtimeMessages = makeEvent();
  const calls = [];
  const chrome = {
    storage: { local, session, onChanged: makeEvent() },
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
      async sendMessage() { return {}; },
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
    if (target.endsWith('/api/show')) {
      return makeJsonResponse({ thinking: { values: ['enabled'] } });
    }
    if (target.endsWith('/api/chat')) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(JSON.stringify({
            message: { content: 'سلام' },
            done: false
          }) + '\n'));
          controller.enqueue(encoder.encode(JSON.stringify({
            message: { content: ' دنیا' },
            done: streamCompleted,
            ...(streamCompleted ? { done_reason: 'stop' } : {})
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
  vm.runInContext(
    originalBackground + '\nglobalThis.__tazinoTest = { streamTranslation, getOllamaHealth, getSettings };',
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

  return { context, send, local, session, calls };
}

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
