# CHANGELOG — AURA

## [3.0.8] — Finance Type Active Highlight & Social Preview Card Fix
### Fixed
- **Active Highlight on Expense / Income / Transfer Pills:** replaced Tailwind arbitrary `peer-checked:bg-[#...]/20` classes (which were overridden by base surface rules) with explicit CSS checked-state rules (`.tx-type-pill[data-tx-kind]`) featuring colored backgrounds, crisp borders, subtle glow, and directional signs (`− Расход`, `+ Доход`, `⇄ Перевод`) in both Carbon and Paper themes.
- **Balanced OpenGraph Preview Card (`og-cover.png`):** fixed text alignment in the left column so the subtitle and feature tags fit cleanly with generous spacing and never overlap the right Bento cards.
- **Service Worker Cache `v49`:** bumped `sw.js` cache version.

## [3.0.7] — Coexisting Task Card Swipes & Mobile Section Swipes Release
- Restored priority task card swipes alongside conflict-free mobile section swipes.
