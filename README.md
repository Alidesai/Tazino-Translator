# تازینو | Tazino Translator 1.0.5

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو افزونه‌ای برای مرورگرهای سازگار با WebExtensions است تا متن‌های انگلیسی و فارسی را راحت‌تر بخوانید، داستان و رمان دنبال کنید یا با چت‌بات‌هایی گفتگو کنید که فارسی را خوب پشتیبانی نمی‌کنند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## امکانات اصلی

- **ترجمهٔ رفت‌وبرگشت:** متن را در پنجرهٔ افزونه وارد کنید یا از صفحه انتخاب کنید و با راست‌کلیک یا `Alt + T` ترجمه بگیرید.
- **مدل محلی پیش‌فرض:** تازینو به‌طور پیش‌فرض از `Hy-MT3-1.8B-Q8_0` در Ollama استفاده می‌کند؛ می‌توانید مدل سازگار دیگری را نیز از تنظیمات انتخاب کنید.
- **متن‌های بلند:** ورودی تا ۶۰ هزار نویسه پذیرفته می‌شود و به بخش‌های کوچک‌تر تقسیم می‌شود؛ سقف هر بخش ۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی است.
- **پنجره و پنل شناور:** رابط فارسی و انگلیسی، نمایش تدریجی نتیجه، توقف، تلاش دوباره و کپی خروجی در دسترس‌اند.
- **تاریخچهٔ ماندگار:** ترجمه‌های کامل روی دستگاه خودتان ذخیره می‌شوند و با بستن مرورگر یا راه‌اندازی دوبارهٔ افزونه پاک نمی‌شوند؛ فضای تاریخچه تا حدود ۴ مگابایت محدود است تا سهمیهٔ ذخیره‌سازی مرورگر حفظ شود.

اگر جریان ترجمه با خطا قطع شود، بخش دریافت‌شده حفظ و قابل کپی است. هنگام ترجمه در پنجرهٔ افزونه، متن اصلی موقتاً فقط‌خواندنی می‌شود تا با تغییر آن، خروجی درخواست قبلی با متن تازه اشتباه نشود؛ برای ویرایش، ابتدا ترجمه را متوقف کنید. خروجی دریافتی در پیش‌نویس پنجره به‌صورت دوره‌ای ذخیره می‌شود و اگر Popup دوباره باز شود، به‌عنوان نتیجهٔ ناقص بازیابی خواهد شد. دکمهٔ تلاش دوباره ترجمه را از متن اصلی آغاز می‌کند و ادامهٔ خودکار از نقطهٔ قطع‌شده نیست. فقط ترجمه‌های کامل وارد تاریخچه می‌شوند.

> سرعت و کیفیت به مدل، سخت‌افزار و متن وابسته است. خروجی مدل‌های کوچک، به‌ویژه در متن‌های بلند، ممکن است به سقف خروجی برسد و ناقص بماند؛ متن را کوتاه‌تر کنید یا مدل دیگری را امتحان کنید.

## چه چیزهایی لازم دارید؟

