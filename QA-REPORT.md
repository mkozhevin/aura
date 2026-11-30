# AURA — Release QA report

Release: Quality & Reliability Update (2026-11-30)

## Changes in this release

- Retained the shared layout geometry across all four themes.
- Pinned Tailwind CDN to 3.4.17 and Lucide CDN to 0.468.0.
- Updated Service Worker cache namespace to `aura-lifeos-v20`.
- Changed CDN asset caching to network-first with cached offline fallback; API/auth/realtime requests remain excluded from Cache Storage.
- Added safe local-storage wrappers for reads, writes and removals.
- Preserved malformed local JSON in `aura_recovery_backup_v1` before fallback initialization.
- Hardened state normalization for malformed records and untrusted record IDs, including nested subtasks and goal milestones.
- Added collision-resistant UUID-based IDs for newly created records.
- Serialized cloud writes using immutable snapshots, detected local edits during in-flight sync, guarded realtime replacement and added one bounded retry.
- Added same-device cross-tab state propagation using newer `lastModified` versions only.
- Improved accessible names for icon-only controls and dynamically generated form inputs.

## Static checks executed for this release

- All inline JavaScript blocks: `node --check` — passed.
- Service Worker: `node --check` — passed.
- CSS parsing with `tinycss2` — no top-level syntax errors.
- HTML IDs — 47 IDs, no duplicates.
- `manifest.json` — valid JSON; all declared icons exist.
- Icon-only buttons — no unnamed static buttons remain.
- ZIP archive integrity — verified after packaging.

## Runtime and device testing status

A full Playwright/Chromium run was attempted, but browser navigation was blocked by the execution environment (`ERR_BLOCKED_BY_ADMINISTRATOR`) for both localhost and file URLs. This means this release does **not** claim a new real-browser or physical-device certification.

Cloud-sync note: writes are now serialized per browser tab and local/realtime races are guarded. However, the current Supabase design stores one JSON payload per user and still behaves as last-write-wins when two different devices make conflicting offline edits to the same records. Fully conflict-safe multi-device merging requires a server-side revision/merge strategy (including deletion tombstones); this release deliberately does not alter the user's Supabase schema.

The following still require verification on the published HTTPS site:

1. Chrome/Edge desktop at 1440, 1024 and 768 px.
2. Safari/Chrome mobile at 430, 390, 360 and 320 px.
3. All four themes on desktop and mobile, including modal, form and chart states.
4. First install, service-worker activation, update and offline reload.
5. Supabase sign-in, password recovery, Realtime, offline edits and multi-device conflict behavior.
6. Import/export round-trip using a copy of the user's own data.

## Safe deployment

1. Keep a copy of the currently deployed files and export a JSON backup from AURA.
2. Replace repository files with the contents of this `aura-main` folder.
3. Publish through GitHub Pages over HTTPS.
4. Open AURA online once, then reload after the new Service Worker activates.
5. Test with a separate test account and synthetic data before relying on cloud sync for important information.

No Supabase schema or remote user data was changed by this release.
