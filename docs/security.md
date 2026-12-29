# Security requirements

| Risk | Control |
| --- | --- |
| Stolen passwords | scrypt with a salt for each password, at least 10 characters with a letter and a digit, lockout after five failures |
| Stolen sessions | Random tokens stored only as hashes, HttpOnly cookies, a device list, sign out everywhere |
| Account guessing | Sign-in and reset give the same answer whether or not an email exists |
| Cross-site requests | Same-site cookies, a required header and an allowed-origin check |
| Stolen staff password | Online, staff also need a code from an authenticator app. The staff sign-in is reachable through the portal only, never through the website. A code works once, and guesses are counted for each person. Resetting it is recorded and ends every session |
| Live connection used by another website | A ticket that works once and for 20 seconds, only from our own address. Cookies are not accepted there |
| Invented visitor addresses | Online the API answers only the two websites, which prove themselves with a secret. Whatever a visitor writes into those headers is dropped |
| Answers stored on the way | Every answer of the API says that nobody may keep a copy |
| Staff overreach | A separate portal and cookie, permission checks on every route, reasons, an append-only audit log |
| Fake scores | Server replay and clock check; results can't be edited |
| Spreadsheet injection | Exported cells that start like a formula are escaped |
| Data exposure | Private profile data in its own table; row-level security denies by default |
| Abuse | Rate limits, block, report, a starter word filter in chat |
| Supabase key leaks | One secret key, on the server only. The browser never receives a Supabase key or token. |
| Fake database server | The certificate is checked on every connection, and the app stops without it |
| Codes read by others on the network | Development servers answer only on this computer |

## New parts in the next generation

| Part | Rule |
| --- | --- |
| LUX with an AI service | The key stays on the server. Only the question, the language and public texts are sent. Limits per person and per day. LUX has no right to change anything |
| Return to a game after sign-in | Only addresses inside our own site are accepted, so nobody can send players elsewhere |
| Unpublished artwork | Private storage, short-lived links for staff, copied to the public place only when published |
| Uploaded models and pictures | Type and size are checked on the server. SVG files are not accepted |
| Unity | Gets a short-lived match ticket, never a session or a Supabase key |

Only the return to a game is built, with a browser test that tries crafted addresses. The others are planned.

## Before going live
1. Serve over HTTPS and set `NODE_ENV=production`. This removes the local mailbox, demo sign-in and API explorer, and makes cookies Secure.
2. Start from an empty database. Sample accounts with published passwords can't load when `NODE_ENV=production`, whatever `SEED_DEMO_DATA` says.
3. Two-step sign-in for staff is on by itself with `NODE_ENV=production`. Two settings can make it and the email code optional [during a review](deployment.md#codes-during-a-review). Before real players come, check in the portal under System health that both say "Required". Let every member of staff connect their app soon after they get a role: until then, whoever knows the password could connect a phone.
4. Put keys in the host's secret store. The repository contains none.
5. Move the in-memory rate limiter to a shared store if there is more than one API process.
6. When an email provider is connected, stop keeping message bodies in `email_outbox`: they contain codes.
7. Set the same `VISITOR_SECRET` for API, website and portal. Without it limits count the host and not people. The API writes a warning at the start if it is missing. See [deployment.md](deployment.md).
8. Commission an outside penetration test.
