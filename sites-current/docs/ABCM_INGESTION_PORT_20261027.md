# Verified ABCM ingestion pattern → independent BrangeCycle

## Verified reference (read only)
ABCM master a71b25c2143cea2a54020a682598f22f82fc5c35. Read production-data.yml, production-watch.yml, scripts/production-daily.mjs and verify-production.mjs. Actions run 40359910906 / job 121702234432 completed production refresh/verification successfully on 26 October. Integrity watch run 40463165466 passed on 27 October. These are operational checks; not a claim all economic observations are fresh.

ABCM uses scheduled GitHub Actions and its public, separately guarded writer. BrangeCycle remains owner-private and has its own bounded provider collector, D1, source checks, immutable snapshots, event classification and leases. Copying ABCM's public POST URL or writing to ABCM is inappropriate. Existing BrangeCycle provider adapters succeeded without any provider-code change; its missed updates came from absent scheduling.

## Real owner-authorized ingestion
27 October 2026 08:03:33 Europe/Madrid: private POST /api/jobs/check completed with 13 upstream requests; verified hashes for all 20 series. Independent D1 pointer now bc-b96a294161bad8bddfb591c5, previous bc-c9a8f64883be6bc4a0d04c51. API health changed from OVERDUE/WITHHELD to RECENT/PROVISIONAL. Coverage 12/14, 85% usable weight. 17 CURRENT, 3 STALE (quarterly federal debt, debt/GDP, real GDP). Treasury auxiliary transport returned HTTP_525; equivalent existing source provided the observation. No data fabricated, no weight/age rules relaxed. Raw before/job/after evidence: evidence/ingestion-20261027/manual-refresh.json.

Native read-only D1 latest_pointer and the real /es/estado-datos browser both confirm this edition and successful check. This is a real manual ingestion, not proof of autonomous scheduling or D1 backup/restore.

## Ported and tested pattern
- ABCM's late-execution catch-up principle: internal scheduled handler accepts invocations after the Madrid morning start rather than only exact 9/12/18 hours. Existing daily keys, leases and per-window idempotence are preserved. No Cron trigger is attached by this code.
- Independent private production runner: evidence-based window decision, current-day source verification, bounded one-POST update, independent health/data readback with matching immutable ID/hash, stable repeated reads. All calls remain on the fixed BrangeCycle origin; no credentials in source or workflow.
- Tests cover summer/winter delayed executions, old/invalid/future/zero-request checks, write-free verification and one refresh with independent readback. 107 Node tests, typecheck and build pass.

## Autonomous operation BLOCKED
The native Sites surface exposes a linked paused ChatGPT task, not actual Cloudflare Worker Cron provisioning. That personal task was not resumed, replaced or duplicated. It is explicitly excluded by the owner's ingestion-independence requirement.

No supported renewable unattended credential for this owner-private Site is exposed to a GitHub runner. A short-lived authoring token is NOT a permanent GitHub secret. Therefore no scheduled workflow with unusable auth, credential export, public write endpoint or public audience change was created. The runner is ready for a hosting operator to attach a supported scheduler/service-access channel; that activation still needs actual execution and D1 readback proof. Schedule status correctly remains UNKNOWN/unverified.

No changes to ABCM/CyberDailyLog, their credentials, storage or deployment. BrangeCycle private/noindex, model and providers preserved. Separate evidence from operational completeness: current data recovered manually; unattended recurrence not activated.
