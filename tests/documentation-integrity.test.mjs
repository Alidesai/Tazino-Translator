import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function read(path) {
  try { return await readFile(new URL('../extension/' + path, import.meta.url), 'utf8'); }
  catch { return readFile(new URL('../' + path, import.meta.url), 'utf8'); }
}

test('README and user guide explain automatic unlimited-total chunking and adaptive retries', async () => {
  const readme = await read('README.md');
  const guide = await read('guide.html');
  for (const [name, content] of [['README', readme], ['Guide', guide]]) {
    assert.match(content, /سقف مصنوعی برای کل (?:ورودی|متن) وجود ندارد/);
    assert.match(content, /۱۰ هزار نویسه/);
    assert.match(content, /۶ هزار نویسه/);
    assert.match(content, /there is no artificial total-character cap/);
    assert.match(content, /10,000-character/);
    assert.match(content, /6,000-character/);
    assert.match(content, /automatically split smaller and retried/);
  }
  assert.match(readme, /بخش‌های پررنگ با کد تشخیص داده/);
  assert.match(readme, /Bold preservation/);
});

test('README, About, and Guide document partial-result preservation and restart-based retry in both languages', async () => {
  const readme = await read('README.md');
  const about = await read('about.html');
  const guide = await read('guide.html');
  for (const [name, content] of [['README', readme], ['About', about], ['Guide', guide]]) {
    assert.match(content, /بخش‌هایی که کامل ترجمه شده‌اند|بخش‌های کامل‌شده/);
    assert.match(content, /fully completed parts remain|completed chunks remain visible/);
  }
  assert.match(readme, /تلاش دوباره (?:ترجمه را از متن اصلی آغاز می‌کند|از متن اصلی آغاز می‌شود)/);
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
  const setup = await read('setup.html');
  assert.equal(manifest.minimum_chrome_version, '119');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.match(manifest.description, /Hy-MT3 1\.8B model by default/);
  assert.ok(readme.includes('Tazino Translator ' + manifest.version), 'README title must match the extension version');
  assert.ok(readme.includes('نسخهٔ سورس و نسخهٔ عمومی: ' + manifest.version), 'Persian source and public release version must match the extension version');
  assert.match(readme, /Tazino-Translator-&lt;version&gt;/);
  assert.match(readme, /Chrome 119/);
  assert.match(readme, /Vivaldi/);
  assert.match(setup, /vivaldi:\/\/extensions/);
  assert.match(readme, /Hy-MT3-1\.8B-Q8_0/);
  assert.match(readme, /http:\/\/127\.0\.0\.1:11434/);
  assert.ok(background.includes("!['127.0.0.1', 'localhost'].includes(parsed.hostname)"));
});


