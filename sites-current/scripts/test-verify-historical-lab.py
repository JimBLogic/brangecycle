#!/usr/bin/env python3
"""Exercise the actual historical verifier in isolated copies, including python -O."""

import gzip
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
VERIFIER = Path('scripts/verify-historical-lab.py')
REPORT = Path('lib/historical-lab-report.json')
MANIFEST = Path('lib/archive-manifest.json')
NATIVE = Path('evidence/history-lab/public-edition-20261228.json.gz')
EXPECTED = {
    'status': 'PASS_INDEPENDENT_HISTORICAL_LAB',
    'report_sha256': '2d80be470ec8c689b894785f5729009b56fd485ab45400cdfe323c8a0db89650',
    'checkedMonths': 323,
    'scoredMonths': 131,
    'signalChecks': 3230,
    'evidenceDateValueChecks': 5491,
    'decimalExactCompositeDifferences': 0,
    'decimalSignalHalfTieDifferences': {'labour': 56},
}


class HistoricalVerifierTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='brange-history-verifier-')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        files = [VERIFIER, REPORT, MANIFEST, NATIVE]
        manifest = json.loads((ROOT / MANIFEST).read_bytes())
        files.extend(Path('public/history') / x['file'] for x in manifest['series'].values())
        for relative in files:
            dst = self.root / relative
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / relative, dst)
        self.report = json.loads((self.root / REPORT).read_bytes())

    def run_verifier(self, optimized):
        command = [sys.executable] + (['-O'] if optimized else []) + [str(self.root / VERIFIER)]
        env = os.environ.copy()
        env.pop('PYTHONOPTIMIZE', None)
        env['PYTHONDONTWRITEBYTECODE'] = '1'
        return subprocess.run(command, cwd=self.root, env=env, capture_output=True,
                              text=True, timeout=90, check=False)

    def verify_rejection(self, reason):
        for optimized in (False, True):
            with self.subTest(optimized=optimized, reason=reason):
                result = self.run_verifier(optimized)
                self.assertNotEqual(result.returncode, 0, result.stdout)
                self.assertNotIn('PASS_INDEPENDENT_HISTORICAL_LAB', result.stdout)
                self.assertIn(reason, result.stderr)

    def write_report(self):
        (self.root / REPORT).write_text(json.dumps(self.report), encoding='utf-8')

    def test_valid_normal_and_optimized(self):
        outputs = []
        for optimized in (False, True):
            with self.subTest(optimized=optimized):
                result = self.run_verifier(optimized)
                self.assertEqual(result.returncode, 0, result.stderr)
                outputs.append(result.stdout)
                self.assertEqual(json.loads(result.stdout), EXPECTED)
        self.assertEqual(len(outputs), 2)
        self.assertEqual(outputs[0], outputs[1])

    def test_malformed_report(self):
        (self.root / REPORT).write_text('{', encoding='utf-8')
        self.verify_rejection('JSONDecodeError')

    def test_empty_rows(self):
        self.report['rows'] = []
        self.write_report()
        self.verify_rejection('Historical report row count or endpoints mismatch')

    def test_invalid_native_digest(self):
        self.report['integrity']['nativeFixtureSha256'] = '0' * 64
        self.write_report()
        self.verify_rejection('Native fixture digest mismatch')

    def test_invalid_archive_digest(self):
        self.report['integrity']['archiveManifestSha256'] = '0' * 64
        self.write_report()
        self.verify_rejection('Archive manifest digest or edition mismatch')

    def test_invalid_archive_file_digest(self):
        key = next(iter(self.report['integrity']['archiveFilesSha256']))
        self.report['integrity']['archiveFilesSha256'][key] = '0' * 64
        self.write_report()
        self.verify_rejection('Archive file digest mismatch')

    def test_duplicate_month(self):
        self.report['rows'][1]['date'] = self.report['rows'][0]['date']
        self.write_report()
        self.verify_rejection('Missing or duplicate month')

    def test_observation_date(self):
        self.report['rows'][0]['lastObservationDates']['fedFunds'] = '1999-12-01'
        self.write_report()
        self.verify_rejection('Observation evidence mismatch: 2000-01-31, fedFunds')

    def test_observation_value(self):
        self.report['rows'][0]['lastObservationValues']['fedFunds'] = 99999
        self.write_report()
        self.verify_rejection('Observation evidence mismatch: 2000-01-31, fedFunds')

    def test_fabricated_score_for_withheld_month(self):
        self.report['rows'][0]['score'] = 0
        self.write_report()
        self.verify_rejection('Score, coverage or signal mismatch: 2000-01-31')

    def test_composite_score(self):
        row = next(x for x in self.report['rows'] if x['score'] is not None)
        row['score'] += 1
        self.write_report()
        self.verify_rejection(f'Score, coverage or signal mismatch: {row["date"]}')

    def test_coverage(self):
        self.report['rows'][0]['coverage'] = 0.87
        self.write_report()
        self.verify_rejection('Score, coverage or signal mismatch: 2000-01-31')

    def test_invalid_native_observation_even_with_recomputed_digest(self):
        native = json.loads(gzip.decompress((self.root / NATIVE).read_bytes()))
        native['series']['m2'][0]['value'] = 'not-a-number'
        raw = json.dumps(native).encode('utf-8')
        (self.root / NATIVE).write_bytes(gzip.compress(raw, mtime=0))
        self.report['integrity']['nativeFixtureSha256'] = hashlib.sha256(raw).hexdigest()
        self.write_report()
        self.verify_rejection('Non-finite or non-numeric observation')


    def test_bool_signal_is_not_integer_score(self):
        row = next(r for r in self.report['rows'] if r['date'] == '2009-07-31')
        self.assertEqual(row['signalScores']['consumerPrices'], 1)
        row['signalScores']['consumerPrices'] = True
        self.write_report()
        self.verify_rejection('Invalid score type or range: 2009-07-31')

    def test_decimal_lexeme_is_not_integer_score(self):
        row = next(r for r in self.report['rows'] if r['date'] == '2009-07-31')
        row['signalScores']['consumerPrices'] = 1.0
        self.write_report()
        self.verify_rejection('Invalid score type or range: 2009-07-31')

    def test_bool_observation_is_not_number(self):
        row = next(r for r in self.report['rows'] if r['date'] == '2003-11-30')
        self.assertEqual(row['lastObservationValues']['fedFunds'], 1)
        row['lastObservationValues']['fedFunds'] = True
        self.write_report()
        self.verify_rejection('Invalid observation value type: 2003-11-30')

    def test_bool_count_is_not_integer_count(self):
        self.report['seriesCoverage']['m2']['archiveCount'] = False
        self.write_report()
        self.verify_rejection('Invalid series coverage count type: m2')

    def test_report_duplicate_key(self):
        original = (self.root / REPORT).read_bytes()
        (self.root / REPORT).write_bytes(b'{"mode":"invalid",'+original[1:])
        self.verify_rejection('Duplicate JSON key: mode')

    def test_native_duplicate_key_with_recomputed_digest(self):
        original = gzip.decompress((self.root / NATIVE).read_bytes())
        raw = b'{"editionVariant":"invalid",'+original[1:]
        (self.root / NATIVE).write_bytes(gzip.compress(raw, mtime=0))
        self.report['integrity']['nativeFixtureSha256'] = hashlib.sha256(raw).hexdigest()
        self.write_report()
        self.verify_rejection('Duplicate JSON key: editionVariant')

    def test_manifest_duplicate_key_with_recomputed_digest(self):
        original = (self.root / MANIFEST).read_bytes()
        raw = b'{"edition":"invalid",'+original[1:]
        (self.root / MANIFEST).write_bytes(raw)
        self.report['integrity']['archiveManifestSha256'] = hashlib.sha256(raw).hexdigest()
        self.write_report()
        self.verify_rejection('Duplicate JSON key: edition')

    def test_invalid_json_numeric_constants(self):
        for value, label in ((float('nan'), 'NaN'), (float('inf'), 'Infinity'),
                             (float('-inf'), '-Infinity')):
            with self.subTest(constant=label):
                self.report['rows'][0]['coverage'] = value
                self.write_report()
                self.verify_rejection(f'Invalid JSON numeric constant: {label}')


if __name__ == '__main__':
    unittest.main(verbosity=2)
