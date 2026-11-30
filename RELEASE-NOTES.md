# AURA Security Center — 2.7.3 (current release)

## Added
- Account security overview in the profile: email confirmation, TOTP MFA, and current-session status.
- Email address change flow with password reauthentication and Supabase confirmation email.
- Password change and recovery enforce a 12-character minimum in the client UI.
- Client-side 60-second cooldown for reauthentication email requests.
- Confirmation before signing out other sessions.
- Service Worker cache bumped to v35 so deployed clients fetch the updated app.

## Existing security flows retained
- Supabase email reauthentication nonce + current password for password changes.
- TOTP enrollment, challenge, verification, and unenrollment.
- Sign out other sessions via Supabase Auth.
- Email confirmation and password recovery flows.

## Important boundaries
- The frontend cannot change Supabase SMTP, Auth security notification toggles, password policy settings, MFA policy, or RLS policies. Configure and verify these in the Supabase Dashboard.
- Supabase client APIs do not expose a reliable list of all active devices/sessions for this static app. The app can revoke other sessions, but cannot show a complete device inventory.
- Phone number management and linked OAuth provider unlinking are not enabled because the current app flow is email/password + TOTP; adding them requires deliberate provider and recovery design.


## 2.7.1 — Previous MFA attempt (superseded)
- MFA sign-in now validates the six-digit TOTP format before sending requests.
- Prevents duplicate MFA challenge/verify submissions.
- Previously waited for an AAL2 read after verification; superseded in 2.7.2 because the extra auth call could stall.
- Closes the MFA screen immediately after successful verification; cloud planner hydration runs in the background and can no longer keep the sign-in spinner active.
- Displays clearer errors for invalid/expired codes and restores the submit button on failures.
- Service worker cache version bumped to v36.


## 2.7.2 — MFA auth-lock deadlock fix
- Supabase `onAuthStateChange` callback is synchronous; asynchronous session work is deferred until after the callback returns, avoiding SDK auth-lock deadlocks.
- Skips duplicate SIGNED_IN handling while the MFA challenge UI or verification is active.
- Treats successful `mfa.verify()` as the TOTP confirmation and no longer blocks on a second immediate AAL lookup.
- Retains explicit invalid/expired-code errors and restores the submit button after failures.
- Service worker cache version bumped to v37.

## Verification limits
- Inline JavaScript syntax was checked locally. Live Supabase MFA authentication and real-device browser testing were not available in this build environment.


## 2.7.3 — Reliability and safety hardening
- Rolling recovery snapshots are now stored in per-account keys and filtered by owner ID; restore refuses a snapshot that does not belong to the active account. Legacy snapshots are migrated only when their recorded owner matches.
- MFA status lookup now fails closed: if Supabase cannot return a complete MFA/AAL status, AURA blocks cloud hydration and shows a retry/sign-out screen instead of treating the account as MFA-disabled. Cloud pull/push are gated until the status check succeeds.
- Cloud hydration now detects local edits made while the remote read was in flight and preserves/pushes the newer local state rather than applying an older response. This does not provide a full multi-device merge or atomic conflict resolution.
- Monthly task recurrence clamps dates to the last valid day of the target month (including February and year boundaries).
- Historical subscription payment dates now use the actual last day of the selected month rather than always clamping to day 28.
- Focus timer audio contexts are closed after the chime completes.
- Added visible keyboard focus and reduced-motion support.
- Service Worker cache bumped to v38.

## Verification limits for 2.7.3
- Inline JavaScript syntax and Service Worker syntax checked with Node.js; manifest JSON and ZIP integrity checked.
- Date edge cases and account-owner filtering logic reviewed with targeted tests.
- Live Supabase RLS, multi-device race behavior, email delivery, and physical mobile-browser testing still require the configured backend and real devices.
