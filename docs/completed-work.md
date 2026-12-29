# Completed work

Nexora Gaming by Hush Lush Technologies. State on 29 December 2026, version 0.2.0 in work.

This file says what exists today. What is left is in [pending-work.md](pending-work.md). Both can be read without the code.

## In short
- A public website in English and Arabic with six original characters, live 3D and an introduction page for all 19 games.
- A free-play gaming area behind it, with six playable games, solo and against other people.
- An admin portal with 42 modules and 13 staff roles.
- Accounts and data are stored in a real Supabase project in Ireland.
- Website, player area and admin portal have one look and run at the same time with one command.
- It runs on one PC. It is not online yet, and outside players can't join yet. Everything the demo link needs from the code is built. The next steps are the owner's: [deployment.md](deployment.md).

**No real money.** There are no deposits, wagers, cash prizes or payouts, and no switch to turn them on. Points are virtual: they can't be bought, sent, sold or redeemed.

## Public website (new on 28 December 2026)

| Area | What works |
| --- | --- |
| Home page | Walk past the hero with live 3D, playable games, the three Nexora Originals as worlds, characters that turn and move, how it works, playing together, plans, coming games, questions |
| Games | All 19 games with search and categories. Each has an introduction page. The six playable ones show a picture of a real round, the other 13 say Coming soon and have no Play button |
| Characters, About | Own pages |
| LUX | Suggests games for a mood. Fixed rules from the real game list, no AI service |
| Way in | Signed out: Sign in and Join. Signed in: Enter the Arena. Play remembers the game through sign-in and registration. Guests can practise |
| Calm mode | One button stops all permanent movement. Devices that ask for less motion get still pictures |
| Search engines | Told to stay away until the owner opens the site (`SITE_PUBLIC=true`) |

## Player area

| Area | What works |
| --- | --- |
| Accounts | Register with an email code, sign in, reset the password, see and end sessions, two-step sign-in, close the account |
| Entry rules | Age check (18, a setting), country check, recorded acceptance of the terms |
| Games | Browse, search, filter, sort, favourites, recent games |
| Solo play | Six games, three difficulty levels, results checked by the server |
| Playing together | Quick match, public and private rooms, invites, spectators, chat, reactions, rematch, reconnecting |
| Progress | Statistics, ratings, leaderboards, 15 achievements, timed events |
| Points | Earned by playing, spent on cosmetics, with a full history |
| Membership | Free, Plus (AED 19 a month) and Elite (AED 49 a month). Sandbox only: nobody is charged. |
| Social | Friends, requests, groups, block, report |
| Help | FAQs, support tickets, conversation with staff |
| Play limits | Daily limit, breaks, self-exclusion |
| Look and language | English, Arabic (right to left), light (default), dark and system themes |

## Games

| Playable now | Coming soon (a page only, no Play button) |
| --- | --- |
| XO Clash, Memory Clash, Reflex Battle, Tower Clash, Basket Clash, Block Battle | NEXORA HUNT, NEXORA ESCAPE, NEXORA CLASH, Air Hockey, Target Clash, Penalty Clash, Survival Run, Math Rush, Word War, Connect Clash, Pool Clash, Carrom Clash, Chess Clash |

The server decides every score. The rules of each game are in [game-design](game-design/).

## Admin portal

| Group | Modules |
| --- | --- |
| Overview | Executive dashboard, User analytics, Game analytics |
| Finance | Revenue analytics, Expenses, Profit and loss |
| Players | Users, Account verification, Player reports, Responsible gaming |
| Games | Games, Categories, Providers, Gaming rooms, Matches, Match results, Anti-cheat |
| Points and membership | Virtual wallets, Points records, Membership plans, Subscriptions, Digital products |
| Content | Banners, Content pages, Events and promotions, Advertisements, Notifications, Email templates, Languages, Partners |
| Support | Customer support, Complaints |
| Compliance | Regional availability, Legal documents, Compliance reporting, Audit logs |
| System | Security monitoring, Employees, Roles and permissions, System health, Maintenance, General settings |

The portal has its own quieter design since phase 2F: a narrow side bar with the groups, "Go to a module" with Ctrl K, tables that fit the window, and a dashboard that starts with the work that is waiting. Tables can be searched, filtered and exported. Details show who changed a record. Sensitive actions need a written reason. Staff changes go to an audit log that nobody can edit, and match results can't be rewritten.

## Supabase

