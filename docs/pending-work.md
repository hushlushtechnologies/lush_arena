# Pending work

> **Now: look at the website, the player area and the portal in the new look, then decide about the demo link (C2) and a new name for RAIDEN (N1).** The two-player test is postponed, the owner's decision of 26 December 2026.

Nexora Gaming, state on 29 December 2026. What already exists is in [completed-work.md](completed-work.md).

Each item has an ID, so a plan can say "do B1, B2 and C3". There are no dates, because groups C and D depend on outside accounts, legal answers and your decisions.

## Next generation: what is open

| ID | Work | State |
| --- | --- | --- |
| N1 | A new name for RAIDEN | **Waits for the owner.** The name now stands on the website, so it must change before the site is public |
| N2 | Public website in the real application (2C) | Done on 28 December 2026. Waits for the owner's review |
| N3 | Characters as movable models (2D) | Done for the website, with idle, wave, walk and cheer. Open: more movements, files for Unity, a check on real phones. An artist is optional for film quality |
| N4 | LUX with fixed rules in website and portal (2E) | Done on the website. Open: in the player area |
| N5 | LUX in conversation (2E) | Blocked: needs an AI service and a yes to the cost |
| N6 | Player area: lobby, game pages, profile (2F) | The new look is on every page. Open: a lobby with your own character, trophy room, game worlds as background |
| N7 | New look for the six games, same rules (2G) | New colours and pieces are in all six. Open: a place, characters who react and a win scene for each game |
| N8 | NEXORA HUNT and NEXORA ESCAPE (2H) | Blocked: Unity is not installed, rules are open |
| N9 | Admin portal in Arabic, characters and artwork management (2I) | The new look is in all 42 modules. Arabic and artwork management are open |
| N10 | Artwork for the 13 games that have only a cover | Each has a 3D toy, HUNT, ESCAPE and CLASH have a full world. Open: worlds for the other ten |
| N11 | Sound, voice, videos and trailers | Not started |
| N13 | The new sign on LUX's chest and on the gate in the pictures | Open. They still show the round sign of the first logo. Needs Blender, nothing from outside |
| N12 | Trademark check of names and looks, now also of Nexora Gaming, and of Block Battle | Blocked: needs a lawyer |

## A. Only the owner can do these

