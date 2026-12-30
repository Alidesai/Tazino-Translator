# تازینو | Tazino Translator 1.0.7

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو افزونه‌ای چندمرورگری برای ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی است. بسته‌های جداگانه برای Chromium، Firefox و Safari در macOS ساخته می‌شوند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## امکانات اصلی

- **ترجمهٔ رفت‌وبرگشت:** متن را در پنجرهٔ افزونه وارد کنید یا از صفحه انتخاب کنید و با راست‌کلیک یا `Alt + T` ترجمه بگیرید.
- **مدل محلی پیش‌فرض:** تازینو به‌طور پیش‌فرض از `Hy-MT3-1.8B-Q8_0` در Ollama استفاده می‌کند؛ می‌توانید مدل سازگار دیگری را نیز از تنظیمات انتخاب کنید.
- **برداشت معنایی و نشانه‌گذاری:** مدل از دستور زبان و بافت متن برای تشخیص خبری، پرسشی، امری یا تعجبی بودن جمله استفاده می‌کند و برداشت خود را در واژه‌گزینی و نشانه‌گذاری ترجمه نشان می‌دهد؛ نبودن علامت پایانی به‌تنهایی جمله را پرسشی نمی‌کند.
- **متن‌های بلند:** ورودی تا ۶۰ هزار نویسه پذیرفته می‌شود و به بخش‌های کوچک‌تر تقسیم می‌شود؛ سقف هر بخش ۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی است. هر بخش جداگانه پردازش می‌شود؛ مدل بافت داخل همان بخش را می‌بیند، اما بخش قبلی به‌عنوان حافظه به درخواست بعدی منتقل نمی‌شود.
- **پنجره و پنل شناور:** رابط فارسی و انگلیسی، نمایش تدریجی نتیجه، توقف، تلاش دوباره و کپی خروجی در دسترس‌اند.
- **تاریخچهٔ ماندگار:** ترجمه‌های کامل روی دستگاه شما باقی می‌مانند، با بستن مرورگر پاک نمی‌شوند و حداکثر ۹۰ روز نگهداری می‌شوند. در مرورگرهایی که سهمیهٔ ثابت فضای افزونه را گزارش می‌کنند، تا ۸۰٪ آن برای تاریخچه قابل استفاده است؛ در مرورگرهای بدون سهمیهٔ ثابتِ قابل گزارش، سقف محافظه‌کارانهٔ ۴ مگابایت اعمال می‌شود. موارد منقضی هنگام بازشدن افزونه یا تاریخچه پاک می‌شوند.

اگر جریان ترجمه با خطا قطع شود، بخش دریافت‌شده حفظ و قابل کپی است. هنگام ترجمه در پنجرهٔ افزونه، متن اصلی موقتاً فقط‌خواندنی می‌شود تا با تغییر آن، خروجی درخواست قبلی با متن تازه اشتباه نشود؛ برای ویرایش، ابتدا ترجمه را متوقف کنید. خروجی دریافتی در پیش‌نویس پنجره به‌صورت دوره‌ای ذخیره می‌شود و اگر Popup دوباره باز شود، به‌عنوان نتیجهٔ ناقص بازیابی خواهد شد. دکمهٔ تلاش دوباره ترجمه را از متن اصلی آغاز می‌کند و ادامهٔ خودکار از نقطهٔ قطع‌شده نیست. فقط ترجمه‌های کامل وارد تاریخچه می‌شوند.

> سرعت و کیفیت به مدل، سخت‌افزار و متن وابسته است. خروجی مدل‌های کوچک، به‌ویژه در متن‌های بلند، ممکن است به سقف خروجی برسد و ناقص بماند؛ متن را کوتاه‌تر کنید یا مدل دیگری را امتحان کنید.

## چه چیزهایی لازم دارید؟

