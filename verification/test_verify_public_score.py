import gzip
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
SCORE = HERE / "verify-public-score.py"
FIXTURE = HERE / "fixtures" / "public-macro-2026-12-28.json.gz"
CUTOFF = "2026-12-28T12:07:13.662967+00:00"


class IndependentPublicScoreTest(unittest.TestCase):
    def run_audit(self, filename):
        return subprocess.run([sys.executable, str(SCORE), str(filename), "--as-of", CUTOFF],
                              capture_output=True, text=True, check=False)

    def test_exact_recorded_score(self):
        result = self.run_audit(FIXTURE)
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["status"], "PASS")
        self.assertEqual(report["weightPercent"], 87)
        self.assertEqual(report["weightedNumerator"], 4473)
        self.assertEqual(report["observations"], 16241)
        self.assertEqual(report["scores"]["composite"], 51)
        self.assertIsNone(report["scores"]["creditRisk"])

    def test_wrong_reported_score_fails(self):
        self.check_tamper(lambda x: x["derived"]["scores"].update(composite=52), "composite")

    def test_restricted_series_fails(self):
        self.check_tamper(lambda x: x["series"].update(bitcoin=[{"date": "2026-12-28", "value": 55}]), "Unexpected series")

    def test_future_observation_fails(self):
        self.check_tamper(lambda x: x["series"]["m2"].append({"date": "2027-01-01", "value": 1}), "future observation")

    def check_tamper(self, mutate, reason):
        data = json.loads(gzip.decompress(FIXTURE.read_bytes()))
        mutate(data)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "tampered.json"
            path.write_text(json.dumps(data))
            result = self.run_audit(path)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(reason, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
