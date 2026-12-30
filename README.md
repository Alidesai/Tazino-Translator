# تازینو | Tazino Translator 1.0.2

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو یک افزونهٔ Chrome است برای وقتی که می‌خواهید متن‌های انگلیسی و فارسی را راحت‌تر بخوانید، داستان و رمان دنبال کنید یا با چت‌بات‌هایی گفتگو کنید که فارسی را خوب پشتیبانی نمی‌کنند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## امکانات اصلی

- **ترجمهٔ رفت‌وبرگشت:** متن را در پنجرهٔ افزونه وارد کنید یا از صفحه انتخاب کنید و با راست‌کلیک یا `Alt + T` ترجمه بگیرید.
- **مدل محلی پیش‌فرض:** تازینو به‌طور پیش‌فرض از `Hy-MT3-1.8B-Q8_0` در Ollama استفاده می‌کند؛ می‌توانید مدل سازگار دیگری را نیز از تنظیمات انتخاب کنید.
- **متن‌های بلند:** ورودی تا ۶۰ هزار نویسه پذیرفته می‌شود و به بخش‌های کوچک‌تر تقسیم می‌شود؛ سقف هر بخش ۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی است.
- **پنجره و پنل شناور:** رابط فارسی و انگلیسی، نمایش تدریجی نتیجه، توقف، تلاش دوباره و کپی خروجی در دسترس‌اند.
- **تاریخچهٔ محدود:** تا ۱۵ ترجمهٔ کامل اخیر در نشست فعلی Chrome نگهداری می‌شود.

اگر جریان ترجمه با خطا قطع شود، بخش دریافت‌شده حفظ و قابل کپی است. هنگام ترجمه در پنجرهٔ افزونه، متن اصلی موقتاً فقط‌خواندنی می‌شود تا با تغییر آن، خروجی درخواست قبلی با متن تازه اشتباه نشود؛ برای ویرایش، ابتدا ترجمه را متوقف کنید. خروجی دریافتی در پیش‌نویس پنجره به‌صورت دوره‌ای ذخیره می‌شود و اگر Popup دوباره باز شود، به‌عنوان نتیجهٔ ناقص بازیابی خواهد شد. دکمهٔ تلاش دوباره ترجمه را از متن اصلی آغاز می‌کند و ادامهٔ خودکار از نقطهٔ قطع‌شده نیست. فقط ترجمه‌های کامل وارد تاریخچه می‌شوند.

> سرعت و کیفیت به مدل، سخت‌افزار و متن وابسته است. خروجی مدل‌های کوچک، به‌ویژه در متن‌های بلند، ممکن است به سقف خروجی برسد و ناقص بماند؛ متن را کوتاه‌تر کنید یا مدل دیگری را امتحان کنید.

## چه چیزهایی لازم دارید؟

