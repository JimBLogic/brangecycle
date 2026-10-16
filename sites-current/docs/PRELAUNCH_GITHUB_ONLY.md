# Private prelaunch candidate — Issue #7

This branch extends GitHub PR #6 source d819adecb8a40f8637a9e9ecb5faaf95d423c9ed. It does not integrate or replace hosted v22. PR #9 remains an untouched selective integration kit. Existing landscape art is deliberately reused following the owner's confirmation that equivalent scenes already exist in Sites.

## Implemented scope

- Preserve mountain, planetary/orbital, architectural and small classic citadel identities. Three existing original master families remain unchanged.
- Select one active dark/light artwork through computed CSS before paint. Default remains dark; an explicit light preference survives reload. Noncritical art is activated near the viewport. Decorative art stays hidden from assistive technology; readable headings/data remain separate.
- Existing AVIF/JPEG exports remain selected. Eighteen new WebP exports (480/960/1440, three families, two themes) are available for review, but are not selected until actual hosted image/webp MIME is verified. Earlier asset notes reported an octet-stream WebP issue; a local MIME check cannot clear that hosting gate.
- Four actual ES/EN × dark/light 1200×630 social PNGs, four editable SVG layout overlays, original favicon SVG and ICO/PNG family. Runtime social metadata consistently chooses the dark card; crawlers do not share the viewer's browser theme.
- Accurate route titles/descriptions, self-canonical URLs, reciprocal ES/EN and x-default. No fabricated last-modified dates, observation values, owner identity or dataset license.
- Source-controlled private release policy, private HTTP noindex, all-disallow robots, empty sitemap and no public JSON-LD. Future reviewed policy functions are tested using a reserved example.org origin only.
- Bilingual privacy inventory and scoped reset controls, including accurate disclosure of the Radar baseline edition ID sent to the changes API.

## Reproduce actual execution

Node 24; pnpm 11.25.0; unchanged frozen lockfile:

~~~sh
cd sites-current
pnpm install --frozen-lockfile
node scripts/build-prelaunch-assets.mjs
pnpm run typecheck
pnpm run lint
pnpm run test
node scripts/audit-prelaunch-source.mjs
pnpm run build
PRIVATE_JOBS_ENABLED=false pnpm run start
~~~

The separate branch-only opt-in workflow installs pinned Playwright/axe in runner temporary storage. It generates and commits only allowlisted asset paths, then validates that exact asset-inclusive SHA. No Sites/Cloudflare credential is present. The asset publisher's temporary contents:write grant is confined to its job; the validation job and checkout are read-only. Existing workflows and the original manual QA guard blob cc00c690b331a6a80ace4d2f6a6355fc4726c9a7 remain unchanged.

The owner-confirmed $0 hard-stop budget recorded in PR #8 and renewed GitHub-only validation request authorize this bounded run. The marker and workflow cannot independently inspect or change account billing settings. Do not reuse after a budget change without confirming the actual stop still applies. No schedule or generic source-push execution is added.

## Asset provenance and budgets

Sources: assets/masters/*-v1.png; original prompts in assets/image-prompts.json; preserved vector wordmarks and favicon; architecture/icon construction scripts retained. New SVG sources are social graphic layouts using this existing identity, not newly commissioned landscape illustrations. New unused alternative landscape generations are excluded.

assets/prelaunch/manifest.json records original and derivative SHA-256, actual dimensions/bytes, source, theme pairing, encoding method and new output purpose. This is origin documentation, not an assertion of exclusive copyright, trademark clearance or economic-data redistribution rights.

| Delivery | Budget / decision |
|---|---|
| New 480 px WebP | ≤45,000 bytes |
| New 960 px WebP | ≤120,000 bytes |
| New 1440 px WebP | ≤220,000 bytes |
| New 1200×630 social PNG | ≤450,000 bytes |
| First-paint hero | One active theme; inspect actual request bytes |
| Animation | No new animation; existing reduced-motion rules retained |
| Field targets, not measured results | p75 LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 |

No 2400 px upscaling is added: current layout/master export sizes do not justify it. Existing AVIF/JPEG remain available for unsupported browsers. CSS background selection is used only for decorative illustrations; no economic information is encoded in these images. The no-JavaScript fallback uses a dark picture with sizes/srcset and stable geometry. The current implementation does not claim preload priority for CSS backgrounds; inspect measured local requests and LCP, then make a separate supported-host decision.

## SEO and crawler decisions

lib/seo-policy.ts has one frozen runtime release decision: PRIVATE. There is no environment, request-header or user-agent activation shortcut. A hypothetical public configuration additionally requires explicit indexing, write isolation, legal/data-rights reviews, production build and exact reviewed HTTPS origin; hosted Sites/preview origins fail closed. The Worker replaces internal origin headers from the actual request URL.

Private canonical/hreflang preparation does not make protected pages publicly accessible. No public sitemap URLs are emitted. Robots is advisory and cannot provide authentication or independently force deindexing. Search Console, Bing submission, indexing, rankings and AI citations are not claimed or activated.

| Token | Future policy function | Active candidate |
|---|---|---|
| Googlebot / Bingbot | Ordinary eligible search routes via wildcard rules | Disallow all |
| OAI-SearchBot | Separate aiSearchApproved decision | Disallow all |
| GPTBot | Separate modelTrainingApproved decision | Disallow all |
| Google-Extended | Separate googleExtendedApproved decision; covers Gemini training AND relevant grounding, not Google Search ranking | Disallow all |
| ChatGPT-User | User-triggered access; never authorization | Private boundary preserved |

The future curated sitemap excludes personal Radar, data-status, legal/privacy placeholders, API/MCP/writers, parameter variants and nonredistributable signal pages. No fake lastmod is generated. Future JSON-LD only describes the actual WebSite and breadcrumbs; no Organization, Person or Dataset is asserted. No llms.txt is added while private; it is optional and not an indexing standard.

Public release remains blocked by the Issue #7 security note: /api/jobs/check and write-capable /mcp currently rely on the owner-private boundary plus PRIVATE_JOBS_ENABLED. An optional Origin check, a release flag, robots or a claimed bot UA is not authentication. This branch does not redesign these writers or claim secure anonymous exposure.

## Privacy inventory and decision

| Mechanism | Purpose / transmission | Control / status |
|---|---|---|
| brangecycle:theme localStorage | Explicit appearance choice, no application API transmission | Reset appearance; default dark |
| brangecycle:radar localStorage | Selected IDs/baseline/date; baseline ID sent when comparing changes | Clear/export Radar |
| Academy answers | Component memory only | Page lifecycle |
| __sites_local_auth cookie | Development sign-in simulator in build plugin | Not evidence of hosted cookies |
| Compiled candidate Set-Cookie | Measured in local browser, cookie names/count only | See actual QA artifact |
| Sites auth/hosting cookies and IP logs | Provider-controlled, not audited by source or local preview | BLOCKED pending hosted review |
| Optional analytics/ads/remote fonts/embeds | None deliberately introduced; source/network scan checks for regressions | No consent banner added |

Storage source inventory is generated by scripts/audit-prelaunch-source.mjs, including source file/line hits rather than secret values. Browser QA checks scoped deletion without clearing unrelated storage or authentication. No legal-compliance certificate is claimed. Operator identity, legal contact/LSSI assessment, processing roles, retention, transfers and rights handling require human completion. If optional analytics is later chosen, assess and gate it before first use with genuine reject/revoke controls.

## Acceptance and evidence boundaries

- [ ] Exact exported commit recorded by Actions.
- [ ] Frozen install, typecheck, lint, full Node tests and production build exit 0.
- [ ] Every recorded derivative/source hash, dimensions and byte budget verified.
- [ ] Actual browser matrix ES/EN × dark/light × four widths × three engines.
- [ ] One active-theme hero request on initial dark and persisted light loads.
- [ ] Real no-JS text/navigation and private HTTP metadata/robots/sitemap.
- [ ] Scoped privacy controls, console/resource failure checks and real screenshots.
- [ ] Automated accessibility results and local LCP/CLS/resource samples labeled laboratory.
- [ ] Protected canonical model/DB/providers/writers, root files, PR #9 and original art preserved.
- [ ] Final evidence report distinguishes verified results from pending/blocked work.

Checkboxes are a review checklist, not claims. Final measured results belong in evidence/prelaunch-validation.json and PRELAUNCH_RESULTS.md after execution. Local empty D1 is never presented as actual hosted economic observations or production chart/CSV validation. No production D1, Sites, merge, public indexing or personal automation actions are part of this branch.

## Primary references reviewed 2026-10-16

- [Google noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
- [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google crawler tokens, including Google-Extended](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers)
- [OpenAI bots](https://developers.openai.com/api/docs/bots)
- [AEPD cookie guidance](https://www.aepd.es/guias/guia-cookies.pdf)
- [Recovery capability assessment](RECOVERY_CAPABILITIES.md)
