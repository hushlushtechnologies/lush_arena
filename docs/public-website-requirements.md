# Public website: requirements

**State: built on 28 December 2026** in the application, from concept A. It runs on this PC only. The last section says what was checked.

## Purpose
A visitor should understand in ten seconds that this is a game studio with its own characters, find a game, and want to play it. Browsing needs no account.

## Fixed rules
- Light theme only. No switch, and it stays light when the device is set to dark.
- English and Arabic, with the same content. The choice is kept.
- Free play only. No prices except the two sandbox plans, no prizes, no invented numbers, players or reviews.
- A game that isn't built says Coming soon and has no Play button.
- No text inside pictures.

## One application or two?
**Decided: one application, with a separate area for the public site.** It lives in the existing player site as its own route group with its own frame, header, footer and styles.

| | Own area in the player site (suggested) | Separate application |
| --- | --- | --- |
| Sign-in | The existing session works at once | Needs shared cookies across two addresses |
| Texts, covers, game list | Shared | Copied or moved into packages |
| Speed | Each area loads only its own code | The same |
| Going online | One host | Two hosts |
| Can be split later | Yes | – |

## Addresses

| Address | Before | Now |
| --- | --- | --- |
| `/` | Portal home for everyone | Public home page, also for signed-in players. Their button is Enter the Arena |
| `/games`, `/games/[game]` | Portal catalogue and details | Public library and introduction pages, also for search engines |
| `/characters`, `/about` | – | New public pages |
| `/lobby`, `/lobby/games`, `/lobby/games/[game]` | – | Portal home, catalogue and details, moved from the addresses above |
| All other addresses | Portal, sign-in, legal | Unchanged |

Three pages moved, and their tests and links with them. An old link such as `/games/xo-clash` now opens the public introduction of that game.

## Header
Logo and the pages, then language. **Signed out: Sign in and Join. Signed in: only Enter the Arena.** The header stays visible while scrolling. On small screens the links are in a menu that closes with the Escape key, a button or a tap outside.

## Home page: all 14 sections

| # | Section | Content | In the concepts |
| --- | --- | --- | --- |
| 01 | Hero | Characters, "Enter a World of Play.", two buttons | All three, each different |
| 02 | LUX | "What are you in the mood to play today?", six answers, a text field | All three. In B it leads the page |
| 03 | Featured games | The six playable games with real screenshots or artwork | All three |
| 04 | Game library | All 19 titles, search, eight categories | All three |
| 05 | Nexora Originals | HUNT, ESCAPE and CLASH as worlds, marked Coming soon | All three |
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

Guests can still practise without an account. "Practise as a guest" is the quiet third choice on the sign-in page.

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

| Point | State |
| --- | --- |
| All sections and 19 introduction pages work in both languages from 360 to 1920 px | Done |
| Keyboard works, automatic accessibility scan is clean (WCAG 2.2 AA) | Done in Edge. A real screen reader was not tried |
| The limits above are measured | Done: pictures 445 KB, program 174 KB, layout movement 0.000, largest picture after 1.0 s on this PC. Not measured on a phone network |
| Play brings a new player to the game they chose | Done, with a browser test |
| All earlier tests pass | See [testing-report.md](testing-report.md) |
