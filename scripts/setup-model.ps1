$ErrorActionPreference = 'Stop'

$ModelName = 'Hy-MT3-1.8B-Q8_0'
$ModelFileName = 'Hy-MT3-1.8B-Q8_0.gguf'
$ModelUrl = 'https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true'
$MinimumBytes = 1800000000
$ExpectedSha256 = '03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'

Write-Host ''
Write-Host 'Tazino Translator - local model setup' -ForegroundColor Cyan
Write-Host 'This downloads Tencent official Q8_0 GGUF and imports it into Ollama.'
Write-Host 'It does not install, start, stop, or configure Ollama.'
Write-Host ''

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
  throw 'Ollama was not found. Install Ollama from https://ollama.com/download, open it, then run this script again.'
}

$existing = & ollama list 2>$null
if ($LASTEXITCODE -ne 0) {
  throw 'Ollama is installed but its local server is not responding. Open the Ollama app, wait until it is ready, and run this script again.'
}
if (($existing -join [Environment]::NewLine) -match '(?im)^\s*Hy-MT3-1\.8B-Q8_0(?::latest)?\s') {
  Write-Host "The model '$ModelName' is already installed. No download is needed." -ForegroundColor Green
  exit 0
}

$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("Tazino-HyMT3-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempDir | Out-Null
$modelPath = Join-Path $tempDir $ModelFileName
$success = $false

try {
  Write-Host 'Downloading the model (about 1.91 GB). Keep this window open...' -ForegroundColor Yellow
  & curl.exe --fail --location --retry 3 --retry-delay 2 --output $modelPath $ModelUrl
  if ($LASTEXITCODE -ne 0) {
    throw 'The model download failed. Check your connection and run the script again.'
  }

  $downloadedBytes = (Get-Item -LiteralPath $modelPath).Length
  if ($downloadedBytes -lt $MinimumBytes) {
    throw "The downloaded file is unexpectedly small ($downloadedBytes bytes). The file was kept at: $modelPath"
  }

  $actualSha256 = (Get-FileHash -LiteralPath $modelPath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actualSha256 -ne $ExpectedSha256) {
    throw "SHA-256 verification failed. Expected $ExpectedSha256, received $actualSha256. The file was kept at: $modelPath"
  }

  Set-Content -LiteralPath (Join-Path $tempDir 'Modelfile') -Encoding Ascii -Value "FROM ./$ModelFileName"
  Write-Host 'Importing the model into Ollama...' -ForegroundColor Yellow
  Push-Location $tempDir
  try {
    & ollama create $ModelName -f (Join-Path $tempDir 'Modelfile')
    if ($LASTEXITCODE -ne 0) {
      throw "Ollama could not import the model. The downloaded file was kept at: $modelPath"
    }
  }
  finally {
    Pop-Location
  }

  & ollama show $ModelName | Out-Host
  if ($LASTEXITCODE -ne 0) {
    throw "The model import command finished, but Ollama could not verify '$ModelName'. Check 'ollama list'."
  }

  $success = $true
  Write-Host ''
  Write-Host "Done. Select '$ModelName' in Tazino Settings." -ForegroundColor Green
}
finally {
  if ($success) {
    Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
  }
  else {
    Write-Host "Temporary files were kept for troubleshooting: $tempDir" -ForegroundColor Yellow
  }
}
