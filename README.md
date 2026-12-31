# تازینو | Tazino Translator 1.1.0

**نسخهٔ سورس در شاخهٔ main: 1.1.0.** صفحهٔ Releases آخرین نسخهٔ عمومی منتشرشده را نشان می‌دهد؛ بستهٔ این نسخه تا زمان انتشار جداگانه در آن صفحه در دسترس نیست.

**ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی با مدل محلی Ollama**

تازینو افزونه‌ای چندمرورگری برای ترجمهٔ رفت‌وبرگشت انگلیسی و فارسی است. بسته‌های جداگانه برای Chromium، Firefox و Safari در macOS ساخته می‌شوند. می‌توانید متن صفحه را انتخاب کنید و همان‌جا ترجمه بگیرید، یا متن دلخواهتان را در پنجرهٔ افزونه وارد کنید.

با مدل محلی پیش‌فرض، ترجمه روی دستگاه خودتان انجام می‌شود. بعد از نصب Ollama و مدل، برای ترجمه به اینترنت نیاز ندارید.

## امکانات اصلی

- **ترجمهٔ رفت‌وبرگشت:** متن را در پنجرهٔ افزونه وارد کنید یا از صفحه انتخاب کنید و با راست‌کلیک یا `Alt + T` ترجمه بگیرید.
- **مدل محلی پیش‌فرض:** تازینو به‌طور پیش‌فرض از `Hy-MT3-1.8B-Q8_0` در Ollama استفاده می‌کند؛ می‌توانید مدل سازگار دیگری را نیز از تنظیمات انتخاب کنید.
- **برداشت معنایی و نشانه‌گذاری:** مدل از دستور زبان و بافت متن برای تشخیص خبری، پرسشی، امری یا تعجبی بودن جمله استفاده می‌کند و برداشت خود را در واژه‌گزینی و نشانه‌گذاری ترجمه نشان می‌دهد؛ نبودن علامت پایانی به‌تنهایی جمله را پرسشی نمی‌کند.
- **متن‌های بلند:** در نمایهٔ پیشنهادی، ورودی تا ۶۰ هزار نویسه پذیرفته می‌شود؛ سقف هر بخش ۱۰ هزار نویسه برای انگلیسی به فارسی و ۶ هزار نویسه برای فارسی به انگلیسی است. هر بخش جداگانه پردازش می‌شود و بخش قبلی به‌عنوان حافظه به درخواست بعدی منتقل نمی‌شود.
- **ظرفیت سفارشی:** از تنظیمات می‌توانید سقف کل ورودی، اندازهٔ هر بخش، پنجرهٔ بافت و سقف خروجی را تغییر دهید. مقادیر بزرگ‌تر ممکن است RAM/VRAM و زمان بیشتری بخواهند؛ توان واقعی مدل و حافظهٔ دستگاه همچنان محدودکننده‌اند. سقف خروجی Hy-MT3 در هر درخواست ۴٬۰۹۶ توکن باقی می‌ماند.
- **پنجره و پنل شناور:** رابط فارسی و انگلیسی، نمایش تدریجی نتیجه، توقف، تلاش دوباره و کپی خروجی در دسترس‌اند.
- **تاریخچهٔ ماندگار:** ترجمه‌های کامل روی دستگاه شما باقی می‌مانند، با بستن مرورگر پاک نمی‌شوند و حداکثر ۹۰ روز نگهداری می‌شوند. در مرورگرهایی که سهمیهٔ ثابت فضای افزونه را گزارش می‌کنند، تا ۸۰٪ آن برای تاریخچه قابل استفاده است؛ در مرورگرهای بدون سهمیهٔ ثابتِ قابل گزارش، سقف محافظه‌کارانهٔ ۴ مگابایت اعمال می‌شود. موارد منقضی هنگام بازشدن افزونه یا تاریخچه پاک می‌شوند.

