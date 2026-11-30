# CHANGELOG — AURA

## [3.0.3] — Mobile Viewport Zoom Lock Release
### Fixed
- **Prevented Mobile Page Zoom (iOS Safari, PWA & Android):**
  - Updated `<meta name="viewport">` with `maximum-scale=1.0, user-scalable=no`.
  - Enforced `16px` font size on `<input>`, `<select>`, and `<textarea>` elements on touch/mobile viewports (`@media (pointer: coarse), (max-width: 767px)`) to prevent iOS Safari from auto-zooming when typing.
  - Added `touch-action: pan-x pan-y` on `html, body` to disable double-tap zoom while preserving vertical and horizontal scrolling.
  - Blocked multi-finger `gesturestart` / `gesturechange` / `gestureend` and multi-touch `touchmove` pinch gestures in iOS WebKit.
- **Service Worker Cache `v44`:** bumped `sw.js` cache version.

## [3.0.2] — Automatic Profile Email Refresh Release
- Added automatic profile email refresh (`syncCurrentUserProfile`) across tabs and on modal open.

## [3.0.1] — Email Change with 2FA Fix
- Deferred `updateUser({ email })` until after TOTP AAL2 verification when 2FA is active.
