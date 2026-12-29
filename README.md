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

کاربران می‌توانند فایل‌های تازینو را از مخزن عمومی GitHub دریافت کنند و آن را به‌صورت افزونهٔ محلی (Unpacked) در Chrome یا مرورگر سازگار نصب کنند. بستهٔ نصب جداگانه و به‌روزرسانی خودکار وجود ندارد.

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

پس از نصب و بازکردن Ollama، برای دریافت و ثبت مدل از اسکریپت همراه تازینو استفاده کنید:

- **Windows:** از ریشهٔ پوشهٔ استخراج‌شده، PowerShell را باز کنید و اجرا کنید:

  ```powershell
  powershell -ExecutionPolicy Bypass -File .\scripts\setup-model.ps1
  ```

- **macOS و Linux:** از ریشهٔ همان پوشه، Terminal را باز کنید و اجرا کنید:

  ```sh
  bash ./scripts/setup-model.sh
  ```

این اسکریپت فایل رسمی Tencent را دانلود می‌کند، اندازه و هش SHA-256 آن را برای بررسی کامل‌بودن و اصالت فایل می‌سنجد و سپس آن را با نام `Hy-MT3-1.8B-Q8_0` در Ollama ثبت می‌کند. اگر مدل از قبل نصب باشد، دوباره دانلود نمی‌شود. اگر Ollama باز نباشد یا دانلود/ثبت مدل شکست بخورد، اسکریپت متوقف می‌شود و فایل موقت را برای عیب‌یابی نگه می‌دارد.

این اسکریپت Ollama را نصب، اجرا یا پیکربندی نمی‌کند. اگر ترجیح می‌دهید مدل را دستی وارد کنید، [فایل رسمی GGUF](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true) را دریافت کنید، در کنار آن فایلی به نام `Modelfile` با محتوای `FROM ./Hy-MT3-1.8B-Q8_0.gguf` بسازید و `ollama create Hy-MT3-1.8B-Q8_0 -f Modelfile` را اجرا کنید.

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

1. Open the Tazino repository on GitHub.
2. From **Code**, select **Download ZIP**.
3. Extract the archive and locate the folder that contains `manifest.json` directly.
4. In Chrome, open `chrome://extensions` and turn on **Developer mode**.
5. Select **Load unpacked** and choose the folder containing `manifest.json`.
6. Pin the Tazino icon to the toolbar for quick access.

**Important:** select the folder that directly contains `manifest.json`, not its parent folder or the ZIP file. Keep the extracted folder in a permanent location (for example, a `Tazino` folder in Documents). Do not move or delete it later; Chrome loads the extension from that exact path. Because this is not a store installation, Chrome may show a Developer mode or manually-loaded-extension warning; that is expected for an unpacked extension. Only load files downloaded from the official Tazino repository. Chrome will not fetch new GitHub versions automatically.

## Set up Ollama and the model

1. Install [Ollama](https://ollama.com/download) and open it yourself. Tazino does not install, start, or shut down Ollama.
2. Run the model setup script included in the Tazino ZIP:
   - **Windows:** open PowerShell at the extracted Tazino folder and run `powershell -ExecutionPolicy Bypass -File .\scripts\setup-model.ps1`.
   - **macOS/Linux:** open Terminal at the extracted Tazino folder and run `bash ./scripts/setup-model.sh`.
3. The script downloads Tencent's official Hy-MT3-1.8B Q8_0 GGUF (about 1.91 GB), verifies its size and SHA-256 checksum, and imports it into Ollama as `Hy-MT3-1.8B-Q8_0`. It skips the download when that model is already installed. It does not install or configure Ollama.
4. Open **Setup** in Tazino to allow the exact extension origin in `OLLAMA_ORIGINS`. On Windows, use the generated helper and then fully quit and reopen Ollama. On macOS/Linux, follow the OS-specific instructions shown on the Setup page and restart Ollama after changing its environment.
5. Keep Ollama running, confirm that the model appears in Tazino Settings, read the privacy notice, and press the setup confirmation button before your first translation.

The extension still has to be loaded manually through `chrome://extensions` using **Developer mode → Load unpacked**. Chrome does not install or update ordinary unpacked extensions automatically.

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