- Chrome 119+، Microsoft Edge، Brave، Opera یا مرورگر Chromium سازگار؛ برای Firefox از بستهٔ مخصوص Firefox استفاده کنید.
- برنامهٔ [Ollama](https://ollama.com/download) که روی رایانهٔ شما اجرا شود.
- مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0`؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل به همراه افزونه ارائه نمی‌شود. پس از نصب و بازکردن Ollama، دستیار گرافیکی Windows در فایل `Tazino Setup.exe` امکان دریافت فایل رسمی و بررسی SHA-256 آن، یا واردکردن نسخهٔ موجود از همان فایل رسمی با تطبیق دقیق SHA-256 را فراهم می‌کند و سپس آن را در Ollama ثبت می‌کند. فایل GGUF دلخواه یا مدل‌های دیگر از این مسیر وارد نمی‌شوند؛ آن‌ها را جداگانه در Ollama نصب کنید. خود افزونه همچنان جداگانه در Chrome بارگذاری می‌شود و نسخه‌های جدید آن را باید دستی دریافت کنید.

## دریافت و نصب افزونهٔ تازینو

از [صفحهٔ Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) بستهٔ مناسب مرورگر خود را دریافت و استخراج کنید. پوشهٔ استخراج‌شده را در محل دائمی نگه دارید؛ مرورگر افزونه را از همان مسیر اجرا می‌کند، پس بعداً آن را جابه‌جا یا حذف نکنید.

### کدام فایل را دریافت کنم؟

- **Chrome، Edge، Brave، Opera و مرورگرهای Chromium:** فایل اصلی با نام `Tazino-Translator-1.0.5.zip`.
- **Firefox:** فایل جداگانه با پسوند `-Firefox.zip`؛ این بسته Manifest مخصوص Firefox دارد.
- **Safari:** در این نسخه بستهٔ نصب Safari ارائه نمی‌شود. Safari به برنامهٔ میزبان ساخته‌شده با Xcode و فرایند امضای اپل نیاز دارد.

### ترتیب راه‌اندازی

۱. **نصب و بازکردن Ollama:** از [وب‌سایت Ollama](https://ollama.com/download) نسخهٔ مناسب سیستم‌عامل خود را نصب کنید و برنامه را باز نگه دارید.

۲. **بارگذاری افزونه:**
   - Chrome: آدرس `chrome://extensions` را باز کنید، Developer mode را روشن کنید و **Load unpacked** را بزنید.
   - Edge: آدرس `edge://extensions` را باز کنید، Developer mode را روشن و **Load unpacked** را انتخاب کنید.
   - Brave: آدرس `brave://extensions` را باز کنید، Developer mode را روشن و **Load unpacked** را انتخاب کنید.
   - Opera: آدرس `opera://extensions` را باز کنید، Developer Mode را روشن و **Load Unpacked Extension** را انتخاب کنید.
   - Firefox: آدرس `about:debugging#/runtime/this-firefox` را باز کنید، **Load Temporary Add-on** را بزنید و فایل `manifest.json` داخل پوشهٔ بستهٔ Firefox را انتخاب کنید. این روش موقت است و با بستن و بازکردن Firefox افزونه حذف می‌شود. نصب دائمی در Firefox به بستهٔ XPI امضاشده توسط Mozilla نیاز دارد؛ این XPI هنوز منتشر نشده است.

برای مرورگرهای Chromium، پوشه‌ای را انتخاب کنید که `manifest.json` مستقیماً داخل آن است؛ ZIP یا پوشهٔ والد را انتخاب نکنید. برای Firefox نیز حتماً از بستهٔ Firefox استفاده کنید، نه بستهٔ اصلی Chromium.

۳. **آماده‌سازی اتصال و مدل در Windows برای مرورگرهای Chromium:** در همان پوشهٔ استخراج‌شده، فایل **Tazino Setup.exe** را اجرا کنید. این دستیار گرافیکی اتصال به Ollama را بررسی می‌کند، مبدأ ثابت این نسخه را اضافه می‌کند و در صورت نیاز مدل رسمی را دریافت یا وارد می‌کند. SHA-256 فایل بررسی می‌شود و فایل GGUF دلخواه پذیرفته نمی‌شود. این ابزار افزونه یا Ollama را نصب نمی‌کند و برای Firefox کاربرد ندارد.

۴. **Firefox در هر سیستم‌عامل، یا Chromium در macOS/Linux:** صفحهٔ راه‌اندازی را از داخل افزونه باز کنید و مبدأ دقیق نمایش‌داده‌شده را به `OLLAMA_ORIGINS` اضافه کنید. مقدارهای قبلی را حفظ کنید و از wildcard عمومی استفاده نکنید. راهنمای رسمی در [Ollama FAQ](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) است.

۵. **بررسی اتصال:** Ollama را کاملاً ببندید و دوباره باز کنید، سپس وضعیت اتصال را در تازینو تازه‌سازی کنید. ترجمه زمانی آماده است که Ollama پاسخ دهد و مدل انتخابی پیدا شود.

افزونه و Ollama دو برنامهٔ جدا هستند. **Load unpacked** افزونه را در مرورگر بارگذاری می‌کند؛ **Tazino Setup.exe** فقط دستیار Windows برای تنظیم دسترسی مرورگرهای Chromium و آماده‌سازی مدل است.
## به‌روزرسانی تازینو از GitHub

تازینو هنگام بازکردن Popup، اطلاعات نسخه را معمولاً هر هفت روز یک بار از GitHub بررسی می‌کند؛ اگر درخواست ناموفق باشد، تلاش دوباره زودتر از شش ساعت انجام نمی‌شود. فقط نسخه‌ای اعلان می‌شود که با فرمان انتشار دستی منتشر شده باشد؛ کامیت‌های عادی شاخهٔ `main` هیچ اعلانی ایجاد نمی‌کنند. این بررسی فقط اطلاعات نسخه را می‌خواند و متن ترجمه یا تاریخچه را ارسال نمی‌کند.

وقتی اعلان نسخهٔ جدید را دیدید:

1. روی **مشاهدهٔ نسخه** بزنید تا صفحهٔ رسمی نسخهٔ منتشرشده باز شود.
2. ZIP همان نسخه را دریافت و در یک پوشهٔ موقت استخراج کنید.
3. Chrome را کاملاً ببندید و از پوشهٔ فعلی نصب تازینو نسخهٔ پشتیبان بسازید.
4. محتویات پوشهٔ نسخهٔ جدید را در همان پوشهٔ اصلی نصب جایگزین کنید؛ خود پوشه را جابه‌جا یا حذف نکنید و `manifest.json` باید مستقیماً در ریشهٔ آن باشد.
5. صفحهٔ مدیریت افزونه‌های همان مرورگر را باز کنید و روی **Reload** کارت تازینو بزنید. در Firefox باید بستهٔ موقت را دوباره از صفحهٔ `about:debugging` بارگذاری کنید.
6. نسخهٔ نمایش‌داده‌شده را بررسی کنید.

نصب خودکار انجام نمی‌شود. اگر اینترنت در دسترس نباشد یا بررسی GitHub شکست بخورد، ترجمه و سایر قابلیت‌های محلی مختل نمی‌شوند. در صفحهٔ [Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) فقط آخرین نسخهٔ منتشرشده نگه داشته می‌شود.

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

تنظیمات در فضای ذخیره‌سازی محلی افزونه و پیش‌نویس (شامل وضعیت کامل یا ناقص‌بودن نتیجهٔ فعلی) و حداکثر ۱۵ ترجمهٔ اخیر در فضای نشست Chrome نگهداری می‌شوند. این داده‌ها ممکن است با پایان نشست Chrome یا راه‌اندازی دوباره/به‌روزرسانی افزونه پاک شوند؛ تاریخچه را هم می‌توان از داخل تازینو پاک کرد. تازینو صفحه‌ها را در پس‌زمینه اسکن نمی‌کند و فقط پس از انتخاب متن و اجرای دستور ترجمه به آن دسترسی پیدا می‌کند. جزئیات در [سیاست حریم خصوصی](PRIVACY.md) آمده است.

## تماس و پشتیبانی

برای سؤال و گفت‌وگوی عمومی از [Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) استفاده کنید. برای گزارش مشکل، [فرم گزارش باگ](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) را تکمیل کنید؛ برای پیشنهاد قابلیت یا درخواست تغییر و به‌روزرسانی، [فرم درخواست قابلیت و به‌روزرسانی](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) را بفرستید. فرم‌ها اطلاعات لازم برای بررسی را می‌گیرند. متن خصوصی، اطلاعات شخصی، رمزها و کلیدهای دسترسی را در گزارش عمومی قرار ندهید.

## دربارهٔ سازنده

**سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai**

## مجوز پروژه و اجزای شخص ثالث

کد و فایل‌های اصلی پروژهٔ تازینو تحت [مجوز Apache 2.0](LICENSE) ارائه می‌شوند. استفادهٔ تجاری و غیرتجاری، تغییر و بازنشر مجاز است؛ در نسخه‌های توزیع‌شده باید متن مجوز و اطلاعیهٔ انتساب پروژه حفظ شوند. جزئیات انتساب در [NOTICE](NOTICE) آمده است. اجزای شخص ثالث مجوزهای جداگانهٔ خود را دارند؛ از جمله فونت Vazirmatn با مجوز OFL در `assets/fonts/OFL.txt`.

## انتساب مدل پیش‌فرض

مدل پیش‌فرض Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) است. وزن‌های مدل همراه تازینو ارائه نمی‌شوند و کاربر آن‌ها را جداگانه دریافت و در Ollama ثبت می‌کند. مجوز و شرایط مدل متعلق به ناشر آن است و با مجوز کد تازینو یکی نیست.

