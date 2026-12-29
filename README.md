# تازینو | Tazino Translator 0.9.17

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو یک افزونهٔ رایگان Chrome است برای وقتی که می‌خواهید متن‌های انگلیسی و فارسی را راحت‌تر بخوانید، داستان و رمان دنبال کنید یا با چت‌بات‌هایی گفتگو کنید که فارسی را خوب پشتیبانی نمی‌کنند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## چرا تازینو؟

- **دوطرفه:** ترجمهٔ انگلیسی به فارسی و فارسی به انگلیسی.
- **مناسب برای خواندن متن‌های بلند:** ورودی تا ۶۰ هزار نویسه، با تقسیم متن به بخش‌های کوچک‌تر و حفظ ترتیب پاراگراف‌ها.
- **ترجمه در همان صفحه:** متن را انتخاب کنید و با راست‌کلیک یا میانبر `Alt + T` پنل شناور ترجمه را باز کنید.
- **پنجرهٔ مستقل:** متن را تایپ یا Paste کنید، جهت ترجمه را عوض کنید و نتیجه را کپی کنید.
- **نمایش تدریجی و کنترل بیشتر:** نتیجه هنگام تولید نمایش داده می‌شود؛ می‌توانید ترجمه را متوقف یا دوباره اجرا کنید.
- **مدل‌های Ollama:** مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0` است و می‌توانید مدل نصب‌شدهٔ دیگری را هم انتخاب کنید.
- **رایگان و بدون مزاحمت:** بدون تبلیغ، اشتراک، قابلیت پولی، حساب کاربری یا لینک حمایت مالی.

> ترجمهٔ ماشینی همیشه به مدل و متن ورودی وابسته است. تازینو برای کمک به خواندن و فهم متن طراحی شده؛ خروجی را در متن‌های مهم خودتان بازبینی کنید.

## چه چیزهایی لازم دارید؟

- Chrome 119 یا جدیدتر، یا مرورگر سازگار با افزونه‌های Manifest V3.
- برنامهٔ [Ollama](https://ollama.com/download) که روی رایانهٔ شما اجرا شود.
- مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0`؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل به همراه افزونه دانلود نمی‌شود. باید آن را جداگانه دریافت و در Ollama ثبت کنید. بعد از آماده شدن این موارد، ترجمه با مدل محلی پیش‌فرض حتی بدون اینترنت هم کار می‌کند. برای دریافت نسخه‌های جدید خود افزونه باید ZIP تازه را از GitHub بگیرید و آن را دستی بارگذاری کنید.

## دریافت، نصب و راه‌اندازی

پس از عمومی‌شدن مخزن، کاربران می‌توانند فایل‌های تازینو را از GitHub دریافت کنند و آن را به‌صورت افزونهٔ محلی (Unpacked) در Chrome یا مرورگر سازگار نصب کنند. بستهٔ نصب جداگانه و به‌روزرسانی خودکار وجود ندارد.

### ۱. دریافت و بارگذاری افزونه از GitHub

1. وارد صفحهٔ مخزن تازینو در GitHub شوید.
2. از منوی **Code** گزینهٔ **Download ZIP** را انتخاب کنید.
3. فایل ZIP را از حالت فشرده خارج کنید. پوشه‌ای را پیدا کنید که فایل `manifest.json` مستقیماً داخل آن قرار دارد.
4. در Chrome آدرس `chrome://extensions` را باز کنید و **Developer mode** را روشن کنید.
5. روی **Load unpacked** بزنید و همان پوشهٔ دارای `manifest.json` را انتخاب کنید.
6. برای دسترسی سریع، آیکن تازینو را در نوار ابزار سنجاق کنید.

**نکته‌های مهم:** پوشه‌ای را انتخاب کنید که `manifest.json` مستقیماً در آن است، نه پوشهٔ والد یا خود فایل ZIP. پوشهٔ استخراج‌شده را در محل دائمی و قابل‌دسترسی (مثلاً پوشه‌ای با نام `Tazino` در Documents) نگه دارید؛ آن را بعداً جابه‌جا یا حذف نکنید، چون Chrome افزونه را از همان مسیر اجرا می‌کند. چون این نصب از فروشگاه رسمی نیست، ممکن است Chrome هشدار Developer mode یا افزونهٔ بارگذاری‌شده به‌صورت دستی نشان دهد؛ این هشدار برای روش Unpacked طبیعی است. فقط فایل‌های دریافت‌شده از مخزن رسمی تازینو را نصب کنید. Chrome نسخه‌های GitHub را خودکار دریافت نمی‌کند.

