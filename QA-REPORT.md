# QA report — AURA Security 2.6

Static validation performed: inline JavaScript syntax, service-worker syntax, CSS parsing, manifest JSON, referenced icon assets, and ZIP integrity.

Not performed: live Supabase email delivery or real account password-change test. Before deploying, configure Supabase Auth > Security and enable both **Secure password change** (reauthentication) and **Require current password when changing password**. Ensure the Supabase **Reauthentication** email template includes the one-time token `{{ .Token }}` in a clearly visible 6-digit code. The project must use a confirmed email address.
