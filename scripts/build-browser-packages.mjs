import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.resolve(process.argv[2] || path.join(root, 'dist', 'browser-packages'));
const manifestBase = JSON.parse(await readFile(path.join(root, 'extension', 'manifest.json'), 'utf8'));
const packageFiles = (await readFile(path.join(root, 'release-files.txt'), 'utf8'))
  .split(/\r?\n/)
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'));
const backgroundScripts = ['migration.js', 'text-utils.js', 'translation-prompts.js', 'background.js'];

async function build(target) {
  const directory = path.join(outputRoot, target);
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  for (const relativePath of packageFiles) {
    const source = path.join(root, relativePath);
    const packagePath = relativePath.startsWith('extension/')
      ? relativePath.slice('extension/'.length)
      : relativePath;
    if (packagePath === 'manifest.json' || packagePath === 'background-worker.js') continue;
    const destination = path.join(directory, packagePath);
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(source, destination, { recursive: true, force: true });
  }
  const manifest = structuredClone(manifestBase);
  delete manifest.key;
  delete manifest.minimum_chrome_version;
  manifest.description = 'Cross-browser English–Persian translator for Ollama.';
  manifest.background = { scripts: backgroundScripts, persistent: false };
  if (target === 'firefox') {
    manifest.browser_specific_settings = {
      gecko: { id: 'tazino-translator@ali.des.ai', strict_min_version: '128.0' }
    };
  } else {
    // Safari's supported version is documented separately; omit nonstandard manifest keys.
    delete manifest.browser_specific_settings;
  }
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return directory;
}
for (const target of ['firefox', 'safari']) {
  console.log('Built ' + target + ' WebExtension package at ' + await build(target));
}
