#!/usr/bin/env python3
"""Independent offline arithmetic cross-check of BrangeCycle public beta 4.

Usage: python verify-public-score.py macro-data.json --as-of 2026-12-28T11:55:31Z
No network, no writes, no imported application code. This verifies the score
given the supplied permitted observations, not the authenticity of providers,
scheduler identity, prediction quality or investment suitability.
"""
import argparse
import calendar
import datetime as dt
import decimal as dec
import hashlib
import gzip
import json
from pathlib import Path

D = dec.Decimal
dec.getcontext().prec = 35
WEIGHTS = {
    "money": 14, "monetaryStance": 13, "creditRisk": 13, "termStructure": 10,
    "production": 12, "labour": 8, "consumerPrices": 9, "resourcesFx": 6,
    "debtBurden": 9, "fiscalImpulse": 6,
}
APPROVED = {
    "m2", "fedFunds", "treasury10y", "treasury2y", "yieldCurve", "cpi",
    "unemployment", "federalDebt", "debtToGdp", "oil", "gold", "dollar",
    "industrialProduction", "capacityUtilization", "realGdpGrowth",
    "manufacturingSurvey", "treasuryDebt",
}
MONTHLY = {"m2", "fedFunds", "cpi", "unemployment", "industrialProduction",
           "capacityUtilization", "manufacturingSurvey", "gold"}
QUARTERLY = {"federalDebt", "debtToGdp", "realGdpGrowth"}


def parse_stamp(text):
    value = dt.datetime.fromisoformat(text.replace("Z", "+00:00"))
    if value.tzinfo is None:
        raise ValueError("Provide a timezone-aware cutoff.")
    return value.astimezone(dt.timezone.utc)


def month_end(day):
    return day.replace(day=calendar.monthrange(day.year, day.month)[1])


def fresh(points, key, now):
    if not points:
        return []
    day = points[-1][0]
    if key in MONTHLY and key != "gold":
        end = month_end(day)
        if day.day not in (1, end.day):
            return []
        limit = 75
    elif key in QUARTERLY:
        if day.day != 1 or day.month not in (1, 4, 7, 10):
            return []
        end = month_end(day.replace(month=day.month + 2))
        limit = 160
    else:
        end = day
        limit = 75 if key == "gold" else 14
    age = now - dt.datetime.combine(end, dt.time(), dt.timezone.utc)
    return points if dt.timedelta(0) <= age <= dt.timedelta(days=limit) else []


def baseline(points, days, daily=False):
    if not points:
        return None
    day = points[-1][0]
    if days == 365 and not daily:
        candidates = [p for p in points if p[0].year == day.year - 1 and p[0].month == day.month]
        exact = [p for p in candidates if p[0].day == day.day]
        return exact[0] if exact else candidates[0] if len(candidates) == 1 else None
    if days == 365:
        target = day.replace(year=day.year - 1, day=min(day.day, calendar.monthrange(day.year - 1, day.month)[1]))
        eligible = [p for p in points if target - dt.timedelta(days=7) <= p[0] <= target]
    else:
        target = day - dt.timedelta(days=days)
        eligible = [p for p in points if p[0] <= target]
    return eligible[-1] if eligible else None


def movement(points, days, percentage, daily=False):
    old = baseline(points, days, daily)
    if old is None or not points:
        return None, None
    new = points[-1]
    if percentage and old[1] == 0:
        return None, None
    value = (new[1] / old[1] - 1) * 100 if percentage else new[1] - old[1]
    evidence = {"before": [old[0].isoformat(), str(old[1])],
                "after": [new[0].isoformat(), str(new[1])], "value": str(value)}
    return value, evidence


def averages(points):
    groups = {}
    for day, value in points:
        groups.setdefault((day.year, day.month), []).append(value)
    return {key: sum(values) / len(values) for key, values in groups.items()}


def real_rate(rates, cpi, now):
    r, c = averages(rates), averages(cpi)
    months = sorted(key for key in r if key in c and (key[0] - 1, key[1]) in c)
    if not months:
        return None, None
    year, month = months[-1]
    old = c[(year - 1, month)]
    if not old:
        return None, None
    end = dt.datetime.combine(month_end(dt.date(year, month, 1)), dt.time(23, 59, 59), dt.timezone.utc)
    if now - end > dt.timedelta(days=75):
        return None, None
    inflation = (c[(year, month)] / old - 1) * 100
    value = r[(year, month)] - inflation
    return value, {"month": f"{year:04d}-{month:02d}", "nominal": str(r[(year, month)]),
                   "inflationYoY": str(inflation), "value": str(value)}


def rounded(value):
    return int((value + D(".5")).to_integral_value(rounding=dec.ROUND_FLOOR))


