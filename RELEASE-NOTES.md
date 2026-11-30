# CHANGELOG — AURA

## [2.8.0] — Multi-Device Sync, Conflict Resolution & Supabase RLS Hardening
### Added
- **Multi-Device Three-Way / Entity-Level Merge (`mergePlannerStates`):** concurrent edits across desktop and mobile are merged per entity ID (`tasks`, `habits`, `wallets`, `transactions`, `goals`, `subscriptions`, `checkins`, `budgets`, `focusLogs`) instead of overwriting the whole JSON blob.
- **Deletion Tombstones (`deletedIds`, `deletedBudgets`, `clearedAt`):** items deleted on one device stay deleted after merging with another offline device, while newly added items on the other device are preserved.
- **Persistent Offline Sync Outbox (`aura_sync_outbox_v1:<userId>`):** pending local changes survive page reloads and offline sessions, automatically merging with cloud state upon reconnect.
- **Optimistic Concurrency Control (Atomic CAS):** conditional updates matching `updated_at` detect simultaneous writes from another device, trigger an automatic pull-merge-push cycle, and prevent silent overwrites.
- **Supabase SQL Hardening Script (Stage 1):** revokes `anon` table privileges, restricts `authenticated` to `SELECT/INSERT/UPDATE`, and enforces `AAL2` (`auth.jwt()->>'aal' = 'aal2'`) in RLS policies when a verified TOTP factor exists.
- **Service Worker Cache `v39`:** updated `sw.js` cache version.

## [2.7.3] — Reliability Release
- Per-account recovery snapshot isolation (`aura_rolling_snapshots_v1:<ownerId>`).
- Fail-closed MFA/AAL status check (`mfa_error` retry screen).
- In-flight pull race protection, leap-year/month-end recurrence clamping, Web Audio context cleanup, and `sw.js` `v38`.

## [2.7.2] — MFA Auth-Lock Deadlock Fix
- Synchronous `onAuthStateChange` callback with deferred async session handling to eliminate TOTP sign-in hangs.
