#!/usr/bin/env bash
set -Eeuo pipefail
MODEL_NAME='Hy-MT3-1.8B-Q8_0'
MINIMUM_BYTES=1800000000
EXPECTED_SHA256='03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'
fail() { printf '\nError: %s\n' "$1" >&2; exit 1; }
verify_file() {
  [[ -f "$1" ]] || fail "The selected file does not exist: $1"
  local bytes hash
  bytes="$(wc -c < "$1" | tr -d '[:space:]')"
  [[ "$bytes" -ge "$MINIMUM_BYTES" ]] || fail "The selected file is too small ($bytes bytes) and may be incomplete."
  if command -v sha256sum >/dev/null 2>&1; then hash="$(sha256sum "$1" | awk '{print $1}')"
  elif command -v shasum >/dev/null 2>&1; then hash="$(shasum -a 256 "$1" | awk '{print $1}')"
  else fail 'A SHA-256 utility (sha256sum or shasum) is required.'; fi
  [[ "$hash" == "$EXPECTED_SHA256" ]] || fail "This is not the expected official Q8_0 model file. SHA-256: $hash. The source file was not changed."
}
printf '\nTazino Translator - import an existing GGUF file\n'
command -v ollama >/dev/null 2>&1 || fail 'Ollama is not installed. Install it from https://ollama.com/download, open it, then run this script again.'
models="$(ollama list 2>/dev/null)" || fail 'Ollama is installed, but its local server is not responding. Open Ollama and try again.'
[[ -n "$models" ]] || fail 'Ollama responded, but its model list could not be read. Restart Ollama and try again.'
printf 'Ollama is already installed and responding.\n'
if printf '%s\n' "$models" | awk 'NR > 1 {print $1}' | grep -Eiq '^Hy-MT3-1\.8B-Q8_0(:latest)?$'; then
  printf "'%s' is already installed and visible to Ollama. Nothing needs to be imported.\n" "$MODEL_NAME"
  ollama show "$MODEL_NAME"
  exit 0
fi
model_path=''
picker_available=0
if [[ "$(uname -s)" == 'Darwin' ]] && command -v osascript >/dev/null 2>&1; then
  picker_available=1
  model_path="$(osascript -e 'POSIX path of (choose file with prompt "Select the verified Hy-MT3 GGUF model file")' 2>/dev/null || true)"
elif command -v zenity >/dev/null 2>&1; then
  picker_available=1
  model_path="$(zenity --file-selection --title='Select the verified Hy-MT3 GGUF model file' --file-filter='GGUF model (*.gguf) | *.gguf' 2>/dev/null || true)"
elif command -v kdialog >/dev/null 2>&1; then
  picker_available=1
  model_path="$(kdialog --getopenfilename "$HOME" '*.gguf|GGUF model files' 2>/dev/null || true)"
fi
if [[ "$picker_available" -eq 1 && -z "$model_path" ]]; then printf 'Cancelled. No files were changed.\n'; exit 0; fi
if [[ "$picker_available" -eq 0 ]]; then
  read -r -p 'Enter the full path to Hy-MT3-1.8B-Q8_0.gguf (or press Enter to cancel): ' model_path
  model_path="$(printf '%s' "$model_path" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [[ "$model_path" == \"*\" ]]; then model_path="${model_path:1:${#model_path}-2}"; fi
  if [[ "$model_path" == \'*\' ]]; then model_path="${model_path:1:${#model_path}-2}"; fi
fi
[[ -n "$model_path" ]] || { printf 'Cancelled. No files were changed.\n'; exit 0; }
if [[ "$model_path" == '~/'* ]]; then model_path="$HOME/$(printf '%s' "$model_path" | cut -c3-)"; fi
verify_file "$model_path"
model_path="$(cd "$(dirname "$model_path")" && pwd)/$(basename "$model_path")"
[[ "$model_path" != *'"'* && "$model_path" != *$'\n'* && "$model_path" != *$'\r'* ]] || fail 'The selected path contains unsupported quote or line-break characters.'
read -r -p "Import the verified file '$model_path' into Ollama as '$MODEL_NAME'? [y/N] " answer
[[ "$answer" =~ ^([yY]|[yY][eE][sS])$ ]] || { printf 'Cancelled. The selected file was not moved, copied, or deleted.\n'; exit 0; }
temp_dir="$(mktemp -d /tmp/tazino-import.XXXXXX)"
trap 'rm -rf "$temp_dir"' EXIT
printf 'FROM "%s"\n' "$model_path" > "$temp_dir/Modelfile"
printf '\nImporting the model into Ollama...\n'
ollama create "$MODEL_NAME" -f "$temp_dir/Modelfile" || fail 'Ollama could not import the model. Your original GGUF file was not changed.'
ollama show "$MODEL_NAME" >/dev/null || fail 'Ollama did not confirm the imported model. Your original GGUF file was not changed.'
after="$(ollama list 2>/dev/null)" || fail "Could not verify Ollama's model list after import."
printf '%s\n' "$after" | awk 'NR > 1 {print $1}' | grep -Eiq '^Hy-MT3-1\.8B-Q8_0(:latest)?$' || fail "The import finished, but '$MODEL_NAME' was not found in Ollama's model list."
printf "\nSuccess. '%s' is registered in Ollama. Your original GGUF file remains in place.\n" "$MODEL_NAME"
