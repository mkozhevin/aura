# CHANGELOG — AURA

## [3.0.10] — Light Theme (Paper) Security Card Surface Fix
### Fixed
- **Account Security Card Background in Light Theme (`Paper`):** added `.bg-[#2C2C2E]/55` (and `.hover:bg-[#2C2C2E]/40:hover`) to the `html[data-theme="paper"]` light-surface override rules so the **Защита аккаунта** card in Profile matches the rest of the light cards (`var(--surface-subtle)`) with crisp readable text instead of rendering with a dark translucent background.
- **Service Worker Cache `v51`:** bumped `sw.js` cache version.

## [3.0.9] — Task Card Edge Color Bleed Fix
- Hidden `.swipe-actions-left` and `.swipe-actions-right` layers at rest so colored edges never bleed around rounded corners on desktop or mobile.
