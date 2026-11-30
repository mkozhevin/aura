# AURA 2.7.3 — Audit and remediation summary

## Fixed in this release
1. Recovery snapshots now use per-account storage namespaces. Snapshot metadata and payload owner IDs are checked before restore; legacy shared snapshots are migrated only for their matching owner. While signed out, the UI only reads the local snapshot namespace.
2. MFA/AAL lookup errors now fail closed. A dedicated retry screen is shown, and cloud pull/push are blocked until a successful status check.
3. A local edit made while a cloud pull is in flight is preserved and pushed instead of being replaced by the stale pull response.
4. Monthly recurrence clamps to the final valid day in the following month, including leap years and year rollover.
5. Historical subscription payments clamp to the actual number of days in the selected month.
6. Focus chime closes its Web Audio context after playback.
7. Keyboard focus indicators and reduced-motion styles were added.

## Still requires backend or architectural work
- **Supabase RLS:** cannot be verified or changed from this static frontend. In Supabase Dashboard, verify that `user_planner_data` has RLS enabled and that SELECT/INSERT/UPDATE policies require `auth.uid() = user_id`; verify no public/anon policy grants access. Review every other user-owned table similarly.
- **True multi-device conflict resolution:** planner data is stored as one JSON document. This release prevents one local in-flight race but does not merge concurrent edits from two devices. A proper fix needs row-level entities or a server-side atomic revision/RPC and a conflict UI.
- **Local data encryption:** browser storage remains plaintext. Encryption without a separately managed key and recovery mechanism is not included because it can make user data permanently unrecoverable and does not protect against same-origin script compromise.
- **Shared-device privacy at startup:** the app supports offline use, so a persisted signed-in user's local cache can be loaded before Supabase restores the session. A dedicated local-profile lock / account-unlock design is still needed to eliminate this exposure without breaking offline mode.
- **Full modular rewrite and cross-device visual testing:** not included in this focused stability release.

## Test evidence
- All inline JavaScript blocks pass Node.js syntax checking.
- Service Worker passes Node.js syntax checking.
- Manifest JSON parses successfully.
- Targeted tests cover month-end recurrence, leap year, December-to-January rollover, and custom profile/budget/wallet state detection.
- ZIP integrity verified.
- Live Supabase, RLS, SMTP, physical Android/iOS browsers, and multi-device race tests were not available in this environment.
