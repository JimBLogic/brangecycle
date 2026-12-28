# Repeatable release gate

Run in the GitHub mirror's `sites-current/` directory, with already installed locked dependencies and Python 3 available:

```sh
npm run release:check
```

This executes the complete Node suite, TypeScript, lint and production build; then the independent dated public arithmetic fixture (including deliberate invalid cases) and synthetic SQLite unchanged-edition integration under `../verification`. It stops on the first failure, marks later stages `NOT_RUN`, and returns a non-zero exit code. The last `RELEASE_GATE` JSON line identifies the exact scope, outcomes, runtimes, Node version and package/lock/fixture SHA-256. Retain the output with the release evidence. Stage output is streamed normally; it isn't a live operational report.

For a standalone Sites checkout without the sibling mirror audit assets, `npm run release:check -- --site-only` explicitly runs just the five Site stages (including the byte-for-byte reconstruction of the pinned historical lab). `PASS_SITE_ONLY` must never be reported as a complete release verification. Alternatively use `--verification-dir <absolute directory>` where the integration script's sibling `../sites-current` resolves to the same audited source. `BRANGE_PYTHON` can point at an alternate local Python executable. The full gate additionally runs the independent historical Python verifier. No implicit installation, GitHub workflow, provider or scheduler job is started by this command.

A full offline pass is only the first gate, not authority to deploy. Before publishing, verify source tree identity and scope, archive the prior version for rollback, and review public/private redistribution. After an authorized deployment, test actual public routes, compare observation hash and model/coverage to expected state, and check the next natural closure independently. Do not equate a green fixture with a reliable live service, infer missing days, or advance the dated arithmetic fixture to a new date by altering its expected values. Add future fixtures as separate dated evidence; for any genuine formula/policy change, update model identifiers and record both methods before promoting it.