---

# English

**Two-way English–Persian translation powered by Ollama, with a local model by default.**

Tazino is a cross-browser WebExtensions add-on for reading English and Persian more comfortably. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Features

- **Two-way translation:** type or paste text into the popup, or select webpage text and use the context menu or `Alt + T`.
- **Local model by default:** Tazino uses `Hy-MT3-1.8B-Q8_0` through Ollama by default. You can select another compatible installed model in Settings.
- **Long input:** accepts up to 60,000 characters and splits it into smaller requests, with a 10,000-character part limit for English-to-Persian and 6,000 for Persian-to-English.
- **Popup and floating panel:** bilingual interface, streaming output, stop, retry, and copy controls.
- **Persistent history:** completed translations stay in local extension storage across browser restarts and extension updates, with a conservative 4 MiB history budget to protect browser storage.

If a stream is interrupted by an error, the received portion is preserved and can be copied. While the popup is translating, the source field is temporarily read-only so the streamed result cannot become detached from its original text; stop the request before editing. The popup periodically saves the received output in its draft and restores it as incomplete if the popup is reopened. Retry starts a fresh translation from the original source; it does not resume from the interruption point. Only completed translations are added to history.

> Speed and quality depend on the selected model, hardware, and source text. A model may reach its output limit on long passages; shorten the source or try another model.

