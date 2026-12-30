# Tazino Translator — Privacy Policy

**Last updated: December 31, 2026**

## Persian

### اصل کلی
تازینو متن ورودی، متن انتخاب‌شده از صفحه یا نتیجهٔ ترجمه را برای سازنده یا سرور متعلق به پروژه جمع‌آوری یا ارسال نمی‌کند. تازینو حساب کاربری، سرور دریافت داده، تحلیل‌گر، تبلیغ یا ردیاب ندارد. پردازش عادی با مدل پیش‌فرض در Ollama روی همان دستگاه انجام می‌شود.

### مسیر پردازش متن
وقتی شما ترجمه را اجرا می‌کنید، متن تایپ‌شده یا متن انتخاب‌شده از صفحه به API محلی Ollama فرستاده می‌شود. نشانی پیش‌فرض `http://127.0.0.1:11434` است. کد افزونه آدرس API را فقط به `127.0.0.1` یا `localhost` و پروتکل HTTP محدود می‌کند و نشانی سرور راه‌دور را نمی‌پذیرد. متن صفحه پیش از اقدام شما خوانده نمی‌شود و افزونه صفحات را در پس‌زمینه اسکن نمی‌کند.

### مدل‌های محلی و ابری
مدل پیش‌فرض Hy-MT3 به‌صورت محلی در Ollama اجرا می‌شود؛ با این مدل، متن و نتیجه روی دستگاه خودتان پردازش می‌شوند و به سازندهٔ تازینو ارسال نمی‌شوند. اگر خودتان در Ollama مدل ابری یا مدل متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، Ollama یا ارائه‌دهندهٔ آن مدل ممکن است متن را برای پردازش به سرویس راه‌دور بفرستد. در آن حالت، سیاست حریم خصوصی ارائه‌دهندهٔ مربوط اعمال می‌شود و پردازش دیگر کاملاً محلی نیست.

### چه اطلاعاتی روی دستگاه ذخیره می‌شود؟
- **تنظیمات افزونه:** آدرس Ollama، نام مدل انتخاب‌شده، زبان و جهت ترجمه، تنظیم Think و ترجیح‌های مربوط به نمایش/اندازهٔ متن در فضای ذخیره‌سازی محلی افزونه نگهداری می‌شوند.
- **زبان رابط:** انتخاب زبان رابط در فضای محلی افزونه و یک حافظهٔ کمکی محلی برای بازیابی سریع آن ذخیره می‌شود.
- **پیش‌نویس و تاریخچه:** پیش‌نویس پنجره و وضعیت صریح کامل یا ناقص‌بودن نتیجهٔ فعلی در فضای نشست مرورگر نگهداری می‌شوند و ممکن است با پایان نشست پاک شوند. تاریخچهٔ ترجمه‌های کامل در فضای محلی و پایدار افزونه ذخیره می‌شود، با بستن مرورگر پاک نمی‌شود و پس از ۹۰ روز منقضی می‌شود. اگر مرورگر سهمیهٔ ثابت فضای محلی افزونه را گزارش کند، تازینو تا ۸۰٪ آن را به تاریخچه اختصاص می‌دهد؛ در مرورگرهایی که سهمیهٔ ثابتی گزارش نمی‌کنند، سقف محافظه‌کارانهٔ ۴ مگابایت به کار می‌رود. موارد منقضی هنگام راه‌اندازی افزونه یا بازکردن تاریخچه حذف می‌شوند. کاربر می‌تواند تاریخچه را زودتر هم پاک کند.
- **کلیپ‌بورد:** تازینو فقط وقتی دکمهٔ Copy را می‌زنید نتیجه را در کلیپ‌بورد می‌نویسد؛ محتوای کلیپ‌بورد را نمی‌خواند.

