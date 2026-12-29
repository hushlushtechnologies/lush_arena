# Design system

> **In use since 28 December 2026** on the public website, in the player area, in all six games and in the admin portal. It comes from concept A, chosen and approved by the owner. It replaces the black and gold look of phase 2C (Direction C).

**Idea.** Ice-light rooms, a strong violet, almost black ink, and one yellow. Six characters and one toy for every game carry the fun, so the frame around them stays plain. **Yellow means play.**

| Application | How it uses the look |
| --- | --- |
| Public website | Always light. Very large, narrow headlines, live 3D, movement while scrolling |
| Player area | The same colours in a calmer, denser layout. Light, dark or like the device. Light is the default |
| Admin portal | The same colours and type without game art. The main button is violet, because nothing is played there |

## Logo
The owner's drawing, recoloured: gold became violet, the letters are ink on light ground and ice on dark ground, and the buttons of the controller are the yellow of the website. The original is kept as `design/brand/nexora-gaming-original.svg`. `node design/brand/build.mjs` makes every file from it, so change that file and never the results.

| Part in `@lush/ui/brand` | What | Where |
| --- | --- | --- |
| `Logo` | Sign with the name beside it | Headers of website and player area, sign-in pages, 28 to 44 px high |
| `LogoFull` | The whole logo as drawn, name below the sign | Foot of the website, sign-in page of the portal, from 110 px high |
| `LogoMark` | Sign alone | Narrow side bars, the portal, very small phones |

The style sheet picks the version for light or dark ground. Set only the height, the width follows. Keep free space of a quarter of its height around it. Don't turn it, stretch it, give it a shadow or put it on a busy picture. The app icon always has a dark tile.

## Colours
They are in `packages/design-tokens/src/tokens.css` and nowhere else, except the colour of each game (`apps/web/src/lib/art.ts`).

| Token | Light (default) | Dark |
| --- | --- | --- |
| Background | #EEF0FB | #120C22 |
| Header and sidebar | #FFFFFF | #181030 |
| Text | #150F26 | #F4F2FF |
| Quiet text | #544E6B | #B5ACD0 |
| Lines | #D9DCEF | #372B5E |
| Accent: links, focus, where you are | #6A1BF0 | #B795FF |
| Play | #FFE23F with ink text | the same |

Members can choose another accent (rose, platinum, emerald). It changes colours only.

## Rules
1. **One yellow button per screen,** and it starts or continues play. On yellow, pink and other bright grounds that button is black. Other buttons are ink, white or quiet.
2. **Surfaces before borders.** Borders are for fields and tables.
3. **Pictures have no words in them.** All words are live text, so both languages use the same picture. Nothing is mirrored in Arabic: people and toys stand on the other side.
4. **Corners** of 8, 12, 16 and 24 px. Some large cards have one corner cut off. A browser that can't draw it shows a round one.
5. Status is never shown by colour alone. An error says what happened and what to do.
6. Every movement stops when the device asks for less motion. Movement that never ends by itself has a pause button, and the choice is remembered.
7. Icons are Lucide. Sentence case, except the large headlines.

## Type
**Archivo** for Latin letters and numbers, from very narrow (headlines) to normal width (text). **Alexandria** for Arabic. Both are served from our own address, with the licence beside them in `packages/ui/src/fonts`.

Until Archivo has loaded, a scaled Arial of the same width stands in for it (`packages/ui/src/styles.css`). Without it lines would break differently for a moment and the page would jump.

## Layout of the player area

| Width | Navigation | Covers in Play now |
| --- | --- | --- |
| Below 768 px | Bottom bar and a menu | 3 per row |
| 768 to 1099 px | Narrow icon sidebar | A row that scrolls |
| From 1100 px | Full sidebar, which can be collapsed | 6 per row |

## Public website
The pages are in `apps/web/src/app/[locale]/(site)`, the parts in `components/site`, the styles in `site.css` and `more.css`. All its rules start with `.site`, so they can't change the player area.