| Step | State |
| --- | --- |
| Database, certificate and all tables | Working |
| Accounts, email codes, password reset | Working |
| Public sign-up through Supabase's own address | Off, so nobody can skip the age and country checks |
| First player registered on the site | Done |
| First Super Admin | Done |
| Solo games, checked and saved by the server | Working (Tower Clash played) |
| Region | Ireland (`eu-west-1`), the owner's decision. It can't be changed later. |

The demo copy on the PC still exists. Set `LUSH_DB=local` in `.env` to use it.

## Security in place
- The browser never receives a Supabase key. The one secret key stays on the server, in `.env`.
- Every table has row-level security. Browsers can't change any table directly, except a player's own favourites.
- Accounts lock after repeated wrong passwords, and requests are rate limited.
- Players and staff have separate sessions, and staff permissions are checked on every request.
- On the PC, the site, portal and API answer only to that PC.

The full list is in [security.md](security.md).

## Planning for 0.2.0
- The project has version history (Git, on this PC only). The state before the redesign is tagged.
- Interface audit and comparison: [ui-ux-audit.md](ui-ux-audit.md). Plan: [redesign-plan.md](redesign-plan.md).
- Three home page previews with original 3D pictures, in `design/v0.2.0/previews`. Direction C was chosen on 25 December 2026.

## New in 0.2.0, first part (phases 2C to 2F)
The functions below are in use. Their black and gold look, the pictures and LUSH Bot were replaced on 28 December 2026.

Built and tested on this PC. **Phase 2F, the admin portal, is also checked with the real Super Admin account and waits for the owner's review.**

| Part | What is there |
| --- | --- |
| Home page | Banner, two side cards, category bar, six playable games on the first screen, coming games, campaign cards |
| Covers | All 19 games have a 3D cover |
| LUSH Bot | 11 poses without background, 7 faces, and a character sheet with front, side and back. On empty pages, errors, results, the first steps and the sign-in pages. Pictures only, it doesn't move |
| Banners | NEXORA HUNT is on the home page. NEXORA ESCAPE, NEXORA CLASH, Membership and New games are ready to be chosen in the admin portal. 18 social pictures |
| Player pages | Games, game details, multiplayer, tournaments, leaderboards, achievements, membership, wallet, favourites, recent games, friends, notifications, profile, settings, help, sign-in, errors |
| Match screen | One frame for all six games: score, time, round, connection, rules, sound, full screen, countdown, result and rematch. Leaving a running match asks first. Scoring and checking did not change |
| First steps | Four small tasks for new players on the home page, for 14 days or until they close them |
| Wallet | Balance, how points are earned, history, and that points can't be bought, sent or exchanged |
| Membership | Free, Plus and Elite with their own card pictures. Still a sandbox, nobody is charged |
| Sound | Separate switches for all sound, effects and music, saved on the device. Music starts switched off |
| Navigation | Sidebar with six main entries, narrow by itself on tablets. New header, phone bar and footer |
| Admin portal | New layout for all 42 modules in both themes. Roles, reasons and the audit log work as before. See [admin-flows.md](admin-flows.md) |
| Design system | New colours, corners and buttons, shared with the admin portal. See [design-system.md](design-system.md) |
| Pictures | 65 files, 1352 KB together, in [asset-list.md](asset-list.md) |

## Next generation, phase 2A (26 to 28 December 2026)
Previews and plans only. **The running application was not changed.** Overview: [next-generation-plan.md](next-generation-plan.md).

| Part | What is there |
| --- | --- |
| Study of the reference sites | [competitor-design-analysis.md](competitor-design-analysis.md) |
| Three homepage concepts | English and Arabic, phone to desktop, in [design/v0.2.0/public-website](../design/v0.2.0/public-website/README.md) |
| Introduction pages | A working preview for all 19 games, with real screenshots of the six playable ones |
| Six characters | Concept pictures, turnable. Not final models |
| LUX in 3D | Moves in concept B, answers with fixed rules. No AI service |
| Lettering | Own styles for six games, one shared style for the other 13, all as live text |
| Plans | Website, characters, Blender, LUX, movement, marketing |
| Checks | 98 page views without a finding, see [testing-report.md](testing-report.md) |

## Next generation, phase 2B (28 December 2026)
Concept A was chosen and redrawn. Still a preview: **the running application was not changed.**

| Part | What is there |
| --- | --- |
| Look | Colours, lettering and shapes in the style of the owner's three reference pictures, in our own drawing |
| Characters | All six made again in Blender, each from 16 sides |
| Pictures | A hero, one world and three game worlds, 23 game icons |
| Movement | The walk past the hero with live 3D, characters that change with a full turn, stacked game worlds, cards that react. One button stops all permanent motion |
| Introduction pages | All 19 games in the new look |
| Checks | 56 home page and game page views in 7 sizes and both languages, see [testing-report.md](testing-report.md) |

