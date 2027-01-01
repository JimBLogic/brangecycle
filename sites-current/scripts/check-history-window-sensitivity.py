#!/usr/bin/env python3
"""Read-only retrospective comparator-lag sensitivity on frozen fixtures."""
import collections
import datetime as dt
import importlib.util
import json
import pathlib
import sys

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('historical_verifier', HERE / 'verify-historical-lab.py')
oracle = importlib.util.module_from_spec(spec)
spec.loader.exec_module(oracle)
DAY = dt.timedelta(days=1)


def window(points):
    if not points:
        return None
    end = points[-1]
    target = end[0] - 90 * DAY
    start = next((p for p in reversed(points) if p[0] <= target), None)
    if start is None or start[1] == 0:
        return None
    return {'start': start[0].isoformat(), 'end': end[0].isoformat(),
            'target': target.isoformat(), 'lag': (target - start[0]).days,
            'actualDays': (end[0] - start[0]).days,
            'change': 100 * (float(end[1]) / float(start[1]) - 1)}


def usable(reading, max_lag):
    return reading is not None and (max_lag is None or reading['lag'] <= max_lag)


def composite(scores):
    weight = sum(oracle.W[k] for k, v in scores.items() if v is not None)
    numerator = sum(oracle.W[k] * v for k, v in scores.items() if v is not None)
    return ((2 * numerator + weight) // (2 * weight) if weight >= 70 else None, weight)


def synthetic():
    end = dt.date(2024, 3, 1)
    target = end - 90 * DAY
    count = 0
    for lag in (0, 1, 2, 3, 7, 8, 31, 92, 180, 365):
        for end_value in (60, 120):
            start = target - lag * DAY
            points = [(start, 100), (target + DAY, 99), (end, end_value)]
            reading = window(points)
            oracle.require(reading is not None and reading['lag'] == lag
                           and reading['actualDays'] == 90 + lag, 'Synthetic window mismatch')
            oracle.require(usable(reading, None) and usable(reading, 7) == (lag <= 7),
                           'Synthetic bound mismatch')
            count += 1
    oracle.require(window([(target + DAY, 100), (end, 120)]) is None,
                   'Future comparator incorrectly accepted')
    oracle.require(window([(target, 0), (end, 100)]) is None,
                   'Zero base incorrectly accepted')
    oracle.require(window([]) is None, 'Empty history incorrectly accepted')
    return count + 3


def main():
    report = oracle.load((oracle.ROOT / 'lib/historical-lab-report.json').read_bytes())
    merged = oracle.read_inputs(report)
    lag_counts = {k: collections.Counter() for k in ('oil', 'dollar')}
    scenarios = {lag: {'resourceSignalsChanged': 0, 'coverageChanged': 0,
                       'compositesChanged': 0, 'newlyWithheld': 0}
                 for lag in (0, 1, 2, 3, 7)}
    examples = []
    eligible = 0
    for row in report['rows']:
        cut = dt.date.fromisoformat(row['date'])
        published, weight, signals = oracle.score(merged, cut)
        oracle.require((published, oracle.D(weight) / 100, signals)
                       == (row['score'], row['coverage'], row['signalScores']),
                       f'Frozen arithmetic mismatch at {cut}')
        reads = {k: window(oracle.fresh(merged, k, cut)) for k in lag_counts}
        available = all(usable(reading, None) for reading in reads.values())
        recomputed = (oracle.clamp(40 + reads['oil']['change'] * .55
                                  - reads['dollar']['change'] * .65)
                      if available else None)
        oracle.require(recomputed == signals['resourcesFx'],
                       f'Independent resource score mismatch at {cut}')
        if available:
            eligible += 1
            for key, reading in reads.items():
                lag_counts[key][reading['lag']] += 1
            if max(r['lag'] for r in reads.values()) >= 3:
                examples.append({'cutoff': cut.isoformat(),
                                 'oil': {k: v for k, v in reads['oil'].items() if k != 'change'},
                                 'dollar': {k: v for k, v in reads['dollar'].items() if k != 'change'}})
        for lag, result in scenarios.items():
            alternative = dict(signals)
            if available and not all(usable(r, lag) for r in reads.values()):
                alternative['resourcesFx'] = None
                result['resourceSignalsChanged'] += 1
            v, w = composite(alternative)
            result['coverageChanged'] += w != weight
            result['compositesChanged'] += v != published
            result['newlyWithheld'] += published is not None and v is None
    # This gate concerns the pinned historical fixture, not an arbitrary new edition.
    oracle.require(eligible == 248 and len(report['rows']) == 323, 'Frozen coverage mismatch')
    oracle.require(dict(lag_counts['oil']) == {0:138,1:103,2:6,3:1} and
                   dict(lag_counts['dollar']) == {0:137,1:110,3:1}, 'Frozen lag distribution mismatch')
    observed = [(r['resourceSignalsChanged'],r['coverageChanged'],r['compositesChanged'],r['newlyWithheld']) for r in scenarios.values()]
    oracle.require(observed == [(118,118,42,1),(7,7,2,0),(1,1,1,0),(0,0,0,0),(0,0,0,0)], 'Frozen bound impact mismatch')
    print(json.dumps({'status': 'PASS_FROZEN_WINDOW_SENSITIVITY',
                      'scope': 'hypothetical retrospective diagnostic only',
                      'syntheticChecks': synthetic(), 'months': len(report['rows']),
                      'eligibleResourceMonths': eligible,
                      'lagCountsDays': {k: dict(sorted(v.items())) for k, v in lag_counts.items()},
                      'hypotheticalMaxLagDays': scenarios, 'examples': examples,
                      'productionSemanticsChanged': False, 'pointInTime': False,
                      'networkCalls': 0, 'writes': 0}, indent=2))


if __name__ == '__main__':
    main()
