"""Exercise CI retries without running Gradle, waiting, or accessing a network."""
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

BUILD = Path(__file__).resolve().parents[1] / 'build-android-qa.sh'
LIMIT = "Could not GET 'https://repo.maven.apache.org/maven2/a.jar'. Received status code 429 from server: Too Many Requests"


class AndroidBuildTests(unittest.TestCase):
    def build(self, responses):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'responses').write_text('\n'.join(responses) + '\n')
            for name, body in {
                'gradlew': """echo build >> trace
read -r result < responses
sed -i '1d' responses
echo "$result" >&2
if [ "$result" != ok ]; then exit 7; fi
""",
                'sleep': 'echo "$1" >> trace\n',
            }.items():
                file = root / name
                file.write_text('#!/bin/sh\n' + body)
                file.chmod(0o700)
            job = subprocess.run(['bash', str(BUILD)], cwd=root, capture_output=True, timeout=5,
                                 env={**os.environ, 'PATH': tmp + os.pathsep + os.environ['PATH']})
            return job.returncode, (root / 'trace').read_text().splitlines()

    def test_recovers_after_rate_limit(self):
        self.assertEqual(self.build([LIMIT, 'ok']), (0, ['build', '30', 'build']))

    def test_retry_budget(self):
        self.assertEqual(self.build([LIMIT] * 3), (7, ['build', '30', 'build', '90', 'build']))

    def test_other_errors_stop_immediately(self):
        self.assertEqual(self.build(['Compilation failed']), (7, ['build']))
        self.assertEqual(self.build([LIMIT, 'Compilation failed']), (7, ['build', '30', 'build']))
        self.assertEqual(self.build([LIMIT.replace('429', '403')]), (7, ['build']))
