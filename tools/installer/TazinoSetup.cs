using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using Microsoft.Win32;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Management;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        // Ensure HTTPS downloads work on .NET Framework installations whose legacy defaults omit TLS 1.2.
        ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using (LanguageSelectionDialog language = new LanguageSelectionDialog())
            {
                if (language.ShowDialog() != DialogResult.OK) return;
                Application.Run(new SetupForm(language.UseEnglish));
            }
    }
}

internal sealed class LanguageSelectionDialog : Form
{
    public bool UseEnglish { get; private set; }

    public LanguageSelectionDialog()
    {
        Text = "Tazino Setup | Language";
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        MinimizeBox = false;
        ClientSize = new Size(480, 270);
        BackColor = Color.FromArgb(15, 20, 32);
        ForeColor = Color.FromArgb(238, 243, 250);
        Font = new Font("Segoe UI", 10F, FontStyle.Regular);

        Label title = new Label();
        title.Text = "زبان راه‌اندازی را انتخاب کنید  /  Choose your setup language";
        title.Font = new Font("Segoe UI", 14F, FontStyle.Bold);
        title.ForeColor = Color.FromArgb(245, 248, 255);
        title.TextAlign = ContentAlignment.MiddleCenter;
        title.SetBounds(24, 34, 432, 46);
        Controls.Add(title);

        Label detail = new Label();
        detail.Text = "زبان همهٔ بخش‌ها و پیام‌های Setup با انتخاب شما تنظیم می‌شود.\r\nThe full setup interface and its messages will use your choice.";
        detail.ForeColor = Color.FromArgb(164, 180, 203);
        detail.TextAlign = ContentAlignment.MiddleCenter;
        detail.SetBounds(30, 92, 420, 58);
        Controls.Add(detail);

        Button persian = MakeLanguageButton("فارسی", 38);
        persian.Click += delegate { UseEnglish = false; DialogResult = DialogResult.OK; Close(); };
        Controls.Add(persian);

        Button english = MakeLanguageButton("English", 250);
        english.Click += delegate { UseEnglish = true; DialogResult = DialogResult.OK; Close(); };
        Controls.Add(english);
        AcceptButton = english;
    }

    private Button MakeLanguageButton(string text, int left)
    {
        Button button = new Button();
        button.Text = text;
        button.SetBounds(left, 184, 192, 48);
        button.FlatStyle = FlatStyle.Flat;
        button.FlatAppearance.BorderSize = 1;
        button.FlatAppearance.BorderColor = Color.FromArgb(62, 177, 154);
        button.BackColor = Color.FromArgb(33, 121, 106);
        button.ForeColor = Color.White;
        button.Font = new Font("Segoe UI", 11F, FontStyle.Bold);
        button.Cursor = Cursors.Hand;
        button.UseVisualStyleBackColor = false;
        button.FlatAppearance.MouseOverBackColor = Color.FromArgb(43, 139, 121);
        return button;
    }
}

internal sealed class SetupForm : Form
{
    private const string ModelName = "Hy-MT3-1.8B-Q8_0";
    private const string ModelFileName = "Hy-MT3-1.8B-Q8_0.gguf";
    private const string ModelUrl = "https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true";
    private const string ExpectedSha256 = "03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8";
    private const long MinimumBytes = 1800000000L;
    private const string OllamaEndpoint = "http://127.0.0.1:11434";
    private const string ExtensionOrigin = "chrome-extension://dldampaeegconaepckacncgffjngkpmp";
    private const string FirefoxAddonId = "tazino-translator@ali.des.ai";

    private readonly bool useEnglish;
    private readonly HttpClient http = new HttpClient();
    private readonly JavaScriptSerializer json = new JavaScriptSerializer();
    private readonly Label connectionValue = new Label();
    private readonly Label connectionDetail = new Label();
    private readonly Label modelValue = new Label();
    private readonly Label originValue = new Label();
    private readonly Label statusValue = new Label();
    private readonly ProgressBar progress = new ProgressBar();
    private readonly Button refreshButton = new Button();
    private readonly Button allowOriginButton = new Button();
    private readonly Button downloadButton = new Button();
    private readonly Button importButton = new Button();
    private readonly Button cancelOperationButton = new Button();
    private readonly Button quickSetupButton = new Button();
    private readonly Button installOllamaButton = new Button();
    private readonly Button manualOllamaButton = new Button();
    private readonly Button startOllamaButton = new Button();
    private readonly Button openBrowserSetupButton = new Button();
    private readonly Button manualGuideButton = new Button();
    private readonly Button chooseBrowserButton = new Button();
    private readonly ComboBox browserSelector = new ComboBox();
    private readonly Label browserState = new Label();
    private readonly Label browserDetail = new Label();
    private readonly Label originState = new Label();
    private readonly Label modelDetail = new Label();
    private readonly List<BrowserOption> detectedBrowsers = new List<BrowserOption>();
    private readonly Dictionary<uint, string> browserCommandLines = new Dictionary<uint, string>();
    private string browserSelectionReason = "";
    private CancellationTokenSource operationCancellation;
    private bool busy;
    private bool connectionCheckInProgress;
    private bool ollamaOnline;
    private bool modelInstalled;
    private bool modelStatusKnown;

    private sealed class BrowserOption
    {
        public string Name;
        public string ExecutablePath;
        public string ExtensionsPage;
        public bool IsFirefox;
        public string Version;
        public bool IsSupported = true;
        public string CompatibilityNote;
        public bool IsRunningProfile;
        public bool HasProfileIdentity;
        public int ProcessId;
        public IntPtr WindowHandle;
        public string ProfileDirectory;
        public string UserDataDirectory;
        public string FirefoxProfileName;
        public string FirefoxProfilePath;

        public override string ToString()
        {
            string profile = IsRunningProfile
                ? (IsFirefox
                    ? (!String.IsNullOrWhiteSpace(FirefoxProfileName) ? FirefoxProfileName
                        : !String.IsNullOrWhiteSpace(FirefoxProfilePath) ? Path.GetFileName(FirefoxProfilePath) : "پروفایل فعال")
                    : (!String.IsNullOrWhiteSpace(ProfileDirectory) ? ProfileDirectory : "Default"))
                : "پروفایل پیش‌فرض";
            string version = String.IsNullOrWhiteSpace(Version) ? "" : " · " + Version;
            return Name + " · " + profile + version + (IsSupported ? "" : " · نسخهٔ پشتیبانی‌نشده");
        }
    }

    private static readonly string[,] EnglishStrings = new string[,]
    {
        { "Ollama نصب است اما اجرا نشده؛ برای شروع، دکمهٔ «باز کردن Ollama» را بزنید و پس از آماده‌شدن دوباره راه‌اندازی پیشنهادی را اجرا کنید.", "Ollama is installed but not running. Choose Open Ollama, wait for it to be ready, then run Recommended setup again." },
        { "در This Firefox روی Load Temporary Add-on بزنید و فایل manifest.json داخل زیرپوشهٔ firefox را انتخاب کنید؛ بارگذاری موقت است.", "In This Firefox, choose Load Temporary Add-on and select manifest.json in the firefox folder. This installation is temporary." },
        { "مرورگر به‌طور خودکار پیدا نشد؛ اگر از نسخهٔ قابل‌حمل یا مسیر سفارشی استفاده می‌کنید، «انتخاب دستی مرورگر» را بزنید.", "No supported browser was detected. Choose another browser to locate a portable or custom installation." },
        { "مدل رسمی Hy-MT3 حدود ۱٫۹۱ گیگابایت دانلود می‌شود و SHA-256 آن پیش از ثبت بررسی خواهد شد. ادامه می‌دهید؟", "The official Hy-MT3 model (about 1.91 GB) will be downloaded and its SHA-256 verified before registration. Continue?" },
        { "پس از Load، مقدار moz-extension:// همین پروفایل را از صفحهٔ راه‌اندازی کپی کنید.", "After loading Tazino, copy this profile's moz-extension:// value from the extension setup page." },
        { "برنامهٔ خط فرمان Ollama پیدا نشد. نصب رسمی Ollama را بررسی و دوباره تلاش کنید.", "The Ollama command-line application was not found. Check the official Ollama installation and try again." },
        { "Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ استخراج‌شدهٔ «", "Enable Developer mode, choose Load unpacked, and select the extracted folder \"" },
        { "فایل اجرایی Chrome، Edge، Brave، Opera، Vivaldi یا Firefox را انتخاب کنید", "Select the Chrome, Edge, Brave, Opera, Vivaldi, or Firefox executable" },
        { "Firefox: پس از بارگذاری، مبدأ را از صفحهٔ راه‌اندازی افزونه کپی کنید.", "Firefox: after loading, copy the origin from the extension's setup page." },
        { "نام مدل در فهرست Ollama ثبت شده است؛ اجرای آزمایشی مدل انجام نمی‌شود.", "The model name is present in Ollama's model list. Setup does not run a test generation." },
        { "اندازهٔ فایل کمتر از مقدار مورد انتظار است؛ احتمالاً دانلود ناقص است.", "The file is smaller than expected and may be incomplete." },
        { "هر مرحله جداگانه قابل اجراست؛ یا راه‌اندازی پیشنهادی را انتخاب کنید.", "Each step is independent. Run recommended setup or handle only what you need." },
        { "وضعیت را بررسی می‌کند و فقط کارهای لازم را به‌ترتیب پیشنهاد می‌دهد.", "Checks the setup status and guides you through only the steps you need." },
        { "مدل پیش‌فرض Hy-MT3 1.8B · دانلود حدود ۱٫۹۱ گیگابایت · بررسی SHA-256", "Default Hy-MT3 1.8B · about 1.91 GB · SHA-256 verified" },
        { "برای نصب، فایل رسمی را دانلود یا نسخهٔ معتبر موجود را انتخاب کنید.", "Download the official model file or import a verified existing copy." },
        { "SHA-256 فایل با مدل رسمی تطبیق ندارد. فایل تغییر داده نشده است.", "The file's SHA-256 does not match the official model. The file was not modified." },
        { "در حال دریافت فایل رسمی مدل؛ این فایل حدود ۱٫۹۱ گیگابایت است.", "Downloading the official model file (about 1.91 GB)." },
        { "فایل دریافت و تأیید شد؛ اکنون آن را در Ollama ثبت می‌کنیم.", "The file was downloaded and verified. Registering it with Ollama now." },
        { "آمادهٔ بررسی؛ وضعیت هر مرحله جداگانه نمایش داده می‌شود.", "Ready. Each step reports its own status." },
        { "مرورگر پیش‌فرض Windows انتخاب شد؛ مرورگر بازی پیدا نشد.", "No open browser window was found. The Windows default browser was selected." },
        { "مرورگر بازی پیدا نشد؛ اولین مرورگر نصب‌شده انتخاب شد.", "No open browser window was found. The first detected installation was selected." },
        { "از فهرست مرورگرهای پیدا‌شده یکی را انتخاب کنید.", "Choose one of the detected browsers." },
        { "مرورگر باز و فعال Windows در اولویت قرار گرفت.", "The active Windows browser window was selected." },
        { "در حال بررسی پاسخ API محلی و فهرست مدل‌ها.", "Checking the local API response and installed model list." },
        { "در حال بررسی اندازه و امضای SHA-256 فایل…", "Verifying the file size and SHA-256…" },
        { "صفحهٔ رسمی دریافت دستی Ollama باز شد.", "The official Ollama download page was opened." },
        { "بازکردن برنامهٔ Ollama ناموفق بود: ", "Could not open the Ollama app: " },
        { "Mozilla Firefox (مسیر انتخاب‌شده)", "Mozilla Firefox (custom path)" },
        { "Microsoft Edge (مسیر انتخاب‌شده)", "Microsoft Edge (custom path)" },
        { "در حال بررسی مرورگرهای نصب‌شده…", "Detecting installed browsers…" },
        { "مدل با موفقیت در Ollama ثبت شد.", "The model was registered with Ollama." },
        { "برنامهٔ Ollama باز نشد.\\r\\n\\r\\n", "The Ollama app could not be opened.\\r\\n\\r\\n" },
        { "Google Chrome (مسیر انتخاب‌شده)", "Google Chrome (custom path)" },
        { "فایل رسمی Hy-MT3 را انتخاب کنید", "Select the official Hy-MT3 file" },
        { "مبدأ Firefox باید دستی ثبت شود", "Firefox origin must be added manually" },
        { "مرورگر در حال اجرا انتخاب شد.", "A running browser was selected." },
        { "۱. مرورگر و بارگذاری افزونه", "1. Browser and extension" },
        { "API محلی Ollama پاسخ می‌دهد", "The local Ollama API is responding" },
        { "تازینو | دستیار راه‌اندازی", "Tazino | Setup Assistant" },
        { "بارگذاری افزونه در مرورگر", "Load extension" },
        { "Vivaldi (مسیر انتخاب‌شده)", "Vivaldi (custom path)" },
        { "مجوز دقیق تازینو ثبت شده", "Tazino origin is configured" },
        { "Brave (مسیر انتخاب‌شده)", "Brave (custom path)" },
        { "Opera (مسیر انتخاب‌شده)", "Opera (custom path)" },
        { "مرورگر انتخاب نشده است", "No browser selected" },
        { "مرورگر Chromium سفارشی", "Custom Chromium browser" },
        { "استفاده از فایل موجود", "Import existing model file" },
        { "دریافت مدل ناموفق بود", "Model download failed" },
        { "خطا در بازکردن Ollama", "Could not open Ollama" },
        { "۳. مجوز اتصال تازینو", "3. Tazino access" },
        { "وضعیت مدل نامشخص است", "Model status unknown" },
        { "راهنمای مجوز Firefox", "Firefox permission guide" },
        { "راه‌اندازی پیشنهادی", "Recommended setup" },
        { "انتخاب مرورگر دیگر…", "Choose another browser…" },
        { "Firefox شناسایی شد", "Firefox detected" },
        { "نصب Ollama کامل شد", "Ollama installation completed" },
        { "تنظیم مجوز Firefox", "Configure Firefox permission" },
        { "فایل مدل پیدا نشد.", "The model file was not found." },
        { "نصب خودکار Ollama", "Install Ollama" },
        { "مرورگر شناسایی شد", "Browser detected" },
        { "» را انتخاب کنید.", "\"." },
        { "خطا در نصب Ollama", "Ollama installation error" },
        { "عملیات کامل نشد: ", "The operation did not complete: " },
        { "راهنمای نصب دستی", "Manual installation guide" },
        { "تنظیم مجوز اتصال", "Configure access" },
        { "دانلود و نصب مدل", "Download and install model" },
        { "API پاسخ نمی‌دهد", "API is not responding" },
        { "تأیید دریافت مدل", "Confirm model download" },
        { "بررسی نصب Ollama", "Check Ollama installation" },
        { "۲. سرویس Ollama", "2. Ollama service" },
        { "باز کردن Ollama", "Open Ollama" },
        { "هنوز بررسی نشده", "Not checked yet" },
        { "مدل ثبت شده است", "Model is installed" },
        { "در حال بررسی…", "Checking…" },
        { "نیازمند اقدام", "Action required" },
        { "دسترسی Ollama", "Ollama access" },
        { "بررسی دوباره", "Refresh status" },
        { "۴. مدل ترجمه", "4. Translation model" },
        { "API فعال است", "API is responding" },
        { "وضعیت نامشخص", "Unknown status" },
        { "مدل نصب نیست", "Model is not installed" },
        { "نصب کامل نشد", "Installation failed" },
        { "دریافت مدل: ", "Model download: " },
        { "بازبینی مجوز", "Review permission" },
        { "در حال لغو…", "Cancelling…" },
        { "لغو عملیات", "Cancel operation" },
        { "شروع سریع", "Quick setup" },
        { "نصب دستی", "Manual download" },
        { "فقط مبدأ همین افزونه به تنظیمات کاربر افزوده می‌شود؛ مقدارهای قبلی حفظ می‌شوند.", "Only this extension's origin is added to your user settings; existing values are preserved." },
        { "در حال بررسی API محلی و نسخهٔ Ollama…", "Checking the local Ollama API and Ollama version…" },
        { "ابتدا پاسخ API محلی Ollama بررسی می‌شود.", "First, Setup checks the local Ollama API response." },
        { "پس از دسترسی به API، فقط ثبت نام دقیق مدل در فهرست Ollama بررسی می‌شود.", "Once the API is available, Setup checks whether the exact model name is registered in Ollama." },
        { "پروفایل فعال", "active profile" },
        { "پروفایل پیش‌فرض", "default profile" },
        { "نسخهٔ پشتیبانی‌نشده", "unsupported version" },
        { "نسخهٔ Chrome باید ۱۱۹ یا جدیدتر باشد.", "Chrome 119 or later is required." },
        { "نسخهٔ Firefox باید ۱۲۸ یا جدیدتر باشد.", "Firefox 128 or later is required." },
        { "مرورگر بازِ نزدیک به پنجرهٔ فعال Windows و همان پروفایل در اولویت قرار گرفت.", "The supported browser nearest the active Setup window was prioritized, using its detected profile." },
        { "مرورگر باز و قابل‌استفاده انتخاب شد.", "A running supported browser was selected." },
        { "مرورگر پیش‌فرض پشتیبانی‌شدهٔ Windows انتخاب شد؛ هیچ مرورگر پشتیبانی‌شده‌ای باز نبود.", "No supported browser was open, so the supported Windows default browser was selected." },
        { "مرورگر پیش‌فرض پشتیبانی نمی‌شود؛ اولین مرورگر پشتیبانی‌شدهٔ نصب‌شده انتخاب شد.", "The Windows default browser is not supported, so the first supported installed browser was selected." },
        { "مرورگر نصب‌شده پیدا شد، اما نسخهٔ آن با حداقل نسخهٔ پشتیبانی‌شده سازگار نیست.", "An installed browser was found, but its version is below the supported minimum." }
    };

