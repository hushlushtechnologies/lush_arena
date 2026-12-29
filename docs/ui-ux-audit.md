# UI and UX audit

## Second look, 26 December 2026
The site after phases 2C to 2F, seen again beside Aristocrat Gaming and 1win. It is tidy, fast and accessible. It still looks like good software, not like a world of games.

| # | Finding | Where | Answer in the new plan | Priority |
| --- | --- | --- | --- | --- |
| 1 | No public website. A visitor lands in the portal with its sidebar | Home | Public website, phase 2C | 1 |
| 2 | The board is small in a large, empty coloured area | All six games | Playing field fills the screen, phase 2G | 1 |
| 3 | Nobody reacts when you score, win or lose | All six games | Two characters beside the field | 1 |
| 4 | Thin black bars show name, time and score | Match screen | One strong match display with player pictures | 1 |
| 5 | All covers have the same studio, light and font | Everywhere | A world and own lettering for each game | 1 |
| 6 | The detail page is a list of facts | Game page | World as background, host, then rules | 2 |
| 7 | Rows of equal cards on most pages | Home, games, tournaments, achievements | Fewer, larger scenes. Lists where lists are better | 2 |
| 8 | Category tiles with small icons say little | Home, games | Words, no icons | 3 |
| 9 | The mascot can't move and is missing during play | Everywhere | LUX, phase 2E | 2 |
| 10 | The admin portal is in English only | Portal | Arabic, phase 2I | 2 |

What must not get worse: the first page loads 348 to 420 KB of pictures, no accessibility faults in the last scan, all pages work from 320 px.

---

# First audit, 25 December 2026

Nexora Gaming 0.1.0, reviewed on 25 December 2026 for the 0.2.0 redesign. Measured in Microsoft Edge at 1440 × 900 and 390 × 844. No application code was changed by this audit.

> **26 December 2026:** the "Priority 1" items below are built in phase 2C. The findings describe the site before that.

## What works and should stay
- Six playable games, server-checked results, rooms, accounts, points and the admin portal all work and are tested.
- Colours, fonts and components already come from shared packages, so the look can change in one place.
- English and Arabic, light and dark, keyboard use and contrast are covered by automated tests.
- 0 known vulnerabilities in the installed packages (`npm audit`, 25 December 2026).

## Why it feels generic

| # | Finding | Evidence |
| --- | --- | --- |
| 1 | The home page hides the games | 0 game covers on the first screen. The hero is about 555 px tall with a 70 px headline |
| 2 | There is no artwork | 0 pictures on the home page. Every cover is the same gold line drawing on black |
| 3 | Everything has the same weight | Outlined boxes for cards, plans, events and notices, all with the same border and text size |
| 4 | Gold is used for everything | Icons, titles, borders and drawings are all gold, so nothing stands out |
| 5 | The page is very long | 5,895 px on a desktop and 8,275 px on a phone, for six playable games |
| 6 | The sidebar is a long flat list | More than 20 equal entries with similar line icons. Categories are mixed with account pages |
| 7 | Covers can't be told apart | Wide 272 × 204 px cards, 4 in a row, same colour and style |
| 8 | A phone shows no game at first | The first screen is a headline and the seating plan |
| 9 | The play page looks unfinished | An empty score bar and a faint background before the match starts |
| 10 | The sponsor strip comes straight after the hero | It takes the best place on the page |
| 11 | The game page has no clear next step | Three buttons side by side, then nine rows of technical details beside the rules |
| 12 | The plans look almost the same | Three outlined boxes. Elite differs only by a gold line, and Plus and Elite both have a full gold button |
| 13 | The sign-in page offers buttons that don't work | Google, Apple and phone are shown but not connected. They should appear only when they work |

## Comparison with the reference
1win.com was studied from its public pages only, for layout and behaviour. No code, artwork, logos or text were copied, and no regional or sign-in restriction was bypassed. **Not seen:** its registration form, anything behind sign-in, its provider panel and a running game.

Priority: 1 = with the new home page, 2 = with the other player pages, 3 = later.

