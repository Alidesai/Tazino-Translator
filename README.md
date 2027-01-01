<p align="center">
  <img src="extension/assets/icons/icon128.png" alt="Tazino Translator" width="88" height="88">
</p>
<h1 align="center">تازینو | Tazino Translator 1.1.11</h1>
<p align="center"><strong>افزونهٔ رایگان و متن‌باز برای ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی</strong></p>
<p align="center">A free, open-source English ↔ Persian browser translator powered by local AI.</p>
<p align="center">
  <a href="https://github.com/Alidesai/Tazino-Translator/releases">دریافت تازینو</a> ·
  <a href="extension/setup.html">راهنمای نصب</a> ·
  <a href="PRIVACY.md">حریم خصوصی</a> ·
  <a href="https://github.com/Alidesai/Tazino-Translator/issues">گزارش مشکل</a>
</p>
<p align="center"><sub>نسخهٔ سورس و نسخهٔ عمومی: 1.1.11 · Chrome، Edge، Brave، Opera، Vivaldi، Firefox و Safari در macOS</sub></p>

---

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو افزونه‌ای چندمرورگری برای ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی است. بسته‌های جداگانه برای Chromium، Firefox و Safari در macOS ساخته می‌شوند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## امکانات اصلی

- **ترجمهٔ رفت‌وبرگشت:** متن را در پنجرهٔ افزونه وارد کنید یا از صفحه انتخاب کنید و با راست‌کلیک یا `Alt + T` ترجمه بگیرید.
- **مدل محلی پیش‌فرض:** تازینو به‌طور پیش‌فرض از `Hy-MT3-1.8B-Q8_0` در Ollama استفاده می‌کند؛ می‌توانید مدل سازگار دیگری را نیز از تنظیمات انتخاب کنید.
- **پردازش تطبیقی چهارسطحی:** تازینو برای هر بخش یکی از چهار سطح استاندارد، بهبودیافته، فشرده یا حداکثر را بر اساس پیچیدگی متن انتخاب می‌کند. دو سطح اول یک‌مرحله‌ای‌اند؛ سطح فشرده ترجمه را جداگانه بازبینی و فقط در صورت یافتن ایراد مشخص اصلاح می‌کند؛ سطح حداکثر اصلاح را با یک بازبینی مستقل تأیید می‌کند. Thinking قابلیتی جدا از سطح پردازش است و نبود آن مانع استفاده از بازبینی چندمرحله‌ای نمی‌شود. سطوح فشرده و حداکثر به درخواست‌های بیشتری نیاز دارند و زمان و مصرف توکن را افزایش می‌دهند. اگر بازبینی نتیجهٔ قابل اتکایی ندهد، پیش‌نویس اولیه حفظ می‌شود.
- **برداشت معنایی و نشانه‌گذاری:** مدل از دستور زبان و بافت متن برای تشخیص خبری، پرسشی، امری یا تعجبی بودن جمله استفاده می‌کند و برداشت خود را در واژه‌گزینی و نشانه‌گذاری ترجمه نشان می‌دهد؛ نبودن علامت پایانی به‌تنهایی جمله را پرسشی نمی‌کند.
- **متن‌های بلند و تطبیقی:** سقف مصنوعی برای کل متن وجود ندارد. تازینو متن را با حفظ مرز پاراگراف، جمله و واژه به بخش‌های ۱۰ هزار نویسه‌ای برای انگلیسی به فارسی و ۶ هزار نویسه‌ای برای فارسی به انگلیسی تقسیم می‌کند. اگر مدل به سقف خروجی یا پنجرهٔ بافت برسد، همان بخش خودکار کوچک‌تر و دوباره ترجمه می‌شود؛ بخش ناقص وارد خروجی نهایی نمی‌شود. برای پیوستگی واژگان و اصطلاحات، دنبالهٔ کوتاهی از متن مبدأِ بخش قبلی همراه با ترجمهٔ کامل همان بخش به درخواست بعدی داده می‌شود و هیچ‌کدام دوباره به خروجی اضافه نمی‌شوند. در صورت ناتوانی واقعی مدل، خطای روشن نمایش داده می‌شود.
- **مدیریت دقیق اصطلاحات:** تازینو میان واژهٔ عمومی، نام خاص، عنوان، رتبهٔ داستانی و اصطلاح ساختگی تمایز می‌گذارد؛ معادل روشن را ترجمه می‌کند و واژهٔ واقعاً مبهمی را که از متن قابل تشخیص نیست حدس نمی‌زند.
- **حفظ پررنگ‌بودن:** هنگام ترجمهٔ متن انتخاب‌شده از صفحه، بخش‌های پررنگ با کد تشخیص داده و پس از ترجمه به‌صورت امن روی معادل فارسی یا انگلیسی اعمال می‌شوند؛ مدل مسئول تولید HTML نیست.
- **پنجره و پنل شناور:** رابط فارسی و انگلیسی، نمایش تدریجی نتیجه، توقف، تلاش دوباره و کپی خروجی در دسترس‌اند.
- **تاریخچهٔ ماندگار:** ترجمه‌های کامل روی دستگاه شما ذخیره می‌شوند و با بستن مرورگر پاک نمی‌شوند. سقف تاریخچه ۵ مگابایت است؛ وقتی فضای لازم برای ترجمهٔ تازه کم باشد، قدیمی‌ترین موارد خودکار حذف می‌شوند تا ترجمهٔ جدید جا بگیرد. تاریخچه محدودیت زمانی ندارد.

