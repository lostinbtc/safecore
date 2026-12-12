#!/usr/bin/env bash
# Exercise the installed distribution, including its native LevelDB binding.
set -euo pipefail
cd "$(dirname "$0")/.."
image=$(docker build --quiet services/electrumx)
docker run --rm --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --user 65534:65534 \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=96m \
  --mount "type=bind,src=$PWD/services/electrumx-tests,dst=/tests,readonly" \
  --mount "type=bind,src=$PWD/services/electrumx/requirements-runtime.txt,dst=/requirements.txt,readonly" \
  --entrypoint python -i "$image" -B - <<'PY'
import importlib.metadata
from pathlib import Path
import sys
import unittest

print("Python", sys.version.split()[0])
for line in Path("/requirements.txt").read_text().splitlines():
    if not line or line.startswith("#"):
        continue
    package, expected = line.split("==")
    installed = importlib.metadata.version(package)
    if installed != expected:
        sys.exit(f"{package} expected {expected}, found {installed}")
    print(package, installed)

tests = unittest.defaultTestLoader.discover("/tests")
if not tests.countTestCases():
    sys.exit("No ElectrumX tests discovered")
sys.exit(not unittest.TextTestRunner(verbosity=2).run(tests).wasSuccessful())
PY
