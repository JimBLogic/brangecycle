# Theme transition — visual system 1.2

Dark is the default independently of browser preference. Explicit light/dark choices persist locally; clearing them restores dark. The sun selects light and the moon returns to dark. Image URLs and dimensions remain stable across theme changes. A decoded dark layer stays opaque beneath the light layer, whose opacity changes over 160ms. This avoids the previous two half-transparent layers exposing the background at the midpoint. When only one layer is decoded, it remains visible. Cached complete images are checked after hydration as well as through onLoad.

Removed global transitions from every div and text node. Only selected surfaces animate background and border; text changes immediately. prefers-reduced-motion disables transitions and smooth scrolling. Layout dimensions never animate.

Headers retain eager loading with automatic fetch priority. Compact emblems and the classic citadel use lazy loading and low priority even if a caller requests priority. Width/height and CSS aspect ratios reserve space; this is a source safeguard, not a measured CLS result.

Verified through render/source tests and decoding. Not yet verified in a real browser: repeated rapid toggles, cached and slow image loads, flash-free startup, reduced-motion preference, keyboard operation, zoom, mobile viewport clipping, screen readers or actual network contention. Compatible control-browser is unavailable in this managed environment; Sites instructions require skipping browser QA rather than improvising a different browser path.
