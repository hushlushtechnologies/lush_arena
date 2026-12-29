# Completed features and modules

Nexora Gaming by Hush Lush Technologies. State on 29 December 2026, version 0.2.0, at the start of phase 2.

This file says what exists today, checked against the code. What is left is in [pending-work.md](pending-work.md), and how it got here is in [changelog.md](changelog.md).

**How to use it for a plan:** every part has a code. Write the code and what should happen, for example "GAME-2: characters who react". The last column says what the part does not do yet. A code in brackets, like (B9), is the same point in [pending-work.md](pending-work.md).

## In short

| | |
| --- | --- |
| Applications | Public website with player area, admin portal, game server |
| Games | 6 playable, 13 announced as Coming soon |
| Player area | 22 finished parts |
| Admin portal | 42 modules in 9 groups, 13 staff roles |
| Languages | English and Arabic for players, English for staff |
| Online | Yes, on free plans, as a protected demo |
| Money | None. No deposits, wagers, cash prizes or payouts, and no switch to turn them on |

## 1. Public website

| Code | Part | What works | Not yet |
| --- | --- | --- | --- |
| WEB-1 | Home page | Walk past the hero with live 3D, playable games, three Nexora Originals as worlds, characters that turn and move, how it works, plans, coming games, questions | On a small, nearly square window the character covers some text |
| WEB-2 | Game library | All 19 games with search and categories | |
| WEB-3 | Game introduction pages | One for each of the 19 games. The six playable ones show a real round | Worlds for ten coming games (N10), videos (N11) |
| WEB-4 | Characters page | Six characters in live 3D: stand, wave, walk, cheer, turn by hand | New name for RAIDEN (N1) |
| WEB-5 | About page | Finished | |
| WEB-6 | LUX, the guide | Suggests games for a mood, with fixed rules from the real game list | Free conversation (N5) |
| WEB-7 | Way in | Sign in, Join, Enter the Arena. Play remembers the game through sign-in. Guests can practise | |
| WEB-8 | Calm mode | One button stops all permanent movement | |

## 2. Player area

| Code | Part | What works | Not yet |
| --- | --- | --- | --- |
| PLAY-1 | Registration and sign-in | Register, email code, sign in, forgotten password | Real emails (C1), Google and Apple (D1), phone (D2) |
| PLAY-2 | Entry rules | Age check, country check, recorded acceptance of the terms | An identity check. The age is declared by the player |
| PLAY-3 | Account security | Two-step sign-in with an app, list of sessions, end a session, activity | Printed backup codes |
| PLAY-4 | Lobby | Games, events, own progress, first steps for new players | Own character in the lobby (N6) |
| PLAY-5 | Games and favourites | Browse, search, filter, sort, favourites, recent games | |
| PLAY-6 | Solo play | Six games, three difficulty levels, results checked by the server | |
| PLAY-7 | Playing together | Quick match, public rooms, private rooms with a code, invites, watching, chat, reactions, rematch, reconnecting | A test with two real accounts (B3). A server restart ends open matches (C3) |
| PLAY-8 | Leaderboards | For each game, with ratings | |
| PLAY-9 | Achievements | 15, awarded by the server | A trophy room (N6) |
| PLAY-10 | Events | Timed events with their own leaderboard and a points reward | Tournaments with brackets (B9) |
| PLAY-11 | Points | Earned by playing, spent on looks, full history. They can't be bought, sent or cashed out | |
| PLAY-12 | Looks | 12 avatars, 4 accent colours, 1 badge | Own photos (B10) |
| PLAY-13 | Membership | Free, Plus and Elite: compare, start, change, cancel. Sandbox only, nobody is charged | Payments (D4). "Early access" for Elite has no content yet |
| PLAY-14 | Friends | Search, requests, friends, block, report | |
| PLAY-15 | Groups | Create, join, leave | A chat or matches of their own |
| PLAY-16 | Player profile | Statistics, match history, public, friends only or private | |
| PLAY-17 | Notifications | Inside the site, with switches for each kind | Browser push (D3), email (C1) |
| PLAY-18 | Help | Questions and answers, support tickets, conversation with staff | Attachments (B10) |
| PLAY-19 | Play limits | Daily limit, breaks from a day to a month, self-exclusion for six months or a year | |
| PLAY-20 | Settings | Profile, security, privacy, notifications, appearance, play limits, account | |
| PLAY-21 | Close the account | Finished | Download of the own data (B4) |
| PLAY-22 | Language and look | English, Arabic from right to left, light, dark, like the device | Arabic proofreading (C9) |

