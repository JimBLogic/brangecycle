import datetime as dt
import decimal
import gzip
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import runpy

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

    def test_numeric_strings_booleans_and_domain_violations_fail(self):
        for value in ("23623.4", True, False, None):
            with self.subTest(value=value):
                self.check_tamper(lambda x: x["series"]["m2"][-1].update(value=value), "Invalid numeric type")
        self.check_tamper(lambda x: x["series"]["cpi"][-1].update(value=0), "Out-of-domain observation")
        self.check_tamper(lambda x: x["series"]["m2"][-1].update(value=10**8), "Out-of-domain observation")

    def test_compact_date_and_duplicate_observation_fail(self):
        self.check_tamper(lambda x: x["series"]["m2"][-1].update(date="20261101"), "Invalid date label")
        self.check_tamper(lambda x: x["series"]["m2"].append(x["series"]["m2"][-1]), "Duplicate or unsorted observation")

    def test_duplicate_json_member_and_nonfinite_constant_fail(self):
        for old, new, reason in ((b'"editionVariant":', b'"editionVariant":"conflicting","editionVariant":', "Duplicate JSON member"),
                                 (b'"value":', b'"value":NaN,"other":', "Non-finite JSON constant")):
            raw = gzip.decompress(FIXTURE.read_bytes()).replace(old, new, 1)
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "tampered.json"
                path.write_bytes(raw)
                result = self.run_audit(path)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn(reason, result.stdout + result.stderr)

    def test_survey_in_month_freshness_still_withholds_completed_period_input(self):
        fresh = runpy.run_path(str(SCORE))["fresh"]
        now = dt.datetime.fromisoformat(CUTOFF)
        data = [(dt.date(2026, 12, 1), decimal.Decimal("24.39024"))]
        self.assertEqual(fresh(data, "manufacturingSurvey", now), data)
        self.assertEqual(fresh(data, "m2", now), [])
        self.assertEqual(fresh(data, "cpi", now), [])
        for day in (dt.date(2026, 12, 15), dt.date(2027, 1, 1), dt.date(2026, 10, 1)):
            self.assertEqual(fresh([(day, decimal.Decimal(1))], "manufacturingSurvey", now), [])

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
