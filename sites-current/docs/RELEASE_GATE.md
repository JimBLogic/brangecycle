# Repeatable release gate

[Español](RELEASE_GATE.es.md)

Run in the GitHub mirror's `sites-current/` directory, with already installed locked dependencies and Python 3 available:

```sh
npm run release:check
```

The complete gate currently has ten stages:

| Stage | What it checks |
| --- | --- |
| `test` | Complete Node test suite |
| `typecheck` | TypeScript consistency |
| `lint` | Static lint checks |
| `history:check` | Byte-for-byte reconstruction of the pinned historical lab |
| `build` | Production build |
| `independent-historical-arithmetic` | Independent dated historical calculations and evidence |
| `historical-window-sensitivity` | Frozen comparator lag sensitivity and hypothetical boundary checks |
| `historical-verifier-adversarial` | Fail-closed historical verifier in ordinary and optimized Python |
| `independent-public-arithmetic` | Independent public arithmetic fixture, including invalid cases |
| `synthetic-unchanged-native-readback` | Synthetic SQLite unchanged-edition integration |

The gate stops on the first failure, marks later stages `NOT_RUN`, and returns a non-zero exit code. The last `RELEASE_GATE` JSON line identifies the exact scope, outcomes, runtimes, Node version and package/lock/fixture/verifier/test SHA-256. Retain the output with the release evidence. Stage output is streamed normally; it isn't a live operational report. Historical eight- and nine-stage release records retain their original scope.

For a standalone Sites checkout without the sibling mirror audit assets, `npm run release:check -- --site-only` explicitly runs just the five Site stages (including the byte-for-byte reconstruction of the pinned historical lab). `PASS_SITE_ONLY` must never be reported as a complete release verification. Alternatively use `--verification-dir <absolute directory>` where the integration script's sibling `../sites-current` resolves to the same audited source. `BRANGE_PYTHON` can point at an alternate local Python executable. The full gate additionally runs the independent verification stages. No implicit installation, GitHub workflow, provider or scheduler job is started by this command. The R91 candidate also proposes a separate GitHub Actions gate on pull requests, push to main and manual dispatch, not a daily schedule. It installs pinned dependencies, runs this same gate without provider credentials, and cannot publish to Sites. Hosted results must be recorded separately.

## Historical verifier: optimization must not disable verification

The [historical verifier](../scripts/verify-historical-lab.py) uses explicit fail-closed checks rather than Python `assert` statements, which can disappear under `python -O`. A valid report must pass both ordinary and optimized Python; malformed or inconsistent input must fail both, without a PASS result.

Run the dedicated [regression suite](../scripts/test-verify-historical-lab.py) directly when investigating the historical verifier:

```sh
python3 scripts/test-verify-historical-lab.py
```

The 21 test methods cover 23 cases; each runs the real verifier twice in isolated temporary copies (46 subprocess executions: two valid and 44 deliberately invalid). They check malformed/empty reports, native and archive digests, duplicate months, inconsistent observation dates/values, false scores, altered coverage, nonnumeric source values even with recomputed fixture digests, integer/boolean type aliases, duplicate JSON object keys and non-finite numeric constants. The standalone verifier establishes the arithmetic and checked evidence fields, not every metadata or schema invariant. The separate `history:check` stage requires byte-for-byte regeneration of the full report. The valid outputs must be byte-identical across modes and preserve 323 monthly cutoffs, 131 scored months, 3,230 signal checks, 5,491 evidence checks, zero Decimal composite differences, and the 56 disclosed labour half-tie differences. The original report, archive and fixtures are never modified by the tests. This is a local verification control, not a new historical result or independent confirmation of source authenticity.

A full offline pass is only the first gate, not authority to deploy. Before publishing, verify source tree identity and scope, archive the prior version for rollback, and review public/private redistribution. After an authorized deployment, test actual public routes, compare observation hash and model/coverage to expected state, and check the next natural closure independently. Do not equate a green fixture with a reliable live service, infer missing days, or advance the dated arithmetic fixture to a new date by altering its expected values. Add future fixtures as separate dated evidence; for any genuine formula/policy change, update model identifiers and record both methods before promoting it.
