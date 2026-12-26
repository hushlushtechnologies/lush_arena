# Design system

> **Version 0.2.0, Direction C.** In use on the home page, header, sidebar, phone bar and footer. The colours, corners and buttons apply everywhere, including the admin portal. The other player pages keep their old layout and covers until phase 2E, and the portal until 2F.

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
Shared ones are in `packages/ui`, built on Radix: buttons, fields, dialogs, drawers, menus, tabs, tables, badges, empty and error states. New in the player site for 0.2.0: game cover, scrolling row, category bar, banner, side card and campaign card.

**Campaign pictures** (`campaign-art.tsx`) are drawn for each place: a wide one, a card, and a compact one for every window below 1440 px. The side with the text is empty, and the start of the picture fades into the banner's colour. On phones the welcome banner shows the middle of the wide picture, so the robot stays large. In Arabic the picture is mirrored, unless it has letters in it and its own Arabic drawing.

**Charts.** Four series colours, checked for colour-vision deficiency. Each chart has a table view and a CSV download. There are never two scales on one chart.