### ۲. نصب و بازکردن Ollama

از [وب‌سایت Ollama](https://ollama.com/download) نسخهٔ مناسب سیستم‌عامل خود را نصب کنید و برنامه را خودتان باز کنید. تازینو Ollama را به‌صورت خودکار اجرا یا خاموش نمی‌کند.

### ۳. دریافت و ثبت مدل پیش‌فرض

مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0` است و همراه افزونه دانلود نمی‌شود. فایل رسمی [Hy-MT3-1.8B-Q8_0.gguf از Tencent](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true) را دانلود کنید و در یک پوشهٔ جداگانه قرار دهید.

در ویندوز، PowerShell را در همان پوشه باز کنید و اجرا کنید:

~~~powershell
Set-Content -Path Modelfile -Encoding Ascii -Value 'FROM ./Hy-MT3-1.8B-Q8_0.gguf'
ollama create Hy-MT3-1.8B-Q8_0 -f .\Modelfile
ollama list
~~~

در macOS یا Linux، Terminal را در همان پوشه باز کنید و اجرا کنید:

~~~sh
printf 'FROM ./Hy-MT3-1.8B-Q8_0.gguf\n' > Modelfile
ollama create Hy-MT3-1.8B-Q8_0 -f ./Modelfile
ollama list
~~~

در خروجی `ollama list` باید `Hy-MT3-1.8B-Q8_0` را ببینید؛ ممکن است Ollama آن را با پسوند `:latest` نشان دهد. تازینو هر دو نام را یکسان تشخیص می‌دهد.

### ۴. اجازهٔ اتصال تازینو به Ollama

از داخل افزونه، صفحهٔ **Setup / راه‌اندازی** را باز کنید. این صفحه مبدأ دقیق همین نصب را نمایش می‌دهد:

- **Windows:** دکمهٔ ساخت ابزار راه‌اندازی را بزنید، فایل BAT تولیدشده را اجرا کنید و پس از موفقیت، Ollama را خودتان از System Tray کاملاً ببندید و دوباره باز کنید.
- **macOS و Linux:** مبدأ نمایش‌داده‌شده را کپی کنید و طبق [راهنمای رسمی Ollama](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) به `OLLAMA_ORIGINS` اضافه کنید.

فقط مبدأ همین افزونه را مجاز کنید؛ از الگوی عمومی `chrome-extension://*` استفاده نکنید. ابزار ویندوز فقط تنظیم لازم را به متغیر محیطی کاربر اضافه می‌کند و Ollama را نصب، اجرا یا خاموش نمی‌کند.

### ۵. تأیید و آزمایش

Ollama را باز نگه دارید، وضعیت اتصال را در تازینو بررسی کنید، مدل پیش‌فرض را انتخاب کنید و توضیح حریم خصوصی را بخوانید. با زدن دکمهٔ تأیید در انتهای صفحهٔ Setup، اجازهٔ اولین ترجمه فعال می‌شود.

## به‌روزرسانی تازینو از GitHub

تازینو به‌صورت افزونهٔ محلی نصب می‌شود؛ بنابراین Chrome آن را از GitHub خودکار به‌روزرسانی نمی‌کند. هر زمان نسخهٔ تازه‌ای منتشر شد، این مراحل را انجام دهید:

1. در مخزن GitHub شمارهٔ نسخهٔ فعلی را در فایل `manifest.json` بررسی کنید و آن را با نسخهٔ نمایش‌داده‌شده در کارت افزونهٔ Chrome مقایسه کنید.
2. از منوی **Code → Download ZIP** آخرین نسخهٔ شاخهٔ `main` را دانلود و در یک پوشهٔ موقت استخراج کنید.
3. Chrome را کاملاً ببندید؛ مطمئن شوید همهٔ پنجره‌های آن بسته شده‌اند.
4. پوشه‌ای را پیدا کنید که هنگام نصب اولیه با **Load unpacked** انتخاب کرده بودید. از کل آن یک کپی پشتیبان در محل دیگری بسازید.
5. داخل پوشهٔ اصلی نصب، فایل‌ها و پوشه‌های نسخهٔ قبلی را پاک کنید؛ خود پوشهٔ اصلی را حذف یا جابه‌جا نکنید. سپس تمام محتویات پوشهٔ نسخهٔ تازه را که `manifest.json` مستقیماً داخل آن است، در همان مسیر اصلی کپی کنید. فایل‌ها را داخل یک زیرپوشهٔ اضافی قرار ندهید.
6. Chrome را دوباره باز کنید، به `chrome://extensions` بروید و روی **Reload** کارت تازینو بزنید.
7. شمارهٔ نسخهٔ نمایش‌داده‌شده در کارت افزونه را با مقدار `version` در فایل `manifest.json` نسخهٔ جدید مقایسه کنید. پس از اطمینان از اجرای درست، می‌توانید نسخهٔ پشتیبان را نگه دارید یا حذف کنید.

افزونه را **Remove** نکنید و مسیر پوشهٔ اصلی را تغییر ندهید؛ این کار برای حفظ همان نصب و تنظیمات محلی است. اگر Chrome برای نسخهٔ تازه مجوز جدیدی خواست، فقط زمانی آن را تأیید کنید که دلیل درخواست روشن و با قابلیت افزوده‌شده مرتبط باشد؛ درخواست نامفهوم یا نامرتبط را رد کنید. اگر نسخهٔ تازه درست اجرا نشد، Chrome را ببندید، محتویات نسخهٔ خراب را از پوشهٔ اصلی پاک کنید، محتویات نسخهٔ پشتیبان را به همان مسیر برگردانید و دوباره Chrome را باز کرده و Reload بزنید.

## استفادهٔ روزمره

- **متن داخل صفحه:** متن را انتخاب کنید و راست‌کلیک یا `Alt + T` را بزنید.
- **پنجرهٔ افزونه:** روی آیکن تازینو کلیک کنید، متن را وارد کنید و جهت ترجمه را انتخاب کنید.
- **میانبر پنجره:** `Ctrl + Enter` ترجمه را شروع می‌کند؛ هنگام ترجمه دوباره آن را بزنید تا متوقف شود.
- **متن بلند:** سقف ورودی ۶۰ هزار نویسه است. اندازهٔ هر بخش حداکثر ۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی است. اگر مدل به سقف خروجی برسد، ممکن است نتیجه ناقص باشد.
- **تاریخچه:** حداکثر ۱۵ ترجمهٔ کامل اخیر در نشست فعلی Chrome نگهداری می‌شود.

## اتصال محلی و سازوکار فنی

تازینو یک افزونهٔ Chrome مبتنی بر Manifest V3 است و سرور ترجمهٔ متعلق به سازنده ندارد. مسیر عادی درخواست این است: شما متن را وارد یا انتخاب می‌کنید، افزونه درخواست را به Ollama روی همان رایانه می‌فرستد، Ollama آن را با مدل انتخاب‌شده پردازش می‌کند و نتیجه را به افزونه برمی‌گرداند.

- نشانی پیش‌فرض Ollama برابر `http://127.0.0.1:11434` است. `127.0.0.1` و `localhost` هر دو به همین رایانه اشاره می‌کنند.
- کد افزونه API را فقط به HTTP محلی روی `127.0.0.1` یا `localhost` محدود می‌کند؛ نشانی سرور راه‌دور پذیرفته نمی‌شود.
- ارتباط با HTTP روی رابط loopback همین دستگاه انجام می‌شود، نه با HTTPS. درخواست ترجمه به سرور تازینو فرستاده نمی‌شود و با نشانی عمومی اینترنتی ارسال نمی‌شود.
- برای ارتباط مرورگر با Ollama، مبدأ دقیق افزونه باید در `OLLAMA_ORIGINS` مجاز شود. این متغیر فقط مبدأهای مجاز مرورگر (CORS) را مشخص می‌کند؛ رمز عبور، احراز هویت یا رمزنگاری اضافه ایجاد نمی‌کند.
- متن صفحه فقط پس از انتخاب شما و اجرای دستور ترجمه خوانده می‌شود؛ افزونه صفحه‌ها را در پس‌زمینه اسکن نمی‌کند.

مدل پیش‌فرض Hy-MT3 روی دستگاه اجرا می‌شود. اگر خودتان در Ollama مدل ابری یا مدل متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، Ollama یا ارائه‌دهندهٔ همان مدل ممکن است متن را برای پردازش به سرویس راه‌دور بفرستد.

## حریم خصوصی و نکته‌های مهم

با مدل محلی پیش‌فرض، متن برای پردازش به Ollama روی همان دستگاه فرستاده می‌شود و سرور تازینو آن را دریافت نمی‌کند. اگر در Ollama یک مدل ابری یا متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، متن ممکن است برای پردازش به آن سرویس‌دهنده ارسال شود؛ سیاست حریم خصوصی همان سرویس اعمال می‌شود.

تنظیمات در فضای ذخیره‌سازی محلی افزونه و پیش‌نویس و تاریخچه در فضای نشست Chrome نگهداری می‌شوند. تازینو صفحه‌ها را در پس‌زمینه اسکن نمی‌کند و فقط پس از انتخاب متن و اجرای دستور ترجمه به آن دسترسی پیدا می‌کند. جزئیات در [سیاست حریم خصوصی](PRIVACY.md) آمده است.

## تماس و پشتیبانی

برای گفت‌وگوی عمومی، سؤال، نظر و ایده از [Discussions مخزن تازینو](https://github.com/lm9198810-design/Tazino_Translator/discussions) استفاده کنید. برای گزارش یک باگ مشخص یا ثبت درخواست قابلیتی که می‌خواهید پیگیری شود، از [Issues](https://github.com/lm9198810-design/Tazino_Translator/issues) استفاده کنید. در گزارش باگ، نسخهٔ تازینو، Chrome، سیستم‌عامل، Ollama و مراحل بازتولید مشکل را بنویسید. متن خصوصی، اطلاعات شخصی، رمزها و کلیدهای دسترسی را در گفتگوها یا گزارش‌های عمومی قرار ندهید.

تا وقتی مخزن عمومی نشده است، این مسیر برای کاربران عادی در دسترس نیست؛ پس از عمومی‌شدن مخزن می‌توانید از همین صفحه مشکل را گزارش کنید. برای اشتراک‌گذاری پروژه، لینک مخزن رسمی را بفرستید.

## دربارهٔ سازنده

**سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai · ۲۸ دسامبر ۲۰۲۶**

## Model attribution

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately.

---

# English

**Free, two-way English–Persian translation powered by your local Ollama model.**

Tazino is a Chrome extension for reading English and Persian more comfortably. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## What makes Tazino useful?

- **Two-way translation:** English → Persian and Persian → English.
- **Built for longer reading:** input up to 60,000 characters, split into smaller parts while keeping paragraph order.
- **Translate without leaving the page:** select text and use the context menu or `Alt + T` to open the floating panel.
- **A dedicated popup:** type or paste text, switch direction, and copy the result.
- **Streaming and control:** watch the result appear as it is generated, stop a request, or retry.
- **Ollama model choice:** the default is `Hy-MT3-1.8B-Q8_0`; other installed models can be selected.
- **Free by design:** no ads, subscriptions, paid features, user account, or donation link.

Translation quality depends on the selected model and source text. Review important translations, and note that an output limit can make a long result incomplete.

## Requirements

- Chrome 119+ or a Manifest V3-compatible Chromium browser.
- [Ollama](https://ollama.com/download), installed and running on your computer.
- The default `Hy-MT3-1.8B-Q8_0` GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. Internet is needed for the initial Ollama/model downloads and for manually downloading future Tazino versions from GitHub. With the default local model installed, translation itself works offline.

## Install Tazino from GitHub

Once the repository is public, users can download Tazino from GitHub and load it locally as an unpacked extension in Chrome or a compatible browser. There is no separate installer package or automatic extension updater.

1. Open the Tazino repository on GitHub.
2. From **Code**, select **Download ZIP**.
3. Extract the archive and locate the folder that contains `manifest.json` directly.
4. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
5. Select **Load unpacked** and choose the folder containing `manifest.json`.
6. Pin the Tazino icon to the toolbar for quick access.

**Important:** select the folder that directly contains `manifest.json`, not its parent folder or the ZIP file. Keep the extracted folder in a permanent location (for example, a `Tazino` folder in Documents). Do not move or delete it later; Chrome loads the extension from that exact path. Because this is not a store installation, Chrome may show a Developer mode or manually-loaded-extension warning; that is expected for an unpacked extension. Only load files downloaded from the official Tazino repository. Chrome will not fetch new GitHub versions automatically.

## Set up Ollama and the model

1. Install [Ollama](https://ollama.com/download) and open it yourself. Tazino does not start or shut down Ollama.
2. Download Tencent's [Hy-MT3-1.8B-Q8_0 GGUF model](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true) (about 1.91 GB) and save it in a separate folder.
3. In PowerShell (Windows) or Terminal (macOS/Linux), open that folder and run the matching commands:

~~~powershell
Set-Content -Path Modelfile -Encoding Ascii -Value 'FROM ./Hy-MT3-1.8B-Q8_0.gguf'
ollama create Hy-MT3-1.8B-Q8_0 -f .\Modelfile
ollama list
~~~

~~~sh
printf 'FROM ./Hy-MT3-1.8B-Q8_0.gguf\n' > Modelfile
ollama create Hy-MT3-1.8B-Q8_0 -f ./Modelfile
ollama list
~~~

4. Open **Setup** in Tazino to allow its exact origin in `OLLAMA_ORIGINS`. On Windows, use the generated helper, then fully quit Ollama from its tray and reopen it. On macOS/Linux, copy the displayed origin and follow [Ollama's official guide](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama). Do not use the broad `chrome-extension://*` pattern.
5. Keep Ollama running, confirm that the model appears in Tazino, read the privacy notice, and press the setup confirmation button before your first translation.

## Update Tazino from GitHub

Tazino is installed locally as an unpacked extension, so Chrome does not update it from GitHub automatically. When a new version is available:

1. Check the current version in `manifest.json` and compare it with the version shown on the extension card in Chrome.
2. Select **Code → Download ZIP** to download the latest version from the `main` branch, then extract it to a temporary folder.
3. Fully close Chrome, including all its windows.
4. Find the original folder you selected with **Load unpacked**. Make a backup copy of the entire folder in another location.
5. Inside the original installation folder, delete the files and folders from the previous version, but do not delete or move the original folder itself. Copy all contents of the new version folder (the folder that directly contains `manifest.json`) into that same original path. Do not put the files inside an extra nested folder.
6. Reopen Chrome, open `chrome://extensions`, and click **Reload** on the Tazino card.
7. Compare the version shown on the extension card with the `version` field in the new `manifest.json`. Once the new version works, you may keep or delete the backup.

Do not **Remove** the extension or change the original folder path; keeping the same installation helps preserve its local settings. If Chrome asks for a new permission, approve it only when its purpose is clear and relevant to the added functionality. Reject unfamiliar or unrelated requests. If the new version does not work, close Chrome, clear the contents of the original folder, restore the backup contents to that same path, reopen Chrome, and click Reload again.

## Local connection architecture

Tazino is a Manifest V3 Chrome extension and does not use a translation server operated by its developer. The normal request path is: you enter or select text, the extension sends it to Ollama on the same computer, Ollama processes it with the selected model, and the result returns to the extension.

- The default Ollama address is `http://127.0.0.1:11434`. Both `127.0.0.1` and `localhost` refer to this computer.
- The extension accepts only HTTP API endpoints on `127.0.0.1` or `localhost`; remote server addresses are rejected.
- The connection uses HTTP over this device's loopback interface, not HTTPS. Translation text is not sent to a Tazino-operated server or addressed to a public internet host.
- Ollama must allow the extension's exact origin through `OLLAMA_ORIGINS`. This setting is a browser-origin (CORS) allowlist; it does not add a password, authentication, or encryption.
- Webpage text is accessed only after you select it and invoke translation. The extension does not scan pages in the background.

The default Hy-MT3 model runs on your device. If you choose a cloud-connected or remote-provider model in Ollama, Ollama or that model provider may send the text to a remote service for processing.

## Privacy

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the draft plus up to 15 recent translations are kept in session storage until the browser session ends. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

For general questions, feedback, ideas, and open-ended conversations, use [GitHub Discussions](https://github.com/lm9198810-design/Tazino_Translator/discussions). For a specific bug report or a feature request you want tracked, open an [Issue](https://github.com/lm9198810-design/Tazino_Translator/issues). Bug reports should include the Tazino version, Chrome version, operating system, Ollama version, model name, and clear reproduction steps. Do not post private source text, personal information, passwords, access tokens, or sensitive logs in public discussions or issues.

This channel will be available to everyone after the repository becomes public. To share Tazino, share the official repository link.

**Original and sole creator: Ali.des.ai · December 28, 2026**
