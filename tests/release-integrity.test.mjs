import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extensionRoot = path.join(root, 'extension');
const resolveSource = async relative => {
  const candidates = [path.join(extensionRoot, relative), path.join(root, relative)];
  for (const candidate of candidates) {
    try { await access(candidate); return candidate; } catch { }
  }
  return candidates[0];
};
const read = async relative => readFile(await resolveSource(relative), 'utf8');
const exists = async relative => {
  try { await access(await resolveSource(relative)); return true; }
  catch { return false; }
};
async function listFiles(directory, extension) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await listFiles(fullPath, extension));
    else if (entry.isFile() && (!extension || fullPath.toLowerCase().endsWith(extension))) output.push(fullPath);
  }
  return output;
}
const listExtensionFiles = async extension => (await listFiles(extensionRoot, extension))
  .map(fullPath => path.relative(extensionRoot, fullPath));

test('Chromium Manifest V3 uses a dedicated worker bootstrap that imports all dependencies', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const worker = await read('background-worker.js');
  assert.equal(manifest.background.service_worker, 'background-worker.js');
  assert.ok(worker.includes("importScripts('migration.js', 'text-utils.js', 'translation-prompts.js', 'background.js')"));
  assert.ok(!(await read('background.js')).includes('importScripts('));
});

test('Manifest V3 metadata is valid and matches the README release version', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const readme = await read('README.md');
  const bugTemplate = await read('.github/ISSUE_TEMPLATE/bug_report.yml');
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'Tazino Translator');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.match(readme, new RegExp('Tazino Translator ' + manifest.version.replace(/\./g, '\\.')));
  assert.match(readme, /نسخهٔ سورس و نسخهٔ عمومی/);
  assert.match(readme, /Main branch source version/);
  assert.ok(readme.includes('Tazino-Translator-&lt;version&gt;.zip'), 'README must describe versioned Chromium packages without pinning a stale asset name.');
  assert.ok(readme.includes('Tazino-Translator-&lt;version&gt;-firefox.zip'), 'README must describe versioned Firefox packages.');
  assert.ok(readme.includes('Tazino-Translator-&lt;version&gt;-safari-source.zip'), 'README must describe versioned Safari packages.');
  assert.match(bugTemplate, /placeholder: Version shown on the extension details page/);
  assert.ok(manifest.key, 'The fixed extension key must remain present to preserve the extension ID.');
  assert.deepEqual(manifest.host_permissions, ['http://127.0.0.1/*', 'http://localhost/*']);
  assert.ok(manifest.permissions.includes('activeTab'));
  assert.ok(!manifest.permissions.includes('tabs'));
  assert.ok(!manifest.permissions.includes('unlimitedStorage'));
});

test('manifest entry points and icons exist in the package', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const required = [
    manifest.background?.service_worker,
    manifest.action?.default_popup,
    ...Object.values(manifest.icons || {})
  ].filter(Boolean);
  for (const relative of required) assert.equal(await exists(relative), true, relative + ' must exist');
});

test('all local script, stylesheet, image and page links resolve', async () => {
  const files = await listExtensionFiles('.html');
  assert.ok(files.length > 0);
  for (const htmlFile of files) {
    const source = await read(htmlFile);
    const refs = [...source.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)].map(match => match[1]);
    for (const raw of refs) {
      if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(raw)) continue;
      const clean = raw.split(/[?#]/, 1)[0];
      if (!clean) continue;
      const target = path.resolve(extensionRoot, path.dirname(htmlFile), clean);
      const allowedRepositoryDocuments = new Set([path.join(root, 'LICENSE'), path.join(root, 'NOTICE')]);
      assert.ok(
        target === extensionRoot ||
        target.startsWith(extensionRoot + path.sep) ||
        allowedRepositoryDocuments.has(target),
        htmlFile + ' contains an unsafe local path: ' + raw
      );
      await stat(target).catch(() => assert.fail(htmlFile + ' references a missing local file: ' + raw));
    }
  }
});

test('GitHub source archives exclude development-only files but retain the extension', async () => {
  const archive = execFileSync('git', ['archive', '--format=tar', 'HEAD']);
  const names = execFileSync('tar', ['-tf', '-'], { input: archive, encoding: 'utf8' })
    .split(/\r?\n/)
    .filter(Boolean);
  const forbidden = [
    /^\.github(?:\/|$)/,
    /^tests(?:\/|$)/,
    /^benchmarks(?:\/|$)/,
    /^scripts(?:\/|$)/,
    /^tools(?:\/|$)/,
    /^\.gitignore$/,
    /^\.gitattributes$/,
    /^README\.md$/,
    /^PRIVACY\.md$/
  ];
  for (const name of names) {
    assert.equal(forbidden.some(pattern => pattern.test(name)), false, 'Source archive contains development-only file: ' + name);
  }
  for (const required of ['extension/manifest.json', 'extension/background.js', 'extension/popup.html', 'extension/popup.js', 'extension/content.js', 'extension/assets/icons/icon128.png']) {
    assert.ok(names.includes(required), 'Source archive is missing required extension file: ' + required);
  }
});

test('GitHub issue forms exist and support links use the matching templates', async () => {
  const bugForm = await read('.github/ISSUE_TEMPLATE/bug_report.yml');
  const featureForm = await read('.github/ISSUE_TEMPLATE/feature_request.yml');
  const about = await read('about.html');
  const readme = await read('README.md');
  assert.match(bugForm, /id: steps/);
  assert.match(bugForm, /id: actual/);
  assert.match(featureForm, /id: problem/);
  assert.match(featureForm, /id: proposal/);
  for (const source of [about, readme]) {
    assert.match(source, /issues\/new\?template=bug_report\.yml/);
    assert.match(source, /issues\/new\?template=feature_request\.yml/);
  }
});

