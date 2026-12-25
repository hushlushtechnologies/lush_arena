# Security requirements

| Risk | Control |
| --- | --- |
| Stolen passwords | scrypt with a salt for each password, at least 10 characters with a letter and a digit, lockout after five failures |
| Stolen sessions | Random tokens stored only as hashes, HttpOnly cookies, a device list, sign out everywhere |
| Account guessing | Sign-in and reset give the same answer whether or not an email exists |
| Cross-site requests | Same-site cookies, a required header and an allowed-origin check |
| Staff overreach | A separate portal and cookie, permission checks on every route, reasons, an append-only audit log |
| Fake scores | Server replay and clock check; results can't be edited |
| Spreadsheet injection | Exported cells that start like a formula are escaped |
| Data exposure | Private profile data in its own table; row-level security denies by default |
| Abuse | Rate limits, block, report, a starter word filter in chat |
| Supabase key leaks | One secret key, on the server only. The browser never receives a Supabase key or token. |
| Fake database server | The certificate is checked on every connection, and the app stops without it |
| Codes read by others on the network | Development servers answer only on this computer |

## Before going live
1. Serve over HTTPS and set `NODE_ENV=production`. This removes the local mailbox, demo sign-in and API explorer, and makes cookies Secure.
2. Start from an empty database with `SEED_DEMO_DATA=false`.
3. Require two-step sign-in for staff. It is available but not enforced.
4. Put keys in the host's secret store. The repository contains none.
5. Move the in-memory rate limiter to a shared store if there is more than one API process.
6. When an email provider is connected, stop keeping message bodies in `email_outbox`: they contain codes.
7. Commission an outside penetration test.
