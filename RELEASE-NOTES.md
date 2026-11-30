# CHANGELOG — AURA

## [3.0.5] — Reliable Mobile Section Swipes & Fresh PWA Cache Release
### Fixed
- **Full-Screen Conflict-Free Mobile Section Swipes:**
  - Moved horizontal swipe listeners to `document` level so swiping anywhere on mobile (`< 1024px`) — including across task cards, empty areas, and the bottom dock — reliably switches between **Обзор ↔ Задачи ↔ Привычки ↔ Финансы ↔ Цели ↔ Аналитика**.
  - Removed competing per-card horizontal swipe capture on `.swipe-wrapper` that previously intercepted swipes once tasks were visible on screen.
  - Added `touch-action: pan-y` on `#main-shell`, `#view-root`, and `#mobile-floating-dock` so iOS WebKit never cancels horizontal swipes (`touchcancel`) while preserving smooth native vertical scrolling.
  - Tuned thumb-arc gesture detection (`dx > 10px`, `dx > dy * 1.05`, switch threshold `46px` or fast flick `26px`) and reduced left-edge exclusion to `12px` for one-handed iPhone ergonomics.
- **Cache-Bypassing PWA Service Worker (`aura-lifeos-v46`):** `sw.js` now installs core assets with `{ cache: 'reload' }` and navigates with `{ cache: 'no-store' }` so iPhone/Android home-screen shortcuts always load the latest release.

## [3.0.4] — Mobile Horizontal Swipe Navigation Release
- Initial horizontal swipe tab switching between sections.

## [3.0.3] — Mobile Viewport Zoom Lock Release
- Disabled manual pinch zoom and iOS Safari input focus auto-zoom (`maximum-scale=1.0, user-scalable=no`, `16px` mobile inputs).
