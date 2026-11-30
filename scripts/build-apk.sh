#!/usr/bin/env bash
# Builds a signed release APK into apk/perfect-pitch-<version>.apk
#
# The signing key lives OUTSIDE the repo (default ~/Android/keystores/).
# It is created on first run. BACK IT UP: updates must be signed with the same key.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
KEY_DIR="${KEY_DIR:-$HOME/Android/keystores}"
KEYSTORE="$KEY_DIR/perfect-pitch.jks"
PASSFILE="$KEY_DIR/perfect-pitch.pass"
ALIAS=perfectpitch
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
VERSION=$(node -p "require('./package.json').version")

if [ ! -f "$KEYSTORE" ]; then
  echo "Creating signing key in $KEYSTORE"
  mkdir -p "$KEY_DIR" && chmod 700 "$KEY_DIR"
  head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$PASSFILE"
  chmod 600 "$PASSFILE"
  keytool -genkeypair -keystore "$KEYSTORE" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 36500 \
    -storepass:file "$PASSFILE" -keypass:file "$PASSFILE" -dname "CN=Perfect Pitch Trainer" >/dev/null
  chmod 600 "$KEYSTORE"
fi

echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm run build
npx cap sync android
(cd android && ./gradlew --quiet assembleRelease)

UNSIGNED=android/app/build/outputs/apk/release/app-release-unsigned.apk
mkdir -p apk
OUT="apk/perfect-pitch-$VERSION.apk"
"$BT/zipalign" -f -p 4 "$UNSIGNED" apk/aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$ALIAS" --ks-pass "file:$PASSFILE" \
  --out "$OUT" apk/aligned.apk
rm -f apk/aligned.apk apk/*.idsig
"$BT/apksigner" verify "$OUT"
echo "Built $OUT ($(du -h "$OUT" | cut -f1))"
