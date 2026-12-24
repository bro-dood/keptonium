#!/usr/bin/env bash
# Builds the app: official Kept frontend at the pinned commit + patches/ + our Android shell.
#   ./build.sh web      frontend only (work/kept/apps/android/www)
#   ./build.sh apk      everything; unsigned release APK (and a debug APK for e2e/) in out/
# Needs Node 22+, JDK 21 and (for apk) the Android SDK, platform 36.
set -euo pipefail
cd "$(dirname "$0")"
here=$PWD
source version.env
set -a; source app.env; set +a
src=$here/work/kept

rm -rf "$src"
mkdir -p "$src"
git -C "$src" init -q
git -C "$src" fetch -q --depth 1 "$KEPT_REPO" "$KEPT_COMMIT"
git -C "$src" checkout -q FETCH_HEAD
for patch in "$here"/patches/*.patch; do
  echo "> $(basename "$patch")"
  git -C "$src" apply --index "$patch"
done
# Art whose rights we can't confirm: old Google Keep style backgrounds (unused) and photos without a source.
rm -f "$src"/src/assets/images/backgrounds/image-[1-5]*.svg "$src/src/assets/images/ui-showcase.png"
rm -rf "$src/src/assets/images/demo-album"
mkdir -p "$src/apps"
cp -r shell "$src/apps/android"

# The complete source of this APK, to publish next to it (AGPL-3.0, section 6).
mkdir -p "$here/out"
tar czf "$here/out/source.tar.gz" --owner=0 --group=0 --exclude=.git --exclude=./out \
  --transform "s,^\.,$APP_NAME-source," .

(cd "$src" && npm ci --no-audit --no-fund)
cd "$src/apps/android"
npm ci --no-audit --no-fund
node scripts/prepare-web.mjs --build
cp "$here/LICENSE" www/LICENSE.txt
cp "$here/NOTICE.md" www/NOTICE.txt
[ "${1:-apk}" = web ] && exit 0

npx cap sync android
cd android
KEPT_VERSION_CODE=$BUILD ./gradlew --no-daemon testDebugUnitTest assembleDebug assembleRelease
cp app/build/outputs/apk/release/app-release-unsigned.apk "$here/out/app-unsigned.apk"
# Same app with its own ID (…kept.debug) and the throwaway key, only for e2e/.
cp app/build/outputs/apk/debug/app-debug.apk "$here/out/app-debug.apk"