- Chrome 119+، Microsoft Edge، Brave، Opera، Firefox 128+ یا Safari 16.4+ در macOS.
- برنامهٔ [Ollama](https://ollama.com/download) که روی رایانهٔ شما اجرا شود.
- مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0`؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل به همراه افزونه ارائه نمی‌شود. پس از نصب و بازکردن Ollama، دستیار گرافیکی Windows در فایل `Tazino Setup.exe` امکان دریافت فایل رسمی و بررسی SHA-256 آن، یا واردکردن نسخهٔ موجود از همان فایل رسمی با تطبیق دقیق SHA-256 را فراهم می‌کند و سپس آن را در Ollama ثبت می‌کند. فایل GGUF دلخواه یا مدل‌های دیگر از این مسیر وارد نمی‌شوند؛ آن‌ها را جداگانه در Ollama نصب کنید. خود افزونه نیز جداگانه در Chrome بارگذاری می‌شود.

## دریافت و نصب افزونهٔ تازینو

از [صفحهٔ Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) بستهٔ مناسب مرورگر خود را دریافت و استخراج کنید. پوشهٔ استخراج‌شده را در محل دائمی نگه دارید؛ مرورگر افزونه را از همان مسیر اجرا می‌کند، پس بعداً آن را جابه‌جا یا حذف نکنید.

### کدام فایل را دریافت کنم؟

- **Chrome، Edge، Brave و Opera:** بستهٔ Chromium با نام `Tazino-Translator-1.0.7.zip`.
- **Firefox:** بستهٔ `Tazino-Translator-1.0.6-firefox.zip`؛ نصب از `about:debugging` به‌صورت موقت است و با بستن Firefox حذف می‌شود. نصب دائمی به انتشار نسخهٔ امضاشده نیاز دارد.
- **Safari در macOS:** بستهٔ `Tazino-Translator-1.0.6-safari-source.zip`؛ سورس Web Extension است و با ابزار رسمی Xcode به برنامهٔ میزبان Safari تبدیل می‌شود.

### ترتیب راه‌اندازی

۱. **نصب و بازکردن Ollama:** از [وب‌سایت Ollama](https://ollama.com/download) نسخهٔ مناسب سیستم‌عامل خود را نصب کنید و برنامه را باز نگه دارید.

۲. **بارگذاری افزونه:**
   - Chrome: آدرس `chrome://extensions` را باز کنید، Developer mode را روشن کنید و **Load unpacked** را بزنید.
   - Edge: آدرس `edge://extensions` را باز کنید، Developer mode را روشن و **Load unpacked** را انتخاب کنید.
   - Brave: آدرس `brave://extensions` را باز کنید، Developer mode را روشن و **Load unpacked** را انتخاب کنید.
   - Opera: آدرس `opera://extensions` را باز کنید، Developer Mode را روشن و **Load Unpacked Extension** را انتخاب کنید.
   - Firefox: بسته را استخراج کنید، `about:debugging#/runtime/this-firefox` را باز کنید، **Load Temporary Add-on** را بزنید و `manifest.json` را انتخاب کنید. نصب موقت است و با بستن Firefox حذف می‌شود.
   - Safari: در macOS بستهٔ Safari source را استخراج کنید و دستور `xcrun safari-web-extension-packager /path/to/extracted-extension --macos-only --copy-resources` را اجرا کنید؛ سپس پروژهٔ Xcode را Build/Run کنید و افزونه را از Safari → Settings → Extensions فعال کنید.

پوشه‌ای را انتخاب کنید که `manifest.json` مستقیماً داخل آن است؛ ZIP یا پوشهٔ والد را انتخاب نکنید.

۳. **آماده‌سازی اتصال و مدل در Windows برای مرورگرهای Chromium:** در همان پوشهٔ استخراج‌شده، فایل **Tazino Setup.exe** را اجرا کنید. این دستیار گرافیکی اتصال به Ollama را بررسی می‌کند، مبدأ ثابت این نسخه را اضافه می‌کند و در صورت نیاز مدل رسمی را دریافت یا وارد می‌کند. SHA-256 فایل بررسی می‌شود و فایل GGUF دلخواه پذیرفته نمی‌شود. این ابزار افزونهٔ Chrome را نصب نمی‌کند و Ollama را هم نصب نمی‌کند و برای Firefox کاربرد ندارد.

۴. **Firefox و تنظیم دستی:** مبدأ دقیق نمایش‌داده‌شده در صفحهٔ راه‌اندازی را به `OLLAMA_ORIGINS` اضافه کنید. برای Safari از `safari-web-extension://*` استفاده می‌شود؛ این الگو دسترسی همهٔ افزونه‌های Safari به Ollama محلی را مجاز می‌کند. دستورالعمل هر سیستم‌عامل در [راهنمای راه‌اندازی](setup.html) و [راهنمای رسمی Ollama](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) آمده است.

۵. **بررسی اتصال:** Ollama را کاملاً ببندید و دوباره باز کنید، سپس وضعیت اتصال را در تازینو تازه‌سازی کنید. ترجمه زمانی آماده است که Ollama پاسخ دهد و مدل انتخابی پیدا شود.

افزونه و Ollama دو برنامهٔ جدا هستند. **Load unpacked** افزونه را در مرورگر بارگذاری می‌کند؛ **Tazino Setup.exe** فقط دستیار Windows برای تنظیم دسترسی مرورگرهای Chromium و آماده‌سازی مدل است.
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

تنظیمات در فضای ذخیره‌سازی محلی افزونه نگهداری می‌شوند. پیش‌نویس پنجره و وضعیت کامل یا ناقص‌بودن نتیجهٔ جاری در فضای نشست مرورگر ذخیره می‌شود و ممکن است با پایان نشست پاک شود؛ اما تاریخچهٔ ترجمه‌های کامل در فضای محلی و ماندگار افزونه با سقف حجمی حدود ۴ مگابایت ذخیره می‌شود و با بستن مرورگر پاک نمی‌شود. تاریخچه را می‌توان از داخل تازینو پاک کرد. تازینو صفحه‌ها را در پس‌زمینه اسکن نمی‌کند و فقط پس از انتخاب متن و اجرای دستور ترجمه به آن دسترسی پیدا می‌کند. جزئیات در [سیاست حریم خصوصی](PRIVACY.md) آمده است.

## تماس و پشتیبانی

برای سؤال و گفت‌وگوی عمومی از [Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) استفاده کنید. برای گزارش مشکل، [فرم گزارش باگ](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) را تکمیل کنید؛ برای پیشنهاد قابلیت یا درخواست تغییر، [فرم درخواست قابلیت](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) را بفرستید. فرم‌ها اطلاعات لازم برای بررسی را می‌گیرند. متن خصوصی، اطلاعات شخصی، رمزها و کلیدهای دسترسی را در گزارش عمومی قرار ندهید.

## دربارهٔ سازنده

**سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai**

## مجوز پروژه و اجزای شخص ثالث

کد اصلی تازینو تحت [مجوز Apache License 2.0](LICENSE) منتشر می‌شود. استفادهٔ شخصی و تجاری، تغییر کامل، بازتوزیع و انتشار نسخه‌های مشتق‌شده مجاز است. هنگام انتشار باید متن مجوز، اطلاعیه‌های حق‌نشر و فایل [NOTICE](NOTICE) با نام سازنده و پیوند مخزن اصلی حفظ شوند؛ فایل‌های تغییر‌یافته نیز باید با اعلام تغییر مشخص شوند. این مجوز حق‌نشر کد اصلی را از سازنده به استفاده‌کنندگان منتقل نمی‌کند. اجزای شخص ثالث، از جمله فونت Vazirmatn، مجوزهای جداگانهٔ خود را دارند.

## انتساب مدل پیش‌فرض

مدل پیش‌فرض Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) است. وزن‌های مدل همراه تازینو ارائه نمی‌شوند و کاربر آن‌ها را جداگانه دریافت و در Ollama ثبت می‌کند. مجوز و شرایط مدل متعلق به ناشر آن است و با مجوز کد تازینو یکی نیست.

