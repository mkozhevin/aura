# AURA Security Center — 2.7.0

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
