# Changelog

## Unreleased
- **Phase 2E of 0.2.0, player pages and match screen, waiting for review.** All player pages use the new covers, panels and colours: games, game details, multiplayer, tournaments, leaderboards, achievements, membership, wallet, favourites, recent games, friends, notifications, profile, settings, help and sign-in.
- One match screen for all six games, with score, time, round, connection, rules, sound and full screen. Countdown, win, loss, draw and rematch look the same everywhere. Scoring and checking did not change.
- Leaving a running match asks first, also when a link in the menu is clicked.
- Separate switches for all sound, effects and music.
- LUSH Bot on empty pages, errors, results and the page for a wrong address. New players see four first steps on the home page.
- The wallet explains how points are earned, with the amounts from the settings, and that points can't be bought, sent or exchanged. `GET /account/wallet` also returns these amounts.
- Pictures of the three membership cards.
- Players with the same result share a place. A draw showed places 1 and 2 before.
- A room that can't be reached at first keeps trying by itself. When a match starts, the page goes to it, also for someone who was writing in the chat.
- The events text no longer says that points are "for first place". They are for a player's first score.
- **Phase 2D of 0.2.0, artwork.** 3D covers for the last six games, so all 19 have one. LUSH Bot in eleven poses, with a character sheet. Five campaign scenes, each as a wide, half-width and compact picture, and 18 social pictures without text.
- Between 768 and 1439 px the welcome banner has its own compact picture. At 1100 px its text ran into the artwork before.
- Banners made in the admin portal can use the new scenes. The help text of "Artwork key" names them.
- The picture tools draw in small tiles and refuse a picture that came out empty.
- **Phase 2C of 0.2.0, Direction C.** New home page: banner, two side cards, category bar, upright game covers with 3D artwork, and campaign cards. New header, sidebar, phone bar and footer.
- New colours, corners and buttons for the whole site and the admin portal.
- Dark is now the default theme. A theme someone already chose stays.
- Original pictures, listed in asset-list.md.
- The seating plan and the playable board are gone from the home page.
- Phase 2A of 0.2.0: interface audit, comparison with the reference, redesign plan, art direction, 3D and Unity plans, and three home page previews in `design/v0.2.0`.
- The project is in Git. The state before the redesign is tagged `v0.1.0-baseline`.
- Two planning files: completed-work.md and pending-work.md.
- The Supabase project stays in Ireland (`eu-west-1`), decided 25 December 2026. The API should be hosted there too.
- Supabase can hold the database and accounts, with a connection check and a first-admin command.
- Session tables moved into a normal migration.
- Development servers answer only on this computer.
- `supabase:check` names the exact setting to fix, and checks what browsers may change. Migration 0006 removes two unused default permissions.

## 0.1.0 (25 December 2026)
First local build.
- Player site in English and Arabic with light, dark and system themes.
- Six original games with server-checked results, solo and multiplayer.
- Rooms, matchmaking, chat, friends, groups, achievements, leaderboards, events.
- Virtual points, cosmetics, and Free, Plus and Elite in a sandbox.
- Admin portal with 42 modules and 13 roles.
- Embedded database with labelled demo data, so nothing else needs installing.
