#!/usr/bin/env bash
set -Eeuo pipefail
MODEL_NAME='Hy-MT3-1.8B-Q8_0'
MODEL_FILE='Hy-MT3-1.8B-Q8_0.gguf'
MODEL_URL='https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true'
MINIMUM_BYTES=1800000000
EXPECTED_SHA256='03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'
fail() { printf '\nError: %s\n' "$1" >&2; exit 1; }
verify_file() {
  [[ -f "$1" ]] || fail "Model file not found: $1"
  local bytes hash
  bytes="$(wc -c < "$1" | tr -d '[:space:]')"
  [[ "$bytes" -ge "$MINIMUM_BYTES" ]] || fail "The model file is too small ($bytes bytes); it may be incomplete."
  if command -v sha256sum >/dev/null 2>&1; then hash="$(sha256sum "$1" | awk '{print $1}')"
  elif command -v shasum >/dev/null 2>&1; then hash="$(shasum -a 256 "$1" | awk '{print $1}')"
  else fail 'A SHA-256 utility (sha256sum or shasum) is required.'; fi
  [[ "$hash" == "$EXPECTED_SHA256" ]] || fail "SHA-256 verification failed. Expected $EXPECTED_SHA256, received $hash."
}
check_ollama() {
  command -v ollama >/dev/null 2>&1 || fail 'Ollama is not installed. Install it from https://ollama.com/download, open it, then run this script again.'
  local listing
  listing="$(ollama list 2>/dev/null)" || fail 'Ollama is installed, but its local server is not responding. Open Ollama and try again.'
  [[ -n "$listing" ]] || fail 'Ollama responded, but its model list could not be read. Restart Ollama and try again.'
  printf '%s\n' "$listing"
}
model_installed() { printf '%s\n' "$1" | awk 'NR > 1 {print $1}' | grep -Eiq '^Hy-MT3-1\.8B-Q8_0(:latest)?$'; }
import_model() {
  local model_path="$1" temp_dir safe_path
  temp_dir="$(mktemp -d "\${TMPDIR:-/tmp}/tazino-import.XXXXXX")"
  safe_path="$(cd "$(dirname "$model_path")" && pwd)/$(basename "$model_path")"
  if [[ "$safe_path" == *'"'* || "$safe_path" == *
  printf 'FROM "%s"\n' "$safe_path" > "$temp_dir/Modelfile"
  printf '\nImporting the verified model into Ollama...\n'
  if ! ollama create "$MODEL_NAME" -f "$temp_dir/Modelfile"; then rm -rf "$temp_dir"; fail "Ollama could not import the model. The GGUF file was not changed: $model_path"; fi
  if ! ollama show "$MODEL_NAME" >/dev/null; then rm -rf "$temp_dir"; fail "Ollama did not confirm '$MODEL_NAME'. The GGUF file was kept: $model_path"; fi
  local after
  after="$(ollama list 2>/dev/null)" || { rm -rf "$temp_dir"; fail "Could not verify Ollama's model list after import."; }
  model_installed "$after" || { rm -rf "$temp_dir"; fail "The import finished, but '$MODEL_NAME' is not in Ollama's model list."; }
  rm -rf "$temp_dir"
  printf "\nSuccess. '%s' is registered in Ollama.\n" "$MODEL_NAME"
}
printf '\nTazino Translator - model download and setup\nOllama is checked but never installed, started, stopped, or reconfigured.\n'
OLLAMA_MODELS="$(check_ollama)"
printf 'Ollama is already installed and responding.\n'
if model_installed "$OLLAMA_MODELS"; then
  ollama show "$MODEL_NAME" >/dev/null || fail "Ollama listed '$MODEL_NAME' but could not inspect it. Check the model before continuing."
  printf "'%s' is already installed and verified. No download is needed.\n" "$MODEL_NAME"
  exit 0
fi
printf '\nModel: %s\nDownload size: about 1.91 GB. Additional disk space is needed temporarily.\n' "$MODEL_FILE"
read -r -p 'Do you want Tazino to download this model? [y/N] ' answer
[[ "$answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'No files were downloaded. If you already have the GGUF file, run scripts/import-model.sh instead.\n'; exit 0; }
default_folder="$HOME/Downloads/Tazino"
read -r -p "Choose a download folder (Enter for $default_folder): " folder_input
download_folder="\${folder_input:-$default_folder}"
download_folder="\${download_folder/#\~/$HOME}"
[[ ! -e "$download_folder" || -d "$download_folder" ]] || fail 'The selected download location is a file, not a folder.'
if [[ ! -d "$download_folder" ]]; then
  read -r -p 'The folder does not exist. Create it? [y/N] ' create_answer
  [[ "$create_answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. No folder or file was created.\n'; exit 0; }
  mkdir -p "$download_folder"
fi
model_path="$download_folder/$MODEL_FILE"
downloaded_by_script=0
if [[ -e "$model_path" ]]; then
  verify_file "$model_path"
  printf 'A verified model file already exists at the selected location.\n'
  read -r -p 'Use this file and import it into Ollama? [y/N] ' use_existing
  [[ "$use_existing" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. The existing file was not changed.\n'; exit 0; }
else
  command -v curl >/dev/null 2>&1 || fail 'curl was not found. Install curl and try again.'
  partial_path="$download_folder/.$MODEL_FILE.$$.part"
  trap 'rm -f "\${partial_path:-}"' EXIT
  printf 'Downloading to: %s\n' "$download_folder"
  curl --fail --location --retry 3 --retry-delay 2 --output "$partial_path" "$MODEL_URL" || fail 'Download failed. Check your connection and try again.'
  verify_file "$partial_path"
  [[ ! -e "$model_path" ]] || fail 'The destination file appeared during download. It was not overwritten.'
  mv "$partial_path" "$model_path"; trap - EXIT; downloaded_by_script=1
fi
import_model "$model_path"
if [[ "$downloaded_by_script" -eq 1 ]]; then
  read -r -p "Keep the downloaded 1.91 GB GGUF file at '$model_path'? [y/N] " keep_answer
  if [[ ! "$keep_answer" =~ ^([yY]|[yY][eE][sS])$ ]]; then rm -f -- "$model_path"; printf 'The original download was removed. Ollama keeps its registered model data.\n'
  else printf 'The GGUF file was kept at: %s\n' "$model_path"; fi
fi
printf '\nSetup complete. Open Tazino Settings and refresh the Ollama model list.\n'
\n'* || "$safe_path" == *
  printf 'FROM "%s"\n' "$safe_path" > "$temp_dir/Modelfile"
  printf '\nImporting the verified model into Ollama...\n'
  if ! ollama create "$MODEL_NAME" -f "$temp_dir/Modelfile"; then rm -rf "$temp_dir"; fail "Ollama could not import the model. The GGUF file was not changed: $model_path"; fi
  if ! ollama show "$MODEL_NAME" >/dev/null; then rm -rf "$temp_dir"; fail "Ollama did not confirm '$MODEL_NAME'. The GGUF file was kept: $model_path"; fi
  local after
  after="$(ollama list 2>/dev/null)" || { rm -rf "$temp_dir"; fail "Could not verify Ollama's model list after import."; }
  model_installed "$after" || { rm -rf "$temp_dir"; fail "The import finished, but '$MODEL_NAME' is not in Ollama's model list."; }
  rm -rf "$temp_dir"
  printf "\nSuccess. '%s' is registered in Ollama.\n" "$MODEL_NAME"
}
printf '\nTazino Translator - model download and setup\nOllama is checked but never installed, started, stopped, or reconfigured.\n'
OLLAMA_MODELS="$(check_ollama)"
printf 'Ollama is already installed and responding.\n'
if model_installed "$OLLAMA_MODELS"; then
  ollama show "$MODEL_NAME" >/dev/null || fail "Ollama listed '$MODEL_NAME' but could not inspect it. Check the model before continuing."
  printf "'%s' is already installed and verified. No download is needed.\n" "$MODEL_NAME"
  exit 0
fi
printf '\nModel: %s\nDownload size: about 1.91 GB. Additional disk space is needed temporarily.\n' "$MODEL_FILE"
read -r -p 'Do you want Tazino to download this model? [y/N] ' answer
[[ "$answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'No files were downloaded. If you already have the GGUF file, run scripts/import-model.sh instead.\n'; exit 0; }
default_folder="$HOME/Downloads/Tazino"
read -r -p "Choose a download folder (Enter for $default_folder): " folder_input
download_folder="\${folder_input:-$default_folder}"
download_folder="\${download_folder/#\~/$HOME}"
[[ ! -e "$download_folder" || -d "$download_folder" ]] || fail 'The selected download location is a file, not a folder.'
if [[ ! -d "$download_folder" ]]; then
  read -r -p 'The folder does not exist. Create it? [y/N] ' create_answer
  [[ "$create_answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. No folder or file was created.\n'; exit 0; }
  mkdir -p "$download_folder"
fi
model_path="$download_folder/$MODEL_FILE"
downloaded_by_script=0
if [[ -e "$model_path" ]]; then
  verify_file "$model_path"
  printf 'A verified model file already exists at the selected location.\n'
  read -r -p 'Use this file and import it into Ollama? [y/N] ' use_existing
  [[ "$use_existing" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. The existing file was not changed.\n'; exit 0; }
else
  command -v curl >/dev/null 2>&1 || fail 'curl was not found. Install curl and try again.'
  partial_path="$download_folder/.$MODEL_FILE.$$.part"
  trap 'rm -f "\${partial_path:-}"' EXIT
  printf 'Downloading to: %s\n' "$download_folder"
  curl --fail --location --retry 3 --retry-delay 2 --output "$partial_path" "$MODEL_URL" || fail 'Download failed. Check your connection and try again.'
  verify_file "$partial_path"
  [[ ! -e "$model_path" ]] || fail 'The destination file appeared during download. It was not overwritten.'
  mv "$partial_path" "$model_path"; trap - EXIT; downloaded_by_script=1
fi
import_model "$model_path"
if [[ "$downloaded_by_script" -eq 1 ]]; then
  read -r -p "Keep the downloaded 1.91 GB GGUF file at '$model_path'? [y/N] " keep_answer
  if [[ ! "$keep_answer" =~ ^([yY]|[yY][eE][sS])$ ]]; then rm -f -- "$model_path"; printf 'The original download was removed. Ollama keeps its registered model data.\n'
  else printf 'The GGUF file was kept at: %s\n' "$model_path"; fi
fi
printf '\nSetup complete. Open Tazino Settings and refresh the Ollama model list.\n'
\r'* ]]; then rm -rf "$temp_dir"; fail 'The selected path contains unsupported quote or line-break characters.'; fi
  printf 'FROM "%s"\n' "$safe_path" > "$temp_dir/Modelfile"
  printf '\nImporting the verified model into Ollama...\n'
  if ! ollama create "$MODEL_NAME" -f "$temp_dir/Modelfile"; then rm -rf "$temp_dir"; fail "Ollama could not import the model. The GGUF file was not changed: $model_path"; fi
  if ! ollama show "$MODEL_NAME" >/dev/null; then rm -rf "$temp_dir"; fail "Ollama did not confirm '$MODEL_NAME'. The GGUF file was kept: $model_path"; fi
  local after
  after="$(ollama list 2>/dev/null)" || { rm -rf "$temp_dir"; fail "Could not verify Ollama's model list after import."; }
  model_installed "$after" || { rm -rf "$temp_dir"; fail "The import finished, but '$MODEL_NAME' is not in Ollama's model list."; }
  rm -rf "$temp_dir"
  printf "\nSuccess. '%s' is registered in Ollama.\n" "$MODEL_NAME"
}
printf '\nTazino Translator - model download and setup\nOllama is checked but never installed, started, stopped, or reconfigured.\n'
OLLAMA_MODELS="$(check_ollama)"
printf 'Ollama is already installed and responding.\n'
if model_installed "$OLLAMA_MODELS"; then
  ollama show "$MODEL_NAME" >/dev/null || fail "Ollama listed '$MODEL_NAME' but could not inspect it. Check the model before continuing."
  printf "'%s' is already installed and verified. No download is needed.\n" "$MODEL_NAME"
  exit 0
fi
printf '\nModel: %s\nDownload size: about 1.91 GB. Additional disk space is needed temporarily.\n' "$MODEL_FILE"
read -r -p 'Do you want Tazino to download this model? [y/N] ' answer
[[ "$answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'No files were downloaded. If you already have the GGUF file, run scripts/import-model.sh instead.\n'; exit 0; }
default_folder="$HOME/Downloads/Tazino"
read -r -p "Choose a download folder (Enter for $default_folder): " folder_input
download_folder="\${folder_input:-$default_folder}"
download_folder="\${download_folder/#\~/$HOME}"
[[ ! -e "$download_folder" || -d "$download_folder" ]] || fail 'The selected download location is a file, not a folder.'
if [[ ! -d "$download_folder" ]]; then
  read -r -p 'The folder does not exist. Create it? [y/N] ' create_answer
  [[ "$create_answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. No folder or file was created.\n'; exit 0; }
  mkdir -p "$download_folder"
fi
model_path="$download_folder/$MODEL_FILE"
downloaded_by_script=0
if [[ -e "$model_path" ]]; then
  verify_file "$model_path"
  printf 'A verified model file already exists at the selected location.\n'
  read -r -p 'Use this file and import it into Ollama? [y/N] ' use_existing
  [[ "$use_existing" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. The existing file was not changed.\n'; exit 0; }
else
  command -v curl >/dev/null 2>&1 || fail 'curl was not found. Install curl and try again.'
  partial_path="$download_folder/.$MODEL_FILE.$$.part"
  trap 'rm -f "\${partial_path:-}"' EXIT
  printf 'Downloading to: %s\n' "$download_folder"
  curl --fail --location --retry 3 --retry-delay 2 --output "$partial_path" "$MODEL_URL" || fail 'Download failed. Check your connection and try again.'
  verify_file "$partial_path"
  [[ ! -e "$model_path" ]] || fail 'The destination file appeared during download. It was not overwritten.'
  mv "$partial_path" "$model_path"; trap - EXIT; downloaded_by_script=1
fi
import_model "$model_path"
if [[ "$downloaded_by_script" -eq 1 ]]; then
  read -r -p "Keep the downloaded 1.91 GB GGUF file at '$model_path'? [y/N] " keep_answer
  if [[ ! "$keep_answer" =~ ^([yY]|[yY][eE][sS])$ ]]; then rm -f -- "$model_path"; printf 'The original download was removed. Ollama keeps its registered model data.\n'
  else printf 'The GGUF file was kept at: %s\n' "$model_path"; fi
fi
printf '\nSetup complete. Open Tazino Settings and refresh the Ollama model list.\n'
