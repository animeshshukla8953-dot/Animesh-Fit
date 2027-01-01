#!/bin/bash
set -eu
cd "$(dirname "$0")"
B=${BUILD_TOOLS:-/tmp/android-15}
J=${ANDROID_JAR:-/tmp/android-35/android.jar}
D=$(mktemp -d)
mkdir "$D/classes"
java -jar "${ECJ:-/tmp/ecj.jar}" -8 -nowarn -proc:none -bootclasspath "$J:$B/core-lambda-stubs.jar" -d "$D/classes" *.java
"$B/d8" --lib "$J" --min-api 26 --output "$D" "$D"/classes/in/animesh/fit/*.class
"$B/aapt" package -f -M AndroidManifest.xml -S res -I "$J" -A ../dist -F "$D/app.apk"
(cd "$D"; "$B/aapt" add app.apk classes.dex)
"$B/zipalign" -f 4 "$D/app.apk" "$D/fit.apk"
"$B/apksigner" sign --ks "${KEYSTORE:-/tmp/fit.p12}" --ks-pass env:FIT_PASS --out ../../Animesh-Fit-v2.1.apk "$D/fit.apk"
"$B/apksigner" verify -v ../../Animesh-Fit-v2.1.apk
