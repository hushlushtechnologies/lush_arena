# Nexora Gaming V0.2.0, next generation: plan

26 to 28 December 2026. Written in phase 2A as a plan. **Since 28 December the look of concept A is in the running application:** public website, player area, six games and admin portal. What is built is in [completed-work.md](completed-work.md), what is open in [pending-work.md](pending-work.md).

The numbers follow the 25 points of your prompt. The phase letters are the new ones, see point 22.

## 1. What I understood
You want three applications that feel like one game studio: a light public website that makes people curious, a player portal that feels like an arena, and an admin portal in English and Arabic. Own characters lead through all of them. Everything stays free play. What works today stays: accounts, records, rules, scores, tests and the Supabase project in Ireland.

## 2. What exists today
Three applications (player site, admin portal, API), six playable games, 13 announced ones, both languages, 42 admin modules with 13 roles, and a separate staff sign-in. All 86 tests and all 25 browser tests passed in the last full run on 26 December. Since then only documents and previews were added. Details: [completed-work.md](completed-work.md).

## 3 and 4. The reference sites
Aristocrat Gaming: every game has its own illustrated world and its own lettering. 1win: quick order in a full portal. Neither has a talking guide or a cast. Details and limits of the visit: [competitor-design-analysis.md](competitor-design-analysis.md).

## 5. What is wrong with today's design
1. There is no public website. Visitors land in the portal with its sidebar.
2. During a match, a small board stands in a large empty area, with thin bars and no characters.
3. All covers use the same studio and the same font. They are one set, not 19 worlds.
4. The detail page of a game reads like a data sheet.
5. The mascot can't move, and there are no characters during a match.
6. Rows of equal cards on nearly every page.

Full list with priorities: [ui-ux-audit.md](ui-ux-audit.md).

## 6 and 7. Public website
Structure, addresses, all 14 sections, game pages, speed limits: [public-website-requirements.md](public-website-requirements.md).

## 8. Three concepts to choose from
**Your choice on 28 December 2026: concept A.** You liked its movement, but not the characters. It was redrawn on the same day in the colours of your three reference pictures: ice blue, violet, near-black and yellow, with six new characters from Blender, live 3D around the hero and Motion for every other movement. B and C stay for comparison only. **You approved the characters and this look on the same day.** The table shows the state before that.