اگر جریان ترجمه با خطا قطع شود، بخش‌های کامل‌شده در پنجره حفظ می‌شوند، اما نتیجه ناقص به‌عنوان ترجمهٔ نهایی یا رکورد کامل تاریخچه ثبت نمی‌شود. پیش‌نویس پنجره به‌صورت دوره‌ای ذخیره می‌شود و اگر Popup دوباره باز شود، به‌عنوان نتیجهٔ ناقص بازیابی می‌شود. تلاش دوباره از متن اصلی آغاز می‌شود. هنگام اجرای ترجمه، کادر ورودی موقتاً فقط‌خواندنی است؛ پس از پایان یا توقف می‌توانید متن را ویرایش کنید. پس از Paste یا ویرایش متن ورودی، نتیجهٔ قبلی فوراً پاک می‌شود تا ترجمهٔ قدیمی کنار متن جدید باقی نماند. دکمهٔ پاک کردن نیز متن و نتیجه را یکجا بازنشانی می‌کند.

> سرعت و کیفیت به مدل، سخت‌افزار و متن وابسته است. اگر حتی پس از کوچک‌سازی خودکار، متن از ظرفیت واقعی مدل بزرگ‌تر باشد، تازینو خطای مشخص می‌دهد و خروجی ناقص را به‌عنوان نتیجهٔ کامل ذخیره نمی‌کند.

## چه چیزهایی لازم دارید؟

