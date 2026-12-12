#!/usr/bin/env bash
# Run from whippet/android. Only retry an explicit Maven Central rate limit.
set -euo pipefail
log=$(mktemp)
trap 'rm -f "$log"' EXIT

for delay in 0 30 90; do
  if (( delay )); then
    echo "::warning::Maven Central throttled dependency downloads. Retrying in ${delay}s."
    sleep "$delay"
  fi
  if ./gradlew --no-daemon --max-workers=2 :app:assembleDebug :app:assembleDebugAndroidTest 2>&1 | tee "$log"; then
    exit 0
  else
    status=$?
  fi
  if ! grep -Eq "Could not (GET|HEAD) 'https://repo[.]maven[.]apache[.]org/maven2/[^']+'.*status code 429" "$log"; then
    exit "$status"
  fi
done

echo "::error::Maven Central still returned HTTP 429 after three attempts."
exit "$status"