Open [http://localhost:3300/site/](http://localhost:3300/site/) while the design server runs. All three have real content, both languages, phone and desktop, and a LUX that answers with fixed rules.

| | A: The World | B: LUX Talks | C: The Title Wall |
| --- | --- | --- | --- |
| Your name for it | Cinematic gaming universe | Premium character-driven | International gaming studio |
| Idea | You walk through a golden gate into a city of games | LUX is alive, talks to you and deals the games | The games are the stars, each with its own lettering |
| Strongest moment | The walk through the gate | Live 3D LUX that looks at you | Six tall title posters that open |
| Good for | A big first impression, marketing pictures | A brand face people remember | Many games, search engines, quick building |
| Weak point | Needs the most new artwork | Depends on one very good character | Characters come second |
| Pictures at the start, computer / phone | 1.3 MB / 0.7 MB | 0.4 MB / 0.3 MB, plus about 640 KB for LUX after the page | 0.8 MB / 0.3 MB |

**My recommendation at that time: B as the base, with the gate scene of A as the opening of the Originals section.** You asked for a character-driven brand, and a guide who reacts is the one thing neither reference site has. The lettering of C should be used for the game pages in any case.

## 9. Characters
LUX, RAIDEN, NOVA, BLAZE, PIXEL and NITRO are approved and exist as movable models. **RAIDEN needs another name**, because it is an established character in several well-known game series. Details: [character-bible.md](character-bible.md).

## 10. Blender
Blender 5.3.1 is installed. All six characters and four places are built with it, and the characters are packed for the website. Next: files for Unity, when NEXORA HUNT starts. Details: [blender-production-pipeline.md](blender-production-pipeline.md).

## 11. Unity
Not installed. Proposal: Unity 6.7 LTS, first a small test scene in the browser, then a decision. NEXORA HUNT first, NEXORA ESCAPE second. NEXORA CLASH needs no Unity. Details and the open rules: [unity-integration.md](unity-integration.md).

## 12. LUX as companion
Fixed rules first, conversation later and only after your yes. Prices, privacy and limits: [ai-companion-architecture.md](ai-companion-architecture.md).

## 13. The six existing games
Rules and scoring stay exactly as they are. Every game gets a place, two characters who react, a new match screen and its own win scene.

| Game | Place | Main change on the field | Host |
| --- | --- | --- | --- |
| XO Clash | Blue hall with light columns | Heavy glass X and O that drop, the winning line lights up | LUX |
| Memory Clash | Green garden library | Illustrated cards from the world of the games, soft flip, pairs fly to the winner | PIXEL |
| Reflex Battle | Violet storm tower | One clear signal, a shock wave, your time in large numbers | NITRO |
| Tower Clash | Red building site above the clouds | Stone, wood and metal blocks, falling pieces, height scale | PIXEL |
| Basket Clash | Orange street court at sunset | A real throw, moving net, scoreboard | BLAZE |
| Block Battle | Blue ice cave | Glass blocks that crack, rows melt away | PIXEL |

**Match screen for all games:** both players with picture, name and score, timer, round, connection, sound, settings, full screen, how to play, and leaving with a question. Most of these exist and move into one strong layout. **Twelve states:** loading, looking for a player, ready, countdown, playing, pause (practice only, a live match can't stop), reconnecting, finished, win, loss, draw, rematch.

**Order:** Basket, XO, Reflex, Tower, Memory, Block. Basket shows the gain most clearly. Each game is measured before and after, so it stays fast.

**Block Battle:** it uses ten own shapes, its own field size and its own colours. A lawyer should still confirm it before the public launch, because a US court protected the look of a well-known block game in 2012 ([case](https://en.wikipedia.org/wiki/Tetris_Holding,_LLC_v._Xio_Interactive,_Inc.)).

## 14. Player portal
1. **Lobby** instead of a page of rows: your character, the game of the day, one large Play button, friends, running rooms.
2. **Game page:** the world of the game as background, lettering, host, then rules and leaderboard.
3. **Library:** denser rows, larger covers, categories as words instead of icon tiles.
4. **Profile and achievements:** a trophy room and your character instead of tables.
5. **Sign-in:** the existing pages get the new pictures and bring the player back to the chosen game. No second account system.
6. **LUX** in a corner, closed during a match.
7. Sidebar only on large screens and only icons until opened.

Light, dark and system stay, in both languages.

## 15. Admin portal
- Arabic for all 42 modules, right to left. Today it is English only.
- Same 13 roles, same separate sign-in, same rule that verified results can't be edited.
- **New: characters and artwork.** Draft, in review, approved, published, archived. Files wait in a private store and become public only when published. Every version stays, with who, when and a text alternative in both languages. The existing banner module is reused.
- Calm look: tables and numbers first, characters only on empty pages.

## 16. Movement
CSS and Motion, plus Three.js for live 3D. No GSAP and no Rive. Details: [animation-guidelines.md](animation-guidelines.md).

## 17. Marketing
Sizes, templates and rules: [marketing-asset-guidelines.md](marketing-asset-guidelines.md).

**Sound,** same idea in all channels: a two-note ring as brand sound, short wooden and metal sounds for the interface, one theme per game world, character voices last. Today's sounds are made in code. A composer or licensed sounds would be a clear step up.

## 18. Software to install

| Software | Needed for | Cost |
| --- | --- | --- |
| Blender 5.3.1, **installed** | Characters | Free |
| Unity Hub and Unity 6.7 LTS with web support | HUNT and ESCAPE | Check whether your company may use the free plan. Needs a Unity account that you create |
| Git LFS | Large source files | Free, storage may cost |

Photoshop, Illustrator and Figma are already on this PC. Substance Painter and After Effects are not needed now.

## 19. Services

| Service | For | When |
| --- | --- | --- |
| Email sender | Real confirmation emails | Before the first outside player |
| AI service | LUX conversation | Optional |
| Voice service or actor | LUX voice | Optional |
| Hosting, domain, error reports | Going online | Phase 2J |
| Payments | Real memberships | Not planned in this version |

None of them is active. Each needs your yes.

## 20. Technical parts
**New:** Three.js for LUX. **Kept:** Next.js, React, Tailwind, Motion, Phaser, NestJS, Socket.IO, Supabase. **Not added:** GSAP, Rive, a second 3D framework, a search database, a second sign-in.

## 21. Open work
Everything that is still open, with priorities: [pending-work.md](pending-work.md). The most important ones before going public are the match test with two real players, two-step sign-in for the Super Admin account, real phones, Safari and Firefox, screen readers, a load test, a backup test, email, hosting and an outside security check.

## 22. Roadmap
The letters are new. In older documents 2A to 2J meant something else.

| Phase | Content | Ends with |
| --- | --- | --- |
| **2A** | Audit and study | This document. **Done** |
| 2B | Creative direction | **Done.** Concept A and the characters are approved. Open: a name for RAIDEN |
| 2C | Public website | **Built.** Waits for your review |
| 2D | Characters | **Website models done,** with four movements. More movements with the games that need them |
| 2E | LUX as companion | Fixed rules on the website are **done**. Open: player area |
| 2F | Player area | **New look done.** Open: the larger ideas of point 14 |
| 2G | Six games | **New colours and pieces done.** Open: places and reacting characters of point 13 |
| 2H | HUNT, ESCAPE, CLASH | Unity test, then one game after the other |
| 2I | Admin portal | **New look done.** Open: Arabic, artwork management |
| 2J | Tests and going online | Your separate yes |

2D and 2H can run beside the others. Nothing goes online before 2J.

## 23. Effort
My own working time, roughly. Your reviews, artists, lawyers and testers come on top. I can't estimate those.

| Phase | My time |
| --- | --- |
| 2C | 3 to 5 hours |
| 2D | About 2 hours per set of pictures. Models only after a test in Blender |
| 2E | 1 to 2 hours for rules, 2 to 3 hours for conversation |
| 2F | 4 to 6 hours |
| 2G | 1 to 2 hours per game |
| 2H | 3 to 6 hours for the test scene. Whole games: unknown until then |
| 2I | 5 to 8 hours |
| 2J | 2 to 4 hours, plus everything outside |

## 24. Risks and limits

| Risk | What we do |
| --- | --- |
| Character quality below film level | Second version in Blender is much better. An artist for the last step |
| Names and looks that belong to others | Lawyer before anything is published |
| Unity on phones: large files, short battery | Test scene with limits before the decision |
| Three pages change their address | Tests and links move together |
| Large pictures slow the site down | Fixed limits, measured in every phase |
| LUX says something wrong | Fixed rules first, only approved sources |
| Arabic sounds translated | A native speaker reads all texts |
| Too much at once | One phase, one review |

**Limits of this phase:** the concepts are previews and not part of the application. There is no video, no voice and no AI service. The names were searched on the web, not in trademark registers. Real phones, Safari and Firefox were not tested.

## 25. Your decisions

| # | Question | My suggestion |
| --- | --- | --- |
| 1 | Which concept: A, B, C or a mix? | **Answered: A, redrawn** |
| 2 | Are the six new characters approved as a direction? | **Answered: yes, 28 December 2026** |
| 3 | A new name for RAIDEN? | RAYAN or KASHIF |
| 4 | May guests still practise without an account? | **Done as suggested:** a quiet option on the sign-in page |
| 5 | Public site inside the player application, with new addresses? | **Answered: yes, built** |
| 6 | Install Blender? | **Answered: yes, done** |
| 7 | An artist for the four human characters? | Yes, after LUX is done |
| 8 | Install Unity and create an account? | Later, before phase 2H |
| 9 | HUNT: what does the Keeper win, what happens when time runs out, who wins if two find it together? | Rules are proposed in [unity-integration.md](unity-integration.md) |
| 10 | ESCAPE: one shared prison, or four equal ones? | Four equal ones. Fairer and simpler |
| 11 | AI service for LUX? | Decide after phase 2E |
| 12 | Lawyer for names, looks and Block Battle? | Yes, before anything is public |

Only number 3 is needed now.