## 3. Games

The server decides every score. The rules are in [game-design](game-design/).

| Code | Game | Solo | Together | Not yet |
| --- | --- | --- | --- | --- |
| GAME-1 | XO Clash | Yes | 2 players | |
| GAME-2 | Memory Clash | Yes | 2 to 4 | Harder to cheat (B6) |
| GAME-3 | Reflex Battle | Yes | 2 to 4 | Harder to cheat (B6) |
| GAME-4 | Tower Clash | Yes | 2 to 4 | |
| GAME-5 | Basket Clash | Yes | 2 to 4 | Larger court on tall phones (B7) |
| GAME-6 | Block Battle | Yes | 2 to 4 | Trademark check (N12) |
| GAME-7 | The frame around all six | Score, time, round, rules, sound switches, full screen, countdown, result, rematch | Same | A place, characters who react and a win scene for each game (N7), music and voices (N11) |

**Coming soon, with a page but no game behind it:** NEXORA HUNT, NEXORA ESCAPE, NEXORA CLASH, Air Hockey, Target Clash, Penalty Clash, Survival Run, Math Rush, Word War, Connect Clash, Pool Clash, Carrom Clash, Chess Clash.

## 4. Admin portal

Every table can be searched, filtered, sorted and exported. Harmful actions ask first, sensitive ones need a written reason, and every change goes to an audit log that nobody can edit. The whole portal is in English only (B8).

| Code | Module | What staff can do | Not yet |
| --- | --- | --- | --- |
| **Overview** | | | |
| ADMIN-1 | Executive dashboard | See what waits for staff and the main numbers | |
| ADMIN-2 | User analytics | See sign-ups, activity and returning players | |
| ADMIN-3 | Game analytics | See which games are played, and how | |
| **Finance** | | | |
| ADMIN-4 | Revenue analytics | See membership revenue | Sandbox numbers until payments exist (D4) |
| ADMIN-5 | Expenses | Add, change, delete | |
| ADMIN-6 | Profit and loss | See revenue against expenses | Sandbox numbers (D4) |
| **Players** | | | |
| ADMIN-7 | Users | See, change, suspend, reactivate | |
| ADMIN-8 | Account verification | Approve or reject an age check | An identity service |
| ADMIN-9 | Player reports | Mark as handled or dismiss | |
| ADMIN-10 | Responsible gaming | See limits, breaks and self-exclusions | |
| **Games** | | | |
| ADMIN-11 | Games | Add, change, publish, maintenance, coming soon, retire. A game without an engine can't be published | |
| ADMIN-12 | Categories | Add, change, delete | |
| ADMIN-13 | Providers | Add, change, delete | |
| ADMIN-14 | Gaming rooms | See live rooms, close a room | |
| ADMIN-15 | Matches | See, cancel | |
| ADMIN-16 | Match results | Open a review, uphold, exclude from leaderboards. Nobody can rewrite a result | |
| ADMIN-17 | Anti-cheat | Clear or confirm a flag | |
| **Points and membership** | | | |
| ADMIN-18 | Virtual wallets | Adjust points, with a reason | |
| ADMIN-19 | Points records | See every movement | |
| ADMIN-20 | Membership plans | Change texts and prices | |
| ADMIN-21 | Subscriptions | See, cancel at renewal | |
| ADMIN-22 | Digital products | Add, change, delete avatars, colours and badges | |
| **Content** | | | |
| ADMIN-23 | Banners | Add, change, delete | Upload of own pictures (N9). The home page banner has an old text (A5) |
| ADMIN-24 | Content pages | Add, change, delete | |
| ADMIN-25 | Events and promotions | Add, change, delete | Brackets (B9) |
| ADMIN-26 | Advertisements | Add, change, delete. Shown to Free members only | |
| ADMIN-27 | Notifications | Write and send to players inside the site | |
| ADMIN-28 | Email templates | Change four templates in both languages | Real sending (C1) |
| ADMIN-29 | Languages | Change texts of the site | |
| ADMIN-30 | Partners | Add, change, delete | |
| **Support** | | | |
| ADMIN-31 | Customer support | Reply, internal note, assign, priority, resolve | Attachments (B10) |
| ADMIN-32 | Complaints | The same, for complaints only | |
| **Compliance** | | | |
| ADMIN-33 | Regional availability | Open or close each of 16 countries | The final list (C6) |
| ADMIN-34 | Legal documents | Write versions, publish | Final texts from a lawyer (C5) |
| ADMIN-35 | Compliance reporting | See and print the figures | |
| ADMIN-36 | Audit logs | See who changed what, when and why | |
| **System** | | | |
| ADMIN-37 | Security monitoring | See sign-in events, sign someone out everywhere | |
| ADMIN-38 | Employees | Give or remove a role, reset a lost phone | |
| ADMIN-39 | Roles and permissions | Change what each of 13 roles may do | |
| ADMIN-40 | System health | See server, database and connected services | Alerts (C11) |
| ADMIN-41 | Maintenance | Announce maintenance, stop new games | |
| ADMIN-42 | General settings | Nine settings, for example minimum age and points for each win | |

