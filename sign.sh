#!/usr/bin/env bash
# Signs an unsigned APK:  ./sign.sh <unsigned.apk> <out.apk> <folder with app.jks and password.txt>
# The key is not in this repo. Needs apksigner and zipalign (Android build-tools).
set -euo pipefail
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
zipalign -f -P 16 4 "$1" "$tmp/aligned.apk" 2>/dev/null || zipalign -f -p 4 "$1" "$tmp/aligned.apk"
apksigner sign --ks "$3/app.jks" --ks-key-alias app --ks-pass "file:$3/password.txt" \
  --v4-signing-enabled false --out "$2" "$tmp/aligned.apk"
apksigner verify --print-certs "$2"
