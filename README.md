# تازینو | Tazino Translator 1.0.1

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو یک افزونهٔ رایگان Chrome است برای وقتی که می‌خواهید متن‌های انگلیسی و فارسی را راحت‌تر بخوانید، داستان و رمان دنبال کنید یا با چت‌بات‌هایی گفتگو کنید که فارسی را خوب پشتیبانی نمی‌کنند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## مسیر راه‌اندازی در یک نگاه

```mermaid
flowchart TD
  A[Install and open Ollama] --> B[Run the included model setup script]
  B --> C[Load Tazino in Chrome]
  C --> D[Allow this extension's exact origin]
  D --> E[Confirm the privacy notice]
  E --> F[Translate locally]
```

## چرا تازینو؟ نقاط قوت برای استفادهٔ روزمره

- **آزادی انتخاب مدل:** Hy-MT3-1.8B مدل پیش‌فرض و پیشنهادی است، اما استفاده از آن اجباری نیست. تازینو مدل‌های در دسترس Ollama را شناسایی می‌کند و اجازه می‌دهد مدل سازگار دیگری را از تنظیمات انتخاب کنید. مدل جایگزین باید در Ollama نصب شده و با API گفت‌وگوی آن سازگار باشد؛ کیفیت، سرعت، پشتیبانی زبان‌ها و مصرف منابع به مدل انتخاب‌شده بستگی دارد.
- **سبک‌تر از مدل‌های بزرگ:** مدل پیش‌فرض فقط ۱٫۸ میلیارد پارامتر دارد و نسخهٔ GGUF با کوانت‌سازی Q8_0 حدود ۱٫۹۱ گیگابایت است. این انتخاب برای اجرای محلی روی رایانه‌های معمولی و سیستم‌هایی با منابع محدودتر، در مقایسه با مدل‌های چندده‌میلیاردپارامتری، دسترس‌پذیرتر است. مصرف RAM و سرعت واقعی به سخت‌افزار، اندازهٔ متن و تنظیمات Ollama بستگی دارد؛ فایل مدل به‌تنهایی نشان‌دهندهٔ کل حافظهٔ موردنیاز هنگام اجرا نیست.
- **مدل ترجمه‌محور با کیفیت قابل‌توجه:** مدل پیشنهادی Tencent Hy-MT3-1.8B از فارسی و انگلیسی پشتیبانی می‌کند. طبق ارزیابی منتشرشده توسط Tencent، نسخهٔ سبک ۱٫۸B در ترجمهٔ عمومی از چند سرویس تجاری از جمله Microsoft Translator بهتر عمل کرده است؛ این نتیجه گزارش سازندهٔ مدل است و کیفیت هر متن یا سبک نوشتاری را تضمین نمی‌کند. [معرفی و ارزیابی رسمی مدل](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF).
- **مناسب متن‌های بلند و مطالعهٔ روزمره:** ورودی تا ۶۰ هزار نویسه پذیرفته می‌شود و به بخش‌های کوچک‌تر تقسیم می‌شود؛ ترتیب پاراگراف‌ها حفظ می‌شود. سقف هر بخش برای انگلیسی به فارسی ۱۰ هزار و برای فارسی به انگلیسی ۶ هزار نویسه است.
- **دو مسیر راحت برای ترجمه:** متن را در پنجرهٔ افزونه وارد کنید یا از داخل صفحه انتخاب کنید و با راست‌کلیک یا میانبر `Alt + T` پنل شناور را باز کنید.
- **رابط دو‌زبانه و کنترل روشن:** رابط فارسی و انگلیسی، پنجرهٔ مستقل و پنل شناور، نمایش تدریجی نتیجه، توقف و تلاش دوباره، و کپی خروجی در دسترس‌اند.
- **برای رفت‌وبرگشت‌های مکرر:** تا ۱۵ ترجمهٔ کامل اخیر در نشست فعلی Chrome نگهداری می‌شود تا لازم نباشد نتیجه‌های قبلی را فوراً از دست بدهید.
- **محلی و بدون سرویس ترجمهٔ واسطه:** با مدل محلی پیش‌فرض، متن در Ollama روی دستگاه خودتان پردازش می‌شود. پس از نصب مدل، خودِ ترجمه به اینترنت یا حساب کاربری نیاز ندارد.
- **رایگان و بی‌تبلیغ:** بدون اشتراک، قابلیت پولی، حساب کاربری، تحلیل‌گر یا ردیاب. در صورت انتخاب مدل ابری در Ollama، ارائه‌دهندهٔ آن مدل ممکن است متن را دریافت کند.

