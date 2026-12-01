# CHANGELOG — AURA

## [3.3.0] — Comprehensive Security, Sync & Visual Hardening Release
### Security & Privacy
- **PIN Lock PBKDF2 (100,000 iterations) & Persistent Anti-Bruteforce:** upgraded PIN hashing from single `SHA-256` to `PBKDF2` (`SHA-256`, 100k iterations) with automatic transparent migration of existing `v1` PINs on unlock, and persisted failed-attempt counters & escalating lockouts (`30s → 2m → 5m`) in `localStorage` so page reloads cannot bypass cooldowns.
- **Anonymized Push Notifications While PIN-Locked:** `dispatchSystemPush()` hides task titles and subscription amounts when the app is locked behind PIN (`AURA — Новое напоминание`).
- **Fixed Quote-Escaping Bug in Category Budget Editing (`editCategoryBudget`):** switched inline handler argument to `escapeJsAttr(cat)`.
- **Content-Security-Policy:** added a strict `<meta http-equiv="Content-Security-Policy">` header in `<head>`.

### Logic & Sync
- **Cloud Sync for Streak Freezes & Notification Preferences:** `streakMeta` auto-freezes/celebrations and `notifPrefs` (reminder tone & daily trigger schedule) now persist and merge across devices via `saveState()` and `mergePlannerStates()`.
- **Self-Transfer Guard:** prevents creating or editing transfers where source and destination wallets are identical and auto-picks a distinct target wallet.
- **Clean Wallet Deletion:** reassigns subscriptions to the remaining primary wallet, unlinks goals cleanly, and preserves fallback wallet names in historical transactions.

### Visual & Mobile UX
- **Paper Theme Polish:** added `.bg-[#2C2C2E]/60` and `.bg-[#2C2C2E]/50` light-surface overrides for `#streakModal` and boosted light-mode contrast for cyan (`#0284C7`) and purple (`#9333EA`) accents.
- **Header Bell Badge Padding:** increased header bar vertical padding (`py-1.5`) so the red unread badge is never clipped on mobile.
- **Compact Mobile Subtasks (`startSubtaskInlineEdit`):** subtask rows render as clean `13.5px` text at rest and switch to a focused `16px` input only during active editing.
- **Service Worker Cache `v58`:** bumped `sw.js` cache version.
