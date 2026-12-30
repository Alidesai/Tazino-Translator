using System;
using System.Collections;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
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
        Application.Run(new SetupForm());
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
    private readonly Button copyOriginButton = new Button();
    private readonly Button cancelOperationButton = new Button();
    private CancellationTokenSource operationCancellation;
    private Button refreshModelButton;
    private bool busy;
    private bool connectionCheckInProgress;
    private bool ollamaOnline;
    private bool modelInstalled;

    public SetupForm()
    {
        Text = "Tazino Setup";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(720, 740);
        Size = new Size(780, 740);
        BackColor = Color.FromArgb(15, 20, 32);
        ForeColor = Color.FromArgb(232, 238, 248);
        Font = new Font("Segoe UI", 9.5F, FontStyle.Regular);
        RightToLeft = RightToLeft.Yes;
        RightToLeftLayout = true;
        FormBorderStyle = FormBorderStyle.FixedSingle;
        MaximizeBox = false;

        http.Timeout = TimeSpan.FromHours(4.5);

        BuildInterface();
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
        Panel header = new Panel();
        header.Dock = DockStyle.Top;
        header.Height = 94;
        header.BackColor = Color.FromArgb(20, 28, 44);
        Controls.Add(header);

        Label title = new Label();
        title.Text = "تازینو | دستیار راه‌اندازی";
        title.Font = new Font("Segoe UI", 17F, FontStyle.Bold);
        title.ForeColor = Color.FromArgb(243, 247, 255);
        title.TextAlign = ContentAlignment.MiddleRight;
        title.SetBounds(24, 12, 700, 36);
        header.Controls.Add(title);

        Label caption = new Label();
        caption.Text = "دستیار جداگانهٔ Windows برای آماده‌سازی Ollama و مدل؛ نه نصب‌کنندهٔ افزونهٔ Chrome";
        caption.ForeColor = Color.FromArgb(157, 174, 197);
        caption.TextAlign = ContentAlignment.MiddleRight;
        caption.SetBounds(24, 52, 700, 24);
        header.Controls.Add(caption);

        Panel introCard = CreateCard(68);
        introCard.SetBounds(20, 112, 724, 68);
        introCard.BackColor = Color.FromArgb(35, 40, 53);
        Controls.Add(introCard);

        Label introTitle = new Label();
        introTitle.Text = "این فایل افزونهٔ Chrome را نصب نمی‌کند";
        introTitle.Font = new Font(Font, FontStyle.Bold);
        introTitle.ForeColor = Color.FromArgb(255, 210, 145);
        introTitle.TextAlign = ContentAlignment.MiddleRight;
        introTitle.SetBounds(18, 8, 672, 23);
        introCard.Controls.Add(introTitle);

        Label introDetail = new Label();
        introDetail.Text = "افزونه را جداگانه در Chrome از مسیر chrome://extensions و گزینهٔ Load unpacked بارگذاری کنید. این دستیار فقط مجوز اتصال Ollama و مدل ترجمه را آماده می‌کند.";
        introDetail.ForeColor = Color.FromArgb(178, 194, 216);
        introDetail.TextAlign = ContentAlignment.MiddleRight;
        introDetail.SetBounds(18, 32, 672, 29);
        introCard.Controls.Add(introDetail);

        Panel connectionCard = CreateCard(108);
        connectionCard.SetBounds(20, 194, 724, 112);
        Controls.Add(connectionCard);

        AddCardTitle(connectionCard, "۱. بررسی اتصال Ollama", 12);
        connectionValue.Text = "در حال بررسی…";
        connectionValue.Font = new Font(Font, FontStyle.Bold);
        connectionValue.ForeColor = Color.FromArgb(110, 211, 183);
        connectionValue.TextAlign = ContentAlignment.MiddleRight;
        connectionValue.SetBounds(18, 38, 470, 24);
        connectionCard.Controls.Add(connectionValue);

        connectionDetail.Text = "Ollama باید روی همین رایانه اجرا شده باشد.";
        connectionDetail.ForeColor = Color.FromArgb(165, 179, 199);
        connectionDetail.TextAlign = ContentAlignment.MiddleRight;
        connectionDetail.SetBounds(18, 65, 470, 24);
        connectionCard.Controls.Add(connectionDetail);

        refreshButton.Text = "بررسی دوباره";
        StyleButton(refreshButton, false);
        refreshButton.SetBounds(520, 42, 170, 38);
        refreshButton.Click += async delegate { await RefreshConnectionAsync(); };
        connectionCard.Controls.Add(refreshButton);

        Panel accessCard = CreateCard(116);
        accessCard.SetBounds(20, 318, 724, 120);
        Controls.Add(accessCard);
        AddCardTitle(accessCard, "۲. اجازهٔ اتصال افزونه", 12);

        Label accessInfo = new Label();
        accessInfo.Text = "برای ارتباط افزونه با Ollama، مبدأ ثابت همین نسخه به تنظیمات کاربر اضافه می‌شود. بعد از آن باید Ollama را کاملاً ببندید و دوباره باز کنید.";
        accessInfo.ForeColor = Color.FromArgb(165, 179, 199);
        accessInfo.TextAlign = ContentAlignment.MiddleRight;
        accessInfo.SetBounds(18, 40, 470, 52);
        accessCard.Controls.Add(accessInfo);

        originValue.Text = ExtensionOrigin;
        originValue.Font = new Font("Consolas", 8.5F, FontStyle.Regular);
        originValue.ForeColor = Color.FromArgb(129, 199, 255);
        originValue.TextAlign = ContentAlignment.MiddleLeft;
        originValue.RightToLeft = RightToLeft.No;
        originValue.SetBounds(18, 91, 470, 18);
        accessCard.Controls.Add(originValue);

        allowOriginButton.Text = "افزودن مجوز اتصال";
        StyleButton(allowOriginButton, true);
        allowOriginButton.SetBounds(520, 44, 170, 38);
        allowOriginButton.Click += delegate { AddExtensionOrigin(); };
        accessCard.Controls.Add(allowOriginButton);

        copyOriginButton.Text = "کپی مبدأ";
        StyleButton(copyOriginButton, false);
        copyOriginButton.SetBounds(520, 86, 170, 28);
        copyOriginButton.Click += delegate
        {
            try
            {
                Clipboard.SetText(ExtensionOrigin);
                SetStatus("مبدأ افزونه کپی شد.");
            }
            catch (Exception ex)
            {
                SetStatus("کپی انجام نشد: " + ex.Message);
            }
        };
        accessCard.Controls.Add(copyOriginButton);

        Panel modelCard = CreateCard(174);
        modelCard.SetBounds(20, 450, 724, 178);
        Controls.Add(modelCard);
        AddCardTitle(modelCard, "۳. نصب یا واردکردن مدل ترجمه", 12);

        modelValue.Text = "برای بررسی مدل، ابتدا اتصال Ollama را بررسی کنید.";
        modelValue.ForeColor = Color.FromArgb(165, 179, 199);
        modelValue.TextAlign = ContentAlignment.MiddleRight;
        modelValue.SetBounds(18, 40, 672, 26);
        modelCard.Controls.Add(modelValue);

        Label modelInfo = new Label();
        modelInfo.Text = "مدل پیش‌فرض: Hy-MT3 1.8B · حجم دانلود حدود ۱٫۹۱ گیگابایت · بررسی SHA-256";
        modelInfo.ForeColor = Color.FromArgb(140, 157, 180);
        modelInfo.TextAlign = ContentAlignment.MiddleRight;
        modelInfo.SetBounds(18, 69, 672, 22);
        modelCard.Controls.Add(modelInfo);

        progress.SetBounds(18, 97, 672, 12);
        progress.Style = ProgressBarStyle.Continuous;
        progress.Value = 0;
        modelCard.Controls.Add(progress);

        downloadButton.Text = "دریافت و نصب مدل";
        StyleButton(downloadButton, true);
        downloadButton.SetBounds(18, 122, 200, 38);
        downloadButton.Click += async delegate { await DownloadAndInstallAsync(); };
        modelCard.Controls.Add(downloadButton);

        importButton.Text = "واردکردن فایل موجود";
        StyleButton(importButton, false);
        importButton.SetBounds(230, 122, 200, 38);
        importButton.Click += async delegate { await ImportExistingAsync(); };
        modelCard.Controls.Add(importButton);

        refreshModelButton = new Button();
        refreshModelButton.Text = "بررسی وضعیت";
        StyleButton(refreshModelButton, false);
        refreshModelButton.SetBounds(442, 122, 160, 38);
        refreshModelButton.Click += async delegate { await RefreshConnectionAsync(); };
        modelCard.Controls.Add(refreshModelButton);

        Panel footer = new Panel();
        footer.Dock = DockStyle.Bottom;
        footer.Height = 54;
        footer.BackColor = Color.FromArgb(20, 28, 44);
        Controls.Add(footer);

        statusValue.Text = "برای شروع، وضعیت اتصال را بررسی می‌کنیم.";
        statusValue.ForeColor = Color.FromArgb(173, 190, 213);
        statusValue.TextAlign = ContentAlignment.MiddleRight;
        statusValue.SetBounds(20, 10, 530, 32);
        footer.Controls.Add(statusValue);

        cancelOperationButton.Text = "لغو عملیات";
        StyleButton(cancelOperationButton, false);
        cancelOperationButton.SetBounds(566, 8, 174, 36);
        cancelOperationButton.Visible = false;
        cancelOperationButton.Click += delegate { CancelCurrentOperation(); };
        footer.Controls.Add(cancelOperationButton);

        UpdateControls();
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
        title.TextAlign = ContentAlignment.MiddleRight;
        title.SetBounds(18, top, 672, 24);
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

    private void SetStatus(string message)
    {
        statusValue.Text = message;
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
        if (refreshModelButton != null) refreshModelButton.Enabled = !operationActive;
        allowOriginButton.Enabled = !operationActive;
        copyOriginButton.Enabled = !operationActive;
        downloadButton.Enabled = !operationActive && ollamaOnline && !modelInstalled;
        importButton.Enabled = !operationActive && ollamaOnline && !modelInstalled;
        cancelOperationButton.Visible = busy;
        cancelOperationButton.Enabled = busy && operationCancellation != null && !operationCancellation.IsCancellationRequested;
    }

    private async Task RefreshConnectionAsync()
    {
        if (busy || connectionCheckInProgress) return;
        connectionCheckInProgress = true;
        UpdateControls();
        connectionValue.Text = "در حال بررسی اتصال…";
        connectionValue.ForeColor = Color.FromArgb(129, 199, 255);
        connectionDetail.Text = "در حال خواندن وضعیت سرویس و فهرست مدل‌ها";
        try
        {
            string versionJson = await GetApiTextAsync("/api/version", 8000);
            string version = ReadVersion(versionJson);
            List<string> models = await GetModelsAsync();
            ollamaOnline = true;
            modelInstalled = models.Any(name => NormalizeModelName(name) == NormalizeModelName(ModelName));
            bool originConfigured = IsExtensionOriginConfigured();

            connectionValue.Text = "API محلی Ollama در دسترس است" + (String.IsNullOrEmpty(version) ? "" : " · نسخه " + version);
            connectionValue.ForeColor = Color.FromArgb(110, 211, 183);
            connectionDetail.Text = originConfigured
                ? "سرویس پاسخ می‌دهد و مبدأ افزونه در تنظیمات محیطی ثبت شده است. اگر Chrome هنوز متصل نیست، Ollama را کاملاً ببندید و دوباره باز کنید."
                : "این برنامه به API محلی دسترسی دارد، اما مبدأ دقیق افزونه در OLLAMA_ORIGINS ثبت نشده است. ابتدا «افزودن مجوز اتصال» را بزنید.";
            allowOriginButton.Text = originConfigured ? "بازبینی مجوز" : "افزودن مجوز اتصال";
            modelValue.Text = modelInstalled
                ? "مدل " + ModelName + " از قبل نصب و در Ollama ثبت شده است."
                : "Ollama آماده است؛ مدل پیش‌فرض هنوز در فهرست نصب‌شده‌ها نیست.";
            modelValue.ForeColor = modelInstalled
                ? Color.FromArgb(110, 211, 183)
                : Color.FromArgb(255, 202, 125);
            SetStatus(!originConfigured
                ? "API محلی پاسخ می‌دهد، اما برای دسترسی Chrome باید مبدأ افزونه مجاز شود."
                : modelInstalled
                    ? "API در دسترس است و مدل ثبت شده؛ پس از راه‌اندازی دوباره Ollama، اتصال را داخل افزونه بررسی کنید."
                    : "اتصال محلی برقرار است. برای نصب مدل، دریافت یا واردکردن فایل را انتخاب کنید.");
        }
        catch (Exception ex)
        {
            ollamaOnline = false;
            modelInstalled = false;
            connectionValue.Text = "اتصال کامل برقرار نشد";
            connectionValue.ForeColor = Color.FromArgb(255, 151, 142);
            connectionDetail.Text = "Ollama را باز نگه دارید؛ برای دسترسی افزونه، مجوز مرحلهٔ ۲ را تنظیم و Ollama را دوباره اجرا کنید.";
            modelValue.Text = "ابتدا اتصال Ollama را برقرار کنید.";
            modelValue.ForeColor = Color.FromArgb(165, 179, 199);
            SetStatus("جزئیات بررسی: " + ex.Message);
        }
        finally
        {
            connectionCheckInProgress = false;
            UpdateControls();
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
        if (root == null || !root.TryGetValue("models", out raw) || (items = raw as IEnumerable) == null)
            return names;

        foreach (object item in items)
        {
            Dictionary<string, object> model = item as Dictionary<string, object>;
            object value;
            if (model != null && model.TryGetValue("name", out value) && value != null)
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
        string effectiveValue = userValue == null ? machineValue : userValue;
        return effectiveValue.Split(',').Any(item =>
            String.Equals(item.Trim(), ExtensionOrigin, StringComparison.OrdinalIgnoreCase) ||
            String.Equals(item.Trim(), "chrome-extension://*", StringComparison.OrdinalIgnoreCase));
    }

    private void AddExtensionOrigin()
    {
        try
        {
            string userValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.User);
            string machineValue = Environment.GetEnvironmentVariable("OLLAMA_ORIGINS", EnvironmentVariableTarget.Machine) ?? "";
            // On Windows, the user-level variable takes precedence when it exists.
            string effectiveValue = userValue == null ? machineValue : userValue;
            List<string> origins = new List<string>();

            foreach (string item in effectiveValue.Split(','))
            {
                string cleaned = item.Trim();
                if (cleaned.Length > 0 && !origins.Contains(cleaned, StringComparer.OrdinalIgnoreCase))
                    origins.Add(cleaned);
            }

            if (origins.Any(x => String.Equals(x, "chrome-extension://*", StringComparison.OrdinalIgnoreCase)))
            {
                SetStatus("دسترسی عمومی افزونه‌ها از قبل فعال است؛ هیچ تنظیمی تغییر نکرد.");
                MessageBox.Show(this,
                    "در OLLAMA_ORIGINS از قبل chrome-extension://* وجود دارد. همهٔ افزونه‌های Chrome مجازند؛ تنظیمی تغییر نکرد.",
                    "دسترسی Ollama", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            if (origins.Contains(ExtensionOrigin, StringComparer.OrdinalIgnoreCase))
            {
                SetStatus("مبدأ دقیق تازینو از قبل در OLLAMA_ORIGINS ثبت شده است.");
                MessageBox.Show(this,
                    "مبدأ دقیق تازینو از قبل در تنظیمات مؤثر OLLAMA_ORIGINS وجود دارد.\r\n\r\nاگر Ollama پیش از این تنظیم اجرا شده است، آن را کاملاً ببندید و دوباره باز کنید.",
                    "دسترسی از قبل ثبت شده است", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            origins.Add(ExtensionOrigin);
            Environment.SetEnvironmentVariable("OLLAMA_ORIGINS", String.Join(",", origins), EnvironmentVariableTarget.User);
            BroadcastEnvironmentChange();
            SetStatus("مبدأ دقیق تازینو به تنظیمات کاربر افزوده شد. Ollama را کاملاً ببندید و دوباره باز کنید.");
            MessageBox.Show(this,
                "مجوز مبدأ دقیق تازینو ذخیره و به برنامه‌های در حال اجرا اعلام شد.\r\n\r\nاکنون Ollama را از System Tray کاملاً ببندید و دوباره باز کنید. سپس در پنجرهٔ تازینو «بررسی دوباره» را بزنید.",
                "تنظیم دسترسی انجام شد", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
        catch (Exception ex)
        {
            SetStatus("ذخیرهٔ مجوز انجام نشد: " + ex.Message);
            MessageBox.Show(this,
                "تغییر OLLAMA_ORIGINS انجام نشد.\r\n\r\n" + ex.Message,
                "خطا در تنظیم دسترسی", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void BroadcastEnvironmentChange()
    {
        UIntPtr result;
        SendMessageTimeout(new IntPtr(0xffff), 0x001A, UIntPtr.Zero, "Environment", 0x0002, 5000, out result);
    }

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
        if (busy || !ollamaOnline || modelInstalled) return;

        string downloadDirectory = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),
            "Downloads", "Tazino");

        using (FolderBrowserDialog picker = new FolderBrowserDialog())
        {
            picker.Description = "محل ذخیرهٔ فایل مدل ۱٫۹۱ گیگابایتی را انتخاب کنید.";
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
            MessageBox.Show(this,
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
        if (busy || !ollamaOnline || modelInstalled) return;
        using (OpenFileDialog picker = new OpenFileDialog())
        {
            picker.Title = "فایل رسمی Hy-MT3 را انتخاب کنید";
            picker.Filter = "GGUF model (*.gguf)|*.gguf|All files (*.*)|*.*";
            picker.CheckFileExists = true;
            picker.Multiselect = false;
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            await ImportVerifiedFileAsync(picker.FileName, false);
        }
    }

    private async Task ImportVerifiedFileAsync(string modelPath, bool downloadedByAssistant)
    {
        if (busy) return;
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
                DialogResult keep = MessageBox.Show(this,
                    "مدل با موفقیت ثبت شد.\r\n\r\nآیا فایل اصلی GGUF را هم نگه می‌دارید؟ نگه‌نداشتن آن حدود ۱٫۹۱ گیگابایت فضا آزاد می‌کند؛ Ollama نسخهٔ ثبت‌شدهٔ خود را حفظ می‌کند.",
                    "حذف فایل دانلودشده؟", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
                if (keep == DialogResult.No)
                {
                    try
                    {
                        File.Delete(modelPath);
                        SetStatus("مدل آماده است؛ فایل دانلود اولیه حذف شد.");
                    }
                    catch (Exception ex)
                    {
                        SetStatus("مدل آماده است، اما فایل دانلود اولیه حذف نشد: " + ex.Message);
                    }
                }
                else
                {
                    SetStatus("مدل آماده است؛ فایل اصلی در " + modelPath + " نگه داشته شد.");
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
            MessageBox.Show(this,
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

    private static string FindOllamaExecutable()
    {
        string pathValue = Environment.GetEnvironmentVariable("PATH") ?? "";
        foreach (string folder in pathValue.Split(Path.PathSeparator))
        {
            string candidate = Path.Combine(folder.Trim().Trim('"'), "ollama.exe");
            if (File.Exists(candidate)) return candidate;
        }

        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string[] candidates = new string[]
        {
            Path.Combine(local, "Programs", "Ollama", "ollama.exe"),
            Path.Combine(programFiles, "Ollama", "ollama.exe")
        };
        return candidates.FirstOrDefault(File.Exists);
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