    private string Localize(string value)
    {
        if (!useEnglish || String.IsNullOrEmpty(value)) return value;
        for (int i = 0; i < EnglishStrings.GetLength(0); i++)
            value = value.Replace(EnglishStrings[i, 0], EnglishStrings[i, 1]);
        return value;
    }

    private void ApplyLanguageToControls(Control parent)
    {
        parent.Text = Localize(parent.Text);
        foreach (Control child in parent.Controls)
        {
            if (child != originValue) child.RightToLeft = useEnglish ? RightToLeft.No : RightToLeft.Yes;
            Label label = child as Label;
            if (label != null && label.TextAlign == ContentAlignment.MiddleRight && useEnglish)
                label.TextAlign = ContentAlignment.MiddleLeft;
            ApplyLanguageToControls(child);
        }
        originValue.RightToLeft = useEnglish ? RightToLeft.No : RightToLeft.Yes;
    }

    public SetupForm(bool english)
    {
        useEnglish = english;
        Text = "Tazino Setup";
        StartPosition = FormStartPosition.CenterScreen;
        Rectangle workArea = Screen.PrimaryScreen == null ? new Rectangle(0, 0, 1024, 768) : Screen.PrimaryScreen.WorkingArea;
        int windowWidth = Math.Min(840, Math.Max(776, workArea.Width - 24));
        int windowHeight = Math.Min(880, Math.Max(560, workArea.Height - 24));
        MinimumSize = new Size(776, 560);
        Size = new Size(windowWidth, windowHeight);
        ClientSize = new Size(Math.Max(760, windowWidth - 16), Math.Max(520, windowHeight - 40));
        BackColor = Color.FromArgb(15, 20, 32);
        ForeColor = Color.FromArgb(232, 238, 248);
        Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
        RightToLeft = useEnglish ? RightToLeft.No : RightToLeft.Yes;
        RightToLeftLayout = !useEnglish;
        FormBorderStyle = FormBorderStyle.Sizable;
        MaximizeBox = true;

        http.Timeout = TimeSpan.FromHours(4.5);

        BuildInterface();
        ApplyLanguageToControls(this);
        Load += async delegate { await RefreshConnectionAsync(); };
        FormClosing += delegate(object sender, FormClosingEventArgs e)
        {
            if (busy || connectionCheckInProgress)
            {
                e.Cancel = true;
                if (busy)
                {
                    CancelCurrentOperation();
                    SetStatus("درخواست بستن ثبت شد؛ عملیات در حال توقف است. پس از پایان، دوباره پنجره را ببندید.");
                }
                else
                {
                    SetStatus("بررسی اتصال هنوز در حال انجام است؛ پس از پایان دوباره پنجره را ببندید.");
                }
                return;
            }
            http.Dispose();
        };
    }

    private void BuildInterface()
    {
        DetectBrowsers();

        Panel header = new Panel();
        header.SetBounds(0, 0, ClientSize.Width, 86);
        header.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        header.BackColor = Color.FromArgb(20, 28, 44);
        Controls.Add(header);
        PictureBox logo = new PictureBox();
        logo.SizeMode = PictureBoxSizeMode.Zoom;
        logo.BackColor = Color.Transparent;
        logo.SetBounds(18, 12, 58, 58);
        header.Controls.Add(logo);
        string logoPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "assets", "icons", "icon128.png");
        if (File.Exists(logoPath))
        {
            try
            {
                using (FileStream logoStream = File.OpenRead(logoPath))
                using (Image sourceImage = Image.FromStream(logoStream)) logo.Image = new Bitmap(sourceImage);
            }
            catch { logo.Visible = false; }
        }
        else logo.Visible = false;

        Label title = new Label();
        title.Text = "تازینو | دستیار راه‌اندازی";
        title.Font = new Font("Segoe UI", 17F, FontStyle.Bold);
        title.ForeColor = Color.FromArgb(243, 247, 255);
        title.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        title.SetBounds(92, 8, 708, 36);
        header.Controls.Add(title);
        Label caption = new Label();
        caption.Text = "هر مرحله جداگانه قابل اجراست؛ یا راه‌اندازی پیشنهادی را انتخاب کنید.";
        caption.ForeColor = Color.FromArgb(157, 174, 197);
        caption.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        caption.SetBounds(92, 46, 708, 24);
        header.Controls.Add(caption);

        Panel workspace = new Panel();
        workspace.SetBounds(0, 86, ClientSize.Width, ClientSize.Height - 144);
        workspace.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
        workspace.AutoScroll = true;
        workspace.BackColor = BackColor;
        Controls.Add(workspace);

        int cardWidth = Math.Max(780, ClientSize.Width - 44);
        Panel quickCard = CreateCard(64);
        quickCard.SetBounds(12, 10, cardWidth, 64);
        quickCard.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        quickCard.BackColor = Color.FromArgb(35, 40, 53);
        workspace.Controls.Add(quickCard);
        Label quickTitle = new Label();
        quickTitle.Text = "شروع سریع";
        quickTitle.Font = new Font(Font, FontStyle.Bold);
        quickTitle.ForeColor = Color.FromArgb(243, 247, 255);
        quickTitle.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        quickTitle.SetBounds(205, 8, 555, 22);
        quickCard.Controls.Add(quickTitle);
        Label quickInfo = new Label();
        quickInfo.Text = "وضعیت را بررسی می‌کند و فقط کارهای لازم را به‌ترتیب پیشنهاد می‌دهد.";
        quickInfo.ForeColor = Color.FromArgb(178, 194, 216);
        quickInfo.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        quickInfo.SetBounds(205, 31, 555, 22);
        quickCard.Controls.Add(quickInfo);
        quickSetupButton.Text = "راه‌اندازی پیشنهادی";
        StyleButton(quickSetupButton, true);
        quickSetupButton.SetBounds(16, 13, 176, 38);
        quickSetupButton.Click += async delegate { await RunQuickSetupAsync(); };
        quickCard.Controls.Add(quickSetupButton);

        Panel browserCard = CreateCard(150);
        browserCard.SetBounds(12, 84, cardWidth, 150);
        browserCard.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        workspace.Controls.Add(browserCard);
        AddCardTitle(browserCard, "۱. مرورگر و بارگذاری افزونه", 10);
        browserSelector.DropDownStyle = ComboBoxStyle.DropDownList;
        browserSelector.SetBounds(18, 42, 300, 30);
        browserSelector.SelectedIndexChanged += delegate { UpdateBrowserStatus(); UpdateOriginIndicator(); UpdateControls(); };
        browserCard.Controls.Add(browserSelector);
        browserState.SetBounds(338, 42, 420, 28);
        browserState.TextAlign = ContentAlignment.MiddleCenter;
        browserCard.Controls.Add(browserState);
        browserDetail.Text = "در حال بررسی مرورگرهای نصب‌شده…";
        browserDetail.ForeColor = Color.FromArgb(165, 179, 199);
        browserDetail.AutoSize = false;
        browserDetail.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        browserDetail.SetBounds(18, 74, 740, 32);
        browserCard.Controls.Add(browserDetail);
        openBrowserSetupButton.Text = "بارگذاری افزونه در مرورگر";
        StyleButton(openBrowserSetupButton, true);
        openBrowserSetupButton.SetBounds(18, 112, 236, 28);
        openBrowserSetupButton.Click += delegate { OpenBrowserSetup(); };
        browserCard.Controls.Add(openBrowserSetupButton);

        chooseBrowserButton.Text = "انتخاب مرورگر دیگر…";
        StyleButton(chooseBrowserButton, false);
        chooseBrowserButton.SetBounds(264, 112, 236, 28);
        chooseBrowserButton.Click += delegate { ChooseBrowserExecutable(); };
        browserCard.Controls.Add(chooseBrowserButton);

        manualGuideButton.Text = "راهنمای نصب دستی";
        StyleButton(manualGuideButton, false);
        manualGuideButton.SetBounds(510, 112, 248, 28);
        manualGuideButton.Click += delegate { OpenManualGuide(); };
        browserCard.Controls.Add(manualGuideButton);

        Panel connectionCard = CreateCard(122);
        connectionCard.SetBounds(12, 244, cardWidth, 122);
        connectionCard.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        workspace.Controls.Add(connectionCard);
        AddCardTitle(connectionCard, "۲. سرویس Ollama", 10);
        connectionValue.SetBounds(18, 40, 176, 30);
        connectionValue.TextAlign = ContentAlignment.MiddleCenter;
        connectionCard.Controls.Add(connectionValue);
        connectionDetail.Text = "در حال بررسی API محلی و نسخهٔ Ollama…";
        connectionDetail.ForeColor = Color.FromArgb(165, 179, 199);
        connectionDetail.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        connectionDetail.SetBounds(208, 38, 390, 52);
        connectionCard.Controls.Add(connectionDetail);
        refreshButton.Text = "بررسی دوباره";
        StyleButton(refreshButton, false);
        refreshButton.SetBounds(614, 38, 144, 32);
        refreshButton.Click += async delegate { await RefreshConnectionAsync(); };
        connectionCard.Controls.Add(refreshButton);
        installOllamaButton.Text = "نصب خودکار Ollama";
        StyleButton(installOllamaButton, true);
        installOllamaButton.SetBounds(18, 86, 184, 28);
        installOllamaButton.Click += async delegate { await InstallOllamaAsync(); };
        connectionCard.Controls.Add(installOllamaButton);
        startOllamaButton.Text = "باز کردن Ollama";
        StyleButton(startOllamaButton, true);
        startOllamaButton.SetBounds(210, 86, 176, 28);
        startOllamaButton.Click += async delegate { await OpenOllamaAppAsync(); };
        connectionCard.Controls.Add(startOllamaButton);
        manualOllamaButton.Text = "نصب دستی";
        StyleButton(manualOllamaButton, false);
        manualOllamaButton.SetBounds(394, 86, 130, 28);
        manualOllamaButton.Click += delegate { OpenOllamaManualDownload(); };
        connectionCard.Controls.Add(manualOllamaButton);

