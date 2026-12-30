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
  assert.ok(/^\d+\.\d+\.\d+$/.test(update.version));
  assert.ok(compareVersions(update.version, manifest.version) <= 0,
    'Published update metadata must never advertise a version newer than the checked-out extension.');
  if (releaseRequest.publish_release === true) {
    assert.equal(releaseRequest.version, manifest.version,
      'An approved release request must target the exact checked-out source version.');
  } else {
    assert.equal(releaseRequest.version, update.version,
      'An inactive release request must remain tied to the latest published version.');
  }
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
    ['PRIVACY.md', /وضعیت (?:صریح )?کامل یا ناقص‌بودن نتیجهٔ فعلی/, /(?:explicit flag indicating whether its current result is complete or incomplete|explicit (?:complete|incomplete) status for its current result|completeness status of its current result)/],
    ['privacy.html', /وضعیت (?:صریح )?کامل یا ناقص‌بودن نتیجهٔ فعلی/, /(?:explicit complete.*incomplete status for its current result|completeness status of its current result)/]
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


test('README and Setup guide explain the same first-run order and distinguish the Chrome extension from its Windows helper', async () => {
  const readme = await read('README.md');
  const setup = await read('setup.html');
  const guide = await read('guide.html');
  const about = await read('about.html');
  for (const [name, content] of [['README', readme], ['Setup', setup], ['Guide', guide]]) {
    assert.match(content, /Load unpacked/, name + ' must explain how to load the extension');
    assert.match(content, /chrome:\/\/extensions/, name + ' must give the Chrome extensions page');
    assert.match(content, /Tazino Setup\.exe/, name + ' must explain the Windows helper');
    assert.match(content, /does not install the Chrome extension|افزونهٔ Chrome را نصب نمی‌کند|افزونه را نصب یا بارگذاری نمی‌کند/,
      name + ' must distinguish the Windows helper from the extension');
  }
  const englishMarker = readme.indexOf('---\n\n# English');
  assert.ok(englishMarker > 0, 'README must retain its bilingual section divider');
  const faReadme = readme.slice(0, englishMarker);
  const enReadme = readme.slice(englishMarker);
  const faInstall = faReadme.slice(faReadme.indexOf('## دریافت و نصب افزونهٔ تازینو'), faReadme.indexOf('## به‌روزرسانی تازینو از GitHub'));
  const enInstall = enReadme.slice(enReadme.indexOf('## Install the Tazino extension'), enReadme.indexOf('## Update Tazino from GitHub'));
  assert.ok(faInstall.indexOf('نصب و بازکردن Ollama') < faInstall.indexOf('Load unpacked'));
  assert.ok(faInstall.indexOf('Load unpacked') < faInstall.indexOf('Tazino Setup.exe'));
  assert.ok(enInstall.indexOf('Install and open Ollama') < enInstall.indexOf('Load unpacked'));
  assert.ok(enInstall.indexOf('Load unpacked') < enInstall.indexOf('Tazino Setup.exe'));
  assert.match(setup, /گام ۲[\s\S]*?بارگذاری افزونه در مرورگر[\s\S]*?گام ۳/);
  assert.match(setup, /Step 2[\s\S]*?Load the extension in your browser[\s\S]*?Step 3/);
  assert.match(guide, /برای اولین استفاده[\s\S]*?Load unpacked/);
});

test('the creator-written Persian About introduction remains intact', async () => {
  const about = await read('about.html');
  const expected = [
    '<section class="card" data-lang="fa">',
    '      <p class="card-kicker">معرفی</p>',
    '      <h2>دربارهٔ تازینو</h2>',
    '      <p>تازینو افزونه‌ای برای ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی است. می‌توانید متن را در پنجره وارد کنید یا از صفحه انتخاب کنید. پردازش پیش‌فرض با مدل Hy-MT3 در Ollama و روی دستگاه خودتان انجام می‌شود؛ فایل مدل جداگانه دریافت و نصب می‌شود.</p>',
    '      <p><strong>سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai</strong></p>',
    '    </section>'
  ].join('\n');
  assert.ok(about.includes(expected), 'the creator-written Persian introduction must not be rewritten');
  assert.match(about, /Tazino Setup\.exe[\s\S]*?does not install the Chrome extension or Ollama/);
});


test('release links consistently describe that only the newest public release is retained', async () => {
  for (const file of ['README.md', 'guide.html', 'setup.html', 'about.html']) {
    const source = await read(file);
    assert.match(source, /فقط آخرین نسخهٔ منتشرشده نگه داشته می‌شود/, file + ' Persian release-retention statement');
    assert.match(source, /Only the latest published version is retained/, file + ' English release-retention statement');
  }
});
