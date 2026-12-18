#!/usr/bin/env bash
# Compila la app de Android sin Gradle y la deja en descargas/mis-finanzas.apk (la publica GitHub Pages).
# Necesita: Java 17+, y en ~/Android/sdk: build-tools/36.1.0 y platforms/android-36.
# La firma vive FUERA del repositorio (~/Android/firma). Si se pierde, el celular no acepta la actualización:
# habría que desinstalar la app y volver a instalarla.
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_SDK:-$HOME/Android/sdk}"
BT="$SDK/build-tools/36.1.0"
JAR="$SDK/platforms/android-36/android.jar"
FIRMA="${FIRMA_DIR:-$HOME/Android/firma}"
VERSION="$(grep -o 'android:versionCode="[0-9]*"' AndroidManifest.xml | grep -o '[0-9]*')"

[ -x "$BT/aapt2" ] || { echo "Falta $BT (build-tools 36.1.0)"; exit 1; }
[ -f "$JAR" ] || { echo "Falta $JAR (platforms/android-36)"; exit 1; }

if [ ! -f "$FIRMA/misfinanzas.jks" ]; then
  mkdir -p "$FIRMA" && chmod 700 "$FIRMA"
  head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$FIRMA/clave.txt"
  chmod 600 "$FIRMA/clave.txt"
  keytool -genkeypair -keystore "$FIRMA/misfinanzas.jks" -storepass:file "$FIRMA/clave.txt" -keypass:file "$FIRMA/clave.txt" \
    -alias misfinanzas -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=Mis finanzas" >/dev/null 2>&1
  echo "Firma nueva creada en $FIRMA (no la borres)."
fi

T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
mkdir -p "$T/gen" "$T/clases" "$T/dex"

"$BT/aapt2" compile --dir res -o "$T/res.zip"
"$BT/aapt2" link -o "$T/base.apk" -I "$JAR" --manifest AndroidManifest.xml "$T/res.zip" \
  --java "$T/gen" --min-sdk-version 30 --target-sdk-version 35

javac -nowarn -Xlint:-options -source 1.8 -target 1.8 -encoding UTF-8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$T/clases" \
  $(find src "$T/gen" -name '*.java')
"$BT/d8" --release --min-api 30 --lib "$JAR" --output "$T/dex" $(find "$T/clases" -name '*.class')

cp "$T/dex/classes.dex" "$T/"
(cd "$T" && zip -q -u base.apk classes.dex)
"$BT/zipalign" -p -f 4 "$T/base.apk" "$T/alineado.apk"
mkdir -p ../descargas
"$BT/apksigner" sign --ks "$FIRMA/misfinanzas.jks" --ks-pass "file:$FIRMA/clave.txt" --ks-key-alias misfinanzas \
  --out ../descargas/mis-finanzas.apk "$T/alineado.apk"
rm -f ../descargas/mis-finanzas.apk.idsig
"$BT/apksigner" verify ../descargas/mis-finanzas.apk
echo "Listo: descargas/mis-finanzas.apk (versión $VERSION, $(du -h ../descargas/mis-finanzas.apk | cut -f1))"