## Next generation, phase 2D, characters for the website (28 December 2026)
The owner approved the characters. Still a preview: **the running application was not changed.**

| Part | What is there |
| --- | --- |
| Models | Six files for the website, 659 to 1,290 KB each, all inside the limits |
| Movement | Idle, wave, walk, cheer. Blinking, smiling, looking at the pointer |
| On the page | The chosen character is live 3D, can be turned by hand or with a slider, and has a button for each movement. The still picture stays as the fallback |
| PIXEL | An own puzzle with twelve sides, a corrected coat, new pictures from all sides |
| Checks | See [testing-report.md](testing-report.md) |

## Next generation, phases 2C, 2F and 2G, the look (28 December 2026)
The approved look is now in the running application. Accounts, records, rules, scores and permissions did not change.

| Part | What is there |
| --- | --- |
| Public website | See above. It replaces the previews |
| Player area | Lobby at `/lobby`, all other pages at their old addresses, new colours, type, covers and characters |
| Six games | New colours and pieces on the field. The rules in `logic.ts` were not touched |
| Admin portal | All 42 modules in the new colours and type. Functions, roles and reasons as before. Still in English only |
| One start | `start.cmd` or `npm run dev` starts everything, `npm run status` shows what runs |
| Ready for a host | Region Dublin for Vercel, search engines blocked, sample accounts can never load online |

**Not part of this step:** the larger ideas of the plan for lobby, profile and match scenes (points 13 and 14 of [next-generation-plan.md](next-generation-plan.md)), and the portal in Arabic.

## Ready for a demo link (29 December 2026)

| Part | What is there |
| --- | --- |
| Live rooms on another address | A ticket that works once opens the live connection. Sign-in and cookies did not change ([ADR 6](adr/0006-live-ticket.md)) |
| Real address of visitors | Website and portal pass it on with a shared secret. Online the API answers only them |
| Demo accounts | `npm run demo:accounts` makes them without email. The owner types the passwords. It refuses to touch a project with real accounts |
| Two-step sign-in for staff | Required online. The portal shows a QR code at the first sign-in. A Super Admin can reset a lost phone, with a reason |
| Rehearsal | `npm run test:online` plays the product on this PC as it runs online |

**Not part of this step:** nothing was uploaded, no account was created and nothing was paid.

## Tests, 29 December 2026

| Test | Result |
| --- | --- |
| Type checks in every package | Clean |
| Unit and integration tests | 107 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Microsoft Edge, including accessibility in both themes | 41 of 41 passed |
| The same product in online mode, on this PC | 5 of 5 passed |
| `npm run supabase:check` on the real project | All steps passed on 25 December, not repeated since |

**Not tested:** a match between two players on Supabase, changes made in the portal on the live data, real phones, Safari, Firefox, screen readers, and many players at once.

## How it is built

| Part | Technology |
| --- | --- |
| Player site and admin portal | Next.js 16, React 19, Tailwind CSS 4 |
| API and live rooms | NestJS 12, Socket.IO 4 |
| Database and accounts | Supabase (PostgreSQL). The demo copy uses an embedded PostgreSQL. |
| Games | One package each: rules shared by browser and server, screen separate |
| Size | 5 kinds of website pages with 19 game introductions, 26 player pages, 109 API operations, 64 tables, 6 database migrations |

## Decisions already made

| Decision | Recorded in |
| --- | --- |
| Free play only, no money features | [business-requirements.md](business-requirements.md) |
| Technology and code layout | [ADR 1](adr/0001-stack.md) |
| Supabase owns passwords and codes, the app owns sessions | [ADR 2](adr/0002-local-auth.md) |
| Live rooms run inside the API | [ADR 3](adr/0003-multiplayer.md) |
| The server decides every score | [ADR 4](adr/0004-replay-verification.md) |
| Supabase stays in Ireland | [deployment.md](deployment.md) |
| Real email is on hold | [pending-work.md](pending-work.md) |

## Run it
Double-click `start.cmd`, or run `npm run dev`.

| Open | Address |
| --- | --- |
| Website | http://localhost:3000 |
| Player area | http://localhost:3000/lobby |
| Admin portal | http://localhost:3001 |
| Local mailbox, where sign-up codes arrive | http://localhost:3000/mailbox |