test('HTML pages contain no duplicate IDs', async () => {
  const files = await listExtensionFiles('.html');
  for (const htmlFile of files) {
    const source = await read(htmlFile);
    const ids = [...source.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]);
    const seen = new Set();
    const duplicates = new Set();
    for (const id of ids) {
      if (seen.has(id)) duplicates.add(id);
      seen.add(id);
    }
    assert.deepEqual([...duplicates], [], htmlFile + ' has duplicate IDs');
  }
});

test('setup page shows browser-specific manual load and current operating-system instructions', async () => {
  const setup = await read('setup.html');
  const pages = await read('pages.js');
  assert.match(setup, /class="card ollama-origin-instructions" data-lang="fa"/);
  assert.match(setup, /data-os="windows"/);
  assert.match(setup, /data-os="mac"/);
  assert.match(setup, /data-os="linux"/);
  assert.match(setup, /data-browser="chromium firefox"/);
  assert.match(pages, /note\.hidden = !note\.dataset\.os\.split/);
  assert.match(pages, /card\.hidden = platform === 'windows' && browserName === 'chromium'/);
  assert.match(pages, /safari-web-extension/);
  assert.match(pages, /moz-extension/);
  assert.match(pages, /copyOriginButton\.disabled = !origin/);
  const persianStep2 = setup.split('<p class="card-kicker">گام ۲</p>')[1]?.split('</section>')[0] || '';
  const englishStep2 = setup.split('<p class="card-kicker">Step 2</p>')[1]?.split('</section>')[0] || '';
  assert.match(persianStep2, /<li><strong>Safari در macOS 15\.4 و جدیدتر/);
  assert.match(englishStep2, /<li><strong>Safari on macOS 15\.4 or later/);
  assert.match(persianStep2, /Load Temporary Add-on/);
  assert.match(englishStep2, /Load Temporary Add-on/);
  assert.match(persianStep2, /Add Temporary Extension/);
  assert.match(englishStep2, /Add Temporary Extension/);
  assert.doesNotMatch(persianStep2, /<\/ul>\s*<li><strong>Safari/);
  assert.doesNotMatch(englishStep2, /<\/ul>\s*<li><strong>Safari/);
  assert.doesNotMatch(pages, /downloadHelperButton|buildWindowsOllamaHelper|Tazino_Ollama_Access\.bat/);
});

test('reading the setup guide is informational and never gates translation', async () => {
  const popup = await read('popup.js');
  const background = await read('background.js');
  const beginStart = popup.indexOf('async function beginTranslation()');
  const beginEnd = popup.indexOf('async function swapDirection()', beginStart);
  const begin = popup.slice(beginStart, beginEnd);
  assert.doesNotMatch(begin, /if\s*\(!setupAccepted\)/);
  assert.doesNotMatch(background, /tazinoSetupAccepted|setupAccepted/);
  assert.match(begin, /lastHealth\.state !== 'ready'/);
  assert.match(background, /const endpoint = cleanEndpoint\(settings\.endpoint\)/);
  assert.match(background, /function translatePartAdaptively\(/);
  assert.doesNotMatch(background, /const overLimit = maxInputChars > 0/);
});

test('the first translate click waits for Ollama and rechecks stale offline status', async () => {
  const popup = await read('popup.js');
  const beginStart = popup.indexOf('async function beginTranslation()');
  const beginEnd = popup.indexOf('async function swapDirection()', beginStart);
  const begin = popup.slice(beginStart, beginEnd);
  const healthStart = popup.indexOf('async function checkConnection()');
  const healthEnd = popup.indexOf('async function preloadModel()', healthStart);
  const health = popup.slice(healthStart, healthEnd);
  assert.match(begin, /await checkConnection\(\)/);
  assert.match(begin, /if \(!lastHealth\?\.ok \|\| lastHealth\.state !== 'ready'\)/);
  assert.match(begin, /waitingForInitialHealth = true/);
  assert.match(health, /if \(healthCheckPromise\) return healthCheckPromise/);
  assert.match(health, /if \(healthCheckPromise === request\) healthCheckPromise = null/);
});

test('popup listens for persistent local history changes rather than session changes', async () => {
  const popup = await read('popup.js');
  assert.match(popup, /if \(area === 'local' && changes\[HISTORY_KEY\]\)/);
  assert.doesNotMatch(popup, /if \(area === 'session' && changes\[HISTORY_KEY\]\)/);
  assert.match(popup, /const HISTORY_PAGE_SIZE = 100/);
  assert.match(popup, /historyDisplayLimit \+= HISTORY_PAGE_SIZE/);
});

test('the setup guide contains one ordered set of installation steps in both languages', async () => {
  const setup = await read('setup.html');
  for (const [label, pattern] of [
    ['Persian step 2', /<p class="card-kicker">گام ۲<\/p>/g],
    ['Persian step 3', /<p class="card-kicker">گام ۳<\/p>/g],
    ['English step 2', /<p class="card-kicker">Step 2<\/p>/g],
    ['English step 3', /<p class="card-kicker">Step 3<\/p>/g]
  ]) {
    assert.equal([...setup.matchAll(pattern)].length, 1, label + ' must appear exactly once.');
  }
  assert.ok(setup.indexOf('گام ۱') < setup.indexOf('گام ۲'));
  assert.ok(setup.indexOf('گام ۲') < setup.indexOf('گام ۳'));
  assert.ok(setup.indexOf('Step 1') < setup.indexOf('Step 2'));
  assert.ok(setup.indexOf('Step 2') < setup.indexOf('Step 3'));
});

test('popup and settings scripts reference only existing static element IDs', async () => {
  for (const [htmlFile, scriptFile] of [['popup.html', 'popup.js'], ['options.html', 'options.js']]) {
    const html = await read(htmlFile);
    const script = await read(scriptFile);
    const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]));
    const references = [...script.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(match => match[1]);
    const missing = [...new Set(references.filter(id => !ids.has(id)))];
    assert.deepEqual(missing, [], scriptFile + ' references missing HTML IDs');
  }
});

