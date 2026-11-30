# QA report — AURA Security Center 2.7.0

## Static checks performed
- Inline JavaScript blocks: `node --check` passed.
- Service Worker: `node --check` passed.
- Manifest JSON parsed successfully.
- Referenced local icons/assets exist.
- ZIP integrity verified.

## Implemented in this build
- Security overview in profile.
- Change-email flow: password reauthentication followed by Supabase email confirmation.
- Password change and password recovery client-side minimum: 12 characters.
- 60-second client-side cooldown for reauthentication OTP requests.
- Confirmation prompt before revoking other sessions.
- Existing TOTP MFA enrollment/login verification/disable and password reauthentication flows retained.

## Not verified in this environment
- Live Supabase Auth calls, email delivery, OTP verification, MFA enrollment, email-change confirmation, and session revocation require the user's Supabase project and test account.
- Browser/device visual testing was not available in this run.
- Supabase server-side password minimum, leaked-password protection, SMTP, email notification settings, MFA enforcement, redirect allowlist, and RLS must be checked in the Supabase Dashboard.

## Known product limitations
- The app can revoke other sessions using Supabase Auth, but the client API does not provide a full active-device inventory for this implementation.
- Phone auth and OAuth identity linking/unlinking are not implemented; the current app uses email/password and TOTP.
- A frontend 12-character check improves UX but is not a server-side password policy. Set the minimum in Supabase Auth settings too.


## MFA login fix (2.7.1)
- Static checks: six-digit TOTP validation, in-flight guard, challenge ID validation, AAL2 confirmation, non-blocking cloud pull, and finally-based lock release are present.
- Not verified against a live Supabase project or physical mobile devices; those require the user's configured backend and devices.


## 2.7.2 MFA follow-up
- Checked all inline JavaScript blocks with Node syntax compilation: passed.
- Reviewed Supabase auth event callback for async auth calls; callback now returns synchronously and defers async work.
- Live Supabase TOTP and physical mobile-browser testing remain unverified.