| Topic | Ours today | Reference | Improvement | Components | Priority |
| --- | --- | --- | --- | --- | --- |
| Home layout | Tall hero, then text sections | Low hero, then rows of covers. 18 covers on the first screen | Hero of 270 to 400 px, all six playable games on the first screen | Hero, rail | 1 |
| Header | Logo, search and menus with equal weight | 68 px, few items, clear sign-up button | 64 px, one gold button only | Header | 1 |
| Sidebar | 20+ equal lines | 280 px, collapsible, groups, badges, promo | About 5 main entries, personal entries only when signed in | Sidebar, promo card | 1 |
| Navigation density | Same spacing everywhere | Tight lists, loose sections | 42 px rows, clear gaps between groups | Sidebar | 1 |
| Categories | Inside the sidebar | Bar of icons above the games | Bar with small 3D icons that filters the page | Category bar | 1 |
| Promo banners | One text hero | Main banner and two side cards | One main message, two side cards at most | Hero, side card | 1 |
| Collections | Many, with repeated games | Few rows, each with a purpose | Play now and Coming first. Recent and favourites only when they have content | Rail | 1 |
| Card size | 272 × 204, wide | About 130 × 177, upright | Upright 3:4 covers. 6 per row for playable games, 8 for others | Game cover | 1 |
| Covers | Line drawings | Own colour, 3D object and title in the picture | A colour world and a 3D scene for each game, title set as live text | Game cover, art set | 1 |
| Spacing | Wide gaps everywhere | 4 to 5 px between covers | 10 px between covers, 26 px between sections | Tokens | 1 |
| Search | Dialog | Opens in place, page dims, suggestions | Keep the dialog, show covers and popular games before typing | Search | 2 |
| Game filters | Form fields | Chips and icon bar | Category bar, plus mode and difficulty chips | Filter bar | 2 |
| Provider filter | Not needed | Large provider list | None. All games are our own, so a provider filter would be empty | – | – |
| Phone layout | One long column | 3 covers per row, short banner | 208 px banner, 3 covers per row | All | 1 |
| Phone navigation | 5 tabs and a drawer | 5 tabs | Menu, Home, Games, Tournaments, Profile | Bottom bar | 1 |
| Account area | Mixed in the sidebar | Balance and profile in the header | Points, plan, notices and avatar in the header | Account menu | 1 |
| First visit | Straight to the page | Sign-up prompt | LUSH Bot greets new players and starts a practice game | Onboarding | 2 |
| Dialogs | Plain boxes | Rounded, layered surfaces | Same behaviour, new surfaces, picture where it helps | Dialog, drawer | 2 |
| Visual hierarchy | Borders do all the work | Layers of colour, almost no borders | Three surface levels, borders only on fields and tables | Tokens | 1 |
| Game launch | Game page, then play page | Not observed | Play button on the cover, short countdown, shared match screen | Match screen | 2 |
| Consistency | Good, but plain | High | Keep one component package for site and portal | UI package | 1 |
| Loading | Grey boxes | Grey boxes in the shape of covers | Boxes in the exact cover shape, so nothing jumps | Skeleton | 1 |
| Footer | Links and notice | Links, socials, trust marks, back to top | Compact: links, language, free-play notice | Footer | 2 |

**Left out on purpose:** live player counts (we don't have the numbers and won't invent them), money prompts, bonus offers and countdown pressure.

## Accessibility notes for the new colours
Two colours in the brief are too weak for small text. Everything else passes.

| Colour | On | Contrast | Minimum | Rule |
| --- | --- | --- | --- | --- |
| #737373 | #080808 / #141414 / #202020 | 4.22 / 3.89 / 3.44 | 4.5 | Only for icons, large text and disabled items |
| #996515 | #F2EFE8 | 4.33 | 4.5 | Use #8A5A11 (5.15) there. #996515 is fine on white (4.97) and #FAF9F6 (4.72) |

## Technical findings

| Area | Finding | Plan |
| --- | --- | --- |
| Performance | Never measured on a production build | Measure before and after the home page is replaced |
| Images | No picture pipeline exists | WebP and AVIF at fixed sizes, limits in [3d-asset-pipeline.md](3d-asset-pipeline.md) |
| Dependencies | 4 newer major versions: TypeScript 7, helmet 9, jsdom 31, Node types 26 | No upgrade during the redesign |
| Security | Two-step sign-in is optional for staff. The Super Admin had it off at the last check | Since 29 December 2026 it is required online (B2). A1 in [pending-work.md](pending-work.md) is still open |
| Technical debt | Open matches end when the API restarts. Missing pages answer with status 200 | C3 and B5 |
| Code history | None before today | Git started. Baseline tag `v0.1.0-baseline` |
