import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const migrationSource = await readFile(new URL('../extension/migration.js', import.meta.url), 'utf8');
const contentSource = await readFile(new URL('../extension/content.js', import.meta.url), 'utf8');

test('page-context preference migration never touches session storage', async () => {
  const calls = [];
  const local = {
    async get(keys) {
      calls.push(['local.get', keys]);
      return { tarjomanPanelReadingScale: 1.2 };
    },
    async set(values) { calls.push(['local.set', values]); },
    async remove(keys) { calls.push(['local.remove', keys]); }
  };
  const storage = { local };
  Object.defineProperty(storage, 'session', {
    get() { throw new Error('session storage must not be accessed from a page context'); }
  });
  const sandbox = {
    chrome: { storage },
    console: { warn() {} },
    Date,
    JSON,
    Object,
    Number,
    Math,
    Promise,
    Set,
    String,
    Array
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(migrationSource, sandbox);
  await sandbox.TAZINO_MIGRATION.migrateLocalPreferences();

  assert.deepEqual(calls.map(([name]) => name), ['local.get', 'local.set', 'local.remove']);
  assert.equal(JSON.stringify(calls[1][1]), JSON.stringify({ tazinoPanelReadingScale: 1.2 }));
});

test('content script only requests local-preference migration, never history/session migration', () => {
  const start = contentSource.indexOf('async function loadPanelReadingScale()');
  const end = contentSource.indexOf('\n  function savePanelReadingScale()', start);
  assert.ok(start >= 0 && end > start);
  const loader = contentSource.slice(start, end);
  assert.match(loader, /TAZINO_MIGRATION\.migrateLocalPreferences\(\)/);
  assert.doesNotMatch(loader, /migrateStorage\s*\(/);
});

test('full history migration remains owned by the extension background entry point', async () => {
  const background = await readFile(new URL('../extension/background.js', import.meta.url), 'utf8');
  assert.match(background, /const storageMigrationReady = TAZINO_MIGRATION\.migrateStorage\(\)/);
});
