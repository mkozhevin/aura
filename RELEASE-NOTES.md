# CHANGELOG — AURA

## [3.0.0] — Mass-Market Consumer Polish Release
### Changed
- **100% Consumer-Friendly Interface Copy:** removed all internal backend/infrastructure references (`Supabase`, `SMTP`, `Authentication → SMTP Settings`, `{{ .Token }}`, `Supabase Auth`, `MFA`, `dev_...`, internal revision counters) from visible UI texts, error messages, and toasts.
- **Human-Readable Device Indicator:** Profile Security Overview displays the user's actual device platform (`Этот iPhone`, `Этот ПК (Windows)`, `Этот Mac`, etc.) instead of an internal device hash.
- **Service Worker Cache `v41`:** updated `sw.js` so existing clients immediately receive the polished release.

## [2.9.0] — Privacy, Session Hardening & Accessibility Release
- Local App PIN Lock (`aura_app_lock_v1`) with salted Web Crypto SHA-256, pre-paint lock cover (`aura-locked-boot`), inactivity auto-lock, sign-out hygiene, shared-device trace purge, expired JWT session handling, and modal keyboard focus trap.

## [2.8.0] — Multi-Device Sync, Conflict Resolution & RLS Hardening
- Entity-level three-way merge (`mergePlannerStates`), deletion tombstones (`deletedIds`, `deletedBudgets`, `clearedAt`), persistent offline outbox, and atomic CAS updates.
