# Tazino Translator — Privacy Policy

**Document date: January 1, 2027**

## Persian

### اصل کلی
تازینو متن ورودی، متن انتخاب‌شده از صفحه یا نتیجهٔ ترجمه را برای سازنده یا سرور متعلق به پروژه جمع‌آوری یا ارسال نمی‌کند. تازینو حساب کاربری، سرور دریافت داده، تحلیل‌گر، تبلیغ یا ردیاب ندارد. پردازش عادی با مدل پیش‌فرض در Ollama روی همان دستگاه انجام می‌شود.

### مسیر پردازش متن
وقتی شما ترجمه را اجرا می‌کنید، متن تایپ‌شده یا متن انتخاب‌شده از صفحه به API محلی Ollama فرستاده می‌شود. نشانی پیش‌فرض `http://127.0.0.1:11434` است. کد افزونه آدرس API را فقط به `127.0.0.1` یا `localhost` و پروتکل HTTP محدود می‌کند و نشانی سرور راه‌دور را نمی‌پذیرد. متن صفحه پیش از اقدام شما خوانده نمی‌شود و افزونه صفحات را در پس‌زمینه اسکن نمی‌کند.

### مدل‌های محلی و ابری
مدل پیش‌فرض Hy-MT3 به‌صورت محلی در Ollama اجرا می‌شود؛ با این مدل، متن و نتیجه روی دستگاه خودتان پردازش می‌شوند و به سازندهٔ تازینو ارسال نمی‌شوند. اگر خودتان در Ollama مدل ابری یا مدل متصل به سرویس‌دهندهٔ راه‌دور انتخاب کنید، Ollama یا ارائه‌دهندهٔ آن مدل ممکن است متن را برای پردازش به سرویس راه‌دور بفرستد. در آن حالت، سیاست حریم خصوصی ارائه‌دهندهٔ مربوط اعمال می‌شود و پردازش دیگر کاملاً محلی نیست.

### چه اطلاعاتی روی دستگاه ذخیره می‌شود؟
- **تنظیمات افزونه:** آدرس Ollama، نام مدل انتخاب‌شده، زبان و جهت ترجمه، تنظیم Think، ترجیح‌های نمایش/اندازهٔ متن و نمایه و مقادیر ظرفیت متن و مدل در فضای ذخیره‌سازی محلی افزونه نگهداری می‌شوند.
- **زبان رابط:** انتخاب زبان رابط در فضای محلی افزونه و یک حافظهٔ کمکی محلی برای بازیابی سریع آن ذخیره می‌شود.
- **پیش‌نویس و تاریخچه:** پیش‌نویس پنجره و وضعیت صریح کامل یا ناقص‌بودن نتیجهٔ فعلی در فضای نشست مرورگر نگهداری می‌شوند و ممکن است با پایان نشست پاک شوند. تاریخچهٔ ترجمه‌های کامل در فضای محلی و پایدار افزونه ذخیره می‌شود و با بستن مرورگر پاک نمی‌شود. سقف کل تاریخچه ۵ مگابایت است؛ وقتی ذخیرهٔ ترجمهٔ تازه به فضای بیشتری نیاز داشته باشد، قدیمی‌ترین رکوردها به‌ترتیب حذف می‌شوند تا رکورد جدید جا بگیرد. تاریخچه محدودیت زمانی ندارد و کاربر می‌تواند آن را هر زمان دستی پاک کند.
- **کلیپ‌بورد:** تازینو فقط وقتی دکمهٔ Copy را می‌زنید نتیجه را در کلیپ‌بورد می‌نویسد؛ محتوای کلیپ‌بورد را نمی‌خواند.

### پاک کردن اطلاعات
متن و نتیجهٔ فعلی را با دکمهٔ پاک کردن حذف کنید؛ تاریخچه دکمهٔ پاک کردن جداگانه دارد. پیش‌نویس موقت ممکن است با پایان نشست مرورگر پاک شود؛ تاریخچهٔ پایدار تا زمان پاک‌کردن دستی باقی می‌ماند، اما برای نگه‌داشتن سقف ۵ مگابایت، قدیمی‌ترین رکوردها هنگام نیاز به فضای تازه حذف می‌شوند. تنظیمات را می‌توانید با پاک کردن داده‌های افزونه در مرورگر حذف کنید.

## English

### Summary
Tazino does not collect or transmit your input text, selected webpage text, or translation results to the developer or to a project-operated server. There are no Tazino accounts, data-receiving servers, analytics, advertising, or trackers. Normal translation with the default model is processed by Ollama on your own device.

### How text is processed
When you invoke a translation, the text you type or select on a webpage is sent to the local Ollama API. The default address is `http://127.0.0.1:11434`. The extension restricts its API endpoint to HTTP on `127.0.0.1` or `localhost` and rejects remote server addresses. Webpage text is not read before you request translation, and the extension does not scan pages in the background.

### Local and cloud-connected models
The default Hy-MT3 model runs locally in Ollama; with this model, the text and result are processed on your device and are not sent to the Tazino developer. If you choose a cloud model or a model connected to a remote provider in Ollama, Ollama or that model provider may send the text to a remote service for processing. That provider's privacy policy then applies, and processing is no longer fully local.

### What is stored on your device?
- **Extension settings:** the Ollama address, selected model, interface and translation direction, Think preference, reading/display preferences, and text/model capacity profile and values are kept in the extension's local storage.
- **Interface language:** the selected UI language is stored in extension storage and in a small local cache for quick restoration.
- **Draft and history:** the popup draft and an explicit flag indicating whether its current result is complete or incomplete are stored in browser session storage and may be cleared when the session ends. Completed translation history is kept in persistent local extension storage and survives browser restarts. The history has a 5 MB total size limit. When a new translation needs space, the oldest records are removed first to make room. History does not expire by age and can also be cleared manually with the extension's Clear History action.
- **Clipboard:** Tazino writes a result to the clipboard only when you click Copy; it does not read clipboard contents.

### Deleting information
Use the Clear button to remove the current text and result; history has its own clear action. The popup draft and its complete/incomplete status may be cleared when the browser session ends. History has no age-based expiry. When it reaches 5 MB, the oldest entries are removed to make room for new translations; you can also clear it manually with the extension's Clear History action. You can remove saved settings by clearing the extension's data in your browser.
