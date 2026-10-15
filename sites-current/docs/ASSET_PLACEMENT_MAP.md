# Asset placement — visual system 1.2

All families have light and dark variants. Existing masters and prior versions are preserved. Active filenames are /images/{family}-{theme}-v2-{width}.{avif,jpg}. lib/art-policy.ts is the responsive sizing policy; evidence/visual-system-assets.json is the exact active file/hash inventory.

| Family | Status | Placement | Desktop / mobile cap |
|---|---|---|---|
| summit | Primary | Home header | 560px / available width |
| bitcoin-world | Primary | Bitcoin header | 460px / available width |
| radar | Primary | Cycle header | 460px / available width |
| exchange | Secondary | Austrian learning track | 460px / available width |
| citadel-tower | Secondary | Bitcoin learning track | 460px / available width |
| citadel-classic (Gondor) | Secondary | About, small landmark | 144px / 88px |
| academy-icon | Secondary | Learning overview | 96px / 64px |
| signals-icon | Secondary | Signals overview and details | 96px / 64px |
| verified-icon | Secondary | Privacy header | 96px / 64px |
| changes-icon | Secondary | Analysis/archive header | 96px / 64px |
| radar-icon | Secondary | Personal radar header | 96px / 64px |
| method-icon | Secondary | Methodology header | 96px / 64px |
| archive-icon | Secondary | Sources header | 96px / 64px |
| alerts-icon | Secondary | Status header | 96px / 64px |
| export-icon | Hold | No current placement; download tray does not identify changelog | — |
| citadel (earlier flat design) | Hold | Preserved, superseded by tower in track header | — |
| Older raster/logo versions | Archive | Preserved; current identity is v4 | — |

Compact families use 160/320/640px variants. Landscapes use 480/960/1440px. New classic-city small derivatives reuse the original image; no new generated illustration was introduced. Course cards, charts, buttons and data panels receive no repeated raster decoration. Legal uses its existing native vector scales glyph; changelog has no illustration. Images are decorative with empty alt text and adjacent semantic headings.

The v4 identity manifest is assets/brand-identity-v4.json. It includes eight served vector/icon/social assets. Wordmark range is orange; Cycle is white on dark and dark on light. This matches the native header wordmark without changing its accessible name.
