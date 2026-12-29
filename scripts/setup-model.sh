#!/usr/bin/env bash
set -Eeuo pipefail

MODEL_NAME='Hy-MT3-1.8B-Q8_0'
MODEL_FILE='Hy-MT3-1.8B-Q8_0.gguf'
MODEL_URL='https://huggingface.co/tencent/Hy-MT3-1.8B-GGUF/resolve/main/Hy-MT3-1.8B-Q8_0.gguf?download=true'
MINIMUM_BYTES=1800000000
EXPECTED_SHA256='03e246991a57d31fe01ac203331e032eabd327ffd0098e570411b811f6119af8'

printf '\nTazino Translator - local model setup\n'
printf 'This downloads Tencent official Q8_0 GGUF and imports it into Ollama.\n'
printf 'It does not install, start, stop, or configure Ollama.\n\n'

if ! command -v ollama >/dev/null 2>&1; then
  printf 'Ollama was not found. Install it from https://ollama.com/download, open it, then run this script again.\n' >&2
  exit 1
fi

if ! ollama list >/dev/null 2>&1; then
  printf 'Ollama is installed but its local server is not responding. Open the Ollama app/service and try again.\n' >&2
  exit 1
fi

if ollama list | awk 'NR > 1 {print $1}' | grep -Fxq "$MODEL_NAME" ||
   ollama list | awk 'NR > 1 {print $1}' | grep -Fxq "$MODEL_NAME:latest"; then
  printf "The model '%s' is already installed. No download is needed.\n" "$MODEL_NAME"
  exit 0
fi

TMP_DIR="$(mktemp -d)"
SUCCESS=0
cleanup() {
  if [[ "$SUCCESS" -eq 1 ]]; then
    rm -rf "$TMP_DIR"
  else
    printf 'Temporary files were kept for troubleshooting: %s\n' "$TMP_DIR" >&2
  fi
}
trap cleanup EXIT

printf 'Downloading the model (about 1.91 GB). Keep this terminal open...\n'
curl --fail --location --retry 3 --retry-delay 2 --output "$TMP_DIR/$MODEL_FILE" "$MODEL_URL"

DOWNLOADED_BYTES="$(wc -c < "$TMP_DIR/$MODEL_FILE" | tr -d '[:space:]')"
if [[ "$DOWNLOADED_BYTES" -lt "$MINIMUM_BYTES" ]]; then
  printf 'The downloaded file is unexpectedly small (%s bytes).\n' "$DOWNLOADED_BYTES" >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL_SHA256="$(sha256sum "$TMP_DIR/$MODEL_FILE" | awk '{print $1}')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL_SHA256="$(shasum -a 256 "$TMP_DIR/$MODEL_FILE" | awk '{print $1}')"
else
  printf 'A SHA-256 utility (sha256sum or shasum) is required to verify the model.\n' >&2
  exit 1
fi
if [[ "$ACTUAL_SHA256" != "$EXPECTED_SHA256" ]]; then
  printf 'SHA-256 verification failed. Expected %s, received %s.\n' "$EXPECTED_SHA256" "$ACTUAL_SHA256" >&2
  exit 1
fi

printf 'FROM ./%s\n' "$MODEL_FILE" > "$TMP_DIR/Modelfile"
printf 'Importing the model into Ollama...\n'
(
  cd "$TMP_DIR"
  ollama create "$MODEL_NAME" -f Modelfile
)
ollama show "$MODEL_NAME" >/dev/null

SUCCESS=1
printf "\nDone. Select '%s' in Tazino Settings.\n" "$MODEL_NAME"