## 5. Characters and look

| Code | Part | What exists | Not yet |
| --- | --- | --- | --- |
| LOOK-1 | Six characters | Movable 3D models made in Blender, plus pictures from 16 sides | More movements, files for Unity (N3), the new sign on LUX (N13) |
| LOOK-2 | Logo | Nexora Gaming in the website's colours, in all applications | |
| LOOK-3 | Covers | A 3D cover for all 19 games | |
| LOOK-4 | Design system | One set of colours, type and parts for website, player area and portal, in light and dark | |
| LOOK-5 | Social pictures | 18, in the older black and gold look | The new look |

## 6. Server, safety and data

| Code | Part | What exists | Not yet |
| --- | --- | --- | --- |
| BASE-1 | Game server | 110 functions, live rooms, every result checked again on the server | More than one server at a time (C3) |
| BASE-2 | Database | Supabase in Ireland, 64 tables, 6 migrations | Automatic backups. The free plan has none |
| BASE-3 | Accounts | Supabase keeps passwords and codes. Players and staff sign in separately | |
| BASE-4 | Protection | Accounts lock after wrong passwords, limits for requests, no secret reaches the browser, tables are closed to browsers | An outside security test (C12) |
| BASE-5 | Two-step sign-in for staff | Required online by default, can be [optional during a review](deployment.md#codes-during-a-review) | |
| BASE-6 | Chat filter | A short list in English and Arabic | A full list and moderators (C8) |

## 7. Online and tools

| Code | Part | What exists | Not yet |
| --- | --- | --- | --- |
| HOST-1 | Website and portal | Online on Vercel, free plan | Own domain |
| HOST-2 | Game server | Online on Render, free plan | It sleeps after 15 minutes without visitors and needs about a minute to wake |
| HOST-3 | Updates | One step sends the work to GitHub, and the live sites update themselves. See [deployment.md](deployment.md#updating-the-live-sites) | |
| HOST-4 | Work on the PC | `start.cmd` or `npm run dev` starts everything, `npm run status` shows what runs | |

## Tests

| Test, 29 December 2026 | Result |
| --- | --- |
| Unit and integration tests | 117 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Microsoft Edge, including accessibility in both themes | 41 of 41 passed |
| The same product in online mode, on the PC | 9 of 9 passed |
| With both sign-in codes optional | 3 of 3 passed |
| The live sites, signed out, on laptop and phone size | Pages, game list and both sign-in pages work |

**Not tested:** a match between two real accounts, a signed-in game on the live site, changes made in the portal on the live data, real phones, Safari, Firefox, screen readers, and many players at once.

## How it is built

| Part | Technology |
| --- | --- |
| Website and admin portal | Next.js 16, React 19, Tailwind CSS 4, Three.js |
| Game server | NestJS 12, Socket.IO 4 |
| Database and accounts | Supabase (PostgreSQL). The demo copy uses an embedded PostgreSQL |
| Games | One package each: rules shared by browser and server, screen separate |

## Decisions already made

| Decision | Recorded in |
| --- | --- |
| Free play only, no money features | [business-requirements.md](business-requirements.md) |
| Technology and code layout | [ADR 1](adr/0001-stack.md) |
| Supabase owns passwords and codes, the app owns sessions | [ADR 2](adr/0002-local-auth.md) |
| Live rooms run inside the API | [ADR 3](adr/0003-multiplayer.md) |
| The server decides every score | [ADR 4](adr/0004-replay-verification.md) |
| A ticket that works once opens the live connection | [ADR 6](adr/0006-live-ticket.md) |
| Supabase stays in Ireland, free plans for now | [deployment.md](deployment.md) |
| Real email is on hold | [pending-work.md](pending-work.md) |
