# CHANGELOG — AURA

## [3.0.7] — Coexisting Task Card Swipes & Mobile Section Swipes Release
### Fixed
- **Restored Priority Task Card Swipes (`attachSwipeGestures`):** swiping right on a task card marks it completed (`toggleTaskDone`), and swiping left reveals the quick action buttons (**Завтра** / **Удалить**) with GPU-accelerated `translate3d` animation and automatic closing of other open cards.
- **Coexisting Section Swipes (`initTabSwipeNavigation`):** horizontal swipes starting outside task cards (on headers, empty spaces, KPI cards, habits, or the bottom navigation dock) continue to switch sections smoothly between **Обзор ↔ Задачи ↔ Привычки ↔ Финансы ↔ Цели ↔ Аналитика**, while `.swipe-wrapper` gestures are isolated with `activeCardSwipeCount` so the two gestures never conflict.
- **Service Worker Cache `v48`:** bumped `sw.js` cache version.

## [3.0.6] — Butter-Smooth GPU Mobile Section Transitions Release
- Two-stage GPU slide transition (`animateSmoothTabSwap`) and scoped icon rendering.