- Chrome 119+، Microsoft Edge، Brave، Opera، Vivaldi، Firefox 128+ یا Safari 16.4+ در macOS.
- برنامهٔ [Ollama](https://ollama.com/download) که هنگام ترجمه در حال اجرا باشد.
- مدل پیش‌فرض <code>Hy-MT3-1.8B-Q8_0</code>؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل همراه افزونه نیست و جداگانه دریافت می‌شود. در Windows، دستیار گرافیکی <code>Tazino Setup.exe</code> نصب Ollama و آماده‌سازی مرورگر را ساده می‌کند. اگر Ollama نصب نباشد، پس از تأیید شما آخرین نسخهٔ پایدار را از نصب‌کنندهٔ رسمی Ollama دریافت و نصب می‌کند؛ برای اجرای برنامه، خودتان دکمهٔ **باز کردن Ollama** را می‌زنید. نصب دستی هم همیشه در دسترس است.

Setup ابتدا مرورگرهای پشتیبانی‌شده و نصب‌شده را شناسایی می‌کند و پنجره‌های باز را همراه با پروفایلشان بررسی می‌کند. اگر چند مرورگر یا چند پروفایل Chrome/Edge باز باشند، همان مرورگرِ نزدیک‌تر به پنجرهٔ فعال و همان پروفایل انتخاب می‌شود. اگر مرورگر پشتیبانی‌شده‌ای باز نباشد، Setup مرورگر پیش‌فرض Windows را ــ در صورت پشتیبانی و نصب بودن ــ اجرا می‌کند؛ در غیر این صورت اولین مرورگر پشتیبانی‌شدهٔ نصب‌شده را باز می‌کند. بازشدن خود Setup هیچ مرورگر یا پنجرهٔ Explorer را اجرا نمی‌کند. با زدن **بارگذاری افزونه در مرورگر** فقط صفحهٔ مدیریت افزونه‌ها در یک برگهٔ تازه باز می‌شود؛ Setup هیچ پوشه‌ای را باز نمی‌کند. در Chrome، Edge و سایر مرورگرهای Chromium پوشهٔ <code>Tazino-Translator-&lt;version&gt;</code> را خودتان در **Load unpacked** انتخاب کنید؛ در Firefox فایل <code>manifest.json</code> داخل زیرپوشهٔ <code>firefox</code> را از پنجرهٔ انتخاب فایل برگزینید. Setup خود افزونه را نصب یا بارگذاری نمی‌کند و بارگذاری نهایی را خودتان داخل مرورگر تأیید می‌کنید.

Setup فقط برای Windows و حساب کاربری فعلی است. اگر تازینو را در چند مرورگر، چند پروفایل یک مرورگر یا حساب Windows دیگری می‌خواهید، باید بارگذاری افزونه را در هرکدام جداگانه انجام دهید. لازم نیست برای این کار همهٔ مرورگرها را در Setup نصب کنید؛ مسیر دستی کاملاً مستقل است. Setup وضعیت API محلی Ollama، مجوز مبدأ و وجود مدل را جداگانه نشان می‌دهد. فایل مدل فقط پس از تطبیق SHA-256 ثبت می‌شود و می‌توانید نسخهٔ رسمی موجود را هم وارد کنید.

## دریافت و نصب افزونهٔ تازینو

از [صفحهٔ Releases](https://github.com/Alidesai/Tazino-Translator/releases) بستهٔ مناسب را دریافت و استخراج کنید. بستهٔ اصلی در پوشه‌ای با نام <code>Tazino-Translator-&lt;version&gt;</code> قرار می‌گیرد؛ این پوشه را در محل دائمی نگه دارید و بعداً جابه‌جا یا حذف نکنید، چون مرورگر افزونه را از همین مسیر بارگذاری می‌کند.

### کدام فایل را دریافت کنم؟

- **Chrome، Edge، Brave، Opera و Vivaldi:** بستهٔ Chromium با نام <code>Tazino-Translator-&lt;version&gt;.zip</code>.
- **Firefox:** بستهٔ <code>Tazino-Translator-&lt;version&gt;-firefox.zip</code>. بارگذاری از <code>about:debugging</code> موقت است و تا راه‌اندازی دوبارهٔ Firefox باقی می‌ماند. برای نصب پایدار، فایل افزونه باید امضای Mozilla داشته باشد؛ امضا می‌تواند برای توزیع غیرعمومی هم صادر شود.
- **Safari در macOS:** بستهٔ <code>Tazino-Translator-&lt;version&gt;-safari-source.zip</code>. در Safari 18.4 و جدیدتر، برای آزمایش موقت پوشهٔ استخراج‌شده یا ZIP را مستقیماً از تنظیمات Developer اضافه کنید؛ Xcode لازم نیست و Safari پس از ۲۴ ساعت یا خروج از برنامه آن را حذف می‌کند. در Safari 16.4 تا 18.3 باید بسته را با ابزار Safari به پروژهٔ Xcode تبدیل و اجرا کنید. توزیع پایدار نیز به برنامهٔ میزبان و امضای مناسب نیاز دارد.

### راه‌اندازی با Tazino Setup در Windows

۱. بستهٔ اصلی <code>Tazino-Translator-&lt;version&gt;.zip</code> را کامل استخراج کنید. پوشهٔ استخراج‌شده باید <code>Tazino-Translator-&lt;version&gt;</code> نام داشته باشد و درون آن <code>Tazino Setup.exe</code>، فایل‌های افزونهٔ Chromium و زیرپوشهٔ <code>firefox</code> وجود داشته باشد. Setup را مستقیماً از همین پوشه اجرا کنید؛ برای راه‌اندازی Firefox با Setup نیازی به دریافت یا انتخاب ZIP جداگانه نیست.

۲. Setup مرورگر فعال را در اولویت می‌گذارد؛ سپس سایر مرورگرهای در حال اجرا و در نهایت مرورگر پیش‌فرض Windows را بررسی می‌کند. مرورگر انتخاب‌شده در فهرست مشخص است و می‌توانید آن را تغییر دهید. Setup هنگام شروع هیچ پنجره‌ای باز نمی‌کند. برای ادامه، **بارگذاری افزونه در مرورگر** را بزنید تا صفحهٔ افزونه‌ها در برگهٔ تازه باز شود و پوشهٔ صحیح بسته نیز فقط در صورت بازنبودن همان پوشه در Explorer نمایش داده شود: پوشهٔ اصلی <code>Tazino-Translator-&lt;version&gt;</code> برای Chromium یا زیرپوشهٔ <code>firefox</code> برای Firefox.

۳. **نصب Ollama:** اگر Ollama نصب نیست، در Setup روی **نصب خودکار Ollama** بزنید و تأیید کنید. نصب‌کنندهٔ رسمی با کانال stable اجرا می‌شود تا آخرین نسخهٔ پایدار موجود در زمان نصب دریافت شود. اگر از قبل نصب است اما API پاسخ نمی‌دهد، روی **باز کردن Ollama** بزنید تا پنجرهٔ برنامه باز شود. نصب‌کنندهٔ رسمی ممکن است Ollama را پس از نصب در پس‌زمینه آماده کند؛ برای نمایش پنجرهٔ اصلی از دکمهٔ **باز کردن Ollama** استفاده کنید. گزینهٔ **نصب دستی** هم برای دریافت مستقیم از سایت رسمی وجود دارد.

۴. دکمهٔ **بارگذاری افزونه در مرورگر** فقط صفحهٔ مدیریت افزونه‌های مرورگر انتخاب‌شده را در برگهٔ تازه باز می‌کند و هرگز پوشه‌ای را باز نمی‌کند. **راه‌اندازی پیشنهادی** کار جداگانه‌ای است و فقط وضعیت اتصال، مجوز Chromium و مدل را بررسی و در صورت نیاز آماده می‌کند؛ این مرحله مرورگر یا Explorer را باز نمی‌کند. پس از پاسخ‌دادن API محلی Ollama، **راه‌اندازی پیشنهادی** را بزنید. Setup مبدأ دقیق تازینو را برای Chromium به تنظیمات کاربری اضافه می‌کند و مقدارهای قبلی را نگه می‌دارد؛ در صورت نیاز، دانلود مدل را هم با تأیید شما آغاز می‌کند.

۵. **در Chrome، Edge، Brave، Opera یا Vivaldi:** Developer mode را روشن کنید، **Load unpacked** را بزنید و پوشهٔ استخراج‌شدهٔ <code>Tazino-Translator-&lt;version&gt;</code> را خودتان در پنجرهٔ انتخاب پوشه برگزینید. ستاپ این پوشه را باز نمی‌کند. تأیید نهایی بارگذاری داخل مرورگر با شماست.

۶. **در Firefox:** پس از زدن **بارگذاری افزونه در مرورگر**، فقط صفحهٔ <code>about:debugging</code> باز می‌شود. در Firefox بخش **This Firefox** را باز کنید، **Load Temporary Add-on** را بزنید و از پنجرهٔ انتخاب فایل، <code>manifest.json</code> داخل زیرپوشهٔ <code>firefox</code> در پوشهٔ استخراج‌شدهٔ تازینو را خودتان انتخاب کنید. ستاپ هیچ پوشه‌ای باز نمی‌کند. این بارگذاری موقت است و با راه‌اندازی دوبارهٔ Firefox باید تکرار شود. مبدأ <code>moz-extension://</code> برای هر پروفایل متفاوت است؛ پس از بارگذاری، آن را از صفحهٔ راه‌اندازی افزونه کپی و طبق بخش <code>OLLAMA_ORIGINS</code> به تنظیمات Ollama اضافه کنید. Setup این مجوز را برای همهٔ افزونه‌های Firefox باز نمی‌کند.

۷. **بررسی نهایی:** اگر Setup مجوز تازه‌ای به Ollama افزود، برنامه را کاملاً ببندید و دوباره با **باز کردن Ollama** اجرا کنید. سپس تازینو را باز کنید، اتصال را بررسی کنید و یک متن کوتاه را ترجمه کنید. پاسخ API به‌تنهایی تضمین نمی‌کند که افزونه در مرورگر بارگذاری شده یا ترجمه با موفقیت انجام می‌شود. مدل رسمی حدود ۱٫۹۱ گیگابایت است و پیش از ثبت، SHA-256 آن بررسی می‌شود.

### نصب کاملاً دستی؛ بدون اجرای Setup

Setup اختیاری است. می‌توانید افزونه را در هر سیستم‌عامل یا مرورگری دستی بارگذاری کنید:

- **Chrome:** <code>chrome://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب پوشهٔ استخراج‌شدهٔ <code>Tazino-Translator-&lt;version&gt;</code>.
- **Edge:** <code>edge://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب همان پوشهٔ <code>Tazino-Translator-&lt;version&gt;</code>.
- **Brave:** <code>brave://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب همان پوشهٔ استخراج‌شده.
- **Opera:** <code>opera://extensions</code> ← Developer Mode ← **Load Unpacked Extension** ← انتخاب همان پوشهٔ استخراج‌شده.
- **Vivaldi:** <code>vivaldi://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب همان پوشهٔ استخراج‌شده.
- **Firefox:** <code>about:debugging</code> ← **This Firefox** ← **Load Temporary Add-on** ← انتخاب فایل <code>manifest.json</code> از زیرپوشهٔ <code>firefox</code> در بستهٔ اصلی استخراج‌شده؛ اگر ZIP مستقل Firefox را گرفته‌اید، فایل داخل پوشهٔ استخراج‌شدهٔ همان ZIP است. بارگذاری تا راه‌اندازی دوبارهٔ Firefox باقی می‌ماند.
- **Safari در macOS 15.4 و جدیدتر (Safari 18.4+):** Safari → Settings → Developer → **Add Temporary Extension…** و انتخاب پوشه یا ZIP افزونه. اگر برگهٔ Developer دیده نمی‌شود، در Safari → Settings → Advanced گزینهٔ نمایش قابلیت‌های توسعه‌دهندگان وب را فعال کنید. Safari افزونهٔ موقت را پس از ۲۴ ساعت یا با خروج از Safari حذف می‌کند. **Safari 16.4 تا 18.3:** بستهٔ Safari را با دستور `xcrun safari-web-extension-packager` به پروژهٔ Xcode تبدیل کنید و برنامه را از Xcode اجرا کنید.

همچنین می‌توانید Ollama را مستقلاً از وب‌سایت رسمی نصب و اجرا کنید و فایل مدل را با ابزارهای خودتان آماده کنید. بخش راهنمای <code>setup.html</code> جزئیات تنظیم <code>OLLAMA_ORIGINS</code> برای هر مرورگر و سیستم‌عامل را توضیح می‌دهد.

### چند مرورگر، پروفایل یا حساب کاربری

می‌توانید تازینو را هم‌زمان در چند مرورگر یا چند پروفایل مرورگر داشته باشید؛ فقط باید بارگذاری افزونه را در هر مرورگر یا پروفایل جداگانه انجام دهید. Setup فقط مرورگر انتخاب‌شده و پروفایل فعلی‌ای را که باز می‌شود آماده می‌کند و افزونه را به همهٔ پروفایل‌ها اضافه نمی‌کند. برای یک حساب کاربری دیگر Windows نیز باید از همان حساب مراحل دستی را انجام دهید یا Setup را جداگانه اجرا کنید.

## اتصال محلی و سازوکار فنی

تازینو یک افزونهٔ مرورگری مبتنی بر Manifest V3 است و سرور ترجمهٔ متعلق به سازنده ندارد. مسیر عادی درخواست این است: شما متن را وارد یا انتخاب می‌کنید، افزونه درخواست را به Ollama روی همان رایانه می‌فرستد، Ollama آن را با مدل انتخاب‌شده پردازش می‌کند و نتیجه را به افزونه برمی‌گرداند.

- نشانی پیش‌فرض Ollama برابر `http://127.0.0.1:11434` است. `127.0.0.1` و `localhost` هر دو به همین رایانه اشاره می‌کنند.
- کد افزونه API را فقط به HTTP محلی روی `127.0.0.1` یا `localhost` محدود می‌کند؛ نشانی سرور راه‌دور پذیرفته نمی‌شود.
- ارتباط با HTTP روی رابط loopback همین دستگاه انجام می‌شود، نه با HTTPS. درخواست ترجمه به سرور تازینو فرستاده نمی‌شود و با نشانی عمومی اینترنتی ارسال نمی‌شود.
- برای ارتباط مرورگر با Ollama، مبدأ دقیق افزونه باید در `OLLAMA_ORIGINS` مجاز شود. این متغیر فقط مبدأهای مجاز مرورگر (CORS) را مشخص می‌کند؛ رمز عبور، احراز هویت یا رمزنگاری اضافه ایجاد نمی‌کند.
- متن صفحه فقط پس از انتخاب شما و اجرای دستور ترجمه خوانده می‌شود؛ افزونه صفحه‌ها را در پس‌زمینه اسکن نمی‌کند.

مدل پیش‌فرض Hy-MT3 روی دستگاه اجرا می‌شود. اگر خودتان در Ollama مدل ابری یا مدل متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، Ollama یا ارائه‌دهندهٔ همان مدل ممکن است متن را برای پردازش به سرویس راه‌دور بفرستد.

## حریم خصوصی و نکته‌های مهم

با مدل محلی پیش‌فرض، متن برای پردازش به Ollama روی همان دستگاه فرستاده می‌شود و سرور تازینو آن را دریافت نمی‌کند. اگر در Ollama یک مدل ابری یا متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، متن ممکن است برای پردازش به آن سرویس‌دهنده ارسال شود؛ سیاست حریم خصوصی همان سرویس اعمال می‌شود.

تنظیمات در فضای ذخیره‌سازی محلی افزونه نگهداری می‌شوند. پیش‌نویس پنجره و وضعیت کامل یا ناقص‌بودن نتیجهٔ جاری در فضای نشست مرورگر ذخیره می‌شود و ممکن است با پایان نشست پاک شود؛ اما تاریخچهٔ ترجمه‌های کامل در فضای محلی و ماندگار افزونه با سقف حجمی حدود ۵ مگابایت ذخیره می‌شود و با بستن مرورگر پاک نمی‌شود. تاریخچه را می‌توان از داخل تازینو پاک کرد. تازینو صفحه‌ها را در پس‌زمینه اسکن نمی‌کند و فقط پس از انتخاب متن و اجرای دستور ترجمه به آن دسترسی پیدا می‌کند. جزئیات در [سیاست حریم خصوصی](PRIVACY.md) آمده است.

## تماس و پشتیبانی

برای سؤال و گفت‌وگوی عمومی از [Discussions](https://github.com/Alidesai/Tazino-Translator/discussions) استفاده کنید. برای گزارش مشکل، [فرم گزارش باگ](https://github.com/Alidesai/Tazino-Translator/issues/new?template=bug_report.yml) را تکمیل کنید؛ برای پیشنهاد قابلیت یا درخواست تغییر، [فرم درخواست قابلیت](https://github.com/Alidesai/Tazino-Translator/issues/new?template=feature_request.yml) را بفرستید. فرم‌ها اطلاعات لازم برای بررسی را می‌گیرند. متن خصوصی، اطلاعات شخصی، رمزها و کلیدهای دسترسی را در گزارش عمومی قرار ندهید.

## دربارهٔ سازنده

**سازندهٔ اصلی و تنها سازندهٔ پروژه: Ali.des.ai**

## مجوز پروژه و اجزای شخص ثالث

کد اصلی تازینو تحت [مجوز Apache License 2.0](LICENSE) منتشر می‌شود. استفادهٔ شخصی و تجاری، تغییر کامل، بازتوزیع و انتشار نسخه‌های مشتق‌شده مجاز است. هنگام انتشار باید متن مجوز، اطلاعیه‌های حق‌نشر و فایل [NOTICE](NOTICE) با نام سازنده و پیوند مخزن اصلی حفظ شوند؛ فایل‌های تغییر‌یافته نیز باید با اعلام تغییر مشخص شوند. این مجوز حق‌نشر کد اصلی را از سازنده به استفاده‌کنندگان منتقل نمی‌کند. اجزای شخص ثالث، از جمله فونت Vazirmatn، مجوزهای جداگانهٔ خود را دارند.

## انتساب مدل پیش‌فرض

مدل پیش‌فرض Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF) است. وزن‌های مدل همراه تازینو ارائه نمی‌شوند و کاربر آن‌ها را جداگانه دریافت و در Ollama ثبت می‌کند. مجوز و شرایط مدل متعلق به ناشر آن است و با مجوز کد تازینو یکی نیست.

---

# English

**Main branch source version: 1.1.11.** The public package is available on the [Releases page](https://github.com/Alidesai/Tazino-Translator/releases).

**Two-way English–Persian translation powered by Ollama, with a local model by default.**

Tazino is a cross-browser extension for translating English and Persian in Chromium-based browsers, Firefox, and Safari on macOS. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Features

- **Two-way translation:** type or paste text into the popup, or select webpage text and use the context menu or `Alt + T`.
- **Local model by default:** Tazino uses `Hy-MT3-1.8B-Q8_0` through Ollama by default. You can select another compatible installed model in Settings.
- **Semantic punctuation:** the model infers whether a sentence is a statement, question, command, or exclamation from grammar and context, then reflects that interpretation in the translation's wording and punctuation. Missing terminal punctuation alone does not turn a statement into a question.
- **Adaptive long-text translation:** there is no artificial total-character cap. Tazino splits text at paragraph, sentence, and word boundaries into 10,000-character English-to-Persian or 6,000-character Persian-to-English parts. If the model reaches its output or context limit, the affected part is automatically split smaller and retried; incomplete chunks are never accepted into the final result. A short tail of the previous completed source segment and its translation is supplied together as reference context for terminology continuity; neither is repeated in the output. If the model still cannot handle a part, a clear error is shown.
- **Four-level adaptive processing:** Tazino selects Standard, Enhanced, Intensive, or Maximum effort for each part based on source complexity. Standard and Enhanced use one translation pass with different guidance. Intensive adds a separate review and corrects only actionable, source-grounded issues. Maximum independently verifies a proposed correction before accepting it. Thinking is an independent model capability, not the definition of a processing level; models without Thinking still use the higher-level review pipeline. Higher levels require additional model requests and therefore increase latency and token use. If a review is inconclusive, the original draft is retained.
- **Terminology accuracy:** Tazino distinguishes ordinary terms from proper names, titles, fictional ranks, and coined expressions; it translates clear meanings and preserves genuinely ambiguous terms rather than guessing.
- **Bold preservation:** selected webpage text is inspected by code for bold spans; the model preserves internal markers, and Tazino safely reapplies bold formatting to the translated text without asking the model to generate HTML.
- **Popup and floating panel:** bilingual interface, streaming output, stop, retry, and copy controls.
- **Persistent history:** completed translations survive browser restarts. History is limited to 5 MB; when space is needed for a new translation, the oldest entries are removed first. There is no age-based expiry.

If a stream is interrupted by an error, completed chunks remain visible in the draft, but an incomplete result is never presented or stored as a completed history item. While a translation is running, the source field is temporarily read-only; edit it after the request finishes or is stopped. Changing or pasting new source text clears the stale result immediately. The popup periodically saves in-progress output and restores it as incomplete if reopened. Retry starts a fresh translation from the original source.

> Speed and quality depend on the selected model, hardware, and source text. A model may reach its output limit on long passages; shorten the source or try another model.

## Requirements

- Chrome 119+, Microsoft Edge, Brave, Opera, Vivaldi, Firefox 128+, or Safari 16.4+ on macOS.
- [Ollama](https://ollama.com/download), running while you translate.
- The default <code>Hy-MT3-1.8B-Q8_0</code> GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. On Windows, Tazino Setup simplifies Ollama installation and browser preparation. With your approval, it downloads and runs Ollama's official installer on the stable channel, installing the latest stable version available at that time. You then start the desktop app yourself with **Open Ollama**. A manual download option is always available.

Setup first detects supported installed browsers and inspects their open windows and profiles. If multiple browsers or Chrome/Edge profiles are open, it prefers the supported browser nearest the active Setup window and targets that same profile. If no supported browser is open, Setup launches the Windows default browser when it is installed and supported; otherwise it launches the first supported installed browser. Starting Setup opens neither a browser nor File Explorer. Clicking **Load extension in browser** opens only the selected browser's extension-management page in a new tab; Setup never opens a package folder. In Chrome, Edge, and other Chromium browsers, choose the <code>Tazino-Translator-&lt;version&gt;</code> folder yourself through **Load unpacked**. In Firefox, choose <code>manifest.json</code> from the package's <code>firefox</code> subfolder through the file picker. You confirm loading in the browser; Setup does not install or load the extension for you.

Setup is optional and works only on Windows for the currently signed-in Windows account. To use Tazino in multiple browsers, browser profiles, or another Windows account, load the extension separately in each one. The manual path remains fully independent. Setup reports the local Ollama API, origin permission, and model status separately. The official model is registered only after its SHA-256 check; you can also import an existing copy of the exact official file.

## Install the Tazino extension

Download the main package from the [Releases page](https://github.com/Alidesai/Tazino-Translator/releases) and extract it. The extracted project folder is named <code>Tazino-Translator-&lt;version&gt;</code>. Keep it in a permanent location; the browser loads the extension from that path.

### Which package should I download?

- **Chrome, Edge, Brave, Opera, and Vivaldi:** Chromium package <code>Tazino-Translator-&lt;version&gt;.zip</code>.
- **Firefox:** <code>Tazino-Translator-&lt;version&gt;-firefox.zip</code>. Loading through <code>about:debugging</code> is temporary and lasts until Firefox restarts. A persistent installation needs a Mozilla-signed add-on; it can be signed for unlisted distribution.
- **Safari on macOS:** <code>Tazino-Translator-&lt;version&gt;-safari-source.zip</code>. On Safari 18.4 or later, add the extracted folder or ZIP directly through Safari's Developer settings for temporary testing; Xcode is not required, and Safari removes it after 24 hours or when you quit. Safari 16.4 through 18.3 needs the Safari package converted to an Xcode project and run from Xcode. Persistent distribution also requires a containing app and appropriate signing.

### Use Tazino Setup on Windows

1. Extract the main <code>Tazino-Translator-&lt;version&gt;.zip</code> package completely. The extracted folder must be named <code>Tazino-Translator-&lt;version&gt;</code> and contain <code>Tazino Setup.exe</code>, the Chromium extension files, and a <code>firefox</code> subfolder. Run Setup from inside this folder. You do not need a separate Firefox ZIP when using Setup.

2. Setup detects supported installed browsers and their running windows/profiles. It prefers the browser nearest the active Setup window and targets that same profile. If none is open, it launches the supported Windows default browser; if that browser is unsupported or missing, it launches the first supported installed browser. The selected browser/profile appears in the list, and you can choose another one. Setup opens no browser or File Explorer window at startup. Click **Load extension in browser** to open only the selected browser's extension-management page in a new tab. Setup never opens the package folder.

3. **Install Ollama:** if Ollama is missing, choose **Install Ollama** in Setup and approve the action. The official installer runs on the stable channel and downloads the latest stable version available at installation time. If Ollama is already installed but its API is not responding, choose **Open Ollama** to bring up the app window. The official installer may prepare or start Ollama in the background after installation; use **Open Ollama** to bring the main window to the foreground. **Manual install** remains available as a fallback.

4. **Load extension in browser** opens only the browser's extension-management page in a new tab; Setup never opens the package folder. **Recommended setup** is separate: it checks and prepares the local connection, Chromium permission, and model, and does not launch the browser or File Explorer. Once the local Ollama API responds, choose **Recommended setup**. Setup adds Tazino's exact origin to the current user's Ollama setting for Chromium while preserving existing values, and asks before downloading the model if needed.

5. **Chrome, Edge, Brave, Opera, or Vivaldi:** enable Developer mode, choose **Load unpacked**, and select the extracted <code>Tazino-Translator-&lt;version&gt;</code> folder yourself in the folder picker. Setup does not open it. Confirm loading in the browser.

6. **Firefox:** after you click **Load extension in browser**, Setup opens only <code>about:debugging</code>. In Firefox, open **This Firefox**, choose **Load Temporary Add-on**, and select <code>manifest.json</code> from the extracted package's <code>firefox</code> subfolder using the file picker. Setup never opens a folder. This is temporary; repeat the step after Firefox restarts. Each profile has its own <code>moz-extension://</code> origin. After loading the extension, copy the origin from its setup page and add it to Ollama under <code>OLLAMA_ORIGINS</code>, as described in the guide. Setup does not enable access for every Firefox extension.

7. **Final check:** if Setup added a new Ollama permission, fully quit the app and reopen it with **Open Ollama**. Then open Tazino, check the connection, and translate a short text. An API response alone does not prove that the extension is loaded or that a translation has succeeded. The official model is about 1.91 GB and its SHA-256 is checked before registration.

### Fully manual installation; no Setup required

Setup is optional. You can load the extension yourself on any supported operating system:

- **Chrome:** <code>chrome://extensions</code> → Developer mode → **Load unpacked** → select the extracted <code>Tazino-Translator-&lt;version&gt;</code> folder.
- **Edge:** <code>edge://extensions</code> → Developer mode → **Load unpacked** → select that same <code>Tazino-Translator-&lt;version&gt;</code> folder.
- **Brave:** <code>brave://extensions</code> → Developer mode → **Load unpacked** → select the same extracted project folder.
- **Opera:** <code>opera://extensions</code> → Developer Mode → **Load Unpacked Extension** → select the same extracted project folder.
- **Vivaldi:** <code>vivaldi://extensions</code> → Developer mode → **Load unpacked** → select the same extracted project folder.
- **Firefox:** <code>about:debugging</code> → **This Firefox** → **Load Temporary Add-on** → select <code>manifest.json</code> from the <code>firefox</code> subfolder inside the extracted main package; when using the separate Firefox ZIP, select the file inside that ZIP's extracted folder. The add-on remains until Firefox restarts.
- **Safari on macOS 15.4+ (Safari 18.4+):** Safari → Settings → Developer → **Add Temporary Extension…**, then select the extension folder or ZIP. If the Developer tab is missing, enable web developer features in Safari → Settings → Advanced. Safari removes temporary extensions after 24 hours or when you quit Safari. **Safari 16.4–18.3:** convert the Safari package to an Xcode project with `xcrun safari-web-extension-packager` and run the app from Xcode.

You can also install and open Ollama manually from its official website and prepare the model with your own tools. The <code>setup.html</code> guide explains <code>OLLAMA_ORIGINS</code> for each browser and operating system.

### Multiple browsers, profiles, or Windows accounts

You can use Tazino in several browsers or browser profiles, but you must load the extension separately in each browser/profile. Setup prepares only the selected browser and the profile that opens; it does not install the extension across every profile. For another Windows account, run the manual steps from that account or run Setup separately while signed in to it.

## Local connection architecture

Tazino is a cross-browser Manifest V3 extension and does not use a translation server operated by its developer. The normal request path is: you enter or select text, the extension sends it to Ollama on the same computer, Ollama processes it with the selected model, and the result returns to the extension.

- The default Ollama address is `http://127.0.0.1:11434`. Both `127.0.0.1` and `localhost` refer to this computer.
- The extension accepts only HTTP API endpoints on `127.0.0.1` or `localhost`; remote server addresses are rejected.
- The connection uses HTTP over this device's loopback interface, not HTTPS. Translation text is not sent to a Tazino-operated server or addressed to a public internet host.
- Ollama must allow the extension's exact origin through `OLLAMA_ORIGINS`. This setting is a browser-origin (CORS) allowlist; it does not add a password, authentication, or encryption.
- Webpage text is accessed only after you select it and invoke translation. The extension does not scan pages in the background.

The default Hy-MT3 model runs on your device. If you choose a cloud-connected or remote-provider model in Ollama, Ollama or that model provider may send the text to a remote service for processing.

## Privacy

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the popup draft (including whether its current result is complete or partial) is kept in session storage, while completed translation history is kept in persistent local extension storage and survives browser restarts. History has a 5 MB total size limit; the oldest entries are removed first when space is needed for a new translation. History does not expire by age. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

Use [GitHub Discussions](https://github.com/Alidesai/Tazino-Translator/discussions) for general questions and conversation. Submit a [bug report](https://github.com/Alidesai/Tazino-Translator/issues/new?template=bug_report.yml) for a reproducible problem, or a [feature request](https://github.com/Alidesai/Tazino-Translator/issues/new?template=feature_request.yml) to suggest a capability or request a change. The forms collect the details needed for review. Do not post private source text, personal information, passwords, access tokens, or sensitive logs publicly.

## About the creator

**Original and sole creator: Ali.des.ai**

## Project license and third-party components

Tazino's original code is provided under the [Apache License, Version 2.0](LICENSE). Personal and commercial use, unrestricted modification, redistribution, and derivative releases are permitted. Distributors must retain the license, copyright and attribution notices, and the [NOTICE](NOTICE) file identifying the original creator and source repository; modified files must carry notices describing the changes. The license does not transfer copyright in the original project to users of the code. Third-party components retain their own licenses, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
