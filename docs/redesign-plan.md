# Redesign plan, 0.1.0 to 0.2.0

> **Replaced for new work** by [next-generation-plan.md](next-generation-plan.md) on 26 December 2026. That plan uses the letters 2A to 2J again with other meanings. Everything marked done here was replaced on 28 December 2026 by the look of concept A, see [design-system.md](design-system.md). The layout of the pages and all functions stayed.

Status on 26 December 2026: **Direction C is on every player page, in all six games and in the admin portal. Phase 2F, the portal, is built and waits for your review.** You said to go on with it on 26 December 2026. It was looked through with your real Super Admin account on the same day, without changing anything.

The same project, database, accounts, Ireland region and sign-in system stay. No table, user or record is removed.

## The three directions
Open them in a browser and switch theme, language and visitor or signed-in at the top. They are previews: only those switches, the arrows and the categories work.

| | A. Black and Metallic Gold | B. Cinematic | C. Modern Premium Platform |
| --- | --- | --- | --- |
| Open | [direction-a.html](../design/v0.2.0/previews/direction-a.html) | [direction-b.html](../design/v0.2.0/previews/direction-b.html) | [direction-c.html](../design/v0.2.0/previews/direction-c.html) |
| Feeling | A private members' lounge | Walking out into a lit arena | A busy game lobby |
| Navigation | Narrow icon rail | Links on top, no sidebar | Full sidebar that collapses |
| Covers | Black and gold only | Dark, with one coloured light | Each game has its own bright colour |
| Strong at | Looking exclusive | First impression, launches and trailers | Finding a game fast, growing to 100 games, phones |
| Weak at | Covers look alike, so games are harder to find | Needs a new large scene for every campaign | Less quiet than A |
| Page height at 1440 px | 1,920 px | 2,080 px | 1,294 px |

**Chosen on 25 December 2026: C.** It fixes the three biggest problems at once: hidden games, no artwork and covers that look the same. Gold stays for the brand and the main button, so it feels special again. A's black and gold look fits the membership page, and B's arena fits campaign banners, so neither is wasted.

## What changes
1. **Artwork instead of outlines.** Every game gets a colour and a 3D scene. See [game-art-direction.md](game-art-direction.md).
2. **Games first.** All playable games are on the first screen.
3. **Fewer choices at once.** Categories move from the sidebar to a bar above the games.
4. **Three surface levels instead of borders.**
5. **One gold button per screen.**

## Themes
The light theme is drawn separately, not inverted: white header and sidebar on ivory, thin lines around category tiles, deep gold for text. The game covers stay the same in both themes.

| | Dark (default) | Light |
| --- | --- | --- |
| Background | #080808 | #FAF9F6 |
| Header and sidebar | #101010 | #FFFFFF |
| Card / raised | #141414 / #202020 | #FFFFFF / #F2EFE8 |
| Lines | #2B2B2B | #E5E1D8 |
| Text / quiet text | #F5F5F5 / #A3A3A3 | #181818 / #606060 |
| Accent | #D4AF37 | #8A5A11 |

**Fonts.** Keep Space Grotesk, Inter and IBM Plex Sans Arabic. They are installed, free to use and work together. What changes is the use: bold, tight Space Grotesk for cover titles, and no headline above 40 px in the lobby.

## Built differently from the preview
- **Multiplayer stays in the sidebar.** Without it, the match lobby was hard to find.
- **On very wide screens** (from 1600 px) the banner is 332 px tall instead of 274. The picture keeps its full height at the end side, so nothing of it is cut off.
- **Announcements, play limits and help** are in one quiet row at the bottom of the page.
- **Recent and favourite games** get their own row only when more than six games are open. Until then they would repeat the row above.

## Pages after the home page

| Group | Change |
| --- | --- |
| Catalogue and game pages | Category bar, covers, cover art as the page header, rules and leaderboard beside it |
| Playing | One match screen for all six games: names, score, timer, round, connection, sound, settings, full screen, help and leaving with a question. Countdown, win, loss, draw and rematch. **Scoring and checking don't change** |
| Wallet | Balance, how points are earned, history. A clear line that points can't be bought, sent or redeemed |
| Membership | Free, Plus (AED 19) and Elite (AED 49) with card artwork. Still a sandbox, nobody is charged |
| Profile, friends, events, leaderboards, achievements, help, settings, sign-in, empty and error pages | New surfaces, LUSH Bot on empty pages and in the first steps |
| Admin portal | Calm and dense, almost no gold. New navigation, tables, filters and status colours for all 42 modules. Roles, reasons and the audit log don't change |
| Motion and sound | Short movements that explain something. Separate switches for all sound, music and effects. Nothing plays by itself |

## Phases
Effort is my working time and a rough estimate. Your review time and outside accounts come on top.

| Phase | Work | Effort | Starts when | Finished when |
| --- | --- | --- | --- | --- |
| 2A Audit and planning | This document set | Done | – | – |
| 2B Design direction | Three previews | Done | – | C chosen |
| 2C Home page and design system | Tokens, components, new home page in both languages and themes | Done | Direction chosen | You approve the home page |
| 2D Artwork | 6 missing covers, LUSH Bot set, banners | Done | You say so | Files exist and are listed |
| 2E Player pages and match screen | All other pages, six games | Done | You say so | Browser tests pass |
| 2F Admin portal | 42 modules | Built and checked, waiting for your review | After 2E | Checked with your Super Admin sign-in |
| 2G Two-player test on Supabase | Matches, reconnecting, rematch | 1 to 2 hours | You create two test accounts | Report written |
| 2H New small games | One at a time, design document first | 1 to 4 hours each | After 2G | Each game is tested before it stops saying "Coming soon" |
| 2I NEXORA HUNT and NEXORA ESCAPE | Unity | Unknown until a small test scene runs | Rules and installs approved | See [unity-integration.md](unity-integration.md) |
| 2J Production preparation | Staging plan, checks, monitoring | 2 to 4 hours | Hosting and domain exist | You approve going online |

## Order of the new small games
1. **NEXORA CLASH and Connect Clash, Math Rush.** They fit the current system.
2. **Word War.** Needs an English and an Arabic word list with a clear licence.
3. **Target Clash, Penalty Clash, Survival Run.** Results can be replayed and checked like Basket Clash.
4. **Air Hockey.** Two players share one moving puck, so the server must run the match live.
5. **Chess, Carrom, Pool.** Chess needs full rules and clocks. Carrom and Pool need exact physics on the server.

## Two-player test plan (2G)
1. You create two test players on the site with addresses you own.
2. Two browsers play each of the six games: quick match, private room, invite, chat, rematch.
3. One side loses its connection for 10 seconds, reloads, leaves, and stays away.
4. Check in the database that scores, points and history match what both players saw.
5. Measure the delay from here to Ireland (about 140 ms for one trip today).

## Risks

| Risk | Answer |
| --- | --- |
| Human characters take real 3D artist work | LUSH Bot and objects carry the first release. People come later |
| Large pictures slow the site down | Size limits, small phone versions, only the hero loads first |
| Unity games are heavy on phones | Separate download, tested on real phones before promising anything |
| Redesign breaks working features | Small steps on the `v0.2.0` branch, all tests after each step |
| No backup outside this PC | Private GitHub repository, when you want it |