test('all JavaScript source files parse as classic extension scripts', async () => {
  const files = await listExtensionFiles('.js');
  for (const file of files) {
    const source = await read(file);
    assert.doesNotThrow(() => new Function(source), file + ' must parse');
  }
});

test('all translated internal pages have matching page dictionary keys in both languages', async () => {
  const pageSource = await read('pages.js');
  const dictionaryStart = pageSource.indexOf('const PAGE_I18N = {');
  const dictionaryEnd = pageSource.indexOf('\n\n  function getCachedLang', dictionaryStart);
  assert.ok(dictionaryStart >= 0 && dictionaryEnd > dictionaryStart, 'Page dictionaries must remain available.');
  const context = {};
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(
    pageSource.slice(dictionaryStart, dictionaryEnd) + '\nglobalThis.__PAGE_I18N = PAGE_I18N;',
    context,
    { filename: 'page-i18n-test.js' }
  );
  const dictionaries = context.__PAGE_I18N;
  for (const htmlFile of ['about.html', 'guide.html', 'privacy.html', 'setup.html']) {
    const source = await read(htmlFile);
    const page = source.match(/<body[^>]*data-page=["']([^"']+)["']/i)?.[1];
    assert.ok(page && dictionaries[page], htmlFile + ' must map to a page dictionary.');
    const keys = [...source.matchAll(/\bdata-i18n(?:-title|-aria)?=["']([^"']+)["']/gi)].map(match => match[1]);
    for (const lang of ['fa', 'en']) {
      for (const key of keys) {
        assert.ok(Object.prototype.hasOwnProperty.call(dictionaries[page][lang], key),
          htmlFile + ' references a missing ' + lang + ' translation: ' + key);
      }
    }
  }
  assert.doesNotMatch(pageSource, /setupHelperUnavailable/);
  assert.match(pageSource, /setupOriginUnavailable/);
});

test('popup and settings localization keys exist in both languages', async () => {
  const context = {};
  context.globalThis = context;
  vm.runInNewContext(await read('strings.js'), context, { filename: 'strings.js' });
  const translations = context.TAZINO_I18N;
  assert.ok(translations);
  for (const htmlFile of ['popup.html', 'options.html']) {
    const source = await read(htmlFile);
    const keys = [...source.matchAll(/\bdata-i18n(?:-title|-aria)?=["']([^"']+)["']/gi)].map(match => match[1]);
    for (const lang of ['fa', 'en']) {
      const dict = translations.strings(lang);
      for (const key of keys) {
        assert.ok(Object.prototype.hasOwnProperty.call(dict, key), htmlFile + ' references missing ' + lang + ' key: ' + key);
      }
    }
  }
});

test('current release notes match the manifest and document the reliability changes', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const notes = await read('release-notes/v' + manifest.version + '.md');
  assert.match(notes, new RegExp('Tazino ' + manifest.version.replace(/\\./g, '\\\\.') ));
  assert.match(notes, /اعتبارسنجی قالب‌بندی پیش از نمایش/);
  assert.match(notes, /تلاش مجدد ایزوله/);
  assert.match(notes, /حذف منظم تاریخچه/);
  assert.match(notes, /Formatting validation before display/);
  assert.match(notes, /Isolated adaptive retries/);
  assert.match(notes, /Consistent history eviction/);
});