        Panel accessCard = CreateCard(116);
        accessCard.SetBounds(12, 376, cardWidth, 116);
        accessCard.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        workspace.Controls.Add(accessCard);
        AddCardTitle(accessCard, "۳. مجوز اتصال تازینو", 10);
        originState.SetBounds(18, 40, 176, 28);
        originState.TextAlign = ContentAlignment.MiddleCenter;
        accessCard.Controls.Add(originState);
        Label accessInfo = new Label();
        accessInfo.Text = "فقط مبدأ همین افزونه به تنظیمات کاربر افزوده می‌شود؛ مقدارهای قبلی حفظ می‌شوند.";
        accessInfo.ForeColor = Color.FromArgb(165, 179, 199);
        accessInfo.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        accessInfo.SetBounds(208, 36, 390, 35);
        accessCard.Controls.Add(accessInfo);
        originValue.Text = ExtensionOrigin;
        originValue.Font = new Font("Consolas", 8.5F, FontStyle.Regular);
        originValue.ForeColor = Color.FromArgb(129, 199, 255);
        originValue.TextAlign = ContentAlignment.MiddleLeft;
        originValue.RightToLeft = RightToLeft.No;
        originValue.SetBounds(18, 80, 580, 20);
        accessCard.Controls.Add(originValue);
        allowOriginButton.Text = "تنظیم مجوز اتصال";
        StyleButton(allowOriginButton, true);
        allowOriginButton.SetBounds(614, 38, 144, 32);
        allowOriginButton.Click += delegate { ConfigureSelectedBrowserOrigin(); };
        accessCard.Controls.Add(allowOriginButton);
        Label originHint = new Label();
        originHint.Text = "Firefox: پس از بارگذاری، مبدأ را از صفحهٔ راه‌اندازی افزونه کپی کنید.";
        originHint.ForeColor = Color.FromArgb(165, 179, 199);
        originHint.TextAlign = ContentAlignment.MiddleRight;
        originHint.SetBounds(614, 76, 144, 34);
        accessCard.Controls.Add(originHint);

        Panel modelCard = CreateCard(172);
        modelCard.SetBounds(12, 506, cardWidth, 172);
        modelCard.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        workspace.Controls.Add(modelCard);
        AddCardTitle(modelCard, "۴. مدل ترجمه", 10);
        modelValue.SetBounds(18, 40, 176, 30);
        modelValue.TextAlign = ContentAlignment.MiddleCenter;
        modelCard.Controls.Add(modelValue);
        modelDetail.Text = "مدل پیش‌فرض Hy-MT3 1.8B · دانلود حدود ۱٫۹۱ گیگابایت · بررسی SHA-256";
        modelDetail.ForeColor = Color.FromArgb(165, 179, 199);
        modelDetail.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        modelDetail.SetBounds(208, 38, 550, 32);
        modelCard.Controls.Add(modelDetail);
        progress.SetBounds(18, 82, 740, 12);
        progress.Style = ProgressBarStyle.Continuous;
        progress.Value = 0;
        modelCard.Controls.Add(progress);
        downloadButton.Text = "دانلود و نصب مدل";
        StyleButton(downloadButton, true);
        downloadButton.SetBounds(18, 112, 360, 38);
        downloadButton.Click += async delegate { await DownloadAndInstallAsync(); };
        modelCard.Controls.Add(downloadButton);
        importButton.Text = "استفاده از فایل موجود";
        StyleButton(importButton, false);
        importButton.SetBounds(388, 112, 360, 38);
        importButton.Click += async delegate { await ImportExistingAsync(); };
        modelCard.Controls.Add(importButton);
        Panel footer = new Panel();
        footer.SetBounds(0, ClientSize.Height - 58, ClientSize.Width, 58);
        footer.Anchor = AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
        footer.BackColor = Color.FromArgb(20, 28, 44);
        Controls.Add(footer);
        SetIndicator(connectionValue, "هنوز بررسی نشده", 3);
        SetIndicator(originState, "هنوز بررسی نشده", 3);
        SetIndicator(modelValue, "هنوز بررسی نشده", 3);
        connectionDetail.Text = "ابتدا پاسخ API محلی Ollama بررسی می‌شود.";
        modelDetail.Text = "پس از دسترسی به API، فقط ثبت نام دقیق مدل در فهرست Ollama بررسی می‌شود.";
        statusValue.Text = "آمادهٔ بررسی؛ وضعیت هر مرحله جداگانه نمایش داده می‌شود.";
        statusValue.ForeColor = Color.FromArgb(218, 228, 241);
        statusValue.TextAlign = ContentAlignment.MiddleRight;
        statusValue.SetBounds(18, 10, Math.Max(300, footer.ClientSize.Width - 250), 36);
        statusValue.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        footer.Controls.Add(statusValue);
        cancelOperationButton.Text = "لغو عملیات";
        StyleButton(cancelOperationButton, false);
        cancelOperationButton.SetBounds(Math.Max(18, footer.ClientSize.Width - 216), 10, 198, 36);
        cancelOperationButton.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        cancelOperationButton.Visible = false;
        cancelOperationButton.Click += delegate { CancelCurrentOperation(); };
        footer.Controls.Add(cancelOperationButton);

