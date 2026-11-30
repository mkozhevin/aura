# CHANGELOG — AURA

## [3.0.9] — Task Card Edge Color Bleed Fix
### Fixed
- **Eliminated Green/Yellow/Red Edge Bleed on Task Cards (Desktop & Mobile):** hidden `.swipe-actions-left` and `.swipe-actions-right` layers (`opacity: 0; visibility: hidden; pointer-events: none;`) at rest, inset them by `1px` with matching `border-radius`, and matched `.swipe-wrapper` background to `var(--surface)`. Action layers now appear strictly while swiping or revealing buttons on touch devices and never bleed around rounded corners on desktop or mobile.
- **Service Worker Cache `v50`:** bumped `sw.js` cache version.

## [3.0.8] — Finance Type Active Highlight & Social Preview Card Fix
- Explicit active highlight styles for Expense / Income / Transfer pills and redesigned `og-cover.png`.