- **The page is complete without movement.** The server draws everything. The animation library and the live 3D are fetched after the page stands. If one of them can't start, the picture stays.
- **It loads only its own parts.** Tooltips, menus, messages and the data layer of the player area are added by `components/area.tsx`, not by the shared frame.
- **Header.** Signed out: Sign in and Join. Signed in: only Enter the Arena.
- **LUX** answers with fixed rules from the real game list. No AI service is used.

## Components
Shared ones are in `packages/ui`, built on Radix: buttons, fields, dialogs, drawers, menus, tabs, tables, badges, empty and error states.

**Figures, heads, toys and places** (`art.tsx`) draw the characters, the toy of a game and the worlds, each in the size the screen needs. To change a picture, add a new folder (`art/v2`): browsers keep the old ones forever.

**Cover** (`cover.tsx`) is a tile in the colour of the game with its toy and live text. Nexora Originals show their world and their character.

**LUX message** (`bot.tsx`) is used when a page is empty, something failed or a page doesn't exist: a picture, one line that says what is going on, a hint and a button. Screen readers skip the picture.

**First steps** (`first-steps.tsx`) are on the home page during a player's first 14 days: play a round, confirm the email, choose an avatar, add a friend. They go away when all four are done or when the player closes them.

**Match screen** (`play/match.tsx`) is the same frame for all six games.

| Part | What it shows |
| --- | --- |
| Top line | Leave, game, room or level, connection, rules, sound, full screen |
| Score line | The players with score or mark, and in the middle the time or the round |
| Field | The game on its own colour. It is never taller than the window |
| Over the field | Countdown, waiting, and the result with LUX |

The frame is dark in both themes, so the game's colour looks the same. You always stand first in the score line. Leaving a running match asks first, also when a link is clicked. The game draws inside the frame and never decides a result: scoring and checking stay on the server.

**Sound.** Three switches: all sound, effects, music. They are in the match screen and in Settings, and are saved on the device. Music is off until someone turns it on, and nothing plays before a game starts.

**Campaign banner** (`campaign-art.tsx`, `lib/campaigns.ts`) is put together from a world, people and toys. The world fades into the ground colour on the side of the words.

## The admin portal
The same type, corners and surfaces, in a quieter way. Its own rules are in `apps/admin/src/app/globals.css`.

1. **Violet, never yellow.** The main button is violet with white text. Violet also marks where you are.
2. **Dense, but readable.** Table rows are 40 px high, 48 px on touch screens. Text is 14 px.
3. **Nothing important scrolls away.** On a computer the page fits the window: headings, filters and page buttons stay, and only the rows scroll. Sideways, the first column and the actions stay.
4. **Work before charts.** The dashboard starts with what waits for a decision.
5. **No decoration** on working pages. LUX stands only on the sign-in page.

**Status.** Each meaning has its own shape, colour and word, so it can be read without seeing colour.

| Meaning | Mark | Examples |
| --- | --- | --- |
| Good or finished | Full green dot | Active, Published, Approved, Resolved |
| Someone has to act, or it is about to happen | Half amber dot | Open, Pending, Upcoming, Maintenance |
| Problem | Red diamond | Suspended, Rejected, High, Critical |
| Running or for information | Blue ring with a dot | Waiting player, In progress, New |
| Over, or nothing special | Empty grey ring | Draft, Closed, Ended, Normal, Low |

Values that only sort things into kinds, such as Technical or Monthly, have no mark.

**Charts.** Violet for the first series, amber for the second, then berry and green. Checked for colour-vision deficiency on both grounds. Each chart has a table view and a CSV download, and there are never two scales on one chart. The page always compares with the period of the same length just before.

**Parts.** `parts.tsx` (page title, panel, status, small table, figures), `resource.tsx` with the shared `data-table.tsx` (every long table), `record.tsx` (values, changes, history), `dialogs.tsx` (forms, confirmations, unsaved changes), `date-range.tsx`, `directory.tsx` (Go to a module), `charts.tsx`.
