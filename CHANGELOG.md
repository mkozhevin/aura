# CHANGELOG — AURA

## [3.0.1] — Email Change with 2FA Fix
### Fixed
- **Email Change Flow with 2FA Enabled:** fixed a bug where confirming current password during an email change created an AAL1 session and routed the authenticator prompt into a standard sign-in completion (`Вход подтверждён`) without sending the email-change request. Now `pendingEmailChange` is preserved through the 2FA verification step and `updateUser({ email })` is executed immediately once AAL2 is verified, followed by a clear confirmation screen.
- **Email Change Confirmation Link Handling:** added handling for both single-step (`type=email_change`) and two-step ("Secure email change" confirmation on both old and new addresses) return URLs as well as `USER_UPDATED` session events.
- **Service Worker Cache `v42`:** bumped `sw.js` cache version.

## [3.0.0] — Mass-Market Consumer Polish Release
- Removed all internal infrastructure references (`Supabase`, `SMTP`, etc.) from visible UI copy and replaced device hashes with human-readable platform names.

## [2.9.0] — Privacy, Session Hardening & Accessibility Release
- Local App PIN Lock (`aura_app_lock_v1`), pre-paint lock cover, inactivity auto-lock, sign-out hygiene, shared-device trace purge, expired session handling, and modal focus trap.
