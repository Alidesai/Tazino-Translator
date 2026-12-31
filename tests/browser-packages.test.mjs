import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Firefox and Safari packages have browser-specific Manifest V3 backgrounds', async () => {
  const output = await mkdtemp(path.join(os.tmpdir(), 'tazino-browser-build-'));
  try {
    const staleFirefoxDirectory = path.join(output, 'firefox');
    await mkdir(staleFirefoxDirectory, { recursive: true });
    await writeFile(path.join(staleFirefoxDirectory, 'obsolete-package-file.txt'), 'stale');
    const build = spawnSync(process.execPath, [path.join(root, 'scripts', 'build-browser-packages.mjs'), output], { encoding: 'utf8' });
    assert.equal(build.status, 0, build.stderr || build.stdout);
    const expected = ['migration.js', 'text-utils.js', 'translation-prompts.js', 'background.js'];
    const sourceManifest = JSON.parse(await readFile(path.join(root, 'extension', 'manifest.json'), 'utf8'));
    await assert.rejects(readFile(path.join(staleFirefoxDirectory, 'obsolete-package-file.txt')));
    for (const browser of ['firefox', 'safari']) {
      const folder = path.join(output, browser);
      const manifest = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));
      assert.equal(manifest.manifest_version, 3);
      assert.equal(manifest.version, sourceManifest.version);
      assert.equal(manifest.name, sourceManifest.name);
      assert.deepEqual(manifest.background.scripts, expected);
      assert.equal(manifest.background.persistent, false);
      assert.equal(manifest.background.service_worker, undefined);
      assert.equal(manifest.key, undefined);
      assert.equal(manifest.minimum_chrome_version, undefined);
      assert.ok((await readFile(path.join(folder, 'background.js'), 'utf8')).length > 0);
      await assert.rejects(readFile(path.join(folder, 'background-worker.js')));
      assert.ok((await readFile(path.join(folder, 'LICENSE'), 'utf8')).includes('Apache License'));
      assert.ok((await readFile(path.join(folder, 'NOTICE'), 'utf8')).includes('Ali.des.ai'));
    }
    const firefox = JSON.parse(await readFile(path.join(output, 'firefox', 'manifest.json'), 'utf8'));
    assert.equal(firefox.browser_specific_settings.gecko.id, 'tazino-translator@ali.des.ai');
    const safari = JSON.parse(await readFile(path.join(output, 'safari', 'manifest.json'), 'utf8'));
    assert.equal(safari.browser_specific_settings, undefined);
    assert.deepEqual(safari.background.scripts, expected);
  } finally { await rm(output, { recursive: true, force: true }); }
});
