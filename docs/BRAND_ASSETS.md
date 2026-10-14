# BrangeCycle · visual assets v2

Three original decorative illustrations were generated with the built-in image generation tool on 14 October 2026, inspired by the four supplied brand boards. They contain no financial observations, chart axes, prices or invented dashboard data. The unchanged masters, exact prompts and encoded-file hashes are saved with the source.

| Asset | Site use | Final source |
|---|---|---|
| Alpine summit | Overview header, Learn and Austrian course | `assets/masters/summit-v1.png` |
| Orbital cycles | Cycle and My Radar headers | `assets/masters/radar-v1.png` |
| Bitcoin world | Bitcoin header and Bitcoin course | `assets/masters/bitcoin-world-v1.png` |

WebP variants are preserved in `assets/downloads/` for reuse. Sites serves WebP as `application/octet-stream` and does not apply the standard `_headers` override in this deployment path; the live `<picture>` fallback therefore uses JPEG.

Each illustration has proportional 480, 960 and 1440 pixel AVIF and JPEG versions in `public/images/`. The 480px AVIF files are 5.4–8.0 KB. Responsive `<picture>` elements use empty alternative text for this decorative artwork, reserve image dimensions, load the route header eagerly and defer course illustrations. HTML headings, source dates, verified series and status remain separate. There is no external image service or generated artwork inside a measured chart. Browser and mobile rendering still require verification.

Original vector identity:

- [Dark logo](sandbox:/workspace/sites/brangecycle/public/logo-dark-v2.svg)
- [Light logo](sandbox:/workspace/sites/brangecycle/public/logo-light-v2.svg)
- [Monochrome logo](sandbox:/workspace/sites/brangecycle/public/logo-mono-v2.svg)
- [Monogram](sandbox:/workspace/sites/brangecycle/public/monogram-v2.svg)
- [Favicon](sandbox:/workspace/sites/brangecycle/public/favicon-v2.svg)

The monogram is authored as paths and a circular orange outline. Site wordmarks remain readable HTML spelling **BrangeCycle**. The light wordmark uses the same accessible dark orange as the light Site theme; its circular symbol retains Bitcoin orange as decoration. The vectors use a system sans-serif fallback; no unlicensed webfont or raster wordmark is required.

A 180×180 PNG icon is also supplied for Apple bookmarks.

Two 1200×630 brand cards use the same artwork and exact bilingual branding, rendered from auditable SVG layout templates:

- [English card](sandbox:/workspace/sites/brangecycle/public/og-en-v2.png)
- [Spanish card](sandbox:/workspace/sites/brangecycle/public/og-es-v2.png)

These are brand cards; they contain no quote or model score. Private access remains required when opening the Site or its resources. Social platforms may not fetch private assets.

Reproduce from the checked-in masters:

```sh
node scripts/build-brand-assets.mjs
node scripts/build-vector-brand.mjs
node scripts/check-brand-assets.mjs
```

The pinned Sharp encoder handles format conversion and proportional resizing. Generation used built-in image_gen, not the API/CLI fallback. [Exact prompts](sandbox:/workspace/sites/brangecycle/assets/image-prompts.json), [file hashes](sandbox:/workspace/sites/brangecycle/assets/manifest.json) and [asset checks](sandbox:/workspace/sites/brangecycle/evidence/brand-assets.json) accompany the assets. Legal brand and commercial dataset review remain separate release gates.