## Requirements

- Chrome 119+, Microsoft Edge, Brave, Opera, or another compatible Chromium browser. Firefox uses the separate Firefox package.
- [Ollama](https://ollama.com/download), installed and running on your computer.
- The default `Hy-MT3-1.8B-Q8_0` GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. Internet is needed for the initial Ollama/model downloads and for manually downloading future Tazino versions from GitHub. With the default local model installed, translation itself works offline.

## Install the Tazino extension

Download and extract the browser-specific ZIP from the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases). Keep the extracted folder in a permanent location; the browser loads the extension from that path.

### Which package should I download?

- **Chrome, Edge, Brave, Opera, and compatible Chromium browsers:** `Tazino-Translator-1.0.5.zip`.
- **Firefox:** the separate `-Firefox.zip` package, which contains a Firefox-specific Manifest V3 file.
- **Safari:** a Safari installable package is not included in this release. Safari requires a containing Xcode app and Apple's signing/distribution process.

### First-time setup

1. **Install and open Ollama:** download the suitable version from [Ollama's website](https://ollama.com/download) and leave it running.

2. **Load the extension:**
   - Chrome: open `chrome://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Edge: open `edge://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Brave: open `brave://extensions`, enable Developer mode, and choose **Load unpacked**.
   - Opera: open `opera://extensions`, enable Developer Mode, and choose **Load Unpacked Extension**.
   - Firefox: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the `manifest.json` file from the extracted Firefox package. This is temporary and the add-on is removed when Firefox restarts. Permanent Firefox installation requires an XPI signed by Mozilla; one is not published yet.

For Chromium browsers, choose the directory that directly contains `manifest.json`, not the ZIP or its parent folder. Firefox must use the Firefox-specific package, not the Chromium ZIP.

3. **Prepare Ollama access and the model on Windows (Chromium browsers only):** run **Tazino Setup.exe** from the extracted folder. The assistant configures this build's fixed Chromium extension origin and can prepare the official model. It does not install the extension or Ollama and does not configure Firefox.

4. **Firefox on any OS, or Chromium on macOS/Linux:** open Tazino's Setup page inside the extension and add the exact origin shown there to `OLLAMA_ORIGINS`. Preserve existing values and do not use a broad wildcard. See the [official Ollama instructions](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama).

5. **Check the connection:** fully quit and reopen Ollama, then refresh Tazino's connection status. Translation is ready when Ollama responds and the selected model is found.

The browser extension and Ollama are separate applications. **Load unpacked** loads the extension into the browser; **Tazino Setup.exe** is only a Windows helper for Chromium-origin access and model preparation.
## Update Tazino from GitHub

When the popup opens, Tazino normally checks GitHub update metadata once every seven days. If a check fails, it will not retry sooner than six hours later. It only announces versions published through the manual release command; ordinary commits to `main` do not trigger notices. The check reads version information only and does not send translation text or history.

When a new-version notice appears:

1. Select **View update** to open the official published version page.
2. Download that version's ZIP and extract it to a temporary folder.
3. Fully close Chrome and make a backup copy of the current Tazino installation folder.
4. Replace the contents inside the original installation folder with the new version's contents. Do not move or delete the original folder; `manifest.json` must remain directly inside it.
5. Reopen Chrome, open `chrome://extensions`, and click **Reload** on the Tazino card.
6. Check the displayed version.

Installation is not automatic. If the internet is unavailable or the GitHub check fails, translation and other local features continue to work. Only the latest published version is retained on the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases).

