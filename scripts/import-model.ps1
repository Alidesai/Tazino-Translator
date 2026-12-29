$ErrorActionPreference = 'Stop'
$ModelName = 'Hy-MT3-1.8B-Q8_0'
$MinimumBytes = 1800000000
$ExpectedSha256 = '03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'
function Stop-Import([string]$Message) { Write-Host ([Environment]::NewLine + $Message) -ForegroundColor Red; exit 1 }
Write-Host 'Tazino Translator - import an existing GGUF file' -ForegroundColor Cyan
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { Stop-Import 'Ollama is not installed. Install it from https://ollama.com/download, open it, then run this script again.' }
$models = @(& ollama list 2>$null)
if ($LASTEXITCODE -ne 0 -or -not $models) { Stop-Import 'Ollama is installed, but its local server or model list is not responding. Open Ollama and try again.' }
Write-Host 'Ollama is already installed and responding.' -ForegroundColor Green
if (($models -join [Environment]::NewLine) -match '(?im)^\s*Hy-MT3-1\.8B-Q8_0(?::latest)?\s') {
  Write-Host "'$ModelName' is already installed and visible to Ollama. Nothing needs to be imported." -ForegroundColor Green
  & ollama show $ModelName | Out-Host
  if ($LASTEXITCODE -ne 0) { Stop-Import "Ollama listed '$ModelName' but could not inspect it. Check the model before continuing." }
  exit 0
}
$modelPath = $null
try {
  Add-Type -AssemblyName System.Windows.Forms
  $dialog = New-Object System.Windows.Forms.OpenFileDialog
  $dialog.Title = 'Select the verified Hy-MT3 GGUF model file'
  $dialog.Filter = 'GGUF model (*.gguf)|*.gguf|All files (*.*)|*.*'
  $dialog.CheckFileExists = $true
  if ($dialog.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { $modelPath = $dialog.FileName }
  else { Write-Host 'Cancelled. No files were changed.'; exit 0 }
} catch { Write-Host 'The file picker is unavailable; enter the full path manually.' -ForegroundColor Yellow }
if ([string]::IsNullOrWhiteSpace($modelPath)) { $modelPath = Read-Host 'Enter the full path to Hy-MT3-1.8B-Q8_0.gguf (or press Enter to cancel)' }
if ([string]::IsNullOrWhiteSpace($modelPath)) { Write-Host 'Cancelled. No files were changed.'; exit 0 }
$modelPath = [Environment]::ExpandEnvironmentVariables($modelPath.Trim().Trim('"'))
try {
  $modelPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($modelPath)
}
catch {
  Stop-Import "Could not resolve the selected file path. No files were changed. Details: $($_.Exception.Message)"
}
if (-not (Test-Path -LiteralPath $modelPath -PathType Leaf)) { Stop-Import 'The selected file does not exist. No files were changed.' }
$item = Get-Item -LiteralPath $modelPath
if ($item.Length -lt $MinimumBytes) { Stop-Import "The selected file is too small ($($item.Length) bytes) and may be incomplete." }
$actual = (Get-FileHash -LiteralPath $modelPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $ExpectedSha256) { Stop-Import "This is not the expected official Q8_0 model file. SHA-256: $actual. The source file was not changed." }
$confirm = Read-Host "Import the verified file '$modelPath' into Ollama as '$ModelName'? [Y/N]"
if ($confirm -notmatch '^(y|yes)$') { Write-Host 'Cancelled. The selected file was not moved, copied, or deleted.'; exit 0 }
$tempDir = Join-Path ([IO.Path]::GetTempPath()) ("Tazino-Import-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempDir | Out-Null
try {
  $safePath = $modelPath.Replace('\', '/')
  if ($safePath.Contains('"') -or $safePath.Contains([char]10) -or $safePath.Contains([char]13)) { throw 'The selected path contains unsupported quote or line-break characters.' }
  $encoding = New-Object System.Text.UTF8Encoding -ArgumentList $false
    [System.IO.File]::WriteAllText((Join-Path $tempDir 'Modelfile'), ('FROM "' + $safePath + '"'), $encoding)
  & ollama create $ModelName -f (Join-Path $tempDir 'Modelfile')
  if ($LASTEXITCODE -ne 0) { throw 'Ollama could not import the model. Your original GGUF file was not changed.' }
  & ollama show $ModelName | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'Ollama did not confirm the imported model. Your original GGUF file was not changed.' }
  $after = @(& ollama list 2>$null)
  if ($LASTEXITCODE -ne 0 -or (($after -join [Environment]::NewLine) -notmatch '(?im)^\s*Hy-MT3-1\.8B-Q8_0(?::latest)?\s')) { throw "The import finished, but '$ModelName' was not found in Ollama's model list." }
  Write-Host "Success. '$ModelName' is registered in Ollama. Your original GGUF file remains in place." -ForegroundColor Green
} catch { Stop-Import $_.Exception.Message }
finally { Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue }
