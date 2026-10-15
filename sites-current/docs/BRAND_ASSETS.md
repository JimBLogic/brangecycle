# BrangeCycle · visual assets v3

Three original decorative illustrations were generated with the built-in image generation tool on 14 October 2026, inspired by the four supplied brand boards. They contain no financial observations, chart axes, prices or invented dashboard data. The unchanged masters, exact prompts and encoded-file hashes are saved with the source.

| Asset | Site use | Final source |
|---|---|---|
| Alpine summit | Overview header, Learn and Austrian course | `assets/masters/summit-v1.png` |
| Orbital cycles | Cycle and My Radar headers | `assets/masters/radar-v1.png` |
| Bitcoin world | Bitcoin header and Bitcoin course | `assets/masters/bitcoin-world-v1.png` |

WebP variants are preserved in `assets/downloads/` for reuse. Sites serves WebP as `application/octet-stream` and does not apply the standard `_headers` override in this deployment path; the live `<picture>` fallback therefore uses JPEG.

Each illustration has proportional 480, 960 and 1440 pixel AVIF and JPEG versions in `public/images/`. The 480px AVIF files are 5.4–8.0 KB. Responsive `<picture>` elements use empty alternative text for this decorative artwork, reserve image dimensions, load the route header eagerly and defer course illustrations. HTML headings, source dates, verified series and status remain separate. There is no external image service or generated artwork inside a measured chart. Browser and mobile rendering still require verification.

Original vector identity:

- [Dark logo](sandbox:/workspace/sites/brangecycle/public/logo-dark-v3.svg)
- [Light logo](sandbox:/workspace/sites/brangecycle/public/logo-light-v3.svg)
- [Monochrome logo](sandbox:/workspace/sites/brangecycle/public/logo-mono-v3.svg)
- [Monogram](sandbox:/workspace/sites/brangecycle/public/monogram-v3.svg)
- [Favicon](sandbox:/workspace/sites/brangecycle/public/favicon-v3.svg)

The monogram is authored as paths with a thick orange ring, a dark center and a white Bitcoin glyph. It supplies the initial B and joins directly to the readable HTML word **rangeCycle**, matching the supplied brand references. Header and footer links expose the literal accessible name **BrangeCycle**. The light wordmark uses accessible orange `#B54E00`; the coin retains `#F7931A` in both themes. The vectors use Arial/Helvetica with a sans-serif fallback; no unlicensed webfont or raster wordmark is required. The standalone logo and live HTML use matching proportions and spacing. The monochrome version uses one dark ink on a transparent background.

The browser color preference is used when there is no valid saved choice. An explicit light/dark choice persists when local storage is available, continues for the session when storage is blocked, and takes priority over system changes. The control reads the actual theme after hydration; clearing the preference in another tab restores system behavior. CSS also follows the system preference before JavaScript. Light artwork uses stronger image opacity with an opaque fade behind the text instead of applying a blanket pale overlay.

`evidence/logo-preview-v3.png` renders the actual SVGs on their two solid backgrounds; it is not a browser screenshot. `evidence/brand-contrast-v3.json` records 40 passing source-token checks, including the light orange on all three surfaces. Desktop/mobile browser validation remains blocked by the unavailable required controller.

A 180×180 PNG icon is also supplied for Apple bookmarks.

Two 1200×630 brand cards use the same artwork and exact bilingual branding, rendered from auditable SVG layout templates:

- [English card](sandbox:/workspace/sites/brangecycle/public/og-en-v3.png)
- [Spanish card](sandbox:/workspace/sites/brangecycle/public/og-es-v3.png)

These are brand cards; they contain no quote or model score. Private access remains required when opening the Site or its resources. Social platforms may not fetch private assets.

Reproduce from the checked-in masters:

```sh
node scripts/build-brand-assets.mjs
node scripts/build-vector-brand.mjs
node scripts/check-brand-assets.mjs
node scripts/render-brand-proof.mjs
node scripts/package-brand-assets.mjs
```

The pinned Sharp encoder handles format conversion and proportional resizing. Generation used built-in image_gen, not the API/CLI fallback. [Exact prompts](sandbox:/workspace/sites/brangecycle/assets/image-prompts.json), [illustration hashes](sandbox:/workspace/sites/brangecycle/assets/manifest.json), [vector identity hashes](sandbox:/workspace/sites/brangecycle/assets/brand-identity-v3.json) and [asset checks](sandbox:/workspace/sites/brangecycle/evidence/brand-assets-v3.json) accompany the assets. Legal brand and commercial dataset review remain separate release gates. Historical v2 assets remain available for the previously saved candidate.


## Visual system 1.2
Current identity: assets/brand-identity-v4.json. Current artwork policy: lib/art-policy.ts. Placement and intentional omissions: docs/ASSET_PLACEMENT_MAP.md. Exact active variants: evidence/visual-system-assets.json. Older assets retained for rollback.
