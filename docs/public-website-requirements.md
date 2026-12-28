# Public website: requirements

**State: proposed. Nothing of this is in the running application.** Three concepts can be opened in a browser, see [the preview folder](../design/v0.2.0/public-website/README.md). Building starts after you choose one.

## Purpose
A visitor should understand in ten seconds that this is a game studio with its own characters, find a game, and want to play it. Browsing needs no account.

## Fixed rules
- Light theme only. No switch, and it stays light when the device is set to dark.
- English and Arabic, with the same content. The choice is kept.
- Free play only. No prices except the two sandbox plans, no prizes, no invented numbers, players or reviews.
- A game that isn't built says Coming soon and has no Play button.
- No text inside pictures.

## One application or two?
**Suggestion: one application, with a separate area for the public site.** It lives in the existing player site as its own route group with its own frame, header, footer and styles.

| | Own area in the player site (suggested) | Separate application |
| --- | --- | --- |
| Sign-in | The existing session works at once | Needs shared cookies across two addresses |
| Texts, covers, game list | Shared | Copied or moved into packages |
| Speed | Each area loads only its own code | The same |
| Going online | One host | Two hosts |
| Can be split later | Yes | – |

## Addresses

| Address | Today | Proposed |
| --- | --- | --- |
| `/` | Portal home for everyone | Public home page. Signed-in players go to the lobby |
| `/games`, `/games/[game]` | Portal catalogue and details | Public library and introduction pages, also for search engines |
| `/characters`, `/about` | – | New public pages |
| `/lobby`, `/lobby/games`, `/lobby/games/[game]` | – | Portal home, catalogue and details, moved from the addresses above |
| All other addresses | Portal, sign-in, legal | Unchanged |

Three pages move. Their tests and links move with them. This changes the structure, so it needs your yes.

## Header
Logo, then Home, Games, LUSH Originals, Characters, How to play, Membership and About. On the right: language, Sign in, Enter the Arena. It gets lower while scrolling and stays visible. Below 1100 px the links are in a drawer that can be closed with the Escape key, a button or a tap outside.

## Home page: all 14 sections

| # | Section | Content | In the concepts |
| --- | --- | --- | --- |
| 01 | Hero | Characters, "Enter a World of Play.", two buttons | All three, each different |
| 02 | LUX | "What are you in the mood to play today?", six answers, a text field | All three. In B it leads the page |
| 03 | Featured games | The six playable games with real screenshots or artwork | All three |
| 04 | Game library | All 19 titles, search, eight categories | All three |
| 05 | LUSH Originals | HUNT, ESCAPE and CLASH as worlds, marked Coming soon | All three |
| 06 | Characters | Six characters with story, abilities and their games. They can be turned | All three |
| 07 | How it works | Account, find a game, play, get better | All three |
| 08 | Multiplayer | Public and private rooms, leaderboards, achievements, friends | All three |
| 09 | Membership | Free, Plus AED 19, Elite AED 49, marked as test mode | All three |
| 10 | Upcoming games | Covers without a Play button | All three |
| 11 | About | Hush Lush Technologies and what we make | All three |
| 12 | Questions | The eight topics you listed | All three |
| 13 | Last call | "Your Next Adventure Starts Here." with characters | All three |
| 14 | Footer | Company, links, support, legal, language, copyright | All three |

## Introduction page of a game

| Part | Source | State |
| --- | --- | --- |
| Banner and lettering | New artwork | HUNT, ESCAPE, CLASH, XO, Basket and Block. The other 13 use today's cover |
| Description, rules, players, length | Existing game list, both languages | Ready |
| Difficulty | Existing game list | Ready for the six playable games |
| Devices | Any current browser | Ready |
| Screenshots | Taken from the running game | Ready for the six playable games |
| Trailer | – | None exists. The place stays hidden until there is one |
| Host character, related games | Proposal | Ready |

## What Play does
1. Signed in: the game opens.
2. Not signed in: the sign-in page opens and remembers the game. After sign-in or registration the player lands in that game.

**Your decision.** Guests can practise today without an account. Your new text sends them to sign-in. My suggestion is to do both: the sign-in page opens, with "Practise as a guest" as a quiet third choice. It keeps a working feature and the shortest way to a first round.

## Limits for speed

| Item | Limit |
| --- | --- |
| First screen, all pictures | 600 KB |
| One picture | 400 KB for a full-width hero, 160 KB for others |
| JavaScript before the page can be used | 200 KB compressed |
| Live 3D | One scene per page, loaded after the page, at most 1.5 MB |
| Largest picture visible | Within 2.5 seconds on a normal phone connection |
| Layout movement while loading | Below 0.1 |

Weak devices, "save data" and "reduce motion" get a still picture instead of 3D.

## Finished when
- All 14 sections and 19 introduction pages work in both languages from 360 to 1920 px.
- Keyboard and screen-reader checks pass, and the automatic accessibility scan is clean (WCAG 2.2 AA).
- The limits above are measured, not assumed.
- Play brings a new player to the game they chose.
- All tests that exist today still pass.
