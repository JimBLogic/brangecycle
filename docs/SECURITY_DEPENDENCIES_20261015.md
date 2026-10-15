# BrangeCycle — Security and dependency patch review

**Review date:** 2026-10-15. **Scope:** approved private GitHub security patches from `audit/security-deps-20261015`, now merged through PR #5 into `release/brangecycle-0.1.0-rc.6` (merge `1be5848f1973b51301c2281b58b9e48bd73a4b82`). **Not deployed to private Sites or merged into `main`.**

## Reproducible evidence

Initial security scan: [GitHub Actions #38720598206](https://github.com/JimBLogic/brangecycle/actions/runs/38720598206) — `pnpm audit --audit-level low`: **1 HIGH**. All 108 application/SQLite/SSR tests, lint and build completed successfully in that baseline run. Typecheck was skipped on the first run after the new audit step failed; rerun the strict typecheck in the patched candidate.

**GHSA-vfj7-8cjw-p6xm / CVE-2026-93687**, package `braces@3.0.3`, HIGH, **official patched version: NONE** as of this review. Sources:
- https://github.com/advisories/GHSA-vfj7-8cjw-p6xm
- https://github.com/micromatch/braces/issues/70
- https://github.com/micromatch/braces/issues/84

The exact dependency chains discovered in the locked, private repo are:
- `eslint-config-next → @next/eslint-plugin-next → fast-glob → micromatch → braces`
- `vinext → vite-plugin-commonjs → vite-plugin-dynamic-import → fast-glob → micromatch → braces`

Both are **development/build-time chains** in this source tree; no direct user-controlled glob pattern entry into `braces` has been identified from the deployed SSR/API routes. This reduces practical exposure **but does not repair the upstream vulnerability**. Do not import `braces`, `micromatch` or build-tool loaders into request handlers with user-controlled patterns.

### Explicit exception — only while no upstream fix exists

- Production audit: `pnpm audit --prod --audit-level low`, **no waivers**.
- Full tree: `pnpm audit --audit-level low --ignore GHSA-vfj7-8cjw-p6xm`, i.e. a *single explicit, documented, unpatched dev-only risk exception*. Other vulnerabilities MUST fail CI.
- Workflow prints an explicit `::warning` with GHSA ID, so no "0 vulnerabilities in the full dependency tree" claim is valid.
- Re-evaluate on every security review and as soon as upstream publishes a fixed official `braces` or callers migrate away. Do not use an arbitrary third-party fork, silently delete the dependency, blindly force a major version or fabricate an official fixed version.
- Reconsider this exception if BrangeCycle processes **untrusted project inputs** in GitHub workflows, public PRs, uploaded glob patterns or dynamic plugin configuration. If so, treat as more exposed and isolate until patched.

## Versions reviewed (not blindly bumped)

| Package | Pinned | Public advisory / comparison | Decision |
|---|---|---|---|
| Next.js | 16.3.8 | Sept/Oct 2026 SSG/ISR cache poisoning affected `<16.3.8`: https://github.com/advisories/GHSA-4jqv-mc3x-m676 and https://github.com/advisories/GHSA-mcj8-r9mp-w47p | Already patched; preserve |
| react-server-dom-webpack | 19.2.8 | CVE-2026-44907 affected `<19.2.8`: https://github.com/advisories/GHSA-wx67-qw84-cm4g | Already patched; preserve |
| React / react-dom | 19.2.8 | Maintain alignment with RSC version; do not desynchronize | Already aligned |
| Vite | 8.0.16 | April 2026 dev server vulnerabilities fixed at 8.0.5: https://github.com/advisories/GHSA-p9ff-h696-f583 | Already patched; don't expose development server publicly |
| fflate | 0.8.3 | CVE-2026-45820 fixed at 0.8.3: https://github.com/advisories/GHSA-px8p-9vwx-vf98 | Already patched |
| pnpm | 11.25.0 → **11.28.5 candidate** | September/October 2026 archive/git/lockfile trust fixes: https://pnpm.io/blog/releases/11.28.5 | Patch minor within 11.x; **GitHub-only candidate** pending Sites environment support |
| braces | 3.0.3 | Unpatched high recursion DoS | Accept only scoped dev/build exception, never call fixed |

Do not claim the versions listed are the absolute latest; the goal is **verified patch status and compatibility**. Changes in new minor majors to Vite, Vinext, Cloudflare or Drizzle require separate runtime/edge tests.

## Implemented in the audit branch

1. **Upgrade pnpm CLI** to pinned `11.28.5` in `package.json` and the GitHub Actions installer. Avoid pnpm 12 major upgrade as there is no controlled Sites/runtime compatibility evidence.
2. **Actions supply-chain hardening**: pin checkout, setup-node, pnpm/action-setup to their exact, verified 40-char Git commit hashes, preserve `permissions: contents: read`, `persist-credentials: false`, path-scoped non-recurring QA, fixed 15m timeout, no secrets or release steps. GitHub guidance: https://docs.github.com/en/actions/reference/security/secure-use#using-third-party-actions
3. **Remove obsolete `.npmrc`** containing `audit=false`, which suppresses npm's checks and is not appropriate pnpm 11 configuration. Audits now execute as explicit CI gates.
4. **Keep existing supply-chain controls:** `minimumReleaseAge: 10080` (7 days), `trustLockfile: false`, frozen lockfile, exact package pins, `strictDepBuilds: true` and explicit `allowBuilds`.
5. **Sites custom installer compatibility:** `scripts/install-pnpm.sh` formerly hardcoded `11.25.0` and accepted an image seed tied to that version. It now derives the exact pin from `package.json`, rejects mismatched installed pnpm and rejects image cache seeds for the wrong version; `scripts/pnpm-install.mjs` reports the dynamically declared package-manager version. This is a safety guard, NOT evidence the current Sites image has pnpm 11.28.5.

### Critical Sites porting gate

**The old private Sites image may only supply pnpm 11.25.0.** The new installer intentionally **fails closed** rather than silently claiming it ran patched pnpm. When Work/Sites becomes available, first verify that its supported image/Work environment provides `pnpm 11.28.5` or a safe project-owned Corepack/bootstrap mechanism. If not, keep the live Site on its current working runtime, do not overwrite its `packageManager`, don't pull this toolchain change into Sites and report `TOOLCHAIN_UPGRADE_BLOCKED` until the runtime can be upgraded safely. The current private Site is NOT changed.

**No production data, secrets, D1, ABCM, external provider API, User task or public release change.**

## Validation checklist

- GitHub Actions: exact SHA-pinned actions, frozen lockfile installation with pnpm 11.28.5, `pnpm audit --prod`, full-tree audit with narrowly justified dev exception, `pnpm audit signatures` if supported, typecheck, lint, 108+ tests, production build.
- `bash -n scripts/install-pnpm.sh` and `node --check scripts/pnpm-install.mjs`, plus static consistency checks across package manager and bootstrap.
- Confirm no previously unknown GHSA surfaced. Keep the dev-only HIGH clearly described even if no other alerts remain.
- On GitHub PR, report exactly which checks ran and whether the package manager pin is compatible with Sites image; do not merge to release automatically.
- Before public/sponsor access, re-check market-data usage rights, server-side job authentication and rate limits. Dependency patches alone do not prove that work is done.

**POST-MERGE QA:** [GitHub Actions #38722683423](https://github.com/JimBLogic/brangecycle/actions/runs/38722683423) **PASS** on the exact release merge commit: 113/113 tests, production audit 0 known findings, signatures 582/582, single disclosed unpatched dev-only `braces` advisory, typecheck/lint/build PASS.

**GO:** the patched private GitHub `release` branch is consolidated and tested.  
**NO-GO:** replacing the newer private Site until its managed pnpm binary supports 11.28.5, enabling a new scheduler or merging `main` on dependency-scan evidence alone.
