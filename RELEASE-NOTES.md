# AURA 2.5 — UI reliability hotfix

- TOTP QR SVG is decoded from the Supabase data URI and converted to a Blob URL.
- The image source is assigned only after modal DOM insertion; raw SVG is no longer interpolated into an HTML attribute.
- Added explicit QR rendering fallback; manual secret key remains available.
- Rebuilt compact desktop sidebar geometry, brand/collapse arrangement, nav icon centering, and bottom focus/account controls.
- Disabled the moving nav pill while the sidebar is collapsed.
- Service worker cache version bumped to v32.

No user data, Supabase schema, or authentication settings changed.
