# CHANGELOG — AURA

## [3.0.4] — Mobile Horizontal Swipe Navigation Release
### Added
- **Left & Right Swipe Tab Switching on Mobile (`initTabSwipeNavigation`):** swipe left or right across the screen or bottom navigation dock on phones/tablets (`< 1024px`) to move smoothly between **Обзор → Задачи → Привычки → Финансы → Цели → Аналитика** with tactile directional slide feedback and bottom dock pill sync.
- **Smart Gesture Conflict Protection:** automatically yields to vertical scrolling, task-card swipe actions (`.swipe-wrapper`), range sliders (`input[type="range"]`), horizontal filter strips (`overflow-x-auto`), activity heatmap scrolling, open modals, and iOS Safari edge back/forward gestures.
- **Service Worker Cache `v45`:** bumped `sw.js` cache version.

## [3.0.3] — Mobile Viewport Zoom Lock Release
- Disabled manual pinch zoom and iOS Safari input focus auto-zoom (`maximum-scale=1.0, user-scalable=no`, `16px` mobile inputs, `touch-action: pan-x pan-y`).

## [3.0.2] — Automatic Profile Email Refresh Release
- Added automatic profile email refresh (`syncCurrentUserProfile`) across tabs and on modal open.