---

# English

**Two-way English–Persian translation powered by Ollama, with a local model by default.**

Tazino is a cross-browser extension for translating English and Persian in Chromium-based browsers, Firefox, and Safari on macOS. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Features

- **Two-way translation:** type or paste text into the popup, or select webpage text and use the context menu or `Alt + T`.
- **Local model by default:** Tazino uses `Hy-MT3-1.8B-Q8_0` through Ollama by default. You can select another compatible installed model in Settings.
- **Semantic punctuation:** the model infers whether a sentence is a statement, question, command, or exclamation from grammar and context, then reflects that interpretation in the translation's wording and punctuation. Missing terminal punctuation alone does not turn a statement into a question.
- **Long input:** accepts up to 60,000 characters and splits it into smaller requests, with a 10,000-character part limit for English-to-Persian and 6,000 for Persian-to-English. Each part is processed separately: the model sees the context within that part, but a previous part is not carried into the next request as conversational memory.
- **Popup and floating panel:** bilingual interface, streaming output, stop, retry, and copy controls.
- **Persistent history:** completed translations survive browser restarts and are retained for up to 90 days. The history budget uses up to 80% of a fixed extension-storage quota when the browser exposes one; browsers without an exposed fixed quota use a conservative 4 MiB cap. Expired entries are pruned when the extension or history is opened.

If a stream is interrupted by an error, the received portion is preserved and can be copied. While the popup is translating, the source field is temporarily read-only so the streamed result cannot become detached from its original text; stop the request before editing. The popup periodically saves the received output in its draft and restores it as incomplete if the popup is reopened. Retry starts a fresh translation from the original source; it does not resume from the interruption point. Only completed translations are added to history.

> Speed and quality depend on the selected model, hardware, and source text. A model may reach its output limit on long passages; shorten the source or try another model.

## Requirements

