# Original BrangeCycle collection · 27 October 2026

10 original transparent architectural scenes generated with built-in image_gen; no API key or CLI fallback. The same alpha composition works against dark #0e0f11 and warm white #f8f7f3, avoiding theme download swaps and mismatched art direction.

| Scene | UI role |
|---|---|
| Horizon | Overview header |
| Cycle | Economic cycle and Austrian learning track |
| Explorer | Series explorer and evidence destination |
| Bitcoin | Bitcoin page and learning track |
| Radar | My Radar and local-reference destination |
| Changes | Verified changes and reviewed articles |
| Method | Inspectable methodology |
| Sources | Source provenance |
| Health | Data-health destination on overview |
| Academy | Learning introduction and project philosophy |

Style prompt: wide 3:2 transparent canvas, freestanding sculptural diorama, monumental architectural miniature; graphite basalt, warm ivory limestone, smoked glass and restrained amber-orange accents. Editorial 3D realism, neutral light, readable midtones and rim highlights. No text, numeric data, logos, coins, fictitious stock charts, UI or watermark. Individual subject prompts and paths in assets/collection-v3/manifest.json and collection-v3-inputs.json.

Masters: assets/collection-v3/*.png, untouched originals. Runtime: public/images/scene-*-v3-* at 360/720/1200 pixels, AVIF with alpha and palette PNG fallback. Hero/section art up to 400–460px, destination-row art 150–190px. Mobile hero bounded to 200px high and section art to 186px. No text embedded; decorative alt=""; fixed 1536×1024 dimensions; secondary images lazy loaded. Old artwork kept for rollback, no logos replaced.

103/103 Node tests, TypeScript, changed-component lint and production build PASS. New regression checks all 10 scenes and every responsive resource. Contact sheet inspected against both backgrounds. Real local Chrome review: dark/light overview, cycle, explorer, Bitcoin, Radar, changes, method, sources, academy. Narrow 390px iframe viewport had no page horizontal overflow; this is CSS viewport validation, not a physical device test. No full WCAG, cross-browser or field performance certification claimed. Assets are decorative and not economic evidence.

No economic model, provider, API implementation, D1, snapshot, scheduler, access or indexing change. Private review only; existing public-launch blockers remain.
