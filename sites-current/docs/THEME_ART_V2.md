# Theme artwork v2

- Mountain remains the overview hero and Austrian academy artwork.
- Earth P2P artwork appears in Bitcoin context and Bitcoin academy; both generated editions and prior masters are preserved.
- Orbital artwork appears in the cycle header.
- All three have separate light/dark masters and 480/960/1440 px AVIF/JPEG delivery variants.
- BrandArt uses the same theme store as the user control, including system preference and saved preference.
- Headers and cards show full-contrast imagery without opacity masks. Header text occupies a separate column; below 900 px the artwork moves below the copy.
- Interface surfaces use neutral black, gray and off-white, with orange links and accents. Semantic data colors remain separate.

Validation: TypeScript and all 55 existing tests passed. Artwork generation is decorative and supplies no financial data. Browser interaction and mobile screenshot QA could not run because the Sites-required control-browser capability is unavailable. Private deployment is for owner review, not a public release clearance.

## Smooth theme switching

Both light/dark responsive images remain mounted in the same grid cell. A shared 280 ms opacity/color transition replaces the previous immediate image URL swap. Readiness is recorded after decoding; while the requested image is unavailable, the already-decoded alternative remains visible. CSS selects the initial layer from the pre-paint root theme, without waiting for a React theme snapshot. Reduced-motion preferences disable the animation. Tradeoff: both compressed theme images load for visible artwork so subsequent toggles do not trigger a new download.

Validation: 56 tests and TypeScript passed, including both responsive variants for all three artwork families. Browser QA remains unavailable as noted above.