## Local connection architecture

Tazino is a cross-browser Manifest V3 extension and does not use a translation server operated by its developer. The normal request path is: you enter or select text, the extension sends it to Ollama on the same computer, Ollama processes it with the selected model, and the result returns to the extension.

- The default Ollama address is `http://127.0.0.1:11434`. Both `127.0.0.1` and `localhost` refer to this computer.
- The extension accepts only HTTP API endpoints on `127.0.0.1` or `localhost`; remote server addresses are rejected.
- The connection uses HTTP over this device's loopback interface, not HTTPS. Translation text is not sent to a Tazino-operated server or addressed to a public internet host.
- Ollama must allow the extension's exact origin through `OLLAMA_ORIGINS`. This setting is a browser-origin (CORS) allowlist; it does not add a password, authentication, or encryption.
- Webpage text is accessed only after you select it and invoke translation. The extension does not scan pages in the background.

The default Hy-MT3 model runs on your device. If you choose a cloud-connected or remote-provider model in Ollama, Ollama or that model provider may send the text to a remote service for processing.

## Privacy

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the popup draft (including whether its current result is complete or partial) is kept in session storage, while completed translation history is kept in persistent local extension storage with a 4 MiB budget. History survives browser restarts and extension updates until you clear it or remove the extension's data. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

Use [GitHub Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) for general questions and conversation. Submit a [bug report](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) for a reproducible problem, or a [feature and update request](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) to suggest a capability or request a change. The forms collect the details needed for review. Do not post private source text, personal information, passwords, access tokens, or sensitive logs publicly.

## About the creator

**Original and sole creator: Ali.des.ai**

## Project license and third-party components

Tazino's original project code and materials are provided under the [Apache License 2.0](LICENSE). Commercial and noncommercial use, modification, redistribution, and inclusion in other software are permitted under its terms. Preserve the license and the project's attribution notice in distributed copies; see [NOTICE](NOTICE). Third-party components retain their own separate terms, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
