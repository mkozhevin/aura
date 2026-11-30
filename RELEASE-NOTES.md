# AURA Security 2.4.1

- Fixed 2FA QR rendering when Supabase returns a data URI containing SVG markup.
- Improved fallback behavior if the QR image cannot load; the manual secret remains available.
- Fixed icon alignment and active-tab indicator positioning in the collapsed desktop sidebar.
- Bumped the service-worker cache to v30 so clients fetch the updated assets.
