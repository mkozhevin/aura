# CHANGELOG — AURA

## [3.0.2] — Automatic Profile Email Refresh Release
### Fixed
- **Live Email Refresh Across Tabs (`syncCurrentUserProfile`):** when email change confirmation links are opened in a separate browser tab or mail app, returning to an already-open AURA tab, opening the Profile modal, or clicking **"Обновить"** now automatically fetches the updated user record (`auth.getUser()` + `auth.refreshSession()`) and immediately updates the displayed email address without requiring a manual sign-out/sign-in.
- **Service Worker Cache `v43`:** bumped `sw.js` cache version.

## [3.0.1] — Email Change with 2FA Fix
- Deferred `updateUser({ email })` until after TOTP AAL2 verification when 2FA is active and added confirmation callback handling.

## [3.0.0] — Mass-Market Consumer Polish Release
- Removed all internal infrastructure references from visible UI copy and replaced device hashes with human-readable platform names.
