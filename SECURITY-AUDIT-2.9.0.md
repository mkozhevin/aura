# AURA 2.9.0 — Privacy, Session & Accessibility Audit

## Stage 3: Local Storage & Shared-Device Privacy
1. **Storage Inventory:** Audited all `localStorage` keys (`aura_lifeos_v3_state`, `aura_rolling_snapshots_v1:<uid>`, `aura_sync_outbox_v1:<uid>`, `aura_sync_cursor_v1:<uid>`, `aura_app_lock_v1`, `aura_device_id_v1`, `aura_focus_timer_v4`, and UI preferences). No `sessionStorage` or `indexedDB` stores private data.
2. **Pre-Paint Lock Cover:** When `aura_app_lock_v1` is active, an inline `<head>` script adds `aura-locked-boot` before first paint so `#app-shell` stays hidden until the salted SHA-256 PIN is verified.
3. **Sign-Out & Shared-PC Cleanup:** `signOutCloud()` wipes transient recovery keys and resets `state` to an empty shell; `purgeDeviceTraces()` removes per-device rolling snapshots and cursors on demand.

## Stage 4: Session Lifecycle & MFA Recovery
1. **Expired JWT Handling:** `401` / expired token responses switch status to `session_expired` while preserving `aura_sync_outbox_v1:<userId>` so offline/pending edits merge automatically after re-authentication.
2. **MFA Continuity:** Preserved synchronous `onAuthStateChange` + deferred `handleAuthenticatedSession` from 2.7.2/2.7.3 and added authenticator backup guidance in the Security Center.

## Stage 5: Keyboard Accessibility & Modal Focus Management
- Implemented focus trapping (`trapModalTabKey`) and return-focus restoration in `openModal` / `closeModal`, plus safe `Escape` handling that never dismisses active MFA challenges.
