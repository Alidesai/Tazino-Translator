import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function read(path) {
  return readFile(new URL('../' + path, import.meta.url), 'utf8');
}

test('published version metadata remains synchronized without advertising unreleased main commits', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const update = JSON.parse(await read('update.json'));
  const releaseRequest = JSON.parse(await read('.github/release-request.json'));
  const readme = await read('README.md');
  const bugForm = await read('.github/ISSUE_TEMPLATE/bug_report.yml');

  const compareVersions = (left, right) => {
    const a = String(left).split('.').map(Number);
    const b = String(right).split('.').map(Number);
    assert.equal(a.length, 3);
    assert.equal(b.length, 3);
    for (let index = 0; index < 3; index++) {
      if (a[index] !== b[index]) return a[index] - b[index];
    }
    return 0;
  };
  assert.match(update.version, /^\\d+\\.\\d+\\.\\d+$/);
  assert.ok(compareVersions(update.version, manifest.version) <= 0,
    'Published update metadata must never advertise a version newer than the checked-out extension.');
  assert.equal(releaseRequest.version, manifest.version);
  assert.equal(update.release_url, 'https://github.com/lm9198810-design/Tazino-Translator/releases/tag/v' + update.version);
  assert.equal(update.download_url, 'https://github.com/lm9198810-design/Tazino-Translator/releases/download/v' + update.version + '/Tazino-Translator-' + update.version + '.zip');
  assert.match(update.sha256, /^[a-f0-9]{64}$/i);
  assert.ok(readme.includes('Tazino Translator ' + manifest.version));
  assert.ok(bugForm.includes('placeholder: ' + manifest.version));
});

test('README and user guide explain the full input cap and direction-specific model part limits', async () => {
  const readme = await read('README.md');
  const guide = await read('guide.html');
  assert.match(readme, /۶۰ هزار نویسه/);
  assert.match(readme, /۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی/);
  assert.match(readme, /up to 60,000 characters/);
  assert.match(readme, /10,000-character part limit for English-to-Persian and 6,000 for Persian-to-English/);
  assert.match(guide, /هر ورودی حداکثر ۶۰ هزار نویسه/);
  assert.match(guide, /۱۰ هزار نویسه در ترجمهٔ انگلیسی به فارسی و ۶ هزار نویسه در ترجمهٔ فارسی به انگلیسی/);
  assert.match(guide, /full input can contain up to 60,000 characters/);
  assert.match(guide, /10,000 characters for English-to-Persian and 6,000 for Persian-to-English/);
});

test('README, About, and Guide document partial-result preservation and restart-based retry in both languages', async () => {
  const readme = await read('README.md');
  const about = await read('about.html');
  const guide = await read('guide.html');
  for (const [name, content] of [['README', readme], ['About', about], ['Guide', guide]]) {
    assert.match(content, /بخش دریافت‌شده حفظ/);
    assert.match(content, /received (?:portion|text) is preserved/);
  }
  assert.match(readme, /تلاش دوباره ترجمه را از متن اصلی آغاز می‌کند/);
  assert.match(readme, /Retry starts a fresh translation from the original source/);
  assert.match(guide, /درخواست را از متن اصلی شروع می‌کند/);
  assert.match(guide, /starts a fresh request from the original source/);
  assert.match(guide, /فقط ترجمه‌های کامل در تاریخچه ذخیره می‌شوند/);
  assert.match(guide, /Only completed translations are saved in history/);
});

test('privacy documentation discloses the saved completeness status of the popup draft', async () => {
  for (const [path, fa, en] of [
    ['PRIVACY.md', /وضعیت کامل یا ناقص‌بودن نتیجهٔ فعلی/, /completeness status of its current result/],
    ['privacy.html', /وضعیت کامل یا ناقص‌بودن نتیجهٔ فعلی/, /completeness status of its current result/]
  ]) {
    const content = await read(path);
    assert.match(content, fa, path + ' Persian disclosure');
    assert.match(content, en, path + ' English disclosure');
  }
});

test('the published default model, browser minimum, and local endpoint claims match implementation', async () => {
  const manifest = JSON.parse(await read('manifest.json'));
  const readme = await read('README.md');
  const background = await read('background.js');
  assert.equal(manifest.minimum_chrome_version, '119');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.match(manifest.description, /Hy-MT3 1\.8B model by default/);
  assert.match(readme, /Chrome 119/);
  assert.match(readme, /Hy-MT3-1\.8B-Q8_0/);
  assert.match(readme, /http:\/\/127\.0\.0\.1:11434/);
  assert.ok(background.includes("!['127.0.0.1', 'localhost'].includes(parsed.hostname)"));
});


test('the published package manifest includes every user-facing page and localized UI resource', async () => {
  const packageFiles = (await read('release-files.txt')).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  for (const required of [
    'manifest.json', 'background.js', 'content.js', 'popup.html', 'popup.js',
    'guide.html', 'about.html', 'privacy.html', 'setup.html', 'pages.js', 'strings.js'
  ]) {
    assert.ok(packageFiles.includes(required), 'The end-user package must include ' + required);
  }
  assert.equal(new Set(packageFiles).size, packageFiles.length, 'Release package paths must not be duplicated.');
});


test('README, Guide, and About accurately describe popup draft recovery and the read-only source field in both languages', async () => {
  const readme = await read('README.md');
  const guide = await read('guide.html');
  const about = await read('about.html');
  for (const [name, content] of [['README', readme], ['Guide', guide], ['About', about]]) {
    assert.match(content, /به‌صورت دوره‌ای ذخیره|به‌صورت دوره‌ای در پیش‌نویس/ , name + ' Persian draft recovery');
    assert.match(content, /periodically saves? (?:the )?(?:received output|in-progress output|output)/, name + ' English draft recovery');
    assert.match(content, /فقط‌خواندنی/, name + ' Persian source lock');
    assert.match(content, /read-only/, name + ' English source lock');
  }
  assert.match(readme, /به‌عنوان نتیجهٔ ناقص بازیابی/);
  assert.match(readme, /restores it as incomplete/);
  assert.match(guide, /با وضعیت ناقص بازیابی/);
  assert.match(guide, /restores it as incomplete/);
});