- Chrome 119+, Microsoft Edge, Brave, Opera, Firefox 128+, or Safari 16.4+ on macOS.
- [Ollama](https://ollama.com/download), installed and running on your computer.
- The default `Hy-MT3-1.8B-Q8_0` GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. Internet is needed for the initial Ollama and model downloads. With the default local model installed, translation itself works offline.

## Install the Tazino extension

Download and extract the browser-specific ZIP from the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases). Keep the extracted folder in a permanent location; the browser loads the extension from that path.

### Which package should I download?

- **Chrome, Edge, Brave, and Opera:** Chromium package `Tazino-Translator-1.0.6.zip`.
- **Firefox:** `Tazino-Translator-1.0.6-firefox.zip`. Installation through `about:debugging` is temporary; a permanent public add-on requires a signed release.
- **Safari on macOS:** `Tazino-Translator-1.0.6-safari-source.zip`. This source package is converted into a Safari host app with Xcode.

### First-time setup

1. **Install and open Ollama:** download the suitable version from [Ollama's website](https://ollama.com/download) and leave it running.

2. **Load the extension:**
   - Chrome: open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Edge: open `edge://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Brave: open `brave://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Opera: open `opera://extensions`, enable Developer Mode, and choose **Load Unpacked Extension**.
   - Firefox: extract the package, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `manifest.json`. This is removed when Firefox closes; permanent public installation requires a signed package.
   - Safari: on macOS, extract the Safari source package and run `xcrun safari-web-extension-packager /path/to/extracted-extension --macos-only --copy-resources`. Open the generated Xcode project, Build and Run the app, then enable Tazino in Safari → Settings → Extensions.

Choose the directory that directly contains `manifest.json`, not the ZIP or its parent folder.

3. **Prepare Ollama access and the model on Windows (Chromium browsers only):** run **Tazino Setup.exe** from the extracted folder. The assistant configures this build's fixed Chromium extension origin and can prepare the official model. It does not install the Chrome extension or Ollama.

4. **Firefox and manual setup:** add the exact origin shown in Tazino's Setup page to `OLLAMA_ORIGINS`. For Safari, use `safari-web-extension://*`; this allows all Safari extensions to access the local Ollama API. OS-specific steps are in the [Setup guide](setup.html) and [official Ollama instructions](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama).

5. **Check the connection:** fully quit and reopen Ollama, then refresh Tazino's connection status. Translation is ready when Ollama responds and the selected model is found.

The browser extension and Ollama are separate applications. **Load unpacked** loads the extension into the browser; **Tazino Setup.exe** is only a Windows helper for Chromium-origin access and model preparation.
## Local connection architecture

Tazino is a cross-browser Manifest V3 extension and does not use a translation server operated by its developer. The normal request path is: you enter or select text, the extension sends it to Ollama on the same computer, Ollama processes it with the selected model, and the result returns to the extension.

- The default Ollama address is `http://127.0.0.1:11434`. Both `127.0.0.1` and `localhost` refer to this computer.
- The extension accepts only HTTP API endpoints on `127.0.0.1` or `localhost`; remote server addresses are rejected.
- The connection uses HTTP over this device's loopback interface, not HTTPS. Translation text is not sent to a Tazino-operated server or addressed to a public internet host.
- Ollama must allow the extension's exact origin through `OLLAMA_ORIGINS`. This setting is a browser-origin (CORS) allowlist; it does not add a password, authentication, or encryption.
- Webpage text is accessed only after you select it and invoke translation. The extension does not scan pages in the background.

The default Hy-MT3 model runs on your device. If you choose a cloud-connected or remote-provider model in Ollama, Ollama or that model provider may send the text to a remote service for processing.

## Privacy

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the popup draft (including whether its current result is complete or partial) is kept in session storage, while completed translation history is kept in persistent local extension storage for up to 90 days. The history budget uses up to 80% of the browser's exposed fixed quota; where no fixed quota is exposed, it uses a conservative 4 MiB cap. History survives browser restarts and is automatically pruned when the extension or history is opened. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

Use [GitHub Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) for general questions and conversation. Submit a [bug report](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) for a reproducible problem, or a [feature request](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) to suggest a capability or request a change. The forms collect the details needed for review. Do not post private source text, personal information, passwords, access tokens, or sensitive logs publicly.

## About the creator

**Original and sole creator: Ali.des.ai**

## Project license and third-party components

Tazino's original code is provided under the [Apache License, Version 2.0](LICENSE). Personal and commercial use, unrestricted modification, redistribution, and derivative releases are permitted. Distributors must retain the license, copyright and attribution notices, and the [NOTICE](NOTICE) file identifying the original creator and source repository; modified files must carry notices describing the changes. The license does not transfer copyright in the original project to users of the code. Third-party components retain their own licenses, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
