# CHANGELOG — AURA

## [2.9.0] — Privacy, Session Hardening & Accessibility Release (Stages 3–6)
### Added
- **Local App PIN Lock & Auto-Lock (`aura_app_lock_v1`):** optional 4–6 digit PIN lock hashed via Web Crypto SHA-256 with per-device salt (`crypto.subtle.digest`), immediate pre-render boot cover (`aura-locked-boot`) to protect shared devices on startup, configurable inactivity timeout (1 / 5 / 15 / 30 min / manual), instant lock shortcut (`Alt+L`), brute-force cooldown (5 failed attempts -> 30s), and safe reset-with-signout recovery.
- **Sign-Out Local Hygiene & Shared-Device Trace Purge:** `signOutCloud()` clears `aura_last_synced_at`, `aura_recovery_backup_v1`, legacy shared snapshot keys, and active timer task links; added **"Удалить локальные копии устройства"** in Profile for shared computers.
- **Session Expiration & Refresh Resilience:** handles `TOKEN_REFRESHED` and expired JWT / `401` responses cleanly (`session_expired` status) without discarding unsynced local changes in `aura_sync_outbox_v1:<userId>`.
- **Account Security Overview Enhancements:** displays current session assurance level (`AAL2` vs `AAL1`), device identifier, and authenticator backup guidance.
- **Modal Keyboard Focus Trap & Restoration:** `openModal()` / `closeModal()` trap `Tab` / `Shift+Tab` inside active dialogs, restore focus on close, and prevent accidental `Escape` dismissal during mandatory MFA verification.
- **Service Worker Cache `v40`:** updated `sw.js`.

## [2.8.0] — Multi-Device Sync, Conflict Resolution & Supabase RLS Hardening
- Entity-level three-way merge (`mergePlannerStates`), deletion tombstones (`deletedIds`, `deletedBudgets`, `clearedAt`), persistent offline outbox, atomic CAS updates, and Supabase SQL `AAL2` RLS policies.

## [2.7.3] — Reliability Release
- Per-account recovery snapshots, fail-closed MFA/AAL status check, month-end recurrence clamping, and Web Audio context cleanup.