- Chrome 119 یا جدیدتر، یا مرورگر سازگار با افزونه‌های Manifest V3.
- برنامهٔ [Ollama](https://ollama.com/download) که روی رایانهٔ شما اجرا شود.
- مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0`؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل به همراه افزونه ارائه نمی‌شود. پس از نصب و بازکردن Ollama، دستیار گرافیکی Windows در فایل `Tazino Setup.exe` امکان دریافت فایل رسمی و بررسی SHA-256 آن، یا واردکردن نسخهٔ موجود از همان فایل رسمی با تطبیق دقیق SHA-256 را فراهم می‌کند و سپس آن را در Ollama ثبت می‌کند. فایل GGUF دلخواه یا مدل‌های دیگر از این مسیر وارد نمی‌شوند؛ آن‌ها را جداگانه در Ollama نصب کنید. خود افزونه همچنان جداگانه در Chrome بارگذاری می‌شود و نسخه‌های جدید آن را باید دستی دریافت کنید.

## دریافت، نصب و راه‌اندازی

برای نصب اولیه می‌توانید فایل‌های تازینو را از مخزن عمومی GitHub دریافت و به‌صورت افزونهٔ محلی (Unpacked) در Chrome یا مرورگر سازگار بارگذاری کنید. نسخه‌های اعلام‌شده از صفحهٔ Releases دریافت می‌شوند. تازینو فقط وجود نسخهٔ تازه را اطلاع می‌دهد و نصب یا جایگزینی خودکار انجام نمی‌دهد.

### ۱. دریافت و بارگذاری افزونه از GitHub

1. برای نسخهٔ منتشرشده، صفحهٔ [Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) را باز و ZIP نسخهٔ موردنظر را دریافت کنید.
2. ZIP را استخراج کنید. پوشه‌ای را پیدا کنید که فایل `manifest.json` مستقیماً داخل آن قرار دارد.
3. در Chrome آدرس `chrome://extensions` را باز کنید و **Developer mode** را روشن کنید.
4. روی **Load unpacked** بزنید و همان پوشهٔ دارای `manifest.json` را انتخاب کنید.
5. برای دسترسی سریع، آیکن تازینو را در نوار ابزار سنجاق کنید.

برای نصب عادی از **Code → Download ZIP** استفاده نکنید؛ آن آرشیو بستهٔ آمادهٔ کاربر نهایی نیست و فایل اجرایی دستیار گرافیکی را ندارد. بستهٔ آماده باید از مسیر انتشار یا فایل آزمایشی رسمی دریافت شود.

**نکته‌های مهم:** پوشه‌ای را انتخاب کنید که `manifest.json` مستقیماً در آن است، نه پوشهٔ والد یا خود فایل ZIP. پوشهٔ استخراج‌شده را در محل دائمی و قابل‌دسترسی (مثلاً پوشه‌ای با نام `Tazino` در Documents) نگه دارید؛ آن را بعداً جابه‌جا یا حذف نکنید، چون Chrome افزونه را از همان مسیر اجرا می‌کند. چون این نصب از فروشگاه رسمی نیست، ممکن است Chrome هشدار Developer mode یا افزونهٔ بارگذاری‌شده به‌صورت دستی نشان دهد؛ این هشدار برای روش Unpacked طبیعی است. فقط فایل‌های دریافت‌شده از مخزن رسمی تازینو را نصب کنید. Chrome نسخه‌های GitHub را خودکار دریافت نمی‌کند.

### ۲. نصب و بازکردن Ollama

از [وب‌سایت Ollama](https://ollama.com/download) نسخهٔ مناسب سیستم‌عامل خود را نصب کنید و برنامه را خودتان باز کنید. تازینو Ollama را به‌صورت خودکار اجرا یا خاموش نمی‌کند.

### ۳. راه‌اندازی مدل و اتصال افزونه

Ollama را از [وب‌سایت رسمی](https://ollama.com/download) نصب و باز کنید. اگر از قبل نصب است، آن را دوباره نصب نکنید. در بستهٔ استخراج‌شدهٔ تازینو، فایل **Tazino Setup.exe** را با دابل‌کلیک اجرا کنید.

دستیار گرافیکی Windows اتصال به Ollama را بررسی می‌کند، مجوز مبدأ دقیق افزونه را به تنظیمات کاربر اضافه می‌کند و فهرست مدل‌ها را می‌خواند. اگر مدل پیش‌فرض نصب نباشد، می‌توانید فایل رسمی حدود ۱٫۹۱ گیگابایتی را از داخل همان پنجره دریافت و SHA-256 آن را بررسی کنید یا نسخهٔ موجود از همان فایل رسمی را با پنجرهٔ انتخاب فایل وارد کنید؛ فایل انتخاب‌شده فقط در صورت تطبیق دقیق SHA-256 پذیرفته می‌شود. سپس دستیار مدل را در Ollama ثبت می‌کند و وجود آن را دوباره بررسی می‌کند.

پس از افزودن مجوز اتصال، Ollama را کاملاً از System Tray ببندید و دوباره باز کنید؛ سپس به پنجرهٔ تازینو برگردید و اتصال را تازه‌سازی کنید. دستیار Ollama را نصب، اجرا یا خاموش نمی‌کند. فایل GGUF اصلی فقط پس از موفقیت و با تأیید شما حذف می‌شود.

دستیار گرافیکی فعلاً برای Windows ارائه می‌شود. در macOS و Linux باید مبدأ دقیق نمایش‌داده‌شده در صفحهٔ Setup را طبق [راهنمای رسمی Ollama](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) به تنظیمات محیطی اضافه کنید و Ollama را دوباره راه‌اندازی کنید. از مجازکردن همهٔ افزونه‌ها با `chrome-extension://*` خودداری کنید، مگر اینکه عمداً چنین دسترسی گسترده‌ای می‌خواهید.

### ۴. بررسی نهایی

Ollama را باز نگه دارید و در پنجرهٔ تازینو وضعیت اتصال را بررسی کنید. وقتی Ollama متصل باشد و مدل انتخاب‌شده در فهرست آن دیده شود، ترجمه آماده است؛ خواندن یا تأیید راهنما قفل ترجمه را باز نمی‌کند.

## به‌روزرسانی تازینو از GitHub

تازینو هنگام بازکردن Popup، اطلاعات نسخه را معمولاً هر هفت روز یک بار از GitHub بررسی می‌کند؛ اگر درخواست ناموفق باشد، تلاش دوباره زودتر از شش ساعت انجام نمی‌شود. فقط نسخه‌ای اعلان می‌شود که با فرمان انتشار دستی منتشر شده باشد؛ کامیت‌های عادی شاخهٔ `main` هیچ اعلانی ایجاد نمی‌کنند. این بررسی فقط اطلاعات نسخه را می‌خواند و متن ترجمه یا تاریخچه را ارسال نمی‌کند.

وقتی اعلان نسخهٔ جدید را دیدید:

1. روی **مشاهدهٔ نسخه** بزنید تا صفحهٔ رسمی نسخهٔ منتشرشده باز شود.
2. ZIP همان نسخه را دریافت و در یک پوشهٔ موقت استخراج کنید.
3. Chrome را کاملاً ببندید و از پوشهٔ فعلی نصب تازینو نسخهٔ پشتیبان بسازید.
4. محتویات پوشهٔ نسخهٔ جدید را در همان پوشهٔ اصلی نصب جایگزین کنید؛ خود پوشه را جابه‌جا یا حذف نکنید و `manifest.json` باید مستقیماً در ریشهٔ آن باشد.
5. Chrome را باز کنید، به `chrome://extensions` بروید و روی **Reload** کارت تازینو بزنید.
6. نسخهٔ نمایش‌داده‌شده را بررسی کنید.

نصب خودکار انجام نمی‌شود. اگر اینترنت در دسترس نباشد یا بررسی GitHub شکست بخورد، ترجمه و سایر قابلیت‌های محلی مختل نمی‌شوند. می‌توانید نسخه‌های منتشرشده را از [صفحهٔ Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) نیز ببینید.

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

کد و فایل‌های متعلق به پروژهٔ تازینو تحت [مجوز PolyForm Noncommercial 1.0.0](LICENSE) ارائه می‌شوند. استفاده، تغییر و بازنشر برای اهداف غیرتجاری، با رعایت متن مجوز، مجاز است؛ استفادهٔ تجاری از اجزای متعلق به پروژه مجاز نیست. اجزای شخص ثالث مجوزهای جداگانهٔ خود را دارند؛ از جمله فونت Vazirmatn با مجوز OFL در `assets/fonts/OFL.txt`.

## انتساب مدل پیش‌فرض

مدل پیش‌فرض Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) است. وزن‌های مدل همراه تازینو ارائه نمی‌شوند و کاربر آن‌ها را جداگانه دریافت و در Ollama ثبت می‌کند. مجوز و شرایط مدل متعلق به ناشر آن است و با مجوز کد تازینو یکی نیست.

---

# English

**Two-way English–Persian translation powered by Ollama, with a local model by default.**

Tazino is a Chrome extension for reading English and Persian more comfortably. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Features

- **Two-way translation:** type or paste text into the popup, or select webpage text and use the context menu or `Alt + T`.
- **Local model by default:** Tazino uses `Hy-MT3-1.8B-Q8_0` through Ollama by default. You can select another compatible installed model in Settings.
- **Long input:** accepts up to 60,000 characters and splits it into smaller requests, with a 10,000-character part limit for English-to-Persian and 6,000 for Persian-to-English.
- **Popup and floating panel:** bilingual interface, streaming output, stop, retry, and copy controls.
- **Limited history:** up to 15 completed translations are kept in the current Chrome session.

If a stream is interrupted by an error, the received portion is preserved and can be copied. While the popup is translating, the source field is temporarily read-only so the streamed result cannot become detached from its original text; stop the request before editing. The popup periodically saves the received output in its draft and restores it as incomplete if the popup is reopened. Retry starts a fresh translation from the original source; it does not resume from the interruption point. Only completed translations are added to history.

> Speed and quality depend on the selected model, hardware, and source text. A model may reach its output limit on long passages; shorten the source or try another model.

## Requirements

- Chrome 119+ or a Manifest V3-compatible Chromium browser.
- [Ollama](https://ollama.com/download), installed and running on your computer.
- The default `Hy-MT3-1.8B-Q8_0` GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. Internet is needed for the initial Ollama/model downloads and for manually downloading future Tazino versions from GitHub. With the default local model installed, translation itself works offline.

## Install Tazino from GitHub

The Chrome extension itself is loaded locally as an unpacked extension. The separate `Tazino Setup.exe` is a Windows graphical assistant for configuring Ollama and the model; it does not install the Chrome extension. Extension updates are checked automatically, but installed manually.

1. For a published version, open the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases) and download that version's ZIP.
2. Extract the ZIP and locate the folder that directly contains `manifest.json`.
3. Open `chrome://extensions` in Chrome and enable **Developer mode**.
4. Select **Load unpacked** and choose the folder containing `manifest.json`.
5. Pin Tazino to the toolbar for quick access.

Do not use **Code → Download ZIP** for normal installation; it is a source archive, not the complete end-user package, and does not include the compiled Windows graphical assistant.

**Important:** select the folder that directly contains `manifest.json`, not its parent folder or the ZIP file. Keep the extracted folder in a permanent location (for example, a `Tazino` folder in Documents). Do not move or delete it later; Chrome loads the extension from that exact path. Because this is not a store installation, Chrome may show a Developer mode or manually-loaded-extension warning; that is expected for an unpacked extension. Only load files downloaded from the official Tazino repository. Chrome will not fetch new GitHub versions automatically.

## Set up Ollama and the model

Install and open [Ollama](https://ollama.com/download). If it is already installed, do not install it again. In the extracted Tazino package, double-click **Tazino Setup.exe**.

The Windows graphical assistant checks the local Ollama connection, adds permission for this exact extension origin to the user environment, and reads the installed-model list. When the default model is missing, choose the official download (about 1.91 GB) with SHA-256 verification, or select an existing copy of that exact official GGUF file. Other GGUF files are rejected because their SHA-256 must match the pinned official model. The assistant registers the verified model in Ollama and confirms that it appears in the model list.

After adding connection permission, fully quit Ollama from its system tray and reopen it. Return to Tazino and refresh the connection. The assistant does not install, start, or shut down Ollama. The original GGUF file is removed only after a successful import and your confirmation.

The graphical assistant is currently provided for Windows. On macOS and Linux, add the exact origin shown on Tazino's Setup page to Ollama's service environment using the [official Ollama instructions](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins), then restart Ollama. Avoid allowing every browser extension with `chrome-extension://*` unless you deliberately want that broad access.

## Final connection check

Keep Ollama open and refresh the connection status in Tazino. Translation is ready when Ollama responds and the selected model appears in its installed-model list. Reading or acknowledging the guide does not gate translation.

## Update Tazino from GitHub

When the popup opens, Tazino normally checks GitHub update metadata once every seven days. If a check fails, it will not retry sooner than six hours later. It only announces versions published through the manual release command; ordinary commits to `main` do not trigger notices. The check reads version information only and does not send translation text or history.

When a new-version notice appears:

1. Select **View update** to open the official published version page.
2. Download that version's ZIP and extract it to a temporary folder.
3. Fully close Chrome and make a backup copy of the current Tazino installation folder.
4. Replace the contents inside the original installation folder with the new version's contents. Do not move or delete the original folder; `manifest.json` must remain directly inside it.
5. Reopen Chrome, open `chrome://extensions`, and click **Reload** on the Tazino card.
6. Check the displayed version.

Installation is not automatic. If the internet is unavailable or the GitHub check fails, translation and other local features continue to work. You can also visit the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases) to view published versions.

## Local connection architecture

Tazino is a Manifest V3 Chrome extension and does not use a translation server operated by its developer. The normal request path is: you enter or select text, the extension sends it to Ollama on the same computer, Ollama processes it with the selected model, and the result returns to the extension.

- The default Ollama address is `http://127.0.0.1:11434`. Both `127.0.0.1` and `localhost` refer to this computer.
- The extension accepts only HTTP API endpoints on `127.0.0.1` or `localhost`; remote server addresses are rejected.
- The connection uses HTTP over this device's loopback interface, not HTTPS. Translation text is not sent to a Tazino-operated server or addressed to a public internet host.
- Ollama must allow the extension's exact origin through `OLLAMA_ORIGINS`. This setting is a browser-origin (CORS) allowlist; it does not add a password, authentication, or encryption.
- Webpage text is accessed only after you select it and invoke translation. The extension does not scan pages in the background.

The default Hy-MT3 model runs on your device. If you choose a cloud-connected or remote-provider model in Ollama, Ollama or that model provider may send the text to a remote service for processing.

## Privacy

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the draft (including whether its current result is complete or partial) plus up to 15 recent translations are kept in Chrome session storage. They may be cleared when the browser session ends or the extension is restarted or updated; history can also be cleared inside Tazino. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

Use [GitHub Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) for general questions and conversation. Submit a [bug report](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) for a reproducible problem, or a [feature and update request](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) to suggest a capability or request a change. The forms collect the details needed for review. Do not post private source text, personal information, passwords, access tokens, or sensitive logs publicly.

## About the creator

**Original and sole creator: Ali.des.ai**

## Project license and third-party components

Tazino's original project code and materials are provided under the [PolyForm Noncommercial License 1.0.0](LICENSE). Noncommercial use, modification, and redistribution are permitted under its terms. Commercial use of the project's own materials is not permitted. Third-party components retain their own separate terms, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
