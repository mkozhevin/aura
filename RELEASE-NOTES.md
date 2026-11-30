# AURA Security 2.6 — secure password change

- Added authenticated password-change flow: current password, one-time reauthentication code sent to the confirmed email, new password and confirmation.
- Uses Supabase Auth `reauthenticate()` then `updateUser({ password, current_password, nonce })`; Supabase validates the current password and email nonce together before applying the change.
- Current password is held in JavaScript memory only for this flow and is never written to local storage.
- Password recovery remains separate and continues to use the existing email recovery flow.
- Pinned supabase-js to v2.102.0, including the Service Worker CDN asset, and bumped cache to v33.
- No database schema, planner data, or service-role credentials changed.