### بررسی نسخهٔ جدید
تازینو هنگام بازکردن پنجرهٔ Popup، فایل عمومی اطلاعات نسخه را از GitHub معمولاً هر هفت روز یک بار دریافت می‌کند؛ اگر درخواست ناموفق باشد، تلاش دوباره زودتر از شش ساعت انجام نمی‌شود. این درخواست فقط برای خواندن شمارهٔ نسخه، نشانی دانلود و هش فایل منتشرشده است؛ متن ترجمه، تاریخچه، تنظیمات Ollama یا محتوای صفحات در آن قرار نمی‌گیرد. زمان آخرین بررسی و نسخه‌ای که اعلانش را بسته‌اید، به‌صورت محلی در فضای ذخیره‌سازی افزونه ثبت می‌شوند. مانند هر درخواست وب، GitHub ممکن است نشانی IP و اطلاعات معمول اتصال را دریافت کند. اگر شبکه در دسترس نباشد، این بررسی ناموفق می‌شود و قابلیت‌های محلی تازینو را متوقف نمی‌کند.

این داده‌ها در فضای ذخیره‌سازی مرورگر روی دستگاه شما قرار دارند و به سازندهٔ تازینو ارسال نمی‌شوند.

### پاک کردن اطلاعات
متن و نتیجهٔ فعلی را با دکمهٔ پاک کردن حذف کنید؛ تاریخچه دکمهٔ پاک کردن جداگانه دارد. پیش‌نویس موقت ممکن است با پایان نشست مرورگر پاک شود؛ تاریخچهٔ پایدار پس از ۹۰ روز منقضی می‌شود و می‌توان آن را زودتر هم به‌صورت دستی پاک کرد. تنظیمات را می‌توانید با پاک کردن داده‌های افزونه در مرورگر حذف کنید.

## English

### Summary
Tazino does not collect or transmit your input text, selected webpage text, or translation results to the developer or to a project-operated server. There are no Tazino accounts, data-receiving servers, analytics, advertising, or trackers. Normal translation with the default model is processed by Ollama on your own device.

### How text is processed
When you invoke a translation, the text you type or select on a webpage is sent to the local Ollama API. The default address is `http://127.0.0.1:11434`. The extension restricts its API endpoint to HTTP on `127.0.0.1` or `localhost` and rejects remote server addresses. Webpage text is not read before you request translation, and the extension does not scan pages in the background.

### Local and cloud-connected models
The default Hy-MT3 model runs locally in Ollama; with this model, the text and result are processed on your device and are not sent to the Tazino developer. If you choose a cloud model or a model connected to a remote provider in Ollama, Ollama or that model provider may send the text to a remote service for processing. That provider's privacy policy then applies, and processing is no longer fully local.

### What is stored on your device?
- **Extension settings:** the Ollama address, selected model, interface and translation direction, Think preference, and reading/display preferences are kept in the extension's local storage.
- **Interface language:** the selected UI language is stored in extension storage and in a small local cache for quick restoration.
- **Draft and history:** the popup draft and an explicit flag indicating whether its current result is complete or incomplete are stored in browser session storage and may be cleared when the session ends. Completed translation history is kept in persistent local extension storage, survives browser restarts, and expires after 90 days. If the browser exposes a fixed local-extension quota, Tazino uses up to 80% of it for history. Browsers that do not expose a fixed quota use a conservative 4 MiB cap. Expired entries are removed when the extension starts or history is opened. You can also clear history earlier inside the extension.
- **Clipboard:** Tazino writes a result to the clipboard only when you click Copy; it does not read clipboard contents.

### Update checks
When the popup opens, Tazino checks a public GitHub update-metadata file normally once every seven days; failed checks are retried no sooner than six hours later. The request only reads the published version number, download URL, and package checksum; it does not include translation text, history, Ollama settings, or webpage content. The last-check time and the version of a notice you dismiss are stored locally in the extension. As with any web request, GitHub may receive your IP address and ordinary connection metadata. If the network is unavailable, the check simply fails and does not interrupt Tazino's local features.

This information stays in the browser's storage on your device and is not sent to the Tazino developer.

### Deleting information
Use the Clear button to remove the current text and result; history has its own clear action. The popup draft and its complete/incomplete status may be cleared when the browser session ends. Completed history expires after 90 days and can also be cleared manually. You can remove saved settings by clearing the extension's data in your browser.
