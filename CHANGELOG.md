# CHANGELOG — AURA

## [3.2.1] — Mobile Safe-Area Reminder Banner & Modal Height Fix
### Fixed
- **Cleared iPhone Dynamic Island & Status Bar (`#aura-reminder-banner`):** positioned the floating reminder banner at `top: calc(env(safe-area-inset-top, 0px) + 12px)` with a crisp high-contrast surface (`#18181C` in Carbon / `#FFFFFF` in Paper), `z-[92]`, wrapping title (`break-words`), and swipe-up-to-dismiss gesture so notifications are always 100% readable on iPhone and Android PWAs.
- **Safe Mobile Sheet Height:** constrained mobile modal sheets (`#notificationsModal`, `#streakModal`, `#cloudModal`, `#createModal`, `#taskDetailModal`) to `calc(100dvh - env(safe-area-inset-top, 0px) - 22px)` so modal headers never slide behind the iOS status bar.
- **Service Worker Cache `v57`:** bumped `sw.js` cache version.

## [3.2.0] — Daily Streak Flame System & Duolingo-Style Smart Reminders
- Added global daily streak flame (`🔥`), 5 flame tiers, streak freezes (`❄️`), and 3-tone escalating reminders.
