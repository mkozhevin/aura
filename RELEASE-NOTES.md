# AURA — Quality & Reliability Update

Release: 2026-11-30

## Product improvements

- Unified theme geometry remains shared across Atelier, Obsidian, Noir and Daylight; themes are presentation presets, not separate layouts.
- Pinned the Tailwind Play CDN and Lucide CDN versions to reduce unexpected upstream changes.
- Updated the Service Worker cache namespace and changed external asset handling to network-first with cached offline fallback.
- Kept private/authenticated Supabase API traffic out of Cache Storage.

## Data reliability

- Added guarded local-storage access so blocked storage or private browsing does not crash application startup.
- Corrupt local state is copied to `aura_recovery_backup_v1` before the app starts in a safe fallback state.
- State normalization now filters malformed collection entries and normalizes record IDs and nested references.
- New record IDs use UUID-based tokens to avoid same-millisecond collisions.
- Cloud writes now send immutable snapshots, serialize overlapping writes, detect edits made during an in-flight request, and perform one bounded retry.
- Realtime updates no longer replace local state while a cloud write is in flight.
- Added same-device cross-tab state propagation that accepts only newer snapshots.
- Note: simultaneous offline edits on separate devices still need a server-side conflict/merge strategy; the existing single-payload Supabase schema remains unchanged.

## Accessibility

- Added accessible names to icon-only controls and the application search.
- Added labels to dynamically rendered form controls when a visible label or placeholder is available.
- Added keyboard operation to the focus-timer shortcut card.

## Compatibility

- Existing AURA state and older JSON backups remain supported through normalization.
- No database schema, Supabase table, user account, or remote user data was modified.
