# Design system

> **Proposed, not in use:** the public website gets its own light look on top of the same colours. The three concepts test different fonts and layouts, see [next-generation-plan.md](next-generation-plan.md), point 8. This page is updated after your choice.

> **Version 0.2.0, Direction C.** In use on every player page, in all six games and in the admin portal. The portal uses the same parts in a quieter way, described at the end.

**Idea.** A calm black (or ivory) room with bright toys in it. Each game owns one colour and one 3D scene. Gold belongs to the brand and to the main button, so it means something again.

## Colours

| Token | Light | Dark (default) |
| --- | --- | --- |
| Background | #FAF9F6 | #080808 |
| Header and sidebar | #FFFFFF | #101010 |
| Card | #FFFFFF | #141414 |
| Raised | #F2EFE8 | #202020 |
| Lines | #E5E1D8 | #2B2B2B |
| Outline of quiet tiles | #E5E1D8 | none |
| Text | #181818 | #F5F5F5 |
| Quiet text | #606060 | #A3A3A3 |
| Accent | #8A5A11 | #D4AF37 |

The light accent is one step darker than Deep Gold #996515, which misses the 4.5:1 minimum on raised surfaces. The gold gradient is `linear-gradient(135deg, #996515, #D4AF37 35%, #F5D98B 65%, #B8860B)`.

Each game's colour is in `apps/web/src/lib/art.ts` and in [game-art-direction.md](game-art-direction.md). Covers look the same in both themes.

## Rules
1. **Surfaces before borders.** Background, card and raised separate things. Borders are for fields and tables.
2. **One gold button per screen.** Other buttons are raised grey. On the bright welcome banner the button is black with champagne text, on a dark campaign banner it is gold.
3. **Covers are upright, 3:4.** The title is live text, at most two lines, and sizes itself to the cover.
4. **Spacing.** 10 px between covers (8 px on phones), 26 px between sections (20 px on phones).
5. **Corners.** 6, 10, 12 and 16 px.
6. **No headline above 40 px** on the home page.
7. Status is never shown by colour alone. An error says what happened and what to do. Motion stops when the device asks for less.
8. Colours come only from `packages/design-tokens` or the game colours. Icons are Lucide. Sentence case.

## Type
Space Grotesk for headings, covers and scores, Inter for text, IBM Plex Sans Arabic for Arabic. Numbers use fixed-width digits.

## Layout

| Width | Navigation | Covers in Play now |
| --- | --- | --- |
| Below 768 px | Bottom bar: Menu, Home, All games, Tournaments, Profile | 3 per row |
| 768 to 1099 px | Narrow icon sidebar | A row that scrolls |
| From 1100 px | Full sidebar, which can be collapsed | 6 per row |

## Components
Shared ones are in `packages/ui`, built on Radix: buttons, fields, dialogs, drawers, menus, tabs, tables, badges, empty and error states. New in the player site for 0.2.0: game cover, scrolling row, category bar, banner, side card, campaign card, panel, LUSH Bot message, first steps and match screen.

**Panel** (`panel.tsx`) is the one surface for content on a page: card colour, 12 px corners, no border in the dark theme and a thin outline in the light one.

**LUSH Bot message** (`bot.tsx`) is used when a page is empty, something failed or a page doesn't exist. It has a picture, one line that says what is going on, a hint and a button. The picture is decoration, so screen readers skip it and read the text.

**First steps** (`first-steps.tsx`) are on the home page during a player's first 14 days: play a round, confirm the email, choose an avatar, add a friend. They go away when all four are done or when the player closes them.

**Match screen** (`play/match.tsx`) is the same frame for all six games.

| Part | What it shows |
| --- | --- |
| Top line | Leave, game, room or level, connection, rules, sound, full screen |
| Score line | The players with score or mark, and in the middle the time or the round |
| Field | The game on its own colour. It is never taller than the window |
| Over the field | Countdown, waiting, and the result with LUSH Bot |

The frame is dark in both themes, so the game's colour looks the same. You always stand first in the score line. Leaving a running match asks first, also when a link is clicked. The game draws inside the frame and never decides a result: scoring and checking stay on the server.

**Sound.** Three switches: all sound, effects, music. They are in the match screen and in Settings, and are saved on the device. Music is off until someone turns it on, and nothing plays before a game starts.

**Campaign pictures** (`campaign-art.tsx`) are drawn for each place: a wide one, a card, and a compact one for every window below 1440 px. The side with the text is empty, and the start of the picture fades into the banner's colour. On phones the welcome banner shows the middle of the wide picture, so the robot stays large. In Arabic the picture is mirrored, unless it has letters in it and its own Arabic drawing.

**Charts.** Four series colours, checked for colour-vision deficiency. Each chart has a table view and a CSV download. There are never two scales on one chart.

## The admin portal
The same type, corners and surfaces, but it must not look like the player site. Its own rules are in `apps/admin/src/app/globals.css`.

1. **No gold on controls.** Buttons, links, ticks and switches are black on ivory and white on black. Gold is in the logo and marks where you are in the navigation.
2. **Dense, but readable.** Table rows are 40 px high, 48 px on touch screens. Text is 14 px, headings 22 px.
3. **Nothing important scrolls away.** On a computer the page fits the window: headings, filters and page buttons stay, and only the rows scroll. Sideways, the first column and the actions stay.
4. **Work before charts.** The dashboard starts with what waits for a decision.
5. **No decoration.** No game art, no LUSH Bot, no movement.

**Status.** Each meaning has its own shape, colour and word, so it can be read without seeing colour.

| Meaning | Mark | Examples |
| --- | --- | --- |
| Good or finished | Full green dot | Active, Published, Approved, Resolved |
| Someone has to act, or it is about to happen | Half amber dot | Open, Pending, Upcoming, Maintenance |
| Problem | Red diamond | Suspended, Rejected, High, Critical |
| Running or for information | Blue ring with a dot | Waiting player, In progress, New |
| Over, or nothing special | Empty grey ring | Draft, Closed, Ended, Normal, Low |

Values that only sort things into kinds, such as Technical or Monthly, have no mark.

**Charts.** Colour follows what is measured: blue for players, revenue and the first series, gold-brown for new accounts, expenses and the second series, green for matches and results. Checked for colour-vision deficiency in this order. The page always compares with the period of the same length just before.

**Parts.** `parts.tsx` (page title, panel, status, small table, figures), `resource.tsx` with the shared `data-table.tsx` (every long table), `record.tsx` (values, changes, history), `dialogs.tsx` (forms, confirmations, unsaved changes), `date-range.tsx`, `directory.tsx` (Go to a module), `charts.tsx`.
