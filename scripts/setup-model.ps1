$ErrorActionPreference = 'Stop'
$ModelName = 'Hy-MT3-1.8B-Q8_0'
$ModelFileName = 'Hy-MT3-1.8B-Q8_0.gguf'
$ModelUrl = 'https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true'
$MinimumBytes = 1800000000
$ExpectedSha256 = '03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'
function Stop-Setup([string]$Message) { Write-Host ([Environment]::NewLine + $Message) -ForegroundColor Red; exit 1 }
function Test-ModelFile([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Model file not found: $Path" }
  $item = Get-Item -LiteralPath $Path
  if ($item.Length -lt $MinimumBytes) { throw "The model file is too small ($($item.Length) bytes); it may be incomplete." }
  $actual = (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $ExpectedSha256) { throw "SHA-256 verification failed. Expected $ExpectedSha256, received $actual." }
}
function Import-Model([string]$ModelPath) {
  $tempDir = Join-Path ([IO.Path]::GetTempPath()) ("Tazino-Import-" + [guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $tempDir | Out-Null
  try {
    $safePath = $ModelPath.Replace('\', '/')
    if ($safePath.Contains('"') -or $safePath.Contains([char]10) -or $safePath.Contains([char]13)) { throw 'The selected path contains unsupported quote or line-break characters.' }
    Set-Content -LiteralPath (Join-Path $tempDir 'Modelfile') -Encoding Ascii -Value ('FROM "' + $safePath + '"')
    & ollama create $ModelName -f (Join-Path $tempDir 'Modelfile')
    if ($LASTEXITCODE -ne 0) { throw 'Ollama could not import the model. The GGUF file was not changed.' }
    & ollama show $ModelName | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "Ollama did not confirm '$ModelName'." }
    $after = @(& ollama list 2>$null)
    if ($LASTEXITCODE -ne 0 -or (($after -join [Environment]::NewLine) -notmatch '(?im)^\s*Hy-MT3-1\.8B-Q8_0(?::latest)?\s')) { throw "The import finished, but '$ModelName' was not found in Ollama's model list." }
  } finally { Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue }
}
Write-Host 'Tazino Translator - model download and setup' -ForegroundColor Cyan
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { Stop-Setup 'Ollama is not installed. Install it from https://ollama.com/download, open it, then run this script again.' }
$models = @(& ollama list 2>$null)
if ($LASTEXITCODE -ne 0 -or -not $models) { Stop-Setup 'Ollama is installed, but its local server or model list is not responding. Open Ollama and try again.' }
Write-Host 'Ollama is already installed and responding.' -ForegroundColor Green
if (($models -join [Environment]::NewLine) -match '(?im)^\s*Hy-MT3-1\.8B-Q8_0(?::latest)?\s') {
  & ollama show $ModelName | Out-Host
  if ($LASTEXITCODE -ne 0) { Stop-Setup "Ollama listed '$ModelName' but could not inspect it. Check the model before continuing." }
  Write-Host "'$ModelName' is already installed and verified. No download is needed." -ForegroundColor Green
  exit 0
}
Write-Host 'Download size: about 1.91 GB. Additional disk space is needed temporarily.'
$answer = Read-Host 'Do you want Tazino to download this model? [Y/N]'
if ($answer -notmatch '^(y|yes)$') { Write-Host 'No files were downloaded. If you already have the GGUF file, run scripts\import-model.ps1 instead.'; exit 0 }
$defaultFolder = Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads\Tazino'
$folderInput = Read-Host "Choose a download folder (Enter for $defaultFolder)"
$downloadFolder = if ([string]::IsNullOrWhiteSpace($folderInput)) { $defaultFolder } else { [Environment]::ExpandEnvironmentVariables($folderInput.Trim().Trim('"')) }
if (Test-Path -LiteralPath $downloadFolder -PathType Leaf) { Stop-Setup 'The selected download location is a file, not a folder.' }
if (-not (Test-Path -LiteralPath $downloadFolder -PathType Container)) {
  $create = Read-Host 'The folder does not exist. Create it? [Y/N]'
  if ($create -notmatch '^(y|yes)$') { Write-Host 'Cancelled. No folder or file was created.'; exit 0 }
  New-Item -ItemType Directory -Path $downloadFolder -Force | Out-Null
}
$modelPath = Join-Path $downloadFolder $ModelFileName
$downloadedByScript = $false
if (Test-Path -LiteralPath $modelPath) {
  try { Test-ModelFile $modelPath } catch { Stop-Setup "The existing file failed verification and was not changed. Choose another folder. Details: $($_.Exception.Message)" }
  $useExisting = Read-Host "Use the verified existing file '$modelPath' and import it into Ollama? [Y/N]"
  if ($useExisting -notmatch '^(y|yes)
  if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) { Stop-Setup 'curl.exe was not found. Install or update Windows, then try again.' }
  $partialPath = Join-Path $downloadFolder ("." + $ModelFileName + "." + [guid]::NewGuid().ToString('N') + '.part')
  try {
    Write-Host "Downloading to: $downloadFolder" -ForegroundColor Yellow
    & curl.exe --fail --location --retry 3 --retry-delay 2 --output $partialPath $ModelUrl
    if ($LASTEXITCODE -ne 0) { throw 'Download failed. Check your connection and try again.' }
    Test-ModelFile $partialPath
    if (Test-Path -LiteralPath $modelPath) { throw 'The destination file appeared during download. It was not overwritten.' }
    Move-Item -LiteralPath $partialPath -Destination $modelPath
    $downloadedByScript = $true
  } catch { Remove-Item -LiteralPath $partialPath -Force -ErrorAction SilentlyContinue; Stop-Setup $_.Exception.Message }
}
try { Import-Model $modelPath } catch { Stop-Setup "$($_.Exception.Message) The verified GGUF file remains at: $modelPath" }
if ($downloadedByScript) {
  $keep = Read-Host "Keep the downloaded 1.91 GB GGUF file at '$modelPath'? [y/N]"
  if ($keep -notmatch '^(y|yes)$') { Remove-Item -LiteralPath $modelPath -Force; Write-Host 'The original download was removed. Ollama keeps its registered model data.' -ForegroundColor Green }
  else { Write-Host "The GGUF file was kept at: $modelPath" }
}
Write-Host 'Setup complete. Open Tazino Settings and refresh the Ollama model list.' -ForegroundColor Green
) { Write-Host 'Cancelled. The existing file was not changed.'; exit 0 }
} else {
  if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) { Stop-Setup 'curl.exe was not found. Install or update Windows, then try again.' }
  $partialPath = Join-Path $downloadFolder ("." + $ModelFileName + "." + [guid]::NewGuid().ToString('N') + '.part')
  try {
    Write-Host "Downloading to: $downloadFolder" -ForegroundColor Yellow
    & curl.exe --fail --location --retry 3 --retry-delay 2 --output $partialPath $ModelUrl
    if ($LASTEXITCODE -ne 0) { throw 'Download failed. Check your connection and try again.' }
    Test-ModelFile $partialPath
    if (Test-Path -LiteralPath $modelPath) { throw 'The destination file appeared during download. It was not overwritten.' }
    Move-Item -LiteralPath $partialPath -Destination $modelPath
    $downloadedByScript = $true
  } catch { Remove-Item -LiteralPath $partialPath -Force -ErrorAction SilentlyContinue; Stop-Setup $_.Exception.Message }
}
try { Import-Model $modelPath } catch { Stop-Setup "$($_.Exception.Message) The verified GGUF file remains at: $modelPath" }
if ($downloadedByScript) {
  $keep = Read-Host "Keep the downloaded 1.91 GB GGUF file at '$modelPath'? [y/N]"
  if ($keep -notmatch '^(y|yes)$') { Remove-Item -LiteralPath $modelPath -Force; Write-Host 'The original download was removed. Ollama keeps its registered model data.' -ForegroundColor Green }
  else { Write-Host "The GGUF file was kept at: $modelPath" }
}
Write-Host 'Setup complete. Open Tazino Settings and refresh the Ollama model list.' -ForegroundColor Green