test('release workflow packages the checked-out main branch through manual dispatch', async () => {
  const workflow = await read('.github/workflows/release.yml');
  assert.match(workflow, /^on:\n  push:\n/m);
  assert.match(workflow, /^  push:\n    branches:\n      - main\n    paths:\n      - extension\/manifest\.json/m);
  assert.match(workflow, /^  workflow_dispatch:/m);
  assert.match(workflow, /EVENT_NAME/);
  assert.match(workflow, /DISPATCH_PUBLISH_RELEASE/);
  assert.match(workflow, /PUBLISH_RELEASE=/);
  assert.match(workflow, /release_notes_b64/);
  assert.match(workflow, /if: \$\{\{ steps\.version\.outputs\.publish_release != 'true' \}\}/);
  assert.match(workflow, /if: \$\{\{ steps\.version\.outputs\.publish_release == 'true' \}\}/);
  assert.equal(workflow.split('name: Stage and validate the clean end-user package').length - 1, 1);
  assert.match(workflow, /done < release-files\.txt/);
  assert.match(workflow, /PACKAGE_NAME="Tazino-Translator-\$VERSION"/);
  assert.match(workflow, /\(cd "\$STAGE" && zip -qr "\$ZIP" "\$PACKAGE_NAME"\)/);
  assert.match(workflow, /for required in "manifest\.json" "Tazino Setup\.exe"/);
  assert.match(workflow, /grep -Fxq "\$PACKAGE_NAME\/\$required"/);
  assert.match(workflow, /grep -Ev "\^\$PACKAGE_NAME/);
  assert.doesNotMatch(workflow, /grep -Fxq "\$required"/);
  assert.match(workflow, /unzip -Z1 "\$ZIP" \| grep -E/);
  assert.match(workflow, /release-files[.]txt/);
  assert.doesNotMatch(workflow, /if find \$PACKAGE[\s\S]{0,160}mkdir -p dist/);

  const quality = await read('.github/workflows/quality.yml');
  assert.match(quality, /Compress-Archive -Path \$packageRoot -DestinationPath \$zipPath/);
  assert.match(quality, /StartsWith\(\$expectedPrefix/);
  assert.match(quality, /"\$expectedPrefix\$required"/);
  assert.doesNotMatch(quality, /Compress-Archive -Path \(Join-Path \$packageRoot '\*'\)/);
});

test('one shared release-files manifest drives both test and release ZIP creation', async () => {
  const lines = (await read('release-files.txt')).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  assert.ok(lines.length > 0);
  assert.equal(new Set(lines).size, lines.length, 'Package paths must be unique.');
  for (const file of lines) {
    assert.equal(await exists(file), true, 'Package path is missing: ' + file);
    assert.doesNotMatch(file, /^(?:\.github|tests|benchmarks|scripts|tools|README\.md|PRIVACY\.md|release-files\.txt)(?:\/|$)/);
  }
  for (const required of ['LICENSE', 'NOTICE', 'extension/manifest.json', 'extension/background.js', 'extension/background-worker.js', 'extension/content.js', 'extension/popup.html', 'extension/popup.js', 'extension/options.html', 'extension/options.js', 'extension/privacy.html', 'extension/setup.html', 'extension/assets']) {
    assert.ok(lines.includes(required), 'Required end-user source path is missing: ' + required);
  }
  assert.match(await read('.github/workflows/quality.yml'), /release-files\.txt/);
  assert.match(await read('.github/workflows/release.yml'), /release-files\.txt/);
  assert.match(await read('.gitattributes'), /\/release-files\.txt export-ignore/);
});

test('both privacy pages list only data the current extension actually stores', async () => {
  for (const privacy of [await read('PRIVACY.md'), await read('privacy.html')]) {
    assert.doesNotMatch(privacy, /Setup acknowledgement|تأیید راه‌اندازی|tazinoSetupAccepted/i);
    assert.match(privacy, /5 MB|۵ مگابایت/);
    assert.doesNotMatch(privacy, /90 days|۹۰ روز|80%|۸۰٪|4 MiB|۴ مگابایت/);
    assert.match(privacy, /January 1, 2027|۱ ژانویهٔ ۲۰۲۷/);
    assert.match(privacy, /Clear History|پاکش کنید|پاک‌کردن تاریخچه|تاریخچه دکمهٔ پاک کردن جداگانه دارد/);
    }
  assert.doesNotMatch(await read('pages.css'), /setup-consent-/);
});

test('Windows setup prevents closing during active network or model operations', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  assert.match(gui, /FormClosing \+= delegate\(object sender, FormClosingEventArgs e\)/);
  assert.match(gui, /if \(busy \|\| connectionCheckInProgress\)/);
  assert.match(gui, /e\.Cancel = true/);
  assert.match(gui, /connectionCheckInProgress = false/);
  assert.match(gui, /if \(busy \|\| connectionCheckInProgress\) return/);
});

test('release workflow preserves an existing version tag when replacing public package assets', async () => {
  const workflow = await read('.github/workflows/release.yml');
  assert.match(workflow, /replace_existing_tag:/);
  assert.match(workflow, /preserving its existing tag/);
  assert.match(workflow, /DISPATCH_REPLACE_EXISTING_TAG/);
  assert.match(workflow, /REPLACE_EXISTING_TAG/);
  assert.match(workflow, /git ls-remote --exit-code origin "refs\/tags\/\$TAG"/);
  assert.match(workflow, /git rev-list -n 1 "\$TAG"/);
  assert.match(workflow, /EXISTING_TAG_COMMIT.*GITHUB_SHA/);
  assert.match(workflow, /Keeping existing tag "\$TAG"|Keeping existing tag \$TAG/);
  assert.match(workflow, /gh release upload "\$TAG"[\s\S]*--clobber/);
  assert.match(workflow, /gh release edit "\$TAG" --title[\s\S]*--notes/);
  assert.doesNotMatch(workflow, /git tag -f "\$TAG" "\$GITHUB_SHA"/);
  assert.doesNotMatch(workflow, /git push --force origin "refs\/tags\/\$TAG"/);
  assert.doesNotMatch(workflow, /Bump manifest\.json and publish a new version/);
});

test('documentation does not refer to the deliberately removed CHANGELOG', async () => {
  assert.equal(await exists('CHANGELOG.md'), false);
  for (const file of ['README.md', 'guide.html', 'setup.html']) {
    assert.doesNotMatch(await read(file), /CHANGELOG|changelog/i, file + ' must not link to a removed changelog');
  }
});

test('creator attribution is concise and consistent in Persian and English', async () => {
  const readme = await read('README.md');
  const about = await read('about.html');
  for (const source of [readme, about]) {
    assert.match(source, /Ali\.des\.ai/);
    assert.doesNotMatch(source, /Google Translate|Microsoft Translator|I used AI tools|first software project|still learning|ابزارهای هوش مصنوعی|اولین پروژهٔ نرم‌افزاری|در حال یادگرفتنم/i);
  }
  assert.match(readme, /سازندهٔ اصلی و تنها سازندهٔ پروژه:\s*Ali\.des\.ai/);
  assert.match(readme, /Original and sole creator:\s*Ali\.des\.ai/);
  assert.match(about, /سازندهٔ اصلی و تنها سازندهٔ پروژه:\s*Ali\.des\.ai/);
  assert.match(about, /Original and sole creator:\s*Ali\.des\.ai/);
});

test('the floating panel uses the Tazino namespace, not the legacy prefix', async () => {
  const panelSource = await read('content.js');
  assert.ok(panelSource.includes('.tz-panel'), 'The shadow panel must use the Tazino CSS namespace.');
  assert.doesNotMatch(panelSource, /tj-/);
});

test('Hy-MT3 is kept in its documented non-thinking mode', async () => {
  const background = await read('background.js');
  assert.match(background, /if \(isHyMtModel\(model\)\) \{[\s\S]*?const capabilities = \[\];/);
  assert.match(background, /temperature: Number\.isFinite\(requestOptions\.temperature\).*hyMt \? 0\.7/);
  assert.match(background, /top_p: 0\.6, top_k: 20, repeat_penalty: 1\.05/);
  assert.match(background, /HY_MT3_MAX_OUTPUT_TOKENS = 4096/);
});

test('Windows setup uses a native double-click GUI, not generated shell scripts', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  const setup = await read('setup.html');
  const pages = await read('pages.js');
  assert.match(gui, /class SetupForm : Form/);
  assert.match(gui, /ServicePointManager\.SecurityProtocol \|= SecurityProtocolType\.Tls12/);
  assert.match(gui, /string userValue = Environment\.GetEnvironmentVariable\("OLLAMA_ORIGINS", EnvironmentVariableTarget\.User\);/);
  assert.match(gui, /FolderBrowserDialog/);
  assert.match(gui, /OpenFileDialog/);
  assert.match(gui, /HttpCompletionOption\.ResponseHeadersRead/);
  assert.match(gui, /SHA256\.Create\(\)/);
  assert.match(gui, /OLLAMA_ORIGINS/);
  assert.match(gui, /EnvironmentVariableTarget\.User/);
  assert.match(gui, /string userValue = Environment\.GetEnvironmentVariable\("OLLAMA_ORIGINS", EnvironmentVariableTarget\.User\);/);
  assert.match(gui, /string machineValue = Environment\.GetEnvironmentVariable\("OLLAMA_ORIGINS", EnvironmentVariableTarget\.Machine\) \?\? "";/);
  assert.match(gui, /effectiveValue = String\.IsNullOrWhiteSpace\(userValue\) \? machineValue : userValue/);
  assert.match(gui, /private bool IsExtensionOriginConfigured\(\)/);
  assert.match(gui, /chrome-extension:\/\/\*.*StringComparison\.OrdinalIgnoreCase/);
  assert.match(gui, /SetIndicator\(connectionValue, "API فعال است", 1\)/);
  assert.match(gui, /private void UpdateOriginIndicator\(\)/);
  assert.match(gui, /BroadcastEnvironmentChange\(\)/);
  assert.match(gui, /Arguments = "create "/);
  assert.doesNotMatch(gui, /Replace\("\\\\", "\\\\\\\\"\)/);
  const manifest = JSON.parse(await read('manifest.json'));
  const digest = createHash('sha256').update(Buffer.from(manifest.key, 'base64')).digest().subarray(0, 16);
  const extensionId = [...digest].map(byte => String.fromCharCode(97 + (byte >> 4), 97 + (byte & 15))).join('');
  assert.ok(gui.includes('chrome-extension://' + extensionId), 'The native assistant must target the fixed manifest extension ID.');
  assert.match(gui, /CreateNoWindow = true/);
  assert.match(setup, /Tazino Setup\.exe/);
  assert.doesNotMatch(setup + pages, /Tazino_Ollama_Access\.bat|buildWindowsOllamaHelper|powershell -ExecutionPolicy|bash \.\/scripts/i);
});

test('incomplete length-limited translations are not saved as completed history', async () => {
  const background = await read('background.js');
  const start = background.indexOf('function isCompleteTranslationResult(result) {');
  const end = background.indexOf('\nasync function streamTranslation', start);
  assert.ok(start >= 0 && end > start, 'The history completion guard must exist.');
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    background.slice(start, end) + '\nglobalThis.__isComplete = isCompleteTranslationResult;',
    context,
    { filename: 'history-completion-test.js' }
  );
  assert.equal(context.__isComplete({ text: 'Complete translation', doneReason: 'stop' }), true);
  assert.equal(context.__isComplete({ text: 'Partial translation', doneReason: 'length' }), false);
  assert.equal(context.__isComplete({ text: '', doneReason: 'stop' }), false);
  assert.equal(context.__isComplete(null), false);
  assert.equal(background.split('if (isCompleteTranslationResult(result)) {').length - 1, 2);
});

