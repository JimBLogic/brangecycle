# Private Site Phase IV

The canonical Site source at b36f4b18ecbb441fafd49b4ccf74005e7e747ecb is mirrored under sites-current/. See sites-current/SOURCE_SYNC_MANIFEST.json and sites-current/docs/GITHUB_SITES_RECONCILIATION.md for exact mapping and omissions.

The root consolidated candidate (including pnpm 11.28.5, Bitcoin Lab, rights contracts and existing CI) is preserved intact. This commit does not assert root/Sites feature parity, activate ingestion, run paid Actions, merge main or publish publicly.

Actual manual ingestion: 2026-10-15T21:23:54.688Z, 15 upstream requests, 20 validated series, edition bc-851cad5feec29d62328b28ab, 17 events. 98 isolated tests, typecheck/lint/build, 9 operational HTTP and 16 visual-baseline HTTP checks passed. Final source adds a tested source-age guard. Autonomous trigger and browser QA remain blocked; final runtime readback is recorded below in PR evidence.
