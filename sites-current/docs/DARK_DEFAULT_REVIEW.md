# Private review — dark default

2026-10-16. Scope: private BrangeCycle, theme initialization and explicit theme controls.

- Fresh visits, invalid preferences and unavailable storage use dark, independent of browser color scheme.
- Saved explicit light/dark choices remain local and are restored by the head script. Clearing the preference returns to dark. Other tabs synchronize explicit choices.
- Server HTML, fallback CSS and theme-dependent artwork use the same dark default. Automatic system-preference CSS and listeners have been removed.
- The sun button selects light; the moon returns to dark. The existing 160ms transition and reduced-motion behavior are retained.
- Existing automated suite: 98/98 passed; TypeScript check passed. The suite covers startup, storage failure, explicit switching, system preference changes and cross-tab synchronization.
- Hosted verification script now evaluates the actual published bootstrap in isolated JavaScript contexts, including saved choices and blocked storage, and checks that CSS has no system-color override. This is HTTP/code verification, not browser execution.
- No model, source, weight, database schema, ingestion or automation changes were made. D1 state is checked read-only during hosted review.

Browser/device visual QA remains pending: no supported control-browser is exposed. Sites SKILL.md instructs: “If `$control-browser` is unavailable, skip browser QA”. Build and hosted results are reported separately after execution. Existing public-release and autonomous-scheduling limitations remain.