| ID | Work | Why |
| --- | --- | --- |
| A1 | Turn on two-step sign-in for the Super Admin account (player site, Settings, Security) | It controls everything and has only a password today |
| A2 | In Supabase, confirm **Email OTP expiration** is 1800 and **Enable IP address forwarding** is on | The connection check can't read these two |
| A3 | Delete the extra account in Supabase if it isn't needed | It has no player profile and can't sign in |
| A4 | Check what your Supabase plan includes: backups, and whether a quiet project is paused | Not checked yet |
| A5 | In the admin portal, under Banners, write a new text for the home page banner | The saved text still describes the playable board that is gone. The site shows a built-in welcome until you change it |
| A6 | Before real players come, check in the portal under System health that both codes say "Required" | They can be made optional [during a review](deployment.md#codes-during-a-review) |

## B. Can be built now, nothing needed from outside

| ID | Work | Why |
| --- | --- | --- |
| B1 | Put the project on GitHub | **Done on 29 December 2026.** `main` and `v0.2.0` are both there. Open: make the repository private when the work is complete. See [deployment.md](deployment.md) |
| B2 | Require two-step sign-in for all staff | **Done on 29 December 2026.** Required online by default, optional on this computer. See A6 |
| B3 | Test a full match between two accounts on Supabase | Only tested on the demo copy so far |
| B4 | Let players download their own data | They can close an account but not export it |
| B5 | Return a real "not found" status for missing pages | Search engines are told the page exists |
| B6 | Make Memory Clash and Reflex Battle harder to cheat | The answers can be worked out on the player's device |
| B7 | Improve the basketball court on tall phones | It is small, with empty space around it |
| B8 | Admin portal in Arabic | It is in English only |
| B9 | Tournaments with brackets | Today they are timed events with leaderboards |
| B10 | Profile photos and ticket attachments | Needs Supabase Storage to be switched on and photos to be moderated |

## C. Needed before real players join

| ID | Work | Needs |
| --- | --- | --- |
| C1 | Real email for sign-up codes (**on hold, the owner's decision**) | An email provider account and a verified domain |
| C2 | Put the site, portal and API online. First as a protected demo | **The demo is online since 29 December 2026**, on free plans and with the one existing Supabase project, as the owner decided. Website and portal on Vercel, API on Render. Checked: both languages, sign-in page, catalogue, live line, a fresh browser on laptop and phone size, no portal data without a staff sign-in, search engines told to stay away. **Not checked online:** a signed-in game and a room with two players, because that makes records in the real database. **Needs the owner:** `npm run db:rename`, and the first portal sign-in with an authenticator app. Steps in [deployment.md](deployment.md). For real players also a domain and paid plans |
| C3 | Keep open matches alive when the API restarts, and allow more than one API | Hosting choice from C2. A restart cancels open matches today. |
| C4 | Legal answers to eight questions, listed in [regulatory-register.md](regulatory-register.md) | A lawyer |
| C5 | Final terms, privacy policy and other legal pages | C4. The current ones are drafts and say so. |
| C6 | Final list of countries that may join | C4. The current list is an example. |
| C7 | A real support email address, and people to answer tickets | Your team |
| C8 | A full chat word filter in English and Arabic, and moderators | Your team |
| C9 | Arabic proofreading | A native editor |
| C10 | Tests on real phones, Safari, Firefox and screen readers, and with many players at once | Test devices |
| C11 | Error tracking and uptime alerts | A provider account |
| C12 | An outside security test | A security company |

## D. Later

| ID | Work | Needs |
| --- | --- | --- |
| D1 | Sign in with Google and Apple | Developer accounts |
| D2 | Phone sign-in and SMS | An SMS provider and a budget |
| D3 | Browser push notifications | Nothing from outside |
| D4 | Payments for Plus and Elite | A payment provider, legal and VAT answers, final prices |
| D5 | NEXORA CLASH, a set of short rounds from the existing games. The cheapest new game, because its parts exist. | Nothing from outside |
| D6 | Connect Clash and Math Rush. Suggested next, because they fit the current system. | Nothing from outside |
| D7 | Air Hockey, Target Clash, Penalty Clash, Survival Run, Word War, Pool Clash, Carrom Clash, Chess Clash | Priorities |
| D8 | NEXORA HUNT and NEXORA ESCAPE, 3D games for four players | Rule decisions in [upcoming.md](game-design/upcoming.md), and a new live service |
| D9 | iPhone and Android apps | App store accounts |

**Out of scope:** real-money play. It would need separate licensing and a new project decision.

## State of the first 0.2.0 phases
These letters belong to the older plan. The next generation uses new ones, see [next-generation-plan.md](next-generation-plan.md).

| Phase | State |
| --- | --- |
| 2A Audit and planning | Completed |
| 2B Design direction | Completed, C chosen |
| 2C Home page and design system | Completed |
| 2D Artwork | Completed |
| 2E Player pages and match screen | Completed |
| 2F Admin portal | Built, tested, and checked with your Super Admin account. Waiting for your review |
| 2H Small games | Planned |
| 2G Two-player test | Postponed by the owner. Needs two test accounts |
| 2I Unity games | Blocked until the rules and the installs are approved |
| 2J Production preparation | Blocked until hosting and a domain exist |

## Decisions waiting for you

| # | Question | Suggestion |
| --- | --- | --- |
| 1 | What is the next goal: a small private test, or more games first? | A small private test |
| 2 | When should real email (C1) start? | Before anyone outside your PC is invited |
| 3 | Who is the lawyer for C4, and when can they start? | Now, because it blocks the launch and takes the longest |
| 4 | Are the yearly prices right: AED 190 for Plus and AED 490 for Elite? | Decide with D4 |
| 5 | Which new game comes first? | NEXORA CLASH |

## Suggested order
1. **Protect what exists:** A1. (B1 and B2 are done.)
2. **Prove it works for two people:** B3.
3. **Prepare a private test:** C1, C2, C4, C5, C6, C7, B4, B5. Real people need final terms, even in a small test.
4. **Private test with a few invited people:** C8, C9, C10, C11.
5. **Open launch:** C3, C12, B6.
6. **Grow:** group D.

## Your next plan
Copy this and fill it in. IDs are enough for work listed above; describe anything new in a sentence or two.

```
Goal of this phase:
Do these (in order):
Leave these out:
New work not in the list:
It is finished when:
Accounts, domains or files I already have:
```

Never put passwords or keys in the plan. They go in the `.env` file only.