test('the published package manifest includes every user-facing page and localized UI resource', async () => {
  const packageFiles = (await read('release-files.txt')).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  for (const required of [
    'extension/manifest.json', 'extension/background.js', 'extension/content.js', 'extension/popup.html', 'extension/popup.js',
    'extension/guide.html', 'extension/about.html', 'extension/privacy.html', 'extension/setup.html', 'extension/pages.js', 'extension/strings.js'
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
    assert.match(content, /فقط.{0,2}خواندنی/, name + ' Persian source lock');
    assert.match(content, /read-only/, name + ' English source lock');
  }
  assert.match(readme, /به‌عنوان نتیجهٔ ناقص بازیابی/);
  assert.match(readme, /restores it as incomplete/);
  assert.match(guide, /با وضعیت ناقص بازیابی/);
  assert.match(guide, /restores it as incomplete/);
});


test('README, setup guide, and quick guide explain the optional Windows helper without claiming it loads the extension', async () => {
  const readme = await read('README.md');
  const setup = await read('setup.html');
  const guide = await read('guide.html');
  const about = await read('about.html');
  for (const [name, content] of [['README', readme], ['Setup', setup], ['Guide', guide]]) {
    assert.match(content, /Load unpacked/, name + ' must explain the Chromium load confirmation');
    assert.match(content, /chrome:\/\/extensions/, name + ' must give the Chrome extensions page');
    assert.match(content, /Tazino Setup\.exe/, name + ' must explain the Windows helper');
    assert.match(content, /does not install or load the extension|افزونه را خودش نصب یا بارگذاری نمی‌کند|افزونهٔ Chrome را نصب نمی‌کند/,
      name + ' must distinguish the Windows helper from the extension');
  }
  assert.match(about, /Tazino Setup\.exe/);
  assert.match(about, /Load unpacked/);
  assert.ok(about.includes('Tazino Setup.exe') && about.includes('does not install or load the extension'));

  const englishMarker = readme.indexOf('---\n\n# English');
  assert.ok(englishMarker > 0, 'README must retain its bilingual section divider');
  const faReadme = readme.slice(0, englishMarker);
  const enReadme = readme.slice(englishMarker);
  const faInstall = faReadme.slice(faReadme.indexOf('## دریافت و نصب افزونهٔ تازینو'), faReadme.indexOf('## اتصال محلی و سازوکار فنی'));
  const enInstall = enReadme.slice(enReadme.indexOf('## Install the Tazino extension'), enReadme.indexOf('## Local connection architecture'));
  assert.ok(faInstall.indexOf('Tazino Setup.exe') < faInstall.indexOf('نصب خودکار Ollama'));
  assert.ok(faInstall.indexOf('نصب خودکار Ollama') < faInstall.indexOf('Load unpacked'));
  assert.ok(enInstall.indexOf('Tazino Setup.exe') < enInstall.indexOf('Install Ollama'));
  assert.ok(enInstall.indexOf('Install Ollama') < enInstall.indexOf('Load unpacked'));
  assert.match(setup, /گام ۲[\s\S]*?بارگذاری افزونه در مرورگر[\s\S]*?گام ۳/);
  assert.match(setup, /Step 2[\s\S]*?Load the extension in your browser[\s\S]*?Step 3/);
  assert.match(guide, /برای شروع[\s\S]*?Load unpacked/);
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
  assert.ok(about.includes('Tazino Setup.exe') && about.includes('does not install or load the extension'));
});



test('README, setup page, quick guide and About accurately describe the Windows setup assistant', async () => {
  const readme = await read('README.md');
  const setup = await read('setup.html');
  const guide = await read('guide.html');
  const about = await read('about.html');
  for (const [name, content] of [['README', readme], ['Setup', setup], ['Guide', guide], ['About', about]]) {
    assert.match(content, /Tazino Setup\.exe/, name + ' must mention the Windows helper');
    assert.match(content, /Load unpacked/, name + ' must retain the manual browser confirmation step');
  }
  assert.match(readme, /مرورگرهای پشتیبانی‌شده و نصب‌شده را شناسایی می‌کند/);
  assert.match(readme, /detects supported installed browsers and inspects their open windows and profiles/);
  assert.match(readme, /Starting Setup opens neither a browser nor File Explorer/);
  assert.match(readme, /Setup هیچ پوشه‌ای را باز نمی‌کند/);
  assert.match(readme, /Tazino-Translator-&lt;version&gt;/);
  assert.match(readme, /زیرپوشهٔ.*firefox/);
  assert.match(readme, /Click \*\*Load extension in browser\*\* to open only the selected browser's extension-management page in a new tab/i);
  assert.match(readme, /Setup خود افزونه را نصب یا بارگذاری نمی‌کند/);
  assert.match(readme, /Setup does not install or load the extension/);
  assert.match(setup, /راه‌اندازی پیشنهادی/);
  assert.match(setup, /Recommended setup/);
  assert.match(setup, /مبدأ دقیق تازینو/);
  assert.match(setup, /Tazino's exact origin/);
  assert.match(setup, /مرورگرهای پشتیبانی‌شدهٔ نصب‌شده و پنجره‌ها و پروفایل‌های بازشان را بررسی می‌کند/);
  assert.match(setup, /detects supported installed browsers and checks their open windows and profiles/);
  assert.match(setup, /Setup never opens a package folder/);
  assert.match(setup, /بارگذاری افزونه در مرورگر/);
  assert.match(setup, /Tazino-Translator-&lt;version&gt;/);
  assert.match(setup, /زیرپوشهٔ <code>firefox<\/code>/);
  assert.match(setup, /Load extension in browser/);
  assert.match(setup, /Install Ollama/);
  assert.match(setup, /Open Ollama/);
});


test('release workflow embeds the current bilingual release notes and links to canonical discussions', async () => {
  const workflow = await read('.github/workflows/release.yml');
  const manifest = JSON.parse(await read('manifest.json'));
  const notes = await read('../release-notes/v' + manifest.version + '.md');
  const issueConfig = await read('../.github/ISSUE_TEMPLATE/config.yml');
  const newline = String.fromCharCode(10);
  const marker = '        default: |' + newline;
  const start = workflow.indexOf(marker);
  const end = workflow.indexOf(newline + '        type: string', start + marker.length);
  assert.ok(start >= 0 && end > start, 'The release workflow must define its default notes.');
  const embeddedNotes = workflow.slice(start + marker.length, end)
    .split(newline)
    .map(line => line.startsWith('          ') ? line.slice(10) : line)
    .join(newline)
    .trimEnd();
  assert.equal(embeddedNotes, notes.trimEnd(), 'Workflow defaults and versioned release notes must stay identical.');
  assert.ok(notes.includes('Tazino ' + manifest.version + ' focuses on making multi-part translation more reliable'));
  assert.ok(notes.includes('Formatting validation before display'));
  assert.ok(notes.includes('Isolated adaptive retries'));
  assert.ok(notes.includes('Consistent history eviction'));
  assert.ok(notes.includes('linguistic quality with a live model'));
  assert.ok(issueConfig.includes('https://github.com/Alidesai/Tazino-Translator/discussions'));
  assert.ok(!issueConfig.includes('lm9198810-design/Tazino-Translator'));
});


test('README and quick guide match the actual persistent 5 MB history budget', async () => {
  const background = await read('background.js');
  const readme = await read('README.md');
  const guide = await read('guide.html');

  assert.match(background, /HISTORY_STORAGE_LIMIT_BYTES = 5 \* 1024 \* 1024/);
  assert.match(readme, /سقف تاریخچه ۵ مگابایت/);
  assert.match(readme, /سقف حجمی حدود ۵ مگابایت/);
  assert.match(readme, /History is limited to 5 MB/);
  assert.doesNotMatch(readme, /حدود ۴ مگابایت|about 4 MB/i);
  assert.match(guide, /سقف تاریخچه ۵ مگابایت/);
  assert.match(guide, /History has a 5 MB total size limit/);
});