اگر جریان ترجمه با خطا قطع شود، بخش دریافت‌شده حفظ و قابل کپی است. هنگام ترجمه در پنجرهٔ افزونه، متن اصلی موقتاً فقط‌خواندنی می‌شود تا با تغییر آن، خروجی درخواست قبلی با متن تازه اشتباه نشود؛ برای ویرایش، ابتدا ترجمه را متوقف کنید. خروجی دریافتی در پیش‌نویس پنجره به‌صورت دوره‌ای ذخیره می‌شود و اگر Popup دوباره باز شود، به‌عنوان نتیجهٔ ناقص بازیابی خواهد شد. دکمهٔ تلاش دوباره ترجمه را از متن اصلی آغاز می‌کند و ادامهٔ خودکار از نقطهٔ قطع‌شده نیست. فقط ترجمه‌های کامل وارد تاریخچه می‌شوند.

> سرعت و کیفیت به مدل، سخت‌افزار و متن وابسته است. خروجی مدل‌های کوچک، به‌ویژه در متن‌های بلند، ممکن است به سقف خروجی برسد و ناقص بماند؛ متن را کوتاه‌تر کنید یا مدل دیگری را امتحان کنید.

## چه چیزهایی لازم دارید؟

- Chrome 119+، Microsoft Edge، Brave، Opera، Vivaldi، Firefox 128+ یا Safari 16.4+ در macOS.
- برنامهٔ [Ollama](https://ollama.com/download) که هنگام ترجمه در حال اجرا باشد.
- مدل پیش‌فرض <code>Hy-MT3-1.8B-Q8_0</code>؛ فایل GGUF آن حدود ۱٫۹۱ گیگابایت است.

مدل همراه افزونه نیست و جداگانه دریافت می‌شود. در Windows، دستیار گرافیکی <code>Tazino Setup.exe</code> نصب Ollama و آماده‌سازی مرورگر را ساده می‌کند. اگر Ollama نصب نباشد، پس از تأیید شما آخرین نسخهٔ پایدار را از نصب‌کنندهٔ رسمی Ollama دریافت و نصب می‌کند؛ برای اجرای برنامه، خودتان دکمهٔ **باز کردن Ollama** را می‌زنید. نصب دستی هم همیشه در دسترس است.

Setup مرورگر پیش‌فرض Windows را شناسایی می‌کند؛ اگر نتواند آن را تشخیص دهد، مرورگر باز و در حال اجرا را بررسی می‌کند. صفحهٔ مخصوص بارگذاری و پوشه یا فایل مناسب افزونه را باز می‌کند؛ Setup خود افزونه را نصب یا بارگذاری نمی‌کند و تأیید نهایی Load با شماست. برای Chromium باید Developer mode و سپس **Load unpacked** را بزنید؛ در Firefox باید **Load Temporary Add-on** را انتخاب و فایل <code>manifest.json</code> مخصوص Firefox را باز کنید. راهنمای هر مرورگر در ادامه آمده است.

Setup فقط برای Windows و حساب کاربری فعلی است. اگر تازینو را در چند مرورگر، چند پروفایل یک مرورگر یا حساب Windows دیگری می‌خواهید، باید بارگذاری افزونه را در هرکدام جداگانه انجام دهید. لازم نیست برای این کار همهٔ مرورگرها را در Setup نصب کنید؛ مسیر دستی کاملاً مستقل است. Setup وضعیت API محلی Ollama، مجوز مبدأ و وجود مدل را جداگانه نشان می‌دهد. فایل مدل فقط پس از تطبیق SHA-256 ثبت می‌شود و می‌توانید نسخهٔ رسمی موجود را هم وارد کنید.

## دریافت و نصب افزونهٔ تازینو

از [صفحهٔ Releases](https://github.com/lm9198810-design/Tazino-Translator/releases) بستهٔ مناسب مرورگر خود را دریافت و استخراج کنید. پوشهٔ استخراج‌شده را در محل دائمی نگه دارید؛ مرورگر افزونه را از همان مسیر اجرا می‌کند، پس بعداً آن را جابه‌جا یا حذف نکنید.

### کدام فایل را دریافت کنم؟

- **Chrome، Edge، Brave، Opera و Vivaldi:** بستهٔ Chromium با نام <code>Tazino-Translator-&lt;version&gt;.zip</code>.
- **Firefox:** بستهٔ <code>Tazino-Translator-&lt;version&gt;-firefox.zip</code>. بارگذاری از <code>about:debugging</code> موقت است و تا راه‌اندازی دوبارهٔ Firefox باقی می‌ماند. برای نصب پایدار، فایل افزونه باید امضای Mozilla داشته باشد؛ امضا می‌تواند برای توزیع غیرعمومی هم صادر شود.
- **Safari در macOS:** بستهٔ <code>Tazino-Translator-&lt;version&gt;-safari-source.zip</code>. در Safari 18.4 و جدیدتر، برای آزمایش موقت پوشهٔ استخراج‌شده یا ZIP را مستقیماً از تنظیمات Developer اضافه کنید؛ Xcode لازم نیست و Safari پس از ۲۴ ساعت یا خروج از برنامه آن را حذف می‌کند. در Safari 16.4 تا 18.3 باید بسته را با ابزار Safari به پروژهٔ Xcode تبدیل و اجرا کنید. توزیع پایدار نیز به برنامهٔ میزبان و امضای مناسب نیاز دارد.

### راه‌اندازی با Tazino Setup در Windows

۱. برای استفاده از Setup، بستهٔ اصلی <code>Tazino-Translator-&lt;version&gt;.zip</code> را استخراج کنید؛ این بسته شامل <code>Tazino Setup.exe</code> و فایل‌های Chromium است. در بسته‌هایی که پوشهٔ <code>firefox</code> هم کنار Setup دارند، Firefox خودکار پیدا می‌شود. در نسخه‌هایی که این پوشه وجود ندارد، ZIP جداگانهٔ Firefox را استخراج و هنگام انتخاب Firefox در Setup همان پوشه را انتخاب کنید. ZIP مستقل Firefox برای نصب دستی هم قابل استفاده است.

۲. Setup مرورگر پیش‌فرض Windows را در اولویت می‌گذارد. اگر شناسایی نشد، مرورگرهای باز را بررسی می‌کند و در صورت نیاز اولین مرورگر نصب‌شده را انتخاب می‌کند. از فهرست می‌توانید مرورگر دیگری را انتخاب کنید. صفحهٔ مدیریت افزونه‌ها و مسیر دقیق بستهٔ مناسب همان مرورگر باز می‌شود.

۳. **نصب Ollama:** اگر Ollama نصب نیست، در Setup روی **نصب خودکار Ollama** بزنید و تأیید کنید. نصب‌کنندهٔ رسمی با کانال stable اجرا می‌شود تا آخرین نسخهٔ پایدار موجود در زمان نصب دریافت شود. اگر از قبل نصب است اما API پاسخ نمی‌دهد، روی **باز کردن Ollama** بزنید تا پنجرهٔ برنامه باز شود. نصب‌کنندهٔ رسمی ممکن است Ollama را پس از نصب در پس‌زمینه آماده کند؛ برای نمایش پنجرهٔ اصلی از دکمهٔ **باز کردن Ollama** استفاده کنید. گزینهٔ **نصب دستی** هم برای دریافت مستقیم از سایت رسمی وجود دارد.

۴. وقتی API محلی Ollama پاسخ داد، **راه‌اندازی پیشنهادی** را انتخاب کنید. Setup مبدأ دقیق تازینو را برای Chromium به تنظیمات کاربری Ollama اضافه می‌کند و مقدارهای قبلی را حفظ می‌کند؛ سپس در صورت نیاز، دانلود مدل را با تأیید شما آغاز می‌کند. پس از آماده‌شدن مدل، صفحهٔ بارگذاری مرورگر و مسیر پوشه یا فایل افزونه باز می‌شود.

۵. **در Chrome، Edge، Brave، Opera یا Vivaldi:** Developer mode را روشن کنید، **Load unpacked** را بزنید و پوشهٔ بازشدهٔ تازینو را انتخاب کنید. Setup افزونه را خودش نصب یا بارگذاری نمی‌کند؛ تأیید نهایی با شماست.

۶. **در Firefox:** صفحهٔ <code>about:debugging</code> باز می‌شود و Setup فایل <code>firefox/manifest.json</code> را در Explorer مشخص می‌کند. در Firefox بخش **This Firefox** را باز کنید، روی **Load Temporary Add-on** بزنید و همان فایل <code>manifest.json</code> را انتخاب کنید. این نصب موقت است و با راه‌اندازی دوبارهٔ Firefox باید تکرار شود. مبدأ <code>moz-extension://</code> برای هر پروفایل متفاوت است؛ پس از بارگذاری، آن را از صفحهٔ راه‌اندازی افزونه کپی کنید و طبق بخش <code>OLLAMA_ORIGINS</code> در راهنما به تنظیمات Ollama بیفزایید. Setup این مجوز را برای همهٔ افزونه‌های Firefox باز نمی‌کند.

۷. **بررسی نهایی:** اگر Setup مجوز تازه‌ای به Ollama افزود، برنامه را کاملاً ببندید و دوباره با **باز کردن Ollama** اجرا کنید. سپس تازینو را باز کنید، اتصال را بررسی کنید و یک متن کوتاه را ترجمه کنید. پاسخ API به‌تنهایی تضمین نمی‌کند که افزونه در مرورگر بارگذاری شده یا ترجمه با موفقیت انجام می‌شود. مدل رسمی حدود ۱٫۹۱ گیگابایت است و پیش از ثبت، SHA-256 آن بررسی می‌شود.

### نصب کاملاً دستی؛ بدون اجرای Setup

Setup اختیاری است. می‌توانید افزونه را در هر سیستم‌عامل یا مرورگری دستی بارگذاری کنید:

- **Chrome:** <code>chrome://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب پوشه‌ای که <code>manifest.json</code> در آن است.
- **Edge:** <code>edge://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب پوشهٔ افزونه.
- **Brave:** <code>brave://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب پوشهٔ افزونه.
- **Opera:** <code>opera://extensions</code> ← Developer Mode ← **Load Unpacked Extension** ← انتخاب پوشهٔ افزونه.
- **Vivaldi:** <code>vivaldi://extensions</code> ← Developer mode ← **Load unpacked** ← انتخاب پوشهٔ افزونه.
- **Firefox:** <code>about:debugging</code> ← **This Firefox** ← **Load Temporary Add-on** ← انتخاب فایل <code>manifest.json</code> از بستهٔ Firefox. نصب تا راه‌اندازی دوبارهٔ Firefox باقی می‌ماند.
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

**Main branch source version: 1.1.0.** The Releases page shows the latest public release; this source version is not available there until it is published separately.

**Two-way English–Persian translation powered by Ollama, with a local model by default.**

Tazino is a cross-browser extension for translating English and Persian in Chromium-based browsers, Firefox, and Safari on macOS. Translate selected webpage text in place, or type and paste text into the popup. It is designed for everyday reading, long passages, novels, text stories, and conversations with bots that do not support Persian well.

With the default local model, translation runs on your own computer. After Ollama and the model are installed, you can translate offline.

## Features

- **Two-way translation:** type or paste text into the popup, or select webpage text and use the context menu or `Alt + T`.
- **Local model by default:** Tazino uses `Hy-MT3-1.8B-Q8_0` through Ollama by default. You can select another compatible installed model in Settings.
- **Semantic punctuation:** the model infers whether a sentence is a statement, question, command, or exclamation from grammar and context, then reflects that interpretation in the translation's wording and punctuation. Missing terminal punctuation alone does not turn a statement into a question.
- **Long input:** the recommended profile accepts up to 60,000 characters, with 10,000-character parts for English-to-Persian and 6,000-character parts for Persian-to-English. Parts are processed separately; a previous part is not carried into the next request as conversational memory.
- **Custom capacity:** Settings can adjust the total input cap, per-part size, model context window, and output limit. Larger values may require substantially more RAM/VRAM and time; the model and available memory remain the practical limits. Hy-MT3 remains capped at 4,096 output tokens per request.
- **Popup and floating panel:** bilingual interface, streaming output, stop, retry, and copy controls.
- **Persistent history:** completed translations survive browser restarts and are retained for up to 90 days. The history budget uses up to 80% of a fixed extension-storage quota when the browser exposes one; browsers without an exposed fixed quota use a conservative 4 MiB cap. Expired entries are pruned when the extension or history is opened.

If a stream is interrupted by an error, the received portion is preserved and can be copied. While the popup is translating, the source field is temporarily read-only so the streamed result cannot become detached from its original text; stop the request before editing. The popup periodically saves the received output in its draft and restores it as incomplete if the popup is reopened. Retry starts a fresh translation from the original source; it does not resume from the interruption point. Only completed translations are added to history.

> Speed and quality depend on the selected model, hardware, and source text. A model may reach its output limit on long passages; shorten the source or try another model.

## Requirements

- Chrome 119+, Microsoft Edge, Brave, Opera, Vivaldi, Firefox 128+, or Safari 16.4+ on macOS.
- [Ollama](https://ollama.com/download), running while you translate.
- The default <code>Hy-MT3-1.8B-Q8_0</code> GGUF model (about 1.91 GB).

The model is downloaded separately; it is not bundled with the extension. On Windows, Tazino Setup simplifies Ollama installation and browser preparation. With your approval, it downloads and runs Ollama's official installer on the stable channel, installing the latest stable version available at that time. You then start the desktop app yourself with **Open Ollama**. A manual download option is always available.

Setup prioritizes the Windows default browser. If it cannot identify that browser, it checks for a running browser and then falls back to the first detected installation. It opens the correct extension-management page and the package folder or manifest file; Setup does not install or load the extension for you, and you confirm the final Load action in the browser. Chromium needs **Developer mode** and **Load unpacked**; Firefox uses **Load Temporary Add-on** with its Firefox-specific <code>manifest.json</code>. Browser-by-browser steps are below.

Setup is optional and works only on Windows for the currently signed-in Windows account. To use Tazino in multiple browsers, browser profiles, or another Windows account, load the extension separately in each one. The manual path remains fully independent. Setup reports the local Ollama API, origin permission, and model status separately. The official model is registered only after its SHA-256 check; you can also import an existing copy of the exact official file.

## Install the Tazino extension

Download and extract the browser-specific ZIP from the [Releases page](https://github.com/lm9198810-design/Tazino-Translator/releases). Keep the extracted folder in a permanent location; the browser loads the extension from that path.

### Which package should I download?

- **Chrome, Edge, Brave, Opera, and Vivaldi:** Chromium package <code>Tazino-Translator-&lt;version&gt;.zip</code>.
- **Firefox:** <code>Tazino-Translator-&lt;version&gt;-firefox.zip</code>. Loading through <code>about:debugging</code> is temporary and lasts until Firefox restarts. A persistent installation needs a Mozilla-signed add-on; it can be signed for unlisted distribution.
- **Safari on macOS:** <code>Tazino-Translator-&lt;version&gt;-safari-source.zip</code>. On Safari 18.4 or later, add the extracted folder or ZIP directly through Safari's Developer settings for temporary testing; Xcode is not required, and Safari removes it after 24 hours or when you quit. Safari 16.4 through 18.3 needs the Safari package converted to an Xcode project and run from Xcode. Persistent distribution also requires a containing app and appropriate signing.

### Use Tazino Setup on Windows

1. To use Setup, extract the main <code>Tazino-Translator-&lt;version&gt;.zip</code> package, which contains <code>Tazino Setup.exe</code> and the Chromium files. Packages that also include a <code>firefox</code> folder beside Setup can load it automatically. For packages without that folder, extract the separate Firefox ZIP and select its folder when Setup asks for the Firefox package. The standalone Firefox ZIP can also be loaded manually.

2. Setup prioritizes the Windows default browser. If it cannot identify it, Setup checks running browsers and then selects the first installed browser it detects. You can choose another browser from the list. Setup opens that browser's extension page and the exact package path.

3. **Install Ollama:** if Ollama is missing, choose **Install Ollama** in Setup and approve the action. The official installer runs on the stable channel and downloads the latest stable version available at installation time. If Ollama is already installed but its API is not responding, choose **Open Ollama** to bring up the app window. The official installer may prepare or start Ollama in the background after installation; use **Open Ollama** to bring the main window to the foreground. **Manual install** remains available as a fallback.

4. When the local Ollama API responds, choose **Recommended setup**. Setup adds Tazino's exact origin to the current user's Ollama setting for Chromium while preserving existing values. If needed, it then asks for confirmation before downloading the model. Once the model is ready, Setup opens the browser's extension page and the correct extension folder or file.

5. **Chrome, Edge, Brave, Opera, or Vivaldi:** enable Developer mode, choose **Load unpacked**, and select the opened Tazino folder. Setup does not install or load the extension for you; you confirm the final action.

6. **Firefox:** Setup opens <code>about:debugging</code> and highlights <code>firefox/manifest.json</code> in File Explorer. In Firefox, open **This Firefox**, choose **Load Temporary Add-on**, and select that <code>manifest.json</code> file. This is temporary; repeat the step after Firefox restarts. Each profile has its own <code>moz-extension://</code> origin. After loading the extension, copy the origin from its setup page and add it to Ollama under <code>OLLAMA_ORIGINS</code>, as described in the guide. Setup does not enable access for every Firefox extension.

7. **Final check:** if Setup added a new Ollama permission, fully quit the app and reopen it with **Open Ollama**. Then open Tazino, check the connection, and translate a short text. An API response alone does not prove that the extension is loaded or that a translation has succeeded. The official model is about 1.91 GB and its SHA-256 is checked before registration.

### Fully manual installation; no Setup required

Setup is optional. You can load the extension yourself on any supported operating system:

- **Chrome:** <code>chrome://extensions</code> → Developer mode → **Load unpacked** → select the folder containing <code>manifest.json</code>.
- **Edge:** <code>edge://extensions</code> → Developer mode → **Load unpacked** → select the extension folder.
- **Brave:** <code>brave://extensions</code> → Developer mode → **Load unpacked** → select the extension folder.
- **Opera:** <code>opera://extensions</code> → Developer Mode → **Load Unpacked Extension** → select the extension folder.
- **Vivaldi:** <code>vivaldi://extensions</code> → Developer mode → **Load unpacked** → select the extension folder.
- **Firefox:** <code>about:debugging</code> → **This Firefox** → **Load Temporary Add-on** → select <code>manifest.json</code> from the Firefox package. The add-on remains until Firefox restarts.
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

Tazino's developer does not collect, receive, store, sell, or share your translation text. The extension has no Tazino account system, analytics, advertising, tracking, or data-receiving server. This does not mean that no information is stored on your device: settings are saved in the browser's local extension storage, and the popup draft (including whether its current result is complete or partial) is kept in session storage, while completed translation history is kept in persistent local extension storage for up to 90 days. The history budget uses up to 80% of the browser's exposed fixed quota; where no fixed quota is exposed, it uses a conservative 4 MiB cap. History survives browser restarts and is automatically pruned when the extension or history is opened. The extension writes to the clipboard only when you click Copy and does not read clipboard contents. If you choose a cloud-connected Ollama model, its provider may receive the text. Read the [Privacy Policy](PRIVACY.md) for the full details.

## Contact and support

Use [GitHub Discussions](https://github.com/lm9198810-design/Tazino-Translator/discussions) for general questions and conversation. Submit a [bug report](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=bug_report.yml) for a reproducible problem, or a [feature request](https://github.com/lm9198810-design/Tazino-Translator/issues/new?template=feature_request.yml) to suggest a capability or request a change. The forms collect the details needed for review. Do not post private source text, personal information, passwords, access tokens, or sensitive logs publicly.

## About the creator

**Original and sole creator: Ali.des.ai**

## Project license and third-party components

Tazino's original code is provided under the [Apache License, Version 2.0](LICENSE). Personal and commercial use, unrestricted modification, redistribution, and derivative releases are permitted. Distributors must retain the license, copyright and attribution notices, and the [NOTICE](NOTICE) file identifying the original creator and source repository; modified files must carry notices describing the changes. The license does not transfer copyright in the original project to users of the code. Third-party components retain their own licenses, including the Vazirmatn font under the OFL license in `assets/fonts/OFL.txt`.

The default model is Tencent [Hy-MT3-1.8B-Q8_0](https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF). Model weights are not bundled with Tazino; users download and register them in Ollama separately. The model's license and conditions are set by its publisher and are separate from Tazino's project license.
