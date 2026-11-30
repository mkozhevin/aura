# AURA Security 2.4.2 — UI reliability hotfix

- Raw Supabase TOTP SVG is rendered through a Blob URL; existing image data URIs and HTTP(S) image URLs are preserved.
- Added a clear fallback message when QR rendering fails; the manual TOTP secret remains available.
- Rebuilt collapsed desktop navigation as a stable grid, removed the moving pill in compact mode, and explicitly targets Lucide-generated SVG icons.
- Bumped the service-worker cache version to v31.

No Supabase schema or user data changes.