test('the project uses Apache 2.0 and preserves original project attribution', async () => {
  assert.equal(await exists('LICENSE'), true, 'The project license must be present at the repository root.');
  assert.equal(await exists('NOTICE'), true, 'The original project attribution notice must be present.');
  const license = await read('LICENSE');
  const notice = await read('NOTICE');
  assert.match(license, /Apache License/);
  assert.match(license, /Version 2\.0/);
  assert.match(license, /SPDX-License-Identifier: Apache-2\.0/);
  assert.match(license, /4\. Redistribution/);
  assert.match(license, /2\. Grant of Copyright License/);
  assert.match(notice, /Copyright 2026 Ali\.des\.ai/);
  assert.match(notice, /https:\/\/github\.com\/lm9198810-design\/Tazino-Translator/);
  assert.equal(await exists('extension/assets/fonts/OFL.txt'), true, 'The bundled font license must remain with the fonts.');
});

test('public documentation stays factual, concise, and license-consistent', async () => {
  const readme = await read('README.md');
  const about = await read('about.html');
  assert.ok(readme.includes('Apache License 2.0'));
  assert.ok(readme.includes('NOTICE'));
  assert.doesNotMatch(readme, /PolyForm Noncommercial/);
  assert.ok(about.includes('Apache License 2.0'));
  assert.ok(about.includes('NOTICE'));
  assert.doesNotMatch(about, /PolyForm Noncommercial/);
  assert.doesNotMatch(readme, /Tazino_Translator/);
  assert.doesNotMatch(about, /Tazino_Translator/);
  assert.doesNotMatch(readme, /after the repository becomes public|پس از عمومی‌شدن مخزن/i);
  assert.match(readme, /## Features/);
  assert.match(readme, /## امکانات اصلی/);
  assert.doesNotMatch(readme + about, /Microsoft Translator|better than several commercial services|از چند سرویس تجاری.*بهتر/i);
  assert.doesNotMatch(readme, /This channel is open to everyone/);
});

test('models without Think support never receive a think request field', async () => {
  const background = await read('background.js');
  assert.match(background, /const mayUseThinkField = settings\.thinkSupported !== false && !hyMt;/);
  assert.match(background, /const thinkAttempts = mayUseThinkField \? \[true, false\] : \[false\];/);
  assert.match(background, /if \(useThinkField && mayUseThinkField && requestOptions\.allowThinking !== false\) body\.think = settings\.thinkValue \?\? thinkEnabled;/);
  assert.equal((background.match(/thinkValue: thinking\.value/g) || []).length, 2);
});

test('graphical setup source and benchmark assets are present', async () => {
  assert.equal(await exists('tools/installer/TazinoSetup.cs'), true);
  assert.equal(await exists('scripts/setup-model.ps1'), false);
  assert.equal(await exists('scripts/setup-model.sh'), false);
  assert.equal(await exists('scripts/import-model.ps1'), false);
  assert.equal(await exists('scripts/import-model.sh'), false);
  const gui = await read('tools/installer/TazinoSetup.cs');
  assert.match(gui, /Hy-MT3-1\.8B-Q8_0/);
  assert.match(gui, /03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8/);
  assert.match(gui, /OLLAMA_ORIGINS/);
  assert.equal(await exists('benchmarks/SCORING.md'), true);
  assert.equal(await exists('benchmarks/corpus.json'), true);
  assert.match(await read('.github/workflows/release.yml'), /workflow_dispatch/);
  assert.doesNotMatch(await read('.github/workflows/release.yml'), /generate-notes|git archive/);
  assert.equal(await exists('benchmarks/corpus.json'), true);
  assert.equal(await exists('benchmarks/run.mjs'), true);
  assert.equal(await exists('benchmarks/SCORING.md'), true);
  const manifest = JSON.parse(await read('manifest.json'));
  const readme = await read('README.md');
  assert.ok(readme.includes('Tazino Translator ' + manifest.version));
});


test('setup documentation matches the shipped GUI and its exact official-model import check', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  assert.match(gui, /ExpectedSha256 = "[a-f0-9]{64}"/);
  assert.match(gui, /SHA-256 فایل با مدل رسمی تطبیق ندارد/);

  for (const file of ['README.md', 'guide.html', 'setup.html', 'strings.js']) {
    const source = await read(file);
    assert.equal(source.includes('scripts/'), false, file + ' must not refer to removed setup scripts');
    assert.equal(source.includes('پوشهٔ <code>scripts</code>'), false, file + ' must not refer to removed setup scripts');
    assert.doesNotMatch(source, /existing GGUF file|select an existing GGUF file|فایل GGUF موجود|یک فایل GGUF موجود/i,
      file + ' must not imply arbitrary GGUF files can be imported');
  }
  for (const file of ['README.md', 'setup.html', 'strings.js']) {
    assert.match(await read(file), /SHA-256/i, file + ' must explain the official model checksum check');
  }
  const guide = await read('guide.html');
  assert.match(guide, /Tazino Setup\.exe/);
});


test('Windows setup can cancel model work without deleting the original GGUF file', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  assert.match(gui, /cancelOperationButton\.Click \+= delegate \{ CancelCurrentOperation\(\); \}/);
  assert.match(gui, /CancellationTokenSource\.CreateLinkedTokenSource\(timeout\.Token, operationToken\)/);
  assert.match(gui, /input\.ReadAsync\(buffer, 0, buffer\.Length, downloadCancellation\.Token\)/);
  assert.match(gui, /catch \(OperationCanceledException\)/);
  assert.match(gui, /private async Task VerifyModelFileAsync\(string path, CancellationToken cancellationToken\)/);
  assert.match(gui, /cancellationToken\.Register\(delegate/);
  assert.match(gui, /process\.Kill\(\)/);
  assert.match(gui, /cancelOperationButton\.Text = "در حال لغو…"/);
  const existingStart = gui.indexOf('if (File.Exists(modelPath))');
  const existingEnd = gui.indexOf('string partialPath = modelPath', existingStart);
  const existingFilePath = gui.slice(existingStart, existingEnd);
  assert.match(existingFilePath, /await ImportVerifiedFileAsync\(modelPath, false\)/);
  assert.doesNotMatch(existingFilePath, /VerifyModelFileAsync/);
  assert.match(gui, /فایل موقت حذف می‌شود و فایل اصلی دست‌نخورده می‌ماند/);
  assert.match(gui, /ثبت مدل لغو شد؛ فایل اصلی شما حفظ شده است/);
});


test('Windows setup detects supported browsers, targets the active profile, and never opens a package folder', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  const setup = await read('setup.html');
  const readme = await read('README.md');
  const workflow = await read('.github/workflows/release.yml');
  const quality = await read('.github/workflows/quality.yml');

  assert.match(gui, /private void DetectBrowsers\(\)/);
  const detectStart = gui.indexOf('private void DetectBrowsers()');
  const detectEnd = gui.indexOf('private BrowserOption FindDefaultBrowserOption()', detectStart);
  const detect = gui.slice(detectStart, detectEnd);
  assert.ok(detect.indexOf('FindForegroundBrowserOption()') < detect.indexOf('FindRunningBrowserOptions()'));
  assert.ok(detect.indexOf('FindRunningBrowserOptions()') < detect.indexOf('FindDefaultBrowserOption()'));
  assert.match(gui, /private BrowserOption FindForegroundBrowserOption\(\)/);
  assert.match(gui, /FindBrowserForWindow\(GetForegroundWindow\(\)\)/);
  assert.match(gui, /GetTopWindow\(IntPtr\.Zero\)/);
  assert.match(gui, /GetWindow\(window, GW_HWNDNEXT\)/);
  assert.match(gui, /IsWindowVisible\(windowHandle\)/);
  assert.match(gui, /IsIconic\(windowHandle\)/);
  assert.match(gui, /GetWindowThreadProcessId\(windowHandle, out processId\)/);
  assert.match(gui, /private List<BrowserOption> FindRunningBrowserOptions\(\)/);
  assert.match(gui, /private BrowserOption FindDefaultBrowserOption\(\)/);

  // Separate runtime entries represent distinct open profiles even when they share chrome.exe/msedge.exe.
  assert.match(gui, /Win32_Process WHERE ProcessId/);
  assert.match(gui, /ReadProcessCommandLine\(processId\)/);
  assert.match(gui, /ReadCommandLineSwitch\(commandLine, "user-data-dir"\)/);
  assert.match(gui, /ReadCommandLineSwitch\(commandLine, "profile-directory"\)/);
  assert.match(gui, /ReadCommandLineSwitch\(commandLine, "P"\)/);
  assert.match(gui, /ReadCommandLineSwitch\(commandLine, "profile"\)/);
  assert.match(gui, /browserCommandLines\.TryGetValue\(processId, out cached\)/);
  assert.match(gui, /ProcessId = \(int\)processId/);
  assert.match(gui, /WindowHandle = windowHandle/);

  // The minimum versions that are explicitly declared by the packages are enforced.
  assert.match(gui, /option\.Name\.StartsWith\("Google Chrome", StringComparison\.OrdinalIgnoreCase\) && parsed\.Major < 119/);
  assert.match(gui, /parsed\.Major < 128/);
  assert.match(gui, /Chrome 119 or later is required/);
  assert.match(gui, /Firefox 128 or later is required/);

  assert.match(gui, /openBrowserSetupButton\.Text = "بارگذاری افزونه در مرورگر"/);
  assert.match(gui, /openBrowserSetupButton\.Click \+= delegate \{ OpenBrowserSetup\(\); \}/);
  assert.match(gui, /openBrowserSetupButton\.Enabled = !operationActive && selectedBrowser != null && selectedBrowser\.IsSupported/);
  assert.ok(gui.includes("private const int SW_RESTORE = 9;"));
  assert.ok(gui.includes("private static extern bool SetForegroundWindow(IntPtr windowHandle);"));
  assert.ok(gui.includes("private static extern bool ShowWindow(IntPtr windowHandle, int command);"));
  assert.ok(gui.includes('SendKeys.SendWait("^l");'));
  assert.ok(gui.includes('SendKeys.SendWait("%{ENTER}");'));
  assert.ok(!gui.includes("BuildBrowserLaunchArguments"));
  assert.ok(gui.includes('"chrome://extensions/"'));

  const openStart = gui.indexOf('private void OpenBrowserSetup()');
  const openEnd = gui.indexOf('private void OpenManualGuide()', openStart);
  const openMethod = gui.slice(openStart, openEnd);
  assert.ok(openMethod.includes("selected.IsRunningProfile && selected.WindowHandle != IntPtr.Zero"));
  assert.ok(openMethod.includes("SetForegroundWindow(selected.WindowHandle)"));
  assert.ok(openMethod.includes("GetForegroundWindow() != selected.WindowHandle"));
  assert.ok(openMethod.includes("SendKeys.SendWait(selected.ExtensionsPage)"));
  assert.ok(openMethod.includes("Process.Start(browser)"));
  assert.doesNotMatch(openMethod, /explorer\.exe|ProcessStartInfo folder|IsFolderAlreadyOpenInExplorer|Directory\.Open/);

  // Explorer/COM-folder detection was removed entirely, not merely hidden behind a condition.
  assert.doesNotMatch(gui, /IsFolderAlreadyOpenInExplorer|NormalizeDirectoryPath|LocationURL|explorer\.exe|folderWasAlreadyOpen/);
  assert.doesNotMatch(gui, /using System\.Reflection;/);
  assert.match(gui, /private string GetExtensionDirectory\(bool firefox\)/);
  const resolverStart = gui.indexOf('private string GetExtensionDirectory(bool firefox)');
  const resolverEnd = gui.indexOf('private bool IsValidExtensionDirectory(string directory)', resolverStart);
  const resolver = gui.slice(resolverStart, resolverEnd);
  assert.doesNotMatch(resolver, /FolderBrowserDialog|OpenFileDialog|manifest\.json/);

  assert.match(gui, /manualGuideButton\.Text = "راهنمای نصب دستی"/);
  assert.match(gui, /class LanguageSelectionDialog : Form/);
  assert.match(gui, /new SetupForm\(language.UseEnglish\)/);
  assert.match(gui, /EnglishStrings/);
  assert.match(gui, /Only this extension's origin is added to your user settings/);
  assert.match(gui, /Checking the local Ollama API and Ollama version/);
  assert.match(gui, /First, Setup checks the local Ollama API response/);
  assert.match(gui, /exact model name is registered in Ollama/);
  assert.match(gui, /private DialogResult ShowMessage\(/);
  assert.match(gui, /System\.Windows\.Forms\.MessageBox\.Show\(this,\s+Localize/);
  assert.doesNotMatch(gui, /System\.Windows\.Forms\.ShowMessage/);
  assert.doesNotMatch(gui, /refreshModelButton|copyOriginButton/);
  assert.doesNotMatch(gui, /Localize\("[^"]*";/);
  assert.doesNotMatch(gui, /Shown \+= delegate[\s\S]*?OpenBrowserSetup\(\)/);
  assert.match(gui, /chooseBrowserButton\.Text = "انتخاب مرورگر دیگر…"/);
  assert.match(gui, /chooseBrowserButton\.Visible = true/);
  assert.match(gui, /chooseBrowserButton\.Enabled = !operationActive/);
  assert.match(gui, /private void ChooseBrowserExecutable\(\)/);
  assert.match(gui, /OpenFileDialog/);

  assert.match(gui, /private string GetPackageFolderName\(\)/);
  assert.match(gui, /Path\.Combine\(current, "firefox"\)/);
  assert.match(gui, /Tazino-Translator/);
  assert.match(gui, /پوشهٔ firefox باید کنار فایل Tazino Setup\.exe باشد/);
  assert.match(gui, /manifest\.json داخل پوشهٔ firefox/);

  assert.match(gui, /راه‌اندازی پیشنهادی/);
  assert.match(gui, /SetIndicator\(connectionValue, "API فعال است", 1\)/);
  assert.match(gui, /private void UpdateOriginIndicator\(\)/);
  assert.match(gui, /modelInstalled \? "مدل ثبت شده است" : "مدل نصب نیست"/);
  assert.match(gui, /private bool modelStatusKnown/);
  assert.match(gui, /ollamaOnline && modelStatusKnown && !modelInstalled/);
  assert.match(gui, /if \(!ollamaOnline \|\| !modelStatusKnown\)/);
  assert.match(gui, /یکی از موارد فهرست مدل‌های Ollama قالب معتبری ندارد/);
  assert.match(gui, /فهرست مدل‌های Ollama در قالب مورد انتظار دریافت نشد/);
  assert.match(gui, /private async Task RunQuickSetupAsync\(\)/);
  assert.match(gui, /private async Task DownloadAndInstallAsync\(\)/);
  assert.match(gui, /private async Task ImportExistingAsync\(\)/);
  assert.match(gui, /مجوز Chromium ثبت شده است/);
  for (const browserPage of ['chrome://extensions', 'edge://extensions', 'brave://extensions', 'opera://extensions', 'vivaldi://extensions', 'about:debugging']) {
    assert.ok(gui.includes(browserPage), 'Setup must have an extension page for ' + browserPage);
  }
  assert.match(gui, /Load Temporary Add-on/);
  assert.match(gui, /Developer mode/);
  assert.match(gui, /Load unpacked/);
  assert.match(gui, /FirefoxAddonId/);
  assert.match(gui, /selected\.IsFirefox/);
  assert.match(gui, /private async Task InstallOllamaAsync\(\)/);
  assert.match(gui, /private async Task OpenOllamaAppAsync\(\)/);
  assert.match(gui, /https:\/\/ollama\.com\/install\.ps1/);
  assert.match(gui, /OLLAMA_CHANNEL = 'stable'/);
  assert.match(gui, /https:\/\/ollama\.com\/download\/windows/);
  assert.match(gui, /FindOllamaApplication/);
  assert.match(gui, /UseShellExecute = true/);
  assert.match(gui, /Registry\.CurrentUser/);
  assert.match(gui, /Registry\.LocalMachine/);
  assert.match(gui, /IsValidExtensionDirectory/);
  assert.match(gui, /icon128\.png/);
  assert.match(gui, /AutoScroll = true/);
  assert.match(gui, /MinimumSize = new Size\(776, 560\)/);
  assert.doesNotMatch(gui, /StartOllamaAsync|Arguments\s*=\s*"serve"|OpenOllamaDownload/);

  assert.match(setup, /مرورگرهای پشتیبانی‌شدهٔ نصب‌شده/);
  assert.match(setup, /detects supported installed browsers/);
  assert.match(setup, /never opens a package folder/);
  assert.match(setup, /بارگذاری افزونه در مرورگر/);
  assert.match(setup, /Tazino-Translator-&lt;version&gt;/);
  assert.match(setup, /Load unpacked/);
  assert.match(setup, /Load Temporary Add-on/);
  assert.match(readme, /چند مرورگر، چند پروفایل/);
  assert.match(readme, /never opens a package folder/);
  assert.match(workflow, /cp -R "\$BROWSER_DIR\/firefox" "\$PACKAGE\/firefox"/);
  assert.match(workflow, /firefox\/manifest\.json/);
  assert.match(workflow, /\/reference:System\.Management\.dll/);
  assert.match(quality, /needs: \[tests, browser-packages\]/);
  assert.match(quality, /actions\/download-artifact@v4/);
  assert.match(quality, /Expand-Archive -LiteralPath \$firefoxZip/);
  assert.match(quality, /firefox\/manifest\.json/);
  assert.match(quality, /\/reference:System\.Management\.dll/);
});

test('Setup startup has no automatic browser or Explorer side effects', async () => {
  const gui = await read('tools/installer/TazinoSetup.cs');
  const start = gui.indexOf('public SetupForm(bool english)');
  const end = gui.indexOf('private void BuildInterface()', start);
  const constructor = gui.slice(start, end);
  assert.match(constructor, /Load \+= async delegate \{ await RefreshConnectionAsync\(\); \}/);
  assert.doesNotMatch(constructor, /OpenBrowserSetup\(\)|Process\.Start|explorer\.exe/);
  assert.match(gui, /openBrowserSetupButton\.Click \+= delegate \{ OpenBrowserSetup\(\); \}/);
  assert.doesNotMatch(gui, /IsFolderAlreadyOpenInExplorer|explorer\.exe|folderWasAlreadyOpen/);
});

test('release workflow publishes only on manifest version changes and cleans up older versions after success', async () => {
  const workflow = await read('.github/workflows/release.yml');
  assert.ok(workflow.includes("push:\n    branches:\n      - main\n    paths:\n      - extension/manifest.json"));
  assert.ok(workflow.includes('EVENT_NAME: ${{ github.event_name }}'));
  assert.ok(workflow.includes('RELEASE_NOTES="$(cat "$NOTES_FILE")"'));
  assert.ok(workflow.includes('gh release create "$TAG"'));
  assert.ok(workflow.includes('gh release view "$TAG"'));
  assert.ok(workflow.includes('gh release delete "$old_tag" --yes'));
  assert.ok(workflow.includes('git push origin ":refs/tags/$old_tag"'));
  assert.ok(workflow.includes('[[ -z "$old_tag" || "$old_tag" == "$TAG" ]]'));
});
