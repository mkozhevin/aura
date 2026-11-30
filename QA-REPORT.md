# QA Report — AURA 2.9.0 (Full 20-Scenario Verification Matrix)

## Automated Static & Structural Checks
- All inline `<script>` blocks (4 non-empty blocks, including 7,450+ lines of main logic): STRICT JS SYNTAX & BRACE/TEMPLATE BALANCE PASSED.
- Service Worker `sw.js` (`aura-lifeos-v40`): STRICT JS SYNTAX PASSED.
- `manifest.json` & local icon assets (`favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-cover.png`): VERIFIED.
- Inline event handler resolution (`onclick`, `onsubmit`, `onchange`, `oninput`, `onkeydown`): 100% resolved to defined functions.

## 20-Scenario Live Verification Checklist (Chrome, Firefox, Safari / iOS PWA)
1. **Sign Up:** Register with email + password -> verify confirmation email screen & 60s resend cooldown.
2. **Email Confirmation:** Click link in email -> verify automatic return to AURA and confirmed status (`✓`).
3. **Sign In:** Log in with confirmed account -> verify profile name/avatar and cloud data load.
4. **Enable 2FA:** Open Profile -> Security & 2FA -> Connect 2FA -> verify QR code + manual secret key.
5. **Scan QR & Confirm:** Scan in Google Authenticator / Apple Passwords -> enter 6 digits -> verify `2FA вкл`.
6. **Sign In with Valid TOTP:** Sign out, sign in with password, enter valid 6-digit TOTP -> verify AAL2 session & data hydration.
7. **Sign In with Invalid TOTP:** Enter wrong 6 digits -> verify clear error message and active retry button (no spinner hang).
8. **Password Change (Current Password + Email OTP):** Security -> Change Password -> current password -> 8-digit email nonce -> 12+ char new password.
9. **Password Recovery:** Sign-out screen -> Forgot password -> click recovery email link -> set 12+ char password.
10. **Sign Out:** Click Sign Out -> verify local state resets to empty shell and transient recovery keys are cleared.
11. **Re-Sign In:** Log back in -> verify full data restoration from Supabase without duplicates.
12. **Offline Mode:** Enable Airplane Mode -> create/complete tasks, habits, transactions -> verify `Офлайн • в очереди` status.
13. **Two-Device Sync:** Edit on Desktop and Mobile -> verify Realtime & focus sync updates both devices.
14. **Concurrent Offline Conflict:** Edit different items offline on Desktop and Mobile, reconnect both -> verify three-way merge keeps both changes and respects deletions.
15. **Create & Delete Tasks:** Quick-add with `#tags` / `!priority` / `/commands`, subtasks, Side Peek, swipe delete + Undo.
16. **Recurring Tasks:** Test `2/2` shift schedule and monthly recurrence on Jan 31 -> Feb 28/29 and Dec 31 -> Jan 31.
17. **Finance, Wallets & Budgets:** Add income/expense/transfer, custom budget category, and privacy mode (`P`).
18. **Subscriptions:** Pay subscription on 31st day of month -> verify clamping to actual days in target month.
19. **Local PIN App Lock:** Enable 4–6 digit PIN in Security & 2FA -> reload page & test idle timeout -> verify pre-paint lock screen and unlock.
20. **PWA Install & SW Update:** Add to Home Screen on iOS/Desktop -> verify offline launch and automatic update to `aura-lifeos-v40`.
