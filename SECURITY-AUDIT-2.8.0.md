# AURA 2.8.0 — Security & Sync Architecture Audit

## Stage 1: Supabase Database & RLS Audit Findings
Inspected live `public.user_planner_data` schema and RLS metadata:
1. **Verified:** `rls_enabled = true`; single user table `public.user_planner_data (user_id uuid PK, payload jsonb, updated_at timestamptz)`.
2. **Vulnerability Found (P0 — MFA Bypass on Direct API):** Existing policies (`Users can insert/update/view own planner data`) checked only `(auth.uid() = user_id)` without checking `AAL2` when a user has verified TOTP factors.
3. **Hardening Applied / Provided:** SQL migration revokes `anon` grants, restricts `authenticated` to `SELECT, INSERT, UPDATE`, targets `TO authenticated`, adds explicit `WITH CHECK` on `UPDATE`, and enforces `(NOT public.user_has_verified_mfa() OR (SELECT auth.jwt()->>'aal') = 'aal2')`.

## Stage 2: Multi-Device Sync & Conflict Resolution
1. **Per-Entity Versioning & Tombstones:** `saveState()` automatically tracks item-level `updatedAt` timestamps and bounded deletion tombstones (`deletedIds`, `deletedBudgets`, `clearedAt`).
2. **Persistent Outbox Across Reloads:** `aura_sync_outbox_v1:<userId>` persists unpushed revision metadata across browser restarts/reloads so `pullFromCloud()` never overwrites unsynced local work.
3. **Atomic Compare-and-Swap (CAS):** `pushToCloudImmediate()` uses `.eq('updated_at', lastKnownCloudUpdatedAt)` to detect concurrent writes from another device and triggers `mergePlannerStates()` before retrying.