def clamp(value):
    return max(0, min(100, rounded(value)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("json", type=Path)
    parser.add_argument("--as-of", help="UTC time of the public score read; defaults to saved edition time")
    args = parser.parse_args()
    payload = gzip.decompress(args.json.read_bytes()) if args.json.suffix == ".gz" else args.json.read_bytes()
    data = json.loads(payload, parse_float=D, parse_int=D)
    if data["editionVariant"] != "brange-public-beta-4":
        raise ValueError("This audit is pinned to public beta 4.")
    if data["provenance"]["modelStatus"] == "withheld":
        raise ValueError("A withheld current model is not a published score; audit a valid dated edition.")
    now = parse_stamp(args.as_of or data["requestedAt"])
    if set(data["series"]) - APPROVED:
        raise ValueError("Unexpected series in public payload.")
    rows = {}
    for key, values in data["series"].items():
        points = [(dt.date.fromisoformat(p["date"]), D(p["value"])) for p in values]
        if any(not v.is_finite() or day > now.date() for day, v in points):
            raise ValueError(f"Invalid/future observation in {key}")
        if any(a[0] >= b[0] for a, b in zip(points, points[1:])):
            raise ValueError(f"Duplicate or unsorted observation in {key}")
        rows[key] = fresh(points, key, now)
    evidence = {}

    def move(key, days, percentage=True, daily=False):
        result, proof = movement(rows.get(key, []), days, percentage, daily)
        evidence[f"{key}:{days}"] = proof
        return result

    def latest(key):
        points = rows.get(key, [])
        if not points:
            return None
        evidence[key] = [points[-1][0].isoformat(), str(points[-1][1])]
        return points[-1][1]

    m2 = move("m2", 365)
    rate = move("fedFunds", 365, False)
    real, evidence["realRate"] = real_rate(rows.get("fedFunds", []), rows.get("cpi", []), now)
    curve = latest("yieldCurve")
    prod = move("industrialProduction", 365)
    capacity = move("capacityUtilization", 365, False)
    labour = move("unemployment", 365, False)
    cpi = move("cpi", 365)
    oil, dollar = move("oil", 90), move("dollar", 90)
    debt = latest("debtToGdp")
    daily_debt = bool(rows.get("treasuryDebt"))
    growth = move("treasuryDebt" if daily_debt else "federalDebt", 365, True, daily_debt)

    def evaluate(fn, *terms):
        return None if any(v is None for v in terms) else clamp(fn(*terms))

    scores = {
        "money": evaluate(lambda x: 50 + x * 6, m2),
        "monetaryStance": evaluate(lambda x, y: 45 - x * 8 - y * 3, rate, real),
        "creditRisk": None,  # Baa and VIX are deliberately unavailable in the public beta.
        "termStructure": evaluate(lambda x: 35 + max(0, -x) * 35, curve),
        "production": evaluate(lambda x, y: 45 - x * 6 - y * 5, prod, capacity),
        "labour": evaluate(lambda x: 35 + x * 25, labour),
        "consumerPrices": evaluate(lambda x: 25 + x * 12, cpi),
        "resourcesFx": evaluate(lambda x, y: 40 + x * D(".55") - y * D(".65"), oil, dollar),
        "debtBurden": evaluate(lambda x: 35 + max(0, x - 80) * D(".75"), debt),
        "fiscalImpulse": evaluate(lambda x: 35 + x * 3, growth),
    }
    numerator = sum(WEIGHTS[k] * v for k, v in scores.items() if v is not None)
    units = sum(WEIGHTS[k] for k, v in scores.items() if v is not None)
    score = rounded(D(numerator)/units) if units >= 70 else None
    pillars = {}
    for label, (a, b) in {"liquidity": ("money", "monetaryStance"), "credit": ("creditRisk", "termStructure"),
                          "realEconomy": ("production", "labour"), "inflation": ("consumerPrices", "resourcesFx"),
                          "fiscal": ("debtBurden", "fiscalImpulse")}.items():
        pillars[label] = None if scores[a] is None or scores[b] is None else rounded(
            D(WEIGHTS[a] * scores[a] + WEIGHTS[b] * scores[b]) / (WEIGHTS[a] + WEIGHTS[b]))
    expected = data["derived"]["scores"]
    computed = {**scores, **pillars, "composite": score}
    mismatches = [k for k, v in computed.items() if k not in expected or expected[k] != v]
    if data["provenance"]["availableWeight"] != D(units)/100:
        mismatches.append("availableWeight")
    report = {"scope": "Offline public-score arithmetic, not provider or forecast verification",
              "input_sha256": hashlib.sha256(payload).hexdigest(),
              "edition": data["requestedAt"], "as_of": now.isoformat(),
              "observations": sum(len(x) for x in data["series"].values()),
              "scores": computed, "weightPercent": units, "weightedNumerator": numerator,
              "unroundedScore": str(D(numerator)/units) if units else None,
              "terms": evidence, "mismatches": mismatches, "status": "PASS" if not mismatches else "FAIL"}
    print(json.dumps(report, indent=2))
    raise SystemExit(1 if mismatches else 0)


if __name__ == "__main__":
    main()