> مدل‌های کوچک هم محدودیت دارند. سرعت و کیفیت به سیستم و متن وابسته است و ترجمه‌های مهم باید بازبینی شوند. در متن‌های بسیار بلند، اگر مدل به سقف خروجی برسد ممکن است نتیجه ناقص بماند.

## چه چیزهایی لازم دارید؟

- Chrome 119 یا جدیدتر، یا مرورگر سازگار با افزونه‌های Manifest V3.
- برنامهٔ [Ollama](https://ollama.com/download) که روی رایانهٔ شما اجرا شود.
- مدل پیش‌فرض `Hy-MT3-1.8B-Q8_0`؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل به همراه افزونه ارائه نمی‌شود. پس از نصب و بازکردن Ollama، اسکریپت همراه تازینو فایل رسمی مدل را دانلود و در Ollama ثبت می‌کند؛ لازم نیست این مرحله را با ساخت دستی Modelfile انجام دهید. افزونه همچنان باید جداگانه در Chrome بارگذاری شود و نسخه‌های جدید آن را باید دستی دریافت کنید.

## دریافت، نصب و راه‌اندازی

برای نصب اولیه می‌توانید فایل‌های تازینو را از مخزن عمومی GitHub دریافت و به‌صورت افزونهٔ محلی (Unpacked) در Chrome یا مرورگر سازگار بارگذاری کنید. نسخه‌های اعلام‌شده از صفحهٔ Releases دریافت می‌شوند. تازینو فقط وجود نسخهٔ تازه را اطلاع می‌دهد و نصب یا جایگزینی خودکار انجام نمی‌دهد.

### ۱. دریافت و بارگذاری افزونه از GitHub

1. برای نسخهٔ منتشرشده، صفحهٔ [Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) را باز و ZIP نسخهٔ موردنظر را دریافت کنید.
2. ZIP را استخراج کنید. پوشه‌ای را پیدا کنید که فایل `manifest.json` مستقیماً داخل آن قرار دارد.
3. در Chrome آدرس `chrome://extensions` را باز کنید و **Developer mode** را روشن کنید.
4. روی **Load unpacked** بزنید و همان پوشهٔ دارای `manifest.json` را انتخاب کنید.
5. برای دسترسی سریع، آیکن تازینو را در نوار ابزار سنجاق کنید.

برای آزمایش شخصی نسخهٔ فعلی مخزن، می‌توانید از **Code → Download ZIP** استفاده کنید؛ این آرشیو بستهٔ انتشار نهایی نیست و فایل‌های توسعه را نیز دارد.

**نکته‌های مهم:** پوشه‌ای را انتخاب کنید که `manifest.json` مستقیماً در آن است، نه پوشهٔ والد یا خود فایل ZIP. پوشهٔ استخراج‌شده را در محل دائمی و قابل‌دسترسی (مثلاً پوشه‌ای با نام `Tazino` در Documents) نگه دارید؛ آن را بعداً جابه‌جا یا حذف نکنید، چون Chrome افزونه را از همان مسیر اجرا می‌کند. چون این نصب از فروشگاه رسمی نیست، ممکن است Chrome هشدار Developer mode یا افزونهٔ بارگذاری‌شده به‌صورت دستی نشان دهد؛ این هشدار برای روش Unpacked طبیعی است. فقط فایل‌های دریافت‌شده از مخزن رسمی تازینو را نصب کنید. Chrome نسخه‌های GitHub را خودکار دریافت نمی‌کند.

### ۲. نصب و بازکردن Ollama

از [وب‌سایت Ollama](https://ollama.com/download) نسخهٔ مناسب سیستم‌عامل خود را نصب کنید و برنامه را خودتان باز کنید. تازینو Ollama را به‌صورت خودکار اجرا یا خاموش نمی‌کند.

### ۳. راه‌اندازی مدل پیش‌فرض

Ollama را خودتان نصب و باز کنید. اگر از قبل نصب است، نیازی به نصب مجدد نیست. اسکریپت‌های تازینو ابتدا اتصال به Ollama و فهرست مدل‌های ثبت‌شده را بررسی می‌کنند و اگر مدل پیش‌فرض از قبل موجود باشد، بدون دانلود یا واردکردن مجدد متوقف می‌شوند.

**روش اول — دانلود با انتخاب محل ذخیره:**

- **Windows:** در PowerShell از ریشهٔ پوشهٔ تازینو اجرا کنید: `powershell -ExecutionPolicy Bypass -File .\scripts\setup-model.ps1`
- **macOS/Linux:** در Terminal اجرا کنید: `bash ./scripts/setup-model.sh`

اسکریپت پیش از دانلود از شما اجازه می‌گیرد، محل ذخیره را می‌پرسد و برای ساخت پوشهٔ جدید نیز تأیید می‌گیرد. فایل ابتدا با نام موقت دانلود و با اندازه و SHA-256 بررسی می‌شود. پس از واردکردن موفق مدل به Ollama، از شما می‌پرسد فایل اولیهٔ ۱٫۹۱ گیگابایتی را نگه دارید یا حذف کند؛ پاسخ پیش‌فرض حذف است. اگر فایلی با همان نام از قبل در پوشه باشد، آن را بازنویسی نمی‌کند.

**روش دوم — واردکردن فایل موجود:**

- **Windows:** `powershell -ExecutionPolicy Bypass -File .\scripts\import-model.ps1`
- **macOS/Linux:** `bash ./scripts/import-model.sh`

این اسکریپت فایل GGUF را با انتخاب‌گر سیستم‌عامل یا مسیر دستی دریافت می‌کند، اندازه و SHA-256 آن را بررسی می‌کند و پیش از ثبت مدل تأیید می‌گیرد. فایل اصلی شما جابه‌جا، کپی یا حذف نمی‌شود. اگر مدل از قبل در Ollama ثبت شده باشد، اسکریپت آن را تشخیص می‌دهد و کاری انجام نمی‌دهد.

هر دو اسکریپت فقط مدل را با دستور رسمی `ollama create` ثبت می‌کنند؛ به پوشهٔ داخلی مدل‌های Ollama دست نمی‌زنند و Ollama را نصب، اجرا، خاموش یا پیکربندی نمی‌کنند. محل دانلود GGUF با محل داخلی نگهداری مدل‌های Ollama متفاوت است.

### ۴. اجازهٔ اتصال تازینو به Ollama

از داخل افزونه، صفحهٔ **Setup / راه‌اندازی** را باز کنید. این صفحه مبدأ دقیق همین نصب را نمایش می‌دهد:

- **Windows:** دکمهٔ ساخت ابزار راه‌اندازی را بزنید، فایل BAT تولیدشده را اجرا کنید و پس از موفقیت، Ollama را خودتان از System Tray کاملاً ببندید و دوباره باز کنید.
- **macOS و Linux:** مبدأ نمایش‌داده‌شده را کپی کنید و طبق [راهنمای رسمی Ollama](https://docs.ollama.com/faq#how-can-i-allow-additional-web-origins-to-access-ollama) به `OLLAMA_ORIGINS` اضافه کنید.

فقط مبدأ همین افزونه را مجاز کنید؛ از الگوی عمومی `chrome-extension://*` استفاده نکنید. ابزار ویندوز فقط تنظیم لازم را به متغیر محیطی کاربر اضافه می‌کند و Ollama را نصب، اجرا یا خاموش نمی‌کند.

### ۵. تأیید و آزمایش

Ollama را باز نگه دارید، وضعیت اتصال را در تازینو بررسی کنید، مدل پیش‌فرض را انتخاب کنید و توضیح حریم خصوصی را بخوانید. با زدن دکمهٔ تأیید در انتهای صفحهٔ Setup، اجازهٔ اولین ترجمه فعال می‌شود.

## به‌روزرسانی تازینو از GitHub

تازینو هنگام بازکردن Popup، حداکثر هر هفت روز یک بار فایل کوچک اعلام نسخه را از GitHub بررسی می‌کند. فقط نسخه‌ای اعلان می‌شود که با فرمان انتشار دستی منتشر شده باشد؛ کامیت‌های عادی شاخهٔ `main` هیچ اعلانی ایجاد نمی‌کنند. این بررسی فقط اطلاعات نسخه را می‌خواند و متن ترجمه یا تاریخچه را ارسال نمی‌کند.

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

تنظیمات در فضای ذخیره‌سازی محلی افزونه و پیش‌نویس و حداکثر ۱۵ ترجمهٔ اخیر در فضای نشست Chrome نگهداری می‌شوند. این داده‌ها ممکن است با پایان نشست Chrome یا راه‌اندازی دوباره/به‌روزرسانی افزونه پاک شوند؛ تاریخچه را هم می‌توان از داخل تازینو پاک کرد. تازینو صفحه‌ها را در پس‌زمینه اسکن نمی‌کند و فقط پس از انتخاب متن و اجرای دستور ترجمه به آن دسترسی پیدا می‌کند. جزئیات در [سیاست حریم خصوصی](PRIVACY.md) آمده است.

## تماس و پشتیبانی

برای گفت‌وگوی عمومی، سؤال، نظر و ایده از [Discussions مخزن تازینو](https://github.com/lm9198810-design/Tazino-Translator/discussions) استفاده کنید. برای گزارش یک باگ مشخص یا ثبت درخواست قابلیتی که می‌خواهید پیگیری شود، از [Issues](https://github.com/lm9198810-design/Tazino-Translator/issues) استفاده کنید. در گزارش باگ، نسخهٔ تازینو، Chrome، سیستم‌عامل، Ollama و مراحل بازتولید مشکل را بنویسید. متن خصوصی، اطلاعات شخصی، رمزها و کلیدهای دسترسی را در گفتگوها یا گزارش‌های عمومی قرار ندهید.

این مسیر برای همهٔ کاربران در دسترس است. برای اشتراک‌گذاری پروژه، لینک مخزن رسمی تازینو را بفرستید.

## دربارهٔ سازنده

تازینو را با یک نیاز شخصی شروع کردم. موقع خواندن متن‌های انگلیسی، مخصوصاً رمان، داستان و گفت‌وگوهای طولانی، مدام باید بین صفحه و یک مترجم جداگانه جابه‌جا می‌شدم و نتیجه هم همیشه روان و به‌دردبخور نبود. چند افزونهٔ دیگر را هم امتحان کردم؛ بعضی پولی بودند و بعضی آن‌طور که می‌خواستم با فارسی کنار نمی‌آمدند. برای همین تصمیم گرفتم چیزی بسازم که خودم واقعاً دلم می‌خواست هر روز از آن استفاده کنم.

دنبال ابزاری بودم که فقط چند خط را ترجمه نکند؛ می‌خواستم راحت‌تر داستان بخوانم، با چت‌بات‌هایی که فارسی را خوب پشتیبانی نمی‌کنند گفتگو کنم و در همین مسیر انگلیسی‌ام را هم بهتر کنم. به همین دلیل ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی و استفاده از مدل‌های محلی را در مرکز تازینو گذاشتم. این اولین پروژهٔ نرم‌افزاری من است و برای پیاده‌سازی از ابزارهای هوش مصنوعی کمک گرفتم؛ اما ایده، مسیر محصول، آزمایش، اصلاح و تصمیم‌های نهایی با خودم بوده. هنوز در حال یادگرفتنم و تازینو شروع این مسیر است.

**سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai · ۲۸ دسامبر ۲۰۲۶**

## مجوز پروژه و اجزای شخص ثالث

کد و فایل‌های متعلق به پروژهٔ تازینو تحت [مجوز PolyForm Noncommercial 1.0.0](LICENSE) ارائه می‌شوند. استفاده، تغییر و بازنشر برای اهداف غیرتجاری، با رعایت متن مجوز، مجاز است؛ استفادهٔ تجاری از اجزای متعلق به پروژه مجاز نیست. اجزای شخص ثالث مجوزهای جداگانهٔ خود را دارند؛ از جمله فونت Vazirmatn با مجوز OFL در `assets/fonts/OFL.txt`.

## انتساب مدل پیش‌فرض

مدل پیش‌فرض Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) است. وزن‌های مدل همراه تازینو ارائه نمی‌شوند و کاربر آن‌ها را جداگانه دریافت و در Ollama ثبت می‌کند. مجوز و شرایط مدل متعلق به ناشر آن است و با مجوز کد تازینو یکی نیست.

---

---

# English

**Free, two-way English–Persian translation powered by your local Ollama model.**

Tazino is a Chrome extension for reading English and Persian more comfortably. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Setup at a glance

```mermaid
flowchart TD
  A[Install and open Ollama] --> B[Run the included model setup script]
  B --> C[Load Tazino in Chrome]
  C --> D[Allow this extension's exact origin]
  D --> E[Confirm the privacy notice]
  E --> F[Translate locally]
```

## Why Tazino? Practical strengths for everyday use

- **Freedom to choose your model:** Hy-MT3-1.8B is the recommended default, not a mandatory lock-in. Tazino detects models available in Ollama and lets you select another compatible installed model in Settings. Alternative models must be installed in Ollama and support its chat API; translation quality, language coverage, speed, and resource use depend on the selected model.
- **A smaller local model:** the default model has 1.8 billion parameters, and the Q8_0 GGUF file is about 1.91 GB. Compared with models containing tens of billions of parameters, this makes local use more approachable on ordinary computers and more modest hardware. Actual RAM use and speed depend on the machine, text length, and Ollama settings; the model file size is not the full runtime memory requirement.
- **A translation-focused model:** Tencent's Hy-MT3-1.8B supports both Persian and English. In Tencent's published general-translation evaluation, the lightweight 1.8B model is reported to outperform several commercial services, including Microsoft Translator. This is the model publisher's evaluation, not a guarantee for every text, domain, or writing style. [Official model card and evaluation](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF).
- **Made for long reading:** accepts up to 60,000 input characters and splits text into smaller requests while preserving paragraph order. Each part is limited to 10,000 characters for English-to-Persian and 6,000 for Persian-to-English.
- **Two convenient translation paths:** type or paste into the popup, or select webpage text and open the floating panel from the context menu or `Alt + T`.
- **A bilingual, focused interface:** Persian and English UI, popup and floating panel, streaming output, stop and retry controls, and one-click copy.
- **Useful across repeated reading sessions:** keeps up to 15 completed translations in the current Chrome session, so recent results remain easy to revisit.
- **Local-first and private by default:** with the default local model, text is processed by Ollama on your own device. Once the model is installed, translation itself needs no internet connection or user account.
- **Free and ad-free:** no subscriptions, paid features, accounts, analytics, or trackers. A cloud-connected Ollama model may send text to its provider.

> Small models still have limits. Speed and quality depend on your hardware and source text, and important translations should be reviewed. Very long outputs can be incomplete if the model reaches its generation limit.

## Requirements

- Chrome 119+ or a Manifest V3-compatible Chromium browser.
- [Ollama](https://ollama.com/download), installed and running on your computer.
- The default `Hy-MT3-1.8B-Q8_0` GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. Internet is needed for the initial Ollama/model downloads and for manually downloading future Tazino versions from GitHub. With the default local model installed, translation itself works offline.

## Install Tazino from GitHub

Users can download Tazino from the public GitHub repository and load it locally as an unpacked extension in Chrome or a compatible browser. There is no separate installer package or automatic extension updater.

1. For a published version, open the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases) and download that version's ZIP.
2. Extract the ZIP and locate the folder that directly contains `manifest.json`.
3. Open `chrome://extensions` in Chrome and enable **Developer mode**.
4. Select **Load unpacked** and choose the folder containing `manifest.json`.
5. Pin Tazino to the toolbar for quick access.

For personal testing of the current repository state, you can use **Code → Download ZIP**; that source archive is not the final release package and includes development files.

**Important:** select the folder that directly contains `manifest.json`, not its parent folder or the ZIP file. Keep the extracted folder in a permanent location (for example, a `Tazino` folder in Documents). Do not move or delete it later; Chrome loads the extension from that exact path. Because this is not a store installation, Chrome may show a Developer mode or manually-loaded-extension warning; that is expected for an unpacked extension. Only load files downloaded from the official Tazino repository. Chrome will not fetch new GitHub versions automatically.

## Set up Ollama and the model

Install and open Ollama yourself. If it is already installed, do not install it again. Tazino's scripts first check the local Ollama connection and its registered model list. If the default model is already present, they stop without downloading or importing it again.

**Method 1 — download and choose the storage location:**

- **Windows:** run in PowerShell from the Tazino folder root: `powershell -ExecutionPolicy Bypass -File .\scripts\setup-model.ps1`
- **macOS/Linux:** run in Terminal: `bash ./scripts/setup-model.sh`

The script asks for permission before downloading, asks where to save the file, and asks before creating a new folder. It downloads under a temporary name and verifies the size and SHA-256 before importing. After a successful import, it asks whether to keep or delete the original 1.91 GB download; the default is to delete it. An existing file with the same name is never overwritten.

**Method 2 — import an existing file:**

- **Windows:** `powershell -ExecutionPolicy Bypass -File .\scripts\import-model.ps1`
- **macOS/Linux:** `bash ./scripts/import-model.sh`

The import script uses an operating-system file picker when available, or accepts a manually entered path. It verifies the file size and SHA-256 and asks before registering the model. Your original file is never moved, copied, or deleted. If the model is already registered in Ollama, the script detects it and does nothing.

Both scripts use Ollama's supported `ollama create` command. They do not modify Ollama's internal model folders or install, start, stop, or configure Ollama. The GGUF download location is separate from Ollama's internal model storage.

## Update Tazino from GitHub

When the popup is opened, Tazino checks a small GitHub update-metadata file at most once every seven days. It only announces versions published through the manual release command; ordinary commits to `main` do not trigger notices. The check reads version information only and does not send translation text or history.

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

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the draft plus up to 15 recent translations are kept in Chrome session storage. They may be cleared when the browser session ends or the extension is restarted or updated; history can also be cleared inside Tazino. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

For general questions, feedback, ideas, and open-ended conversations, use [GitHub Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions). For a specific bug report or a feature request you want tracked, open an [Issue](https://github.com/lm9198810-design/Tazino-Translator/issues). Bug reports should include the Tazino version, Chrome version, operating system, Ollama version, model name, and clear reproduction steps. Do not post private source text, personal information, passwords, access tokens, or sensitive logs in public discussions or issues.

This channel is open to everyone. To share Tazino, use the official repository link.

## About the creator

I started Tazino because I wanted a more comfortable way to read English, especially novels, stories, and long conversations. I was tired of switching between a webpage and a separate translator, and the results did not always sound natural. I tried other extensions, but some were paid and others did not handle Persian the way I needed. So I decided to build something I would actually want to use every day.

I wanted more than a tool for translating a few lines. I wanted to read stories more easily, talk to bots that do not support Persian well, and improve my English along the way. That is why I built Tazino around two-way English–Persian translation and local models. This is my first software project, and I used AI tools to help with implementation; the idea, product direction, testing, revisions, and final decisions were mine. I am still learning as I build it, and Tazino is where that process started.

**Original and sole creator: Ali.des.ai · December 28, 2026**

## Project license and third-party components

Tazino's original project code and materials are provided under the [PolyForm Noncommercial License 1.0.0](LICENSE). Noncommercial use, modification, and redistribution are permitted under its terms. Commercial use of the project's own materials is not permitted. Third-party components retain their own separate terms, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
