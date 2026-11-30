# AURA Security 2.6.1 — password change hotfix

- Corrected Supabase reauthentication OTP length to 8 digits (the standard reauthentication template uses an 8-digit token).
- Added explicit diagnostics for reauthentication email delivery failures, including SMTP and Reauthentication template guidance.
- Added targeted handling for email rate limits, unconfirmed email, invalid nonce, incorrect current password, and same-password errors.
- Added safe console diagnostics (error code/status/message only; never logs password or OTP).
- Service Worker cache bumped to v34.

The server-side SMTP provider and Supabase Dashboard settings cannot be changed from a static frontend build. No user data or database schema is changed.