        UpdateBrowserStatus();
        UpdateControls();
    }

    private void SetIndicator(Label label, string text, int state)
    {
        string prefix = state == 1 ? "✓ " : state == 2 ? "! " : state == 3 ? "i " : "× ";
        label.Text = prefix + Localize(text);
        label.Font = new Font(Font, FontStyle.Bold);
        label.BorderStyle = BorderStyle.FixedSingle;
        label.BackColor = state == 1 ? Color.FromArgb(24, 91, 66)
            : state == 2 ? Color.FromArgb(105, 75, 24)
            : state == 3 ? Color.FromArgb(34, 63, 98)
            : Color.FromArgb(104, 40, 48);
        label.ForeColor = state == 1 ? Color.FromArgb(222, 255, 232)
            : state == 2 ? Color.FromArgb(255, 244, 202)
            : state == 3 ? Color.FromArgb(222, 239, 255)
            : Color.FromArgb(255, 224, 224);
    }

    private void UpdateBrowserStatus()
    {
        BrowserOption selected = browserSelector.SelectedItem as BrowserOption;
        if (selected == null)
        {
            SetIndicator(browserState, "مرورگر انتخاب نشده است", 2);
            browserDetail.Text = Localize(detectedBrowsers.Count == 0
                ? "مرورگر به‌طور خودکار پیدا نشد؛ اگر از نسخهٔ قابل‌حمل یا مسیر سفارشی استفاده می‌کنید، «انتخاب دستی مرورگر» را بزنید."
                : "از فهرست مرورگرهای پیدا‌شده یکی را انتخاب کنید.");
            return;
        }

        if (!selected.IsSupported)
        {
            SetIndicator(browserState, "نسخهٔ پشتیبانی‌نشده", 2);
            browserDetail.Text = Localize(selected.ToString() + " · " + selected.CompatibilityNote);
            return;
        }

        SetIndicator(browserState, selected.IsFirefox ? "Firefox شناسایی شد" : "مرورگر شناسایی شد", 1);
        string packageFolder = GetPackageFolderName();
        string nextAction = selected.IsFirefox
            ? "در This Firefox روی Load Temporary Add-on بزنید و فایل manifest.json داخل زیرپوشهٔ firefox را خودتان انتخاب کنید؛ بارگذاری موقت است."
            : "Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ استخراج‌شدهٔ «" + packageFolder + "» را خودتان انتخاب کنید.";
        browserDetail.Text = Localize(selected.ToString() + " · " + browserSelectionReason + " " + nextAction);
    }

    private Panel CreateCard(int height)
    {
        Panel panel = new Panel();
        panel.Height = height;
        panel.BackColor = Color.FromArgb(25, 34, 52);
        panel.BorderStyle = BorderStyle.FixedSingle;
        return panel;
    }

    private void AddCardTitle(Panel parent, string text, int top)
    {
        Label title = new Label();
        title.Text = text;
        title.Font = new Font(Font, FontStyle.Bold);
        title.ForeColor = Color.FromArgb(230, 238, 250);
        title.TextAlign = useEnglish ? ContentAlignment.MiddleLeft : ContentAlignment.MiddleRight;
        title.SetBounds(18, top, 672, 24);
        title.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
        parent.Controls.Add(title);
    }

    private void StyleButton(Button button, bool primary)
    {
        button.FlatStyle = FlatStyle.Flat;
        button.FlatAppearance.BorderSize = 1;
        button.FlatAppearance.BorderColor = primary
            ? Color.FromArgb(62, 177, 154)
            : Color.FromArgb(64, 82, 108);
        button.BackColor = primary
            ? Color.FromArgb(33, 121, 106)
            : Color.FromArgb(35, 48, 69);
        button.ForeColor = Color.FromArgb(245, 249, 255);
        button.Cursor = Cursors.Hand;
        button.UseVisualStyleBackColor = false;
        button.FlatAppearance.MouseOverBackColor = primary
            ? Color.FromArgb(43, 139, 121)
            : Color.FromArgb(48, 64, 88);
        button.FlatAppearance.MouseDownBackColor = primary
            ? Color.FromArgb(27, 104, 91)
            : Color.FromArgb(29, 40, 58);
        button.Font = new Font(Font, FontStyle.Bold);
    }

    private DialogResult ShowMessage(string message, string title, MessageBoxButtons buttons, MessageBoxIcon icon)
    {
        return System.Windows.Forms.MessageBox.Show(this,  Localize(message), Localize(title), buttons, icon);
    }

    private DialogResult ShowMessage(string message, string title, MessageBoxButtons buttons, MessageBoxIcon icon, MessageBoxDefaultButton defaultButton)
    {
        return System.Windows.Forms.MessageBox.Show(this,  Localize(message), Localize(title), buttons, icon, defaultButton);
    }

    private void SetStatus(string message)
    {
        statusValue.Text = Localize(message);
        statusValue.Refresh();
    }

    private void SetBusy(bool value, string message)
    {
        if (value && !busy)
        {
            operationCancellation = new CancellationTokenSource();
            cancelOperationButton.Text = "لغو عملیات";
        }
        else if (!value)
        {
            if (operationCancellation != null)
            {
                operationCancellation.Dispose();
                operationCancellation = null;
            }
        }

        busy = value;
        progress.Style = value ? ProgressBarStyle.Marquee : ProgressBarStyle.Continuous;
        if (!value) progress.Value = 0;
        SetStatus(message);
        UpdateControls();
    }

    private void CancelCurrentOperation()
    {
        if (!busy || operationCancellation == null || operationCancellation.IsCancellationRequested) return;
        operationCancellation.Cancel();
        cancelOperationButton.Text = "در حال لغو…";
        SetStatus("درخواست لغو ثبت شد؛ در حال توقف امن عملیات و پاک‌کردن فایل موقت…");
        UpdateControls();
    }

    private void UpdateControls()
    {
        bool operationActive = busy || connectionCheckInProgress;
        refreshButton.Enabled = !operationActive;
        BrowserOption selectedBrowser = browserSelector.SelectedItem as BrowserOption;
        allowOriginButton.Enabled = !operationActive;
        browserSelector.Enabled = !operationActive && detectedBrowsers.Count > 0;
        openBrowserSetupButton.Enabled = !operationActive && selectedBrowser != null && selectedBrowser.IsSupported;
        manualGuideButton.Enabled = !operationActive;
        chooseBrowserButton.Visible = true;
        chooseBrowserButton.Enabled = !operationActive;
        quickSetupButton.Enabled = !operationActive;
        installOllamaButton.Enabled = !operationActive;
        manualOllamaButton.Enabled = !operationActive;
        startOllamaButton.Enabled = !operationActive && !String.IsNullOrEmpty(FindOllamaApplication());
        downloadButton.Enabled = !operationActive && ollamaOnline && modelStatusKnown && !modelInstalled;
        importButton.Enabled = !operationActive && ollamaOnline && modelStatusKnown && !modelInstalled;
        cancelOperationButton.Visible = busy;
        cancelOperationButton.Enabled = busy && operationCancellation != null && !operationCancellation.IsCancellationRequested;
    }

    private async Task RefreshConnectionAsync()
    {
        if (busy || connectionCheckInProgress) return;
        connectionCheckInProgress = true;
        UpdateControls();
        SetIndicator(connectionValue, "در حال بررسی…", 3);
        connectionDetail.Text = "در حال بررسی پاسخ API محلی و فهرست مدل‌ها.";
        bool apiResponded = false;
        try
        {
            string versionJson = await GetApiTextAsync("/api/version", 8000);
            apiResponded = true;
            string version = ReadVersion(versionJson);
            List<string> models = await GetModelsAsync();
            ollamaOnline = true;
            modelInstalled = models.Any(name => NormalizeModelName(name) == NormalizeModelName(ModelName));
            modelStatusKnown = true;
            BrowserOption selectedBrowser = browserSelector.SelectedItem as BrowserOption;
            bool firefoxOriginNeedsManualCheck = selectedBrowser != null && selectedBrowser.IsFirefox;
            bool originConfigured = !firefoxOriginNeedsManualCheck && IsExtensionOriginConfigured();

            SetIndicator(connectionValue, "API فعال است", 1);
            connectionDetail.Text = Localize("API محلی Ollama پاسخ می‌دهد") + (String.IsNullOrEmpty(version) ? "." : " · " + Localize("نسخه") + " " + version + ".");
            UpdateOriginIndicator();
            SetIndicator(modelValue, modelInstalled ? "مدل ثبت شده است" : "مدل نصب نیست", modelInstalled ? 1 : 2);
            modelDetail.Text = Localize(modelInstalled
                ? "نام مدل در فهرست Ollama ثبت شده است؛ اجرای آزمایشی مدل انجام نمی‌شود."
                : "برای نصب، فایل رسمی را دانلود یا نسخهٔ معتبر موجود را انتخاب کنید.");
            SetStatus(firefoxOriginNeedsManualCheck
                ? (modelInstalled
                    ? "API و مدل Ollama آماده‌اند؛ مجوز مبدأ همین پروفایل Firefox را طبق راهنما دستی ثبت و بررسی کنید."
                    : "API Ollama فعال است؛ مدل نصب نشده و مجوز مبدأ Firefox نیز باید جداگانه تنظیم شود.")
                : !originConfigured
                    ? "Ollama فعال است؛ مجوز اتصال تازینو هنوز ثبت نشده است."
                    : modelInstalled
                        ? "Ollama، مجوز اتصال و مدل آماده‌اند. حالا صفحهٔ افزونه‌ها را باز کنید."
                        : "Ollama و مجوز اتصال آماده‌اند؛ مدل ترجمه هنوز نصب نشده است.");
        }
        catch (Exception ex)
        {
            modelStatusKnown = false;
            UpdateOriginIndicator();
            if (apiResponded)
            {
                ollamaOnline = true;
                SetIndicator(connectionValue, "API فعال است", 1);
                connectionDetail.Text = "API پاسخ می‌دهد، اما فهرست مدل‌ها خوانده نشد.";
                SetIndicator(modelValue, "وضعیت نامشخص", 2);
                modelDetail.Text = "بررسی مدل کامل نشد؛ اتصال API را حفظ کنید و دوباره وضعیت را بررسی کنید.";
                SetStatus("Ollama پاسخ می‌دهد، اما خواندن فهرست مدل‌ها ناموفق بود: " + ex.Message);
            }
            else
            {
                ollamaOnline = false;
                modelInstalled = false;
                SetIndicator(connectionValue, "API پاسخ نمی‌دهد", 2);
                connectionDetail.Text = "سرویس محلی در دسترس نیست. می‌توانید آن را اجرا کنید یا نسخهٔ رسمی را دریافت کنید.";
                SetIndicator(modelValue, "وضعیت نامشخص", 2);
                modelDetail.Text = "برای بررسی مدل، ابتدا API محلی Ollama باید در دسترس باشد.";
                SetStatus("بررسی API محلی کامل نشد: " + ex.Message);
            }
        }
        finally
        {
            connectionCheckInProgress = false;
            UpdateControls();
        }
    }

    private void DetectBrowsers()
    {
        detectedBrowsers.Clear();
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);

        AddDetectedBrowser("Google Chrome", "chrome.exe", "chrome://extensions/",
            JoinPath(local, "Google", "Chrome", "Application", "chrome.exe"),
            JoinPath(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
            JoinPath(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"));
        AddDetectedBrowser("Microsoft Edge", "msedge.exe", "edge://extensions/",
            JoinPath(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
            JoinPath(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
            JoinPath(local, "Microsoft", "Edge", "Application", "msedge.exe"));
        AddDetectedBrowser("Brave", "brave.exe", "brave://extensions/",
            JoinPath(local, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
            JoinPath(programFiles, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
            JoinPath(programFilesX86, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"));
        AddDetectedBrowser("Opera", "opera.exe", "opera://extensions/",
            JoinPath(local, "Programs", "Opera", "launcher.exe"),
            JoinPath(local, "Programs", "Opera", "opera.exe"),
            JoinPath(programFiles, "Opera", "launcher.exe"),
            JoinPath(programFiles, "Opera", "opera.exe"),
            JoinPath(programFilesX86, "Opera", "launcher.exe"),
            JoinPath(programFilesX86, "Opera", "opera.exe"));
        AddDetectedBrowser("Vivaldi", "vivaldi.exe", "vivaldi://extensions/",
            JoinPath(local, "Vivaldi", "Application", "vivaldi.exe"),
            JoinPath(programFiles, "Vivaldi", "Application", "vivaldi.exe"),
            JoinPath(programFilesX86, "Vivaldi", "Application", "vivaldi.exe"));
        AddDetectedBrowser("Mozilla Firefox", "firefox.exe", "about:debugging#/runtime/this-firefox",
            new string[] {
                JoinPath(local, "Programs", "Mozilla Firefox", "firefox.exe"),
                JoinPath(programFiles, "Mozilla Firefox", "firefox.exe"),
                JoinPath(programFilesX86, "Mozilla Firefox", "firefox.exe")
            }, true);

        if (detectedBrowsers.Count == 0)
        {
            browserSelector.Items.Clear();
            browserSelectionReason = "";
            UpdateBrowserStatus();
            return;
        }

        // Capture the foreground browser before adding profile-specific runtime entries.
        BrowserOption foreground = FindForegroundBrowserOption();
        List<BrowserOption> runningProfiles = FindRunningBrowserOptions();
        foreach (BrowserOption running in runningProfiles)
        {
            string key = GetBrowserOptionKey(running);
            if (!detectedBrowsers.Any(item => item.IsRunningProfile &&
                String.Equals(GetBrowserOptionKey(item), key, StringComparison.OrdinalIgnoreCase)))
                detectedBrowsers.Add(running);
        }

        BrowserOption preferred = null;
        if (foreground != null)
        {
            preferred = detectedBrowsers.FirstOrDefault(item =>
                String.Equals(GetBrowserOptionKey(item), GetBrowserOptionKey(foreground), StringComparison.OrdinalIgnoreCase));
            browserSelectionReason = "مرورگر بازِ نزدیک به پنجرهٔ فعال Windows و همان پروفایل در اولویت قرار گرفت.";
        }
        else if (runningProfiles.Count > 0)
        {
            preferred = detectedBrowsers.FirstOrDefault(item =>
                String.Equals(GetBrowserOptionKey(item), GetBrowserOptionKey(runningProfiles[0]), StringComparison.OrdinalIgnoreCase));
            browserSelectionReason = "مرورگر باز و قابل‌استفاده انتخاب شد.";
        }
        else
        {
            preferred = FindDefaultBrowserOption();
            browserSelectionReason = preferred != null
                ? "مرورگر پیش‌فرض پشتیبانی‌شدهٔ Windows انتخاب شد؛ هیچ مرورگر پشتیبانی‌شده‌ای باز نبود."
                : "مرورگر پیش‌فرض پشتیبانی نمی‌شود؛ اولین مرورگر پشتیبانی‌شدهٔ نصب‌شده انتخاب شد.";
        }

        if (preferred == null)
            preferred = detectedBrowsers.FirstOrDefault(item => item.IsSupported && !item.IsRunningProfile);
        if (preferred == null && detectedBrowsers.Count > 0)
        {
            preferred = detectedBrowsers[0];
            browserSelectionReason = "مرورگر نصب‌شده پیدا شد، اما نسخهٔ آن با حداقل نسخهٔ پشتیبانی‌شده سازگار نیست.";
        }

        browserSelector.Items.Clear();
        foreach (BrowserOption option in detectedBrowsers) browserSelector.Items.Add(option);
        if (preferred != null)
        {
            string preferredKey = GetBrowserOptionKey(preferred);
            browserSelector.SelectedIndex = detectedBrowsers.FindIndex(item =>
                String.Equals(GetBrowserOptionKey(item), preferredKey, StringComparison.OrdinalIgnoreCase));
        }
        UpdateBrowserStatus();
    }

    private BrowserOption FindDefaultBrowserOption()
    {
        string progId = "";
        string[] paths = new string[]
        {
            @"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice",
            @"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice"
        };
        foreach (string keyPath in paths)
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(keyPath))
                {
                    if (key == null) continue;
                    progId = Convert.ToString(key.GetValue("ProgId")) ?? "";
                    if (!String.IsNullOrWhiteSpace(progId)) break;
                }
            }
            catch { }
        }
        if (String.IsNullOrWhiteSpace(progId)) return null;
        string token = progId.ToLowerInvariant();
        string browserName = token.Contains("firefox") ? "Mozilla Firefox"
            : token.Contains("msedge") || token.Contains("edge") ? "Microsoft Edge"
            : token.Contains("brave") ? "Brave"
            : token.Contains("opera") ? "Opera"
            : token.Contains("vivaldi") ? "Vivaldi"
            : token.Contains("chrome") ? "Google Chrome"
            : null;
        return browserName == null ? null : detectedBrowsers.FirstOrDefault(item =>
            !item.IsRunningProfile && item.IsSupported &&
            String.Equals(item.Name, browserName, StringComparison.OrdinalIgnoreCase));
    }

    private BrowserOption FindForegroundBrowserOption()
    {
        try
        {
            BrowserOption foregroundBrowser = FindBrowserForWindow(GetForegroundWindow());
            if (foregroundBrowser != null) return foregroundBrowser;

            // The setup window may be foreground after launch. Walk the visible-window Z-order
            // so the browser that was open immediately behind Setup is preferred.
            IntPtr window = GetTopWindow(IntPtr.Zero);
            HashSet<IntPtr> visited = new HashSet<IntPtr>();
            int inspected = 0;
            while (window != IntPtr.Zero && inspected < 512 && visited.Add(window))
            {
                BrowserOption candidate = FindBrowserForWindow(window);
                if (candidate != null) return candidate;
                window = GetWindow(window, GW_HWNDNEXT);
                inspected++;
            }
        }
        catch { }
        return null;
    }

    private BrowserOption FindBrowserForWindow(IntPtr windowHandle)
    {
        return FindBrowserForWindow(windowHandle, false);
    }

    private BrowserOption FindBrowserForWindow(IntPtr windowHandle, bool includeMinimized)
    {
        if (windowHandle == IntPtr.Zero) return null;
        try
        {
            if (!IsWindowVisible(windowHandle) || (!includeMinimized && IsIconic(windowHandle))) return null;
            uint processId;
            if (GetWindowThreadProcessId(windowHandle, out processId) == 0 || processId == 0) return null;

            using (Process process = Process.GetProcessById((int)processId))
            {
                string processName = process.ProcessName;
                BrowserOption installed = detectedBrowsers.FirstOrDefault(option =>
                {
                    if (option.IsRunningProfile || !option.IsSupported) return false;
                    string expectedName = Path.GetFileNameWithoutExtension(option.ExecutablePath);
                    if (String.Equals(expectedName, "launcher", StringComparison.OrdinalIgnoreCase))
                        expectedName = "opera";
                    return String.Equals(expectedName, processName, StringComparison.OrdinalIgnoreCase);
                });
                return installed == null ? null : CreateRunningBrowserOption(installed, processId, windowHandle);
            }
        }
        catch { }
        return null;
    }

    private List<BrowserOption> FindRunningBrowserOptions()
    {
        List<BrowserOption> running = new List<BrowserOption>();
        HashSet<string> seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Enumerating top-level windows in Z-order discovers every currently open browser
        // profile, including multiple Chrome/Edge windows that share one executable.
        try
        {
            IntPtr window = GetTopWindow(IntPtr.Zero);
            HashSet<IntPtr> visited = new HashSet<IntPtr>();
            int inspected = 0;
            while (window != IntPtr.Zero && inspected < 1024 && visited.Add(window))
            {
                BrowserOption candidate = FindBrowserForWindow(window, true);
                if (candidate != null)
                {
                    string key = GetBrowserOptionKey(candidate);
                    if (seen.Add(key)) running.Add(candidate);
                }
                window = GetWindow(window, GW_HWNDNEXT);
                inspected++;
            }
        }
        catch { }

        // Some minimized windows are not returned reliably by the Z-order walk on every
        // Windows build. Process.MainWindowHandle is a second, independent discovery path.
        foreach (BrowserOption installed in detectedBrowsers.ToList())
        {
            if (installed.IsRunningProfile || !installed.IsSupported) continue;
            string processName = Path.GetFileNameWithoutExtension(installed.ExecutablePath);
            if (String.Equals(processName, "launcher", StringComparison.OrdinalIgnoreCase))
                processName = "opera";
            foreach (Process process in Process.GetProcessesByName(processName))
            {
                try
                {
                    IntPtr handle = process.MainWindowHandle;
                    if (handle == IntPtr.Zero) continue;
                    BrowserOption candidate = CreateRunningBrowserOption(installed, (uint)process.Id, handle);
                    string key = GetBrowserOptionKey(candidate);
                    if (seen.Add(key)) running.Add(candidate);
                }
                catch { }
                finally { process.Dispose(); }
            }
        }

        return running;
    }

    private BrowserOption CreateRunningBrowserOption(BrowserOption installed, uint processId, IntPtr windowHandle)
    {
        BrowserOption option = new BrowserOption();
        option.Name = installed.Name;
        option.ExecutablePath = installed.ExecutablePath;
        option.ExtensionsPage = installed.ExtensionsPage;
        option.IsFirefox = installed.IsFirefox;
        option.Version = installed.Version;
        option.IsSupported = installed.IsSupported;
        option.CompatibilityNote = installed.CompatibilityNote;
        option.IsRunningProfile = true;
        option.ProcessId = (int)processId;
        option.WindowHandle = windowHandle;

        string commandLine = ReadProcessCommandLine(processId);
        if (option.IsFirefox)
        {
            option.FirefoxProfileName = ReadCommandLineSwitch(commandLine, "P");
            option.FirefoxProfilePath = ReadCommandLineSwitch(commandLine, "profile");
            option.HasProfileIdentity =
                !String.IsNullOrWhiteSpace(option.FirefoxProfileName) ||
                !String.IsNullOrWhiteSpace(option.FirefoxProfilePath);
        }
        else
        {
            option.UserDataDirectory = ReadCommandLineSwitch(commandLine, "user-data-dir");
            option.ProfileDirectory = ReadCommandLineSwitch(commandLine, "profile-directory");
            if (String.IsNullOrWhiteSpace(option.ProfileDirectory))
                option.ProfileDirectory = "Default";
            option.HasProfileIdentity =
                !String.IsNullOrWhiteSpace(option.UserDataDirectory) ||
                !String.IsNullOrWhiteSpace(ReadCommandLineSwitch(commandLine, "profile-directory"));
        }
        return option;
    }

    private string ReadProcessCommandLine(uint processId)
    {
        string cached;
        if (browserCommandLines.TryGetValue(processId, out cached)) return cached;

        string commandLine = "";
        try
        {
            string query = "SELECT CommandLine FROM Win32_Process WHERE ProcessId = " +
                processId.ToString(System.Globalization.CultureInfo.InvariantCulture);
            using (ManagementObjectSearcher searcher = new ManagementObjectSearcher(query))
            using (ManagementObjectCollection processes = searcher.Get())
            {
                foreach (ManagementObject process in processes)
                {
                    using (process)
                        commandLine = Convert.ToString(process["CommandLine"]) ?? "";
                    break;
                }
            }
        }
        catch
        {
            // Profile detection is best-effort. The browser can still be opened using its default profile.
        }

        browserCommandLines[processId] = commandLine;
        return commandLine;
    }

    private static string ReadCommandLineSwitch(string commandLine, string switchName)
    {
        if (String.IsNullOrWhiteSpace(commandLine)) return null;
        string pattern = @"(?:^|\s)-{1,2}" + Regex.Escape(switchName) +
            @"(?:=|\s+)(?:""(?<quoted>[^""]*)""|(?<plain>[^\s]+))";
        Match match = Regex.Match(commandLine, pattern, RegexOptions.IgnoreCase);
        if (!match.Success) return null;
        string value = match.Groups["quoted"].Success
            ? match.Groups["quoted"].Value
            : match.Groups["plain"].Value;
        return String.IsNullOrWhiteSpace(value) ? null : value;
    }

    private static string GetBrowserOptionKey(BrowserOption option)
    {
        string executable = (option.ExecutablePath ?? "").ToLowerInvariant();
        if (!option.IsRunningProfile) return executable + "|default";

        string profile;
        if (option.IsFirefox)
        {
            profile = (option.FirefoxProfilePath ?? "") + "|" + (option.FirefoxProfileName ?? "");
        }
        else
        {
            profile = (option.UserDataDirectory ?? "") + "|" + (option.ProfileDirectory ?? "Default");
        }
        if (!option.HasProfileIdentity) profile += "|pid:" + option.ProcessId.ToString();
        return executable + "|running|" + profile;
    }

    private static string JoinPath(string root, params string[] parts)
    {
        if (String.IsNullOrWhiteSpace(root)) return null;
        string result = root;
        foreach (string part in parts) result = Path.Combine(result, part);
        return result;
    }

    private void AddDetectedBrowser(string name, string executableName, string page, params string[] candidates)
    {
        AddDetectedBrowser(name, executableName, page, candidates, false);
    }

    private void AddDetectedBrowser(string name, string executableName, string page, string[] candidates, bool isFirefox)
    {
        string path = ReadAppPath(executableName);
        if (String.IsNullOrEmpty(path) || !File.Exists(path))
            path = candidates.FirstOrDefault(candidate => !String.IsNullOrEmpty(candidate) && File.Exists(candidate));
        if (String.IsNullOrEmpty(path)) return;
        if (detectedBrowsers.Any(item => String.Equals(item.ExecutablePath, path, StringComparison.OrdinalIgnoreCase))) return;

        BrowserOption option = new BrowserOption();
        option.Name = name;
        option.ExecutablePath = path;
        option.ExtensionsPage = page;
        option.IsFirefox = isFirefox;
        ApplyBrowserVersionSupport(option);
        detectedBrowsers.Add(option);
    }

    private static void ApplyBrowserVersionSupport(BrowserOption option)
    {
        option.Version = ReadBrowserVersion(option.ExecutablePath);
        option.IsSupported = true;
        option.CompatibilityNote = "";

        Version parsed;
        if (!Version.TryParse(option.Version, out parsed)) return;
        if (option.Name.StartsWith("Google Chrome", StringComparison.OrdinalIgnoreCase) && parsed.Major < 119)
        {
            option.IsSupported = false;
            option.CompatibilityNote = "نسخهٔ Chrome باید ۱۱۹ یا جدیدتر باشد.";
        }
        else if (option.IsFirefox && parsed.Major < 128)
        {
            option.IsSupported = false;
            option.CompatibilityNote = "نسخهٔ Firefox باید ۱۲۸ یا جدیدتر باشد.";
        }
    }

    private static string ReadBrowserVersion(string path)
    {
        try
        {
            FileVersionInfo info = FileVersionInfo.GetVersionInfo(path);
            string raw = !String.IsNullOrWhiteSpace(info.ProductVersion) ? info.ProductVersion : info.FileVersion;
            Match match = Regex.Match(raw ?? "", @"\d+(?:\.\d+){1,3}");
            return match.Success ? match.Value : "";
        }
        catch { return ""; }
    }

    private static string ReadAppPath(string executableName)
    {
        string[] keys = new string[]
        {
            @"Software\Microsoft\Windows\CurrentVersion\App Paths\" + executableName,
            @"Software\Wow6432Node\Microsoft\Windows\CurrentVersion\App Paths\" + executableName
        };
        RegistryKey[] roots = new RegistryKey[] { Registry.CurrentUser, Registry.LocalMachine };
        foreach (RegistryKey root in roots)
        {
            foreach (string keyPath in keys)
            {
                try
                {
                    using (RegistryKey key = root.OpenSubKey(keyPath))
                    {
                        if (key == null) continue;
                        string value = Convert.ToString(key.GetValue(null));
                        if (!String.IsNullOrWhiteSpace(value))
                        {
                            value = value.Trim().Trim('"');
                            if (File.Exists(value)) return value;
                        }
                    }
                }
                catch { }
            }
        }
        return null;
    }

    private void ChooseBrowserExecutable()
    {
        using (OpenFileDialog picker = new OpenFileDialog())
        {
            picker.Title = Localize("فایل اجرایی Chrome، Edge، Brave، Opera، Vivaldi یا Firefox را انتخاب کنید");
            picker.Filter = "Windows applications (*.exe)|*.exe";
            picker.CheckFileExists = true;
            picker.Multiselect = false;
            if (picker.ShowDialog(this) != DialogResult.OK) return;

            string path = picker.FileName;
            string fileName = Path.GetFileName(path).ToLowerInvariant();
            string product = "";
            string description = "";
            try
            {
                FileVersionInfo version = FileVersionInfo.GetVersionInfo(path);
                product = (version.ProductName ?? "").ToLowerInvariant();
                description = (version.FileDescription ?? "").ToLowerInvariant();
            }
            catch { }

            string identity = product + " " + description + " " + fileName;
            string browserName = "مرورگر Chromium سفارشی";
            string extensionsPage = "chrome://extensions/";
            bool knownChromium = false;
            bool isFirefox = false;

            if (identity.Contains("mozilla firefox") || identity.Contains("firefox") || fileName == "firefox.exe")
            {
                browserName = "Mozilla Firefox (مسیر انتخاب‌شده)";
                extensionsPage = "about:debugging#/runtime/this-firefox";
                isFirefox = true;
                knownChromium = true;
            }
            else if (identity.Contains("microsoft edge") || fileName == "msedge.exe")
            {
                browserName = "Microsoft Edge (مسیر انتخاب‌شده)";
                extensionsPage = "edge://extensions/";
                knownChromium = true;
            }
            else if (identity.Contains("brave") || fileName == "brave.exe")
            {
                browserName = "Brave (مسیر انتخاب‌شده)";
                extensionsPage = "brave://extensions/";
                knownChromium = true;
            }
            else if (identity.Contains("opera") || fileName == "opera.exe")
            {
                browserName = "Opera (مسیر انتخاب‌شده)";
                extensionsPage = "opera://extensions/";
                knownChromium = true;
            }
            else if (identity.Contains("vivaldi") || fileName == "vivaldi.exe")
            {
                browserName = "Vivaldi (مسیر انتخاب‌شده)";
                extensionsPage = "vivaldi://extensions/";
                knownChromium = true;
            }
            else if (identity.Contains("google chrome") || fileName == "chrome.exe")
            {
                browserName = "Google Chrome (مسیر انتخاب‌شده)";
                extensionsPage = "chrome://extensions/";
                knownChromium = true;
            }
            else if (identity.Contains("chromium") || identity.Contains("vivaldi") ||
                     identity.Contains("thorium") || identity.Contains("ungoogled"))
            {
                browserName = String.IsNullOrWhiteSpace(product) ? browserName : product + " (مسیر انتخاب‌شده)";
                extensionsPage = "chrome://extensions/";
                knownChromium = true;
            }

            if (!knownChromium)
            {
                DialogResult confirm = ShowMessage(
                    "اطلاعات فایل، مرورگر Chromium را به‌طور قطعی شناسایی نکرد. فقط در صورتی ادامه دهید که این فایل متعلق به یک مرورگر Chromium باشد.\r\n\r\n" + path + "\r\n\r\nادامه می‌دهید؟",
                    "تأیید مرورگر انتخاب‌شده", MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2);
                if (confirm != DialogResult.Yes) return;
            }

            BrowserOption option = new BrowserOption();
            option.Name = browserName;
            option.ExecutablePath = path;
            option.ExtensionsPage = extensionsPage;
            option.IsFirefox = isFirefox;
            ApplyBrowserVersionSupport(option);

            int existing = detectedBrowsers.FindIndex(item =>
                String.Equals(item.ExecutablePath, path, StringComparison.OrdinalIgnoreCase));
            if (existing >= 0)
                browserSelector.SelectedIndex = existing;
            else
            {
                detectedBrowsers.Add(option);
                browserSelector.Items.Add(option);
                browserSelector.SelectedIndex = browserSelector.Items.Count - 1;
            }

            browserSelectionReason = "مسیر مرورگر را خودتان انتخاب کردید.";
            SetStatus("مرورگر دستی اضافه شد. برای بازکردن صفحهٔ افزونه‌ها، دکمهٔ «بارگذاری افزونه در مرورگر» را بزنید؛ هیچ پوشه‌ای باز نمی‌شود.");
            UpdateBrowserStatus();
            UpdateControls();
        }
    }

    private void OpenBrowserSetup()
    {
        BrowserOption selected = browserSelector.SelectedItem as BrowserOption;
        if (selected == null)
        {
            SetStatus("مرورگر پشتیبانی‌شده‌ای پیدا نشد. از گزینهٔ «انتخاب دستی مرورگر» استفاده کنید یا راهنمای نصب دستی را ببینید.");
            return;
        }
        if (!selected.IsSupported)
        {
            SetStatus(selected.CompatibilityNote);
            return;
        }

        string extensionDirectory = GetExtensionDirectory(selected.IsFirefox);
        if (String.IsNullOrEmpty(extensionDirectory))
        {
            string packageFolder = GetPackageFolderName();
            string expectedPath = selected.IsFirefox
                ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "firefox")
                : AppDomain.CurrentDomain.BaseDirectory;
            string message = selected.IsFirefox
                ? "پوشهٔ Firefox در بستهٔ استخراج‌شده پیدا نشد.\r\n\r\n"
                    + "بستهٔ اصلی تازینو را کامل استخراج کنید و Tazino Setup.exe را از داخل پوشهٔ «" + packageFolder + "» اجرا کنید. "
                    + "پوشهٔ firefox باید کنار فایل Tazino Setup.exe باشد.\r\n\r\n"
                    + "مسیر مورد انتظار:\r\n" + expectedPath
                : "فایل‌های افزونه در کنار Tazino Setup.exe پیدا نشدند.\r\n\r\n"
                    + "بستهٔ اصلی را کامل استخراج کنید و Tazino Setup.exe را از داخل پوشهٔ «" + packageFolder + "» اجرا کنید. "
                    + "فایل‌های افزونه باید در همان پوشه باشند؛ لازم نیست پوشه یا manifest.json را دستی پیدا کنید.\r\n\r\n"
                    + "مسیر مورد انتظار:\r\n" + expectedPath;
            SetStatus("بستهٔ استخراج‌شده کامل نیست؛ بستهٔ اصلی تازینو را دوباره و کامل استخراج کنید.");
            ShowMessage(message, "پوشهٔ بستهٔ تازینو پیدا نشد", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        try
        {
            if (selected.IsRunningProfile && selected.WindowHandle != IntPtr.Zero)
            {
                // Reuse the exact detected window/profile instead of relaunching the browser
                // with potentially incomplete profile switches.
                ShowWindow(selected.WindowHandle, SW_RESTORE);
                if (!SetForegroundWindow(selected.WindowHandle))
                    throw new InvalidOperationException("Windows اجازهٔ فعال‌کردن پنجرهٔ مرورگر انتخاب‌شده را نداد.");

                Thread.Sleep(180);
                if (GetForegroundWindow() != selected.WindowHandle)
                    throw new InvalidOperationException("پنجرهٔ مرورگر انتخاب‌شده فعال نشد؛ لطفاً آن را از نوار وظیفه جلو بیاورید و دوباره تلاش کنید.");

                // Ctrl+L focuses the address bar; Alt+Enter opens the URL in a new tab.
                SendKeys.SendWait("^l");
                SendKeys.SendWait(selected.ExtensionsPage);
                SendKeys.SendWait("%{ENTER}");
            }
            else
            {
                // No existing window: start the selected browser normally with only the URL.
                ProcessStartInfo browser = new ProcessStartInfo();
                browser.FileName = selected.ExecutablePath;
                browser.Arguments = QuoteArgument(selected.ExtensionsPage);
                browser.UseShellExecute = true;
                using (Process browserProcess = Process.Start(browser))
                {
                    if (browserProcess == null)
                        throw new InvalidOperationException("مرورگر شروع نشد.");
                }
            }

            string packageFolderName = GetPackageFolderName();
            if (selected.IsFirefox)
            {
                SetStatus("صفحهٔ راه‌اندازی Firefox در تب جدید همان پنجره باز شد. در This Firefox روی Load Temporary Add-on بزنید و فایل manifest.json داخل پوشهٔ firefox در بستهٔ «"
                    + packageFolderName + "» را خودتان انتخاب کنید.");
            }
            else
            {
                SetStatus("صفحهٔ chrome://extensions/ در تب جدید همان پنجره باز شد. Developer mode را روشن کنید، Load unpacked را بزنید و پوشهٔ «"
                    + packageFolderName + "» را خودتان انتخاب کنید.");
            }
        }
        catch (Exception ex)
        {
            SetStatus("بازکردن صفحهٔ مرورگر کامل نشد: " + ex.Message);
            ShowMessage("صفحهٔ افزونه‌های مرورگر باز نشد.\r\n\r\n" + ex.Message,
                "بازکردن راه‌اندازی مرورگر", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void OpenManualGuide()
    {
        string baseDirectory = AppDomain.CurrentDomain.BaseDirectory;
        string guidePath = Path.Combine(baseDirectory, "setup.html");
        if (!File.Exists(guidePath))
            guidePath = Path.Combine(baseDirectory, "extension", "setup.html");
        if (!File.Exists(guidePath))
        {
            SetStatus("راهنمای نصب دستی همراه این فایل پیدا نشد؛ بستهٔ اصلی را کامل استخراج کنید.");
            ShowMessage( "فایل setup.html در کنار فایل‌های برنامه پیدا نشد. بستهٔ اصلی تازینو را کامل استخراج کنید.",
                "راهنمای نصب دستی پیدا نشد", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }
        try
        {
            Process.Start(new ProcessStartInfo { FileName = guidePath, UseShellExecute = true });
            SetStatus("راهنمای نصب دستی در مرورگر باز شد.");
        }
        catch (Exception ex)
        {
            SetStatus("بازکردن راهنمای نصب دستی انجام نشد: " + ex.Message);
            ShowMessage( "راهنمای نصب دستی باز نشد.\r\n\r\n" + ex.Message,
                "خطا در بازکردن راهنما", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private string GetPackageFolderName()
    {
        try
        {
            string directory = Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory.TrimEnd(
                Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar));
            return new DirectoryInfo(directory).Name;
        }
        catch { return "Tazino-Translator"; }
    }

    private string GetExtensionDirectory(bool firefox)
    {
        string current = Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory);
        string expected = firefox ? Path.Combine(current, "firefox") : current;
        if (IsValidExtensionDirectory(expected, firefox)) return expected;

        // Also support running the helper from a Firefox-specific package directory.
        if (firefox && IsValidExtensionDirectory(current, true)) return current;
        return null;
    }

    private bool IsValidExtensionDirectory(string directory)
    {
        return IsValidExtensionDirectory(directory, false);
    }

    private bool IsValidExtensionDirectory(string directory, bool firefox)
    {
        try
        {
            string manifestPath = Path.Combine(directory, "manifest.json");
            if (!File.Exists(manifestPath)) return false;
            Dictionary<string, object> manifest = json.Deserialize<Dictionary<string, object>>(File.ReadAllText(manifestPath, Encoding.UTF8));
            object nameValue;
            object manifestVersionValue;
            object versionValue;
            if (manifest == null ||
                !manifest.TryGetValue("name", out nameValue) ||
                !String.Equals(Convert.ToString(nameValue), "Tazino Translator", StringComparison.Ordinal) ||
                !manifest.TryGetValue("manifest_version", out manifestVersionValue) ||
                Convert.ToString(manifestVersionValue) != "3" ||
                !manifest.TryGetValue("version", out versionValue) ||
                String.IsNullOrWhiteSpace(Convert.ToString(versionValue)) ||
                !File.Exists(Path.Combine(directory, "background.js")) ||
                !File.Exists(Path.Combine(directory, "popup.html"))) return false;

            if (firefox)
            {
                object browserSettingsValue;
                object geckoValue;
                object addonIdValue;
                if (!manifest.TryGetValue("browser_specific_settings", out browserSettingsValue)) return false;
                Dictionary<string, object> browserSettings = browserSettingsValue as Dictionary<string, object>;
                if (browserSettings == null || !browserSettings.TryGetValue("gecko", out geckoValue)) return false;
                Dictionary<string, object> gecko = geckoValue as Dictionary<string, object>;
                return gecko != null && gecko.TryGetValue("id", out addonIdValue) &&
                    String.Equals(Convert.ToString(addonIdValue), FirefoxAddonId, StringComparison.Ordinal);
            }

            object keyValue;
            if (!manifest.TryGetValue("key", out keyValue)) return false;
            byte[] publicKey = Convert.FromBase64String(Convert.ToString(keyValue));
            byte[] digest;
            using (SHA256 sha = SHA256.Create()) digest = sha.ComputeHash(publicKey);
            StringBuilder id = new StringBuilder();
            for (int i = 0; i < 16; i++)
            {
                id.Append((char)('a' + (digest[i] >> 4)));
                id.Append((char)('a' + (digest[i] & 15)));
            }
            return String.Equals("chrome-extension://" + id.ToString(), ExtensionOrigin, StringComparison.OrdinalIgnoreCase);
        }
        catch { return false; }
    }

    private void OpenOllamaManualDownload()
    {
        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = "https://ollama.com/download/windows",
                UseShellExecute = true
            });
            SetStatus("صفحهٔ رسمی دریافت دستی Ollama باز شد.");
        }
        catch (Exception ex) { SetStatus("بازکردن صفحهٔ دریافت دستی Ollama انجام نشد: " + ex.Message); }
    }

    private async Task InstallOllamaAsync()
    {
        if (busy || connectionCheckInProgress) return;
        DialogResult answer = ShowMessage(
            "تازینو اسکریپت رسمی نصب Ollama را از ollama.com دریافت و اجرا می‌کند. کانال stable انتخاب می‌شود تا آخرین نسخهٔ پایدار نصب یا جایگزین شود؛ نصب‌کنندهٔ دریافت‌شده نیز در اسکریپت رسمی از نظر امضای دیجیتال بررسی می‌شود.\r\n\r\n" +
            "این کار ممکن است برنامهٔ Ollama را برای نصب ببندد. ترجمه‌های فعال را تمام کنید. خود برنامه پس از پایان از طرف تازینو باز نمی‌شود؛ برای اجرای آن از دکمهٔ «باز کردن Ollama» استفاده کنید.\r\n\r\n" +
            "ادامه می‌دهید؟",
            "نصب خودکار Ollama", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
        if (answer != DialogResult.Yes) return;

        connectionCheckInProgress = true;
        progress.Style = ProgressBarStyle.Marquee;
        SetIndicator(connectionValue, "در حال نصب…", 3);
        connectionDetail.Text = "دریافت آخرین نسخهٔ پایدار از منبع رسمی و اجرای نصب‌کنندهٔ تأییدشده.";
        SetStatus("در حال دریافت و نصب نسخهٔ پایدار Ollama از منبع رسمی…");
        UpdateControls();
        try
        {
            string powershell = Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe");
            if (!File.Exists(powershell)) powershell = "powershell.exe";
            string command = "$ErrorActionPreference = 'Stop'; [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072; $env:OLLAMA_CHANNEL = 'stable'; irm 'https://ollama.com/install.ps1' | iex";
            ProcessStartInfo info = new ProcessStartInfo();
            info.FileName = powershell;
            info.Arguments = "-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command " + QuoteArgument(command);
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            info.WindowStyle = ProcessWindowStyle.Hidden;
            info.RedirectStandardOutput = true;
            info.RedirectStandardError = true;
            using (Process installer = new Process())
            {
                installer.StartInfo = info;
                installer.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
                {
                    if (String.IsNullOrWhiteSpace(e.Data)) return;
                    try { BeginInvoke((MethodInvoker)delegate { if (!IsDisposed) SetStatus("نصب Ollama: " + e.Data); }); } catch { }
                };
                installer.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e)
                {
                    if (String.IsNullOrWhiteSpace(e.Data)) return;
                    try { BeginInvoke((MethodInvoker)delegate { if (!IsDisposed) SetStatus("پیام نصب Ollama: " + e.Data); }); } catch { }
                };
                if (!installer.Start()) throw new InvalidOperationException("PowerShell did not start.");
                installer.BeginOutputReadLine();
                installer.BeginErrorReadLine();
                await Task.Run(delegate { installer.WaitForExit(); });
                installer.WaitForExit();
                if (installer.ExitCode != 0)
                    throw new InvalidOperationException("نصب‌کنندهٔ رسمی با کد " + installer.ExitCode + " پایان یافت.");
            }

            string app = FindOllamaApplication();
            if (String.IsNullOrEmpty(app))
            {
                SetIndicator(connectionValue, "نصب نیازمند بررسی است", 2);
                connectionDetail.Text = "فرایند رسمی پایان یافت، اما فایل برنامه در مسیرهای استاندارد پیدا نشد.";
                SetStatus("فرایند نصب پایان یافت، اما برنامه پیدا نشد. روش نصب دستی را امتحان کنید.");
                ShowMessage(
                    "فرایند نصب پایان یافت، اما فایل اصلی برنامه در مسیرهای شناخته‌شده پیدا نشد. نصب دستی را از وب‌سایت رسمی انجام دهید.",
                    "بررسی نصب Ollama", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
            else
            {
                SetIndicator(connectionValue, "نصب کامل شد؛ وضعیت API را بررسی کنید", 2);
                connectionDetail.Text = "نصب رسمی کامل شد؛ ممکن است Ollama در پس‌زمینه آماده شده باشد. برای نمایش پنجرهٔ اصلی از دکمهٔ «باز کردن Ollama» استفاده کنید.";
                SetStatus("Ollama با نسخهٔ پایدار رسمی نصب/به‌روزرسانی شد. برای اجرای برنامه، «باز کردن Ollama» را بزنید.");
                ShowMessage(
                    "نصب Ollama کامل شد. نصب‌کنندهٔ رسمی ممکن است برنامه را در پس‌زمینه آماده کرده باشد؛ برای نمایش پنجرهٔ اصلی و آوردن آن به جلو، روی «باز کردن Ollama» بزنید.",
                    "نصب Ollama کامل شد", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
        }
        catch (Exception ex)
        {
            SetIndicator(connectionValue, "نصب کامل نشد", 2);
            connectionDetail.Text = "نصب خودکار ناموفق بود؛ امکان نصب دستی همچنان وجود دارد.";
            SetStatus("نصب خودکار Ollama ناموفق بود: " + ex.Message);
            ShowMessage(
                "نصب خودکار Ollama انجام نشد. اتصال اینترنت و دسترسی PowerShell را بررسی کنید یا از گزینهٔ نصب دستی استفاده کنید.\r\n\r\n" + ex.Message,
                "خطا در نصب Ollama", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        finally
        {
            connectionCheckInProgress = false;
            progress.Style = ProgressBarStyle.Continuous;
            progress.Value = 0;
            UpdateControls();
        }
    }

    private async Task OpenOllamaAppAsync()
    {
        if (busy || connectionCheckInProgress) return;
        string executable = FindOllamaApplication();
        if (String.IsNullOrEmpty(executable))
        {
            SetStatus("برنامهٔ گرافیکی Ollama پیدا نشد؛ ابتدا از «نصب خودکار Ollama» استفاده کنید.");
            ShowMessage(
                "برنامهٔ اصلی Ollama پیدا نشد. ابتدا نصب خودکار یا نصب دستی Ollama را انجام دهید.",
                "Ollama نصب نیست", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }
        try
        {
            ProcessStartInfo start = new ProcessStartInfo();
            start.FileName = executable;
            start.UseShellExecute = true;
            if (File.Exists(executable) && !executable.EndsWith(".lnk", StringComparison.OrdinalIgnoreCase))
                start.WorkingDirectory = Path.GetDirectoryName(executable);
            Process.Start(start);
            connectionCheckInProgress = true;
            UpdateControls();
            SetIndicator(connectionValue, "در حال بازشدن…", 3);
            connectionDetail.Text = "برنامهٔ اصلی Ollama باز شد؛ در انتظار آماده‌شدن سرویس محلی.";
            bool ready = false;
            for (int attempt = 0; attempt < 20; attempt++)
            {
                await Task.Delay(1000);
                try { await GetApiTextAsync("/api/version", 1800); ready = true; break; }
                catch { SetStatus("در انتظار آماده‌شدن Ollama… (" + (attempt + 1) + "/20)"); }
            }
            SetStatus(ready
                ? "برنامهٔ Ollama باز است و API محلی پاسخ می‌دهد."
                : "برنامهٔ Ollama باز شد، اما API هنوز پاسخ نمی‌دهد. مطمئن شوید برنامه در حال اجراست و دوباره بررسی کنید.");
        }
        catch (Exception ex)
        {
            SetStatus("بازکردن برنامهٔ Ollama ناموفق بود: " + ex.Message);
            ShowMessage( "برنامهٔ Ollama باز نشد.\r\n\r\n" + ex.Message,
                "خطا در بازکردن Ollama", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            connectionCheckInProgress = false;
            UpdateControls();
        }
        await RefreshConnectionAsync();
    }

    private async Task RunQuickSetupAsync()
    {
        if (busy || connectionCheckInProgress) return;
        await RefreshConnectionAsync();

        if (!ollamaOnline)
        {
            if (String.IsNullOrEmpty(FindOllamaApplication()))
            {
                await InstallOllamaAsync();
                return;
            }
            SetStatus("Ollama نصب است اما اجرا نشده؛ برای شروع، دکمهٔ «باز کردن Ollama» را بزنید و پس از آماده‌شدن دوباره راه‌اندازی پیشنهادی را اجرا کنید.");
            ShowMessage(
                "Ollama نصب است اما API آن هنوز پاسخ نمی‌دهد.\r\n\r\n" +
                "۱. روی «باز کردن Ollama» بزنید.\r\n" +
                "۲. صبر کنید تا برنامه آماده شود.\r\n" +
                "۳. دوباره «راه‌اندازی پیشنهادی» یا «بررسی دوباره» را انتخاب کنید.",
                "بازکردن Ollama", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }

        if (ollamaOnline && !modelStatusKnown)
        {
            SetStatus("API Ollama پاسخ می‌دهد، اما فهرست مدل‌ها قابل‌خواندن نیست؛ تا مشخص‌شدن وضعیت مدل، دانلود یا واردکردن مدل پیشنهاد نمی‌شود.");
            ShowMessage(
                "Ollama در دسترس است، اما فهرست مدل‌ها پاسخ معتبر نداد. ابتدا «بررسی دوباره» را بزنید یا Ollama را بررسی و دوباره اجرا کنید. تازینو برای جلوگیری از ثبت تکراری، در این وضعیت مدل دیگری دانلود نمی‌کند.",
                "وضعیت مدل نامشخص است", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        BrowserOption selectedBrowser = browserSelector.SelectedItem as BrowserOption;
        bool firefoxNeedsManualOrigin = selectedBrowser != null && selectedBrowser.IsFirefox;
        bool originWasConfigured = firefoxNeedsManualOrigin || IsExtensionOriginConfigured();
        if (!firefoxNeedsManualOrigin && !originWasConfigured) AddExtensionOrigin();
        if (!firefoxNeedsManualOrigin && !IsExtensionOriginConfigured())
        {
            SetStatus("مجوز اتصال تازینو ذخیره نشد؛ راه‌اندازی متوقف شد. تنظیم مجوز را جداگانه بررسی کنید یا از راهنمای دستی استفاده کنید.");
            return;
        }

        bool originWasAdded = !firefoxNeedsManualOrigin && !originWasConfigured;
        await RefreshConnectionAsync();
        if (!ollamaOnline || !modelStatusKnown)
        {
            SetStatus(!ollamaOnline
                ? (originWasAdded
                    ? "مجوز دقیق تازینو ثبت شده است، اما API Ollama در بررسی دوباره پاسخ نداد. Ollama را باز کنید و سپس دوباره بررسی کنید."
                    : "API Ollama در بررسی دوباره پاسخ نداد؛ راه‌اندازی مدل تا برقراری اتصال متوقف شد.")
                : (originWasAdded
                    ? "مجوز دقیق تازینو ثبت شده است، اما فهرست مدل‌ها قابل‌خواندن نیست. Ollama را دوباره بررسی کنید؛ برای جلوگیری از دانلود تکراری، نصب مدل متوقف شد."
                    : "فهرست مدل‌های Ollama قابل‌خواندن نیست؛ راه‌اندازی مدل تا بررسی دوباره متوقف شد."));
            return;
        }
        if (!modelInstalled)
        {
            DialogResult download = ShowMessage(
                "مدل رسمی Hy-MT3 حدود ۱٫۹۱ گیگابایت دانلود می‌شود و SHA-256 آن پیش از ثبت بررسی خواهد شد. ادامه می‌دهید؟",
                "تأیید دریافت مدل", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
            if (download != DialogResult.Yes)
            {
                SetStatus(originWasAdded
                    ? "دانلود مدل رد شد؛ مجوز Chromium ثبت شده است. برای اعمال آن Ollama را کاملاً ببندید و دوباره باز کنید؛ نصب مدل را بعداً می‌توانید جداگانه انجام دهید."
                    : "دانلود مدل رد شد؛ می‌توانید بعداً فقط همین مرحله را اجرا کنید.");
                return;
            }
            await DownloadAndInstallAsync();
        }

        if (modelInstalled)
        {
            if (firefoxNeedsManualOrigin)
                SetStatus("Ollama و مدل آماده‌اند. پس از بارگذاری افزونه، مبدأ moz-extension همین پروفایل را طبق راهنمای نصب دستی ثبت کنید.");
            else
                SetStatus(originWasAdded
                    ? "مجوز دقیق تازینو ثبت شد؛ Ollama را کاملاً ببندید و از دکمهٔ «باز کردن Ollama» دوباره اجرا کنید، سپس اتصال را بررسی کنید. برای بارگذاری افزونه، دکمهٔ «بارگذاری افزونه در مرورگر» را بزنید."
                    : "سرویس و مدل بررسی شدند. برای بازکردن صفحهٔ افزونه‌ها، دکمهٔ «بارگذاری افزونه در مرورگر» را بزنید.");
        }
    }

    private async Task<string> GetApiTextAsync(string path, int timeoutMilliseconds, CancellationToken operationToken = default(CancellationToken))
    {
        using (CancellationTokenSource timeout = new CancellationTokenSource(timeoutMilliseconds))
        using (CancellationTokenSource cancellation = CancellationTokenSource.CreateLinkedTokenSource(timeout.Token, operationToken))
        using (HttpResponseMessage response = await http.GetAsync(OllamaEndpoint + path, cancellation.Token))
        {
            string body = await response.Content.ReadAsStringAsync();
            cancellation.Token.ThrowIfCancellationRequested();
            if (!response.IsSuccessStatusCode)
                throw new InvalidOperationException("Ollama پاسخ " + (int)response.StatusCode + " برگرداند.");
            return body;
        }
    }

    private async Task<List<string>> GetModelsAsync(CancellationToken cancellationToken = default(CancellationToken))
    {
        string payload = await GetApiTextAsync("/api/tags", 10000, cancellationToken);
        Dictionary<string, object> root = json.Deserialize<Dictionary<string, object>>(payload);
        List<string> names = new List<string>();
        object raw;
        IEnumerable items;
        if (root == null || !root.TryGetValue("models", out raw) || raw == null || raw is string || raw is IDictionary || (items = raw as IEnumerable) == null)
            throw new InvalidDataException("فهرست مدل‌های Ollama در قالب مورد انتظار دریافت نشد.");

        foreach (object item in items)
        {
            Dictionary<string, object> model = item as Dictionary<string, object>;
            object value;
            if (model == null || !model.TryGetValue("name", out value) ||
                String.IsNullOrWhiteSpace(Convert.ToString(value)))
                throw new InvalidDataException("یکی از موارد فهرست مدل‌های Ollama قالب معتبری ندارد.");
            names.Add(Convert.ToString(value));
        }
        return names;
    }

    private string ReadVersion(string payload)
    {
        Dictionary<string, object> root = json.Deserialize<Dictionary<string, object>>(payload);
        object value;
        return root != null && root.TryGetValue("version", out value) ? Convert.ToString(value) : "";
    }

    private static string NormalizeModelName(string name)
    {
        return (name ?? "").Trim().Replace(":latest", "").ToLowerInvariant();
    }

    private bool IsExtensionOriginConfigured()
    {
        string userValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.User);
        string machineValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.Machine) ?? "";
        string effectiveValue = String.IsNullOrWhiteSpace(userValue) ? machineValue : userValue;
        return effectiveValue.Split(',').Any(item =>
            String.Equals(item.Trim(), ExtensionOrigin, StringComparison.OrdinalIgnoreCase) ||
            String.Equals(item.Trim(), "chrome-extension://*", StringComparison.OrdinalIgnoreCase));
    }

    private bool HasBroadExtensionOriginPermission()
    {
        string userValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.User);
        string machineValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.Machine) ?? "";
        string effectiveValue = String.IsNullOrWhiteSpace(userValue) ? machineValue : userValue;
        return effectiveValue.Split(',').Any(item =>
            String.Equals(item.Trim(), "chrome-extension://*", StringComparison.OrdinalIgnoreCase));
    }

    private void UpdateOriginIndicator()
    {
        BrowserOption selected = browserSelector.SelectedItem as BrowserOption;
        if (selected != null && selected.IsFirefox)
        {
            SetIndicator(originState, "مبدأ Firefox باید دستی ثبت شود", 2);
            originValue.Text = Localize("پس از Load، مقدار moz-extension:// همین پروفایل را از صفحهٔ راه‌اندازی کپی کنید.");
            originValue.Font = new Font("Segoe UI", 8.5F, FontStyle.Regular);
            originValue.RightToLeft = RightToLeft.Yes;
            allowOriginButton.Text = Localize("راهنمای مجوز Firefox");
            return;
        }

        originValue.Text = ExtensionOrigin;
        originValue.Font = new Font("Consolas", 8.5F, FontStyle.Regular);
        originValue.RightToLeft = RightToLeft.No;
        bool configured = IsExtensionOriginConfigured();
        bool broad = HasBroadExtensionOriginPermission();
        SetIndicator(originState,
            broad ? "دسترسی همهٔ افزونه‌ها مجاز است" : configured ? "مجوز دقیق تازینو ثبت شده" : "نیازمند اقدام",
            broad ? 2 : configured ? 1 : 2);
        allowOriginButton.Text = Localize(configured ? "بازبینی مجوز" : "تنظیم مجوز اتصال");
    }

    private void ConfigureSelectedBrowserOrigin()
    {
        BrowserOption selected = browserSelector.SelectedItem as BrowserOption;
        if (selected != null && selected.IsFirefox)
        {
            ShowMessage(
                "پس از بارگذاری تازینو در Firefox، صفحهٔ راه‌اندازی افزونه را باز کنید و مقدار کامل moz-extension:// نمایش‌داده‌شده را کپی کنید.\r\n\r\n" +
                "آن را طبق بخش OLLAMA_ORIGINS در setup.html به تنظیمات کاربری Ollama اضافه کنید، سپس Ollama را کاملاً ببندید و از دکمهٔ «باز کردن Ollama» دوباره اجرا کنید.\r\n\r\n" +
                "Setup عمداً moz-extension://* را خودکار اضافه نمی‌کند؛ این الگو به همهٔ افزونه‌های Firefox دسترسی می‌دهد.",
                "تنظیم مجوز Firefox", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }
        AddExtensionOrigin();
    }

    private void AddExtensionOrigin()
    {
        try
        {
            string userValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.User);
            string machineValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.Machine) ?? "";
            // On Windows, the user-level variable takes precedence when it exists.
            string effectiveValue = String.IsNullOrWhiteSpace(userValue) ? machineValue : userValue;
            List<string> origins = new List<string>();

            foreach (string item in effectiveValue.Split(','))
            {
                string cleaned = item.Trim();
                if (cleaned.Length > 0 && !origins.Contains(cleaned, StringComparer.OrdinalIgnoreCase))
                    origins.Add(cleaned);
            }

            if (origins.Any(x => String.Equals(x, "chrome-extension://*", StringComparison.OrdinalIgnoreCase)))
            {
                UpdateOriginIndicator();
                SetStatus("دسترسی عمومی همهٔ افزونه‌های Chrome از قبل فعال است؛ این دسترسی گسترده است و هیچ تنظیمی تغییر نکرد.");
                ShowMessage(
                    "در OLLAMA_ORIGINS از قبل chrome-extension://* وجود دارد. همهٔ افزونه‌های Chrome مجازند؛ تنظیمی تغییر نکرد.",
                    "دسترسی Ollama", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            if (origins.Contains(ExtensionOrigin, StringComparer.OrdinalIgnoreCase))
            {
                UpdateOriginIndicator();
                SetStatus("مبدأ دقیق تازینو از قبل در OLLAMA_ORIGINS ثبت شده است.");
                ShowMessage(
                    "مبدأ دقیق تازینو از قبل در تنظیمات مؤثر OLLAMA_ORIGINS وجود دارد.\r\n\r\nاگر Ollama پیش از این تنظیم اجرا شده است، آن را کاملاً ببندید و دوباره باز کنید.",
                    "دسترسی از قبل ثبت شده است", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            origins.Add(ExtensionOrigin);
            Environment.SetEnvironmentVariable("OLLAMA_ORIGINS", String.Join(",", origins), EnvironmentVariableTarget.User);
            BroadcastEnvironmentChange();
            UpdateOriginIndicator();
            SetStatus("مبدأ دقیق تازینو ذخیره شد؛ برای اعمال مجوز، Ollama را کاملاً ببندید و دوباره باز کنید.");
            ShowMessage(
                "مجوز مبدأ دقیق تازینو ذخیره و به برنامه‌های در حال اجرا اعلام شد.\r\n\r\nاکنون Ollama را از System Tray کاملاً ببندید و دوباره باز کنید. سپس در پنجرهٔ تازینو «بررسی دوباره» را بزنید.",
                "تنظیم دسترسی انجام شد", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
        catch (Exception ex)
        {
            SetStatus("ذخیرهٔ مجوز انجام نشد: " + ex.Message);
            ShowMessage(
                "تغییر OLLAMA_ORIGINS انجام نشد.\r\n\r\n" + ex.Message,
                "خطا در تنظیم دسترسی", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void BroadcastEnvironmentChange()
    {
        UIntPtr result;
        SendMessageTimeout(new IntPtr(0xffff), 0x001A, UIntPtr.Zero, "Environment", 0x0002, 5000, out result);
    }

    private const uint GW_HWNDNEXT = 2;
    private const int SW_RESTORE = 9;

    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool SetForegroundWindow(IntPtr windowHandle);

    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool ShowWindow(IntPtr windowHandle, int command);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr GetTopWindow(IntPtr windowHandle);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern IntPtr GetWindow(IntPtr windowHandle, uint command);

    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool IsWindowVisible(IntPtr windowHandle);

    [DllImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool IsIconic(IntPtr windowHandle);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint GetWindowThreadProcessId(IntPtr windowHandle, out uint processId);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(
        IntPtr windowHandle,
        uint message,
        UIntPtr wParam,
        string lParam,
        uint flags,
        uint timeoutMilliseconds,
        out UIntPtr result);

    private async Task DownloadAndInstallAsync()
    {
        if (busy || !ollamaOnline || !modelStatusKnown || modelInstalled) return;

        string downloadDirectory = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            "Downloads", "Tazino");

        using (FolderBrowserDialog picker = new FolderBrowserDialog())
        {
            picker.Description = Localize("محل ذخیرهٔ فایل مدل ۱٫۹۱ گیگابایتی را انتخاب کنید.");
            picker.ShowNewFolderButton = true;
            if (Directory.Exists(downloadDirectory)) picker.SelectedPath = downloadDirectory;
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            downloadDirectory = picker.SelectedPath;
        }

        string modelPath = Path.Combine(downloadDirectory, ModelFileName);
        if (File.Exists(modelPath))
        {
            await ImportVerifiedFileAsync(modelPath, false);
            return;
        }

        string partialPath = modelPath + "." + Guid.NewGuid().ToString("N") + ".part";

        try
        {
            SetBusy(true, "در حال دریافت فایل رسمی مدل؛ این فایل حدود ۱٫۹۱ گیگابایت است.");
            CancellationToken operationToken = operationCancellation.Token;
            using (CancellationTokenSource timeout = new CancellationTokenSource(TimeSpan.FromHours(4)))
            using (CancellationTokenSource downloadCancellation = CancellationTokenSource.CreateLinkedTokenSource(timeout.Token, operationToken))
            using (HttpResponseMessage response = await http.GetAsync(ModelUrl, HttpCompletionOption.ResponseHeadersRead, downloadCancellation.Token))
            {
                if (!response.IsSuccessStatusCode)
                    throw new InvalidOperationException("دریافت مدل با پاسخ HTTP " + (int)response.StatusCode + " متوقف شد.");

                long total = response.Content.Headers.ContentLength ?? -1L;
                using (Stream input = await response.Content.ReadAsStreamAsync())
                using (FileStream output = new FileStream(partialPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 1024 * 1024, true))
                {
                    byte[] buffer = new byte[1024 * 1024];
                    long received = 0;
                    int count;
                    while ((count = await input.ReadAsync(buffer, 0, buffer.Length, downloadCancellation.Token)) > 0)
                    {
                        await output.WriteAsync(buffer, 0, count, downloadCancellation.Token);
                        received += count;
                        if (total > 0)
                        {
                            int percent = (int)Math.Max(0, Math.Min(100, received * 100L / total));
                            progress.Style = ProgressBarStyle.Continuous;
                            progress.Value = percent;
                            SetStatus("دریافت مدل: " + percent + "% · " + FormatBytes(received) + " / " + FormatBytes(total));
                        }
                        else
                        {
                            SetStatus("دریافت مدل: " + FormatBytes(received));
                        }
                    }
                    await output.FlushAsync();
                }
            }

            SetStatus("در حال بررسی اندازه و امضای SHA-256 فایل…");
            await VerifyModelFileAsync(partialPath, operationToken);
            if (File.Exists(modelPath))
                throw new IOException("فایل مقصد هنگام دریافت ایجاد شد؛ فایل موجود دست‌نخورده باقی ماند.");

            File.Move(partialPath, modelPath);
            SetBusy(false, "فایل دریافت و تأیید شد؛ اکنون آن را در Ollama ثبت می‌کنیم.");
            await ImportVerifiedFileAsync(modelPath, true);
        }
        catch (OperationCanceledException)
        {
            SetBusy(false, "دانلود یا بررسی فایل لغو شد؛ فایل موقت حذف می‌شود و فایل اصلی دست‌نخورده می‌ماند.");
        }
        catch (Exception ex)
        {
            SetBusy(false, "عملیات کامل نشد: " + ex.Message);
            ShowMessage(
                "دانلود یا بررسی فایل کامل نشد.\r\n\r\n" + ex.Message + "\r\n\r\nفایل ناقص موقت حذف می‌شود و فایل‌های قبلی بازنویسی نمی‌شوند.",
                "دریافت مدل ناموفق بود", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            try { if (File.Exists(partialPath)) File.Delete(partialPath); } catch { }
        }
    }

    private async Task ImportExistingAsync()
    {
        if (busy || !ollamaOnline || !modelStatusKnown || modelInstalled) return;
        using (OpenFileDialog picker = new OpenFileDialog())
        {
            picker.Title = Localize("فایل رسمی Hy-MT3 را انتخاب کنید");
            picker.Filter = "GGUF model (*.gguf)|*.gguf|All files (*.*)|*.*";
            picker.CheckFileExists = true;
            picker.Multiselect = false;
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            await ImportVerifiedFileAsync(picker.FileName, false);
        }
    }

    private async Task ImportVerifiedFileAsync(string modelPath, bool downloadedByAssistant)
    {
        if (busy || !ollamaOnline || !modelStatusKnown || modelInstalled) return;
        try
        {
            SetBusy(true, "در حال بررسی اندازه و SHA-256 فایل مدل…");
            CancellationToken operationToken = operationCancellation.Token;
            await VerifyModelFileAsync(modelPath, operationToken);
            SetBusy(true, "فایل معتبر است؛ در حال ثبت مدل در Ollama. ممکن است چند دقیقه زمان ببرد.");
            await RegisterModelWithOllamaAsync(modelPath, operationToken);
            SetBusy(false, "مدل با موفقیت در Ollama ثبت شد.");
            if (downloadedByAssistant && File.Exists(modelPath))
            {
                DialogResult keep = ShowMessage(
                    "مدل با موفقیت ثبت شد.\r\n\r\nآیا فایل اصلی GGUF را هم نگه می‌دارید؟ نگه‌نداشتن آن حدود ۱٫۹۱ گیگابایت فضا آزاد می‌کند؛ Ollama نسخهٔ ثبت‌شدهٔ خود را حفظ می‌کند.",
                    "حذف فایل دانلودشده؟", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
                if (keep == DialogResult.No)
                {
                    try
                    {
                        File.Delete(modelPath);
                        SetStatus("مدل ثبت شده است؛ فایل دانلود اولیه حذف شد.");
                    }
                    catch (Exception ex)
                    {
                        SetStatus("مدل ثبت شده است، اما فایل دانلود اولیه حذف نشد: " + ex.Message);
                    }
                }
                else
                {
                    SetStatus("مدل ثبت شده است؛ فایل اصلی در " + modelPath + " نگه داشته شد.");
                }
            }
        }
        catch (OperationCanceledException)
        {
            SetBusy(false, "ثبت مدل لغو شد؛ فایل اصلی شما حفظ شده است.");
        }
        catch (Exception ex)
        {
            SetBusy(false, "واردکردن مدل انجام نشد: " + ex.Message);
            ShowMessage(
                "ثبت مدل انجام نشد.\r\n\r\n" + ex.Message + "\r\n\r\nفایل اصلی شما حذف یا جابه‌جا نمی‌شود.",
                "واردکردن مدل ناموفق بود", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            if (busy) SetBusy(false, "آمادهٔ بررسی دوباره.");
        }
        await RefreshConnectionAsync();
    }

    private async Task VerifyModelFileAsync(string path, CancellationToken cancellationToken)
    {
        FileInfo info = new FileInfo(path);
        if (!info.Exists) throw new FileNotFoundException("فایل مدل پیدا نشد.", path);
        if (info.Length < MinimumBytes)
            throw new InvalidDataException("اندازهٔ فایل کمتر از مقدار مورد انتظار است؛ احتمالاً دانلود ناقص است.");

        cancellationToken.ThrowIfCancellationRequested();
        string actual = await Task.Run(delegate
        {
            using (SHA256 sha = SHA256.Create())
            using (FileStream file = File.OpenRead(path))
            {
                byte[] buffer = new byte[1024 * 1024];
                byte[] outputBuffer = new byte[buffer.Length];
                int count;
                while ((count = file.Read(buffer, 0, buffer.Length)) > 0)
                {
                    cancellationToken.ThrowIfCancellationRequested();
                    sha.TransformBlock(buffer, 0, count, outputBuffer, 0);
                }
                sha.TransformFinalBlock(new byte[0], 0, 0);
                byte[] hash = sha.Hash;
                StringBuilder result = new StringBuilder(hash.Length * 2);
                foreach (byte value in hash) result.Append(value.ToString("x2"));
                return result.ToString();
            }
        }, cancellationToken);

        if (!String.Equals(actual, ExpectedSha256, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("SHA-256 فایل با مدل رسمی تطبیق ندارد. فایل تغییر داده نشده است.");
    }

    private async Task RegisterModelWithOllamaAsync(string modelPath, CancellationToken cancellationToken)
    {
        string executable = FindOllamaExecutable();
        if (String.IsNullOrEmpty(executable))
            throw new FileNotFoundException("برنامهٔ خط فرمان Ollama پیدا نشد. نصب رسمی Ollama را بررسی و دوباره تلاش کنید.");

        string normalizedPath = modelPath.Replace('\\', '/');
        if (normalizedPath.Contains("\"") || normalizedPath.Contains("\r") || normalizedPath.Contains("\n"))
            throw new InvalidDataException("مسیر فایل شامل نویسهٔ پشتیبانی‌نشده است.");

        string tempDirectory = Path.Combine(Path.GetTempPath(), "Tazino-Import-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(tempDirectory);
        string modelfile = Path.Combine(tempDirectory, "Modelfile");

        try
        {
            File.WriteAllText(modelfile, "FROM \"" + normalizedPath + "\"", new UTF8Encoding(false));
            ProcessStartInfo start = new ProcessStartInfo();
            start.FileName = executable;
            start.Arguments = "create " + QuoteArgument(ModelName) + " -f " + QuoteArgument(modelfile);
            start.WorkingDirectory = tempDirectory;
            start.UseShellExecute = false;
            start.CreateNoWindow = true;
            start.WindowStyle = ProcessWindowStyle.Hidden;
            start.RedirectStandardOutput = true;
            start.RedirectStandardError = true;

            using (Process process = new Process())
            {
                process.StartInfo = start;
                cancellationToken.ThrowIfCancellationRequested();
                if (!process.Start()) throw new InvalidOperationException("فرایند ثبت مدل شروع نشد.");
                Task<string> outputTask = process.StandardOutput.ReadToEndAsync();
                Task<string> errorTask = process.StandardError.ReadToEndAsync();
                using (CancellationTokenRegistration cancellationRegistration = cancellationToken.Register(delegate
                {
                    try { if (!process.HasExited) process.Kill(); } catch { }
                }))
                {
                    await Task.Run(delegate { process.WaitForExit(); });
                }

                string output = await outputTask;
                string error = await errorTask;
                cancellationToken.ThrowIfCancellationRequested();
                if (process.ExitCode != 0)
                {
                    string detail = (error + "\r\n" + output).Trim();
                    if (detail.Length > 1200) detail = detail.Substring(detail.Length - 1200);
                    throw new InvalidOperationException("Ollama نتوانست مدل را ثبت کند. " + detail);
                }
            }

            List<string> models = await GetModelsAsync(cancellationToken);
            if (!models.Any(name => NormalizeModelName(name) == NormalizeModelName(ModelName)))
                throw new InvalidOperationException("فرایند ثبت پایان یافت، اما مدل در فهرست Ollama دیده نمی‌شود.");
        }
        finally
        {
            try { Directory.Delete(tempDirectory, true); } catch { }
        }
    }

    private static string FindOllamaApplication()
    {
        string registered = ReadAppPath("ollama app.exe");
        if (!String.IsNullOrEmpty(registered) && File.Exists(registered)) return registered;

        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        string[] candidates = new string[]
        {
            JoinPath(local, "Programs", "Ollama", "ollama app.exe"),
            JoinPath(local, "Ollama", "ollama app.exe"),
            JoinPath(programFiles, "Ollama", "ollama app.exe"),
            JoinPath(programFilesX86, "Ollama", "ollama app.exe")
        };
        string found = candidates.FirstOrDefault(candidate => !String.IsNullOrEmpty(candidate) && File.Exists(candidate));
        if (!String.IsNullOrEmpty(found)) return found;

        string cli = FindOllamaExecutable();
        if (!String.IsNullOrEmpty(cli))
        {
            string sibling = Path.Combine(Path.GetDirectoryName(cli), "ollama app.exe");
            if (File.Exists(sibling)) return sibling;
        }

        string startMenu = JoinPath(
            Environment.GetFolderPath(Environment.SpecialFolder.StartMenu),
            "Programs", "Ollama", "Ollama.lnk");
        if (!String.IsNullOrEmpty(startMenu) && File.Exists(startMenu)) return startMenu;
        return null;
    }

    private static string FindOllamaExecutable()
    {
        string registered = ReadAppPath("ollama.exe");
        if (!String.IsNullOrEmpty(registered) && File.Exists(registered)) return registered;
        string pathValue = Environment.GetEnvironmentVariable("PATH") ?? "";
        foreach (string folder in pathValue.Split(Path.PathSeparator))
        {
            if (String.IsNullOrWhiteSpace(folder)) continue;
            string candidate = Path.Combine(folder.Trim().Trim('"'), "ollama.exe");
            if (File.Exists(candidate)) return candidate;
        }
        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        string[] candidates = new string[]
        {
            JoinPath(local, "Programs", "Ollama", "ollama.exe"),
            JoinPath(programFiles, "Ollama", "ollama.exe"),
            JoinPath(programFilesX86, "Ollama", "ollama.exe")
        };
        return candidates.FirstOrDefault(candidate => !String.IsNullOrEmpty(candidate) && File.Exists(candidate));
    }

    private static string QuoteArgument(string value)
    {
        // Paths are checked to contain no quotes or line breaks. Preserve Windows backslashes.
        return "\"" + (value ?? "") + "\"";
    }

    private static string FormatBytes(long value)
    {
        return (value / 1024.0 / 1024.0 / 1024.0).ToString("0.00") + " GB";
    }
}
