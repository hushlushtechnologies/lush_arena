# Changelog

## Unreleased
- **Public website in the application (phase 2C), waiting for review.** Home page with live 3D characters, library and introduction pages for all 19 games, characters, about, and LUX with fixed answers, in English and Arabic. Signed out it shows Sign in and Join, signed in only Enter the Arena.
- **One look for everything (2F, 2G, 2I in part).** Player area, six games and admin portal use the colours, type and characters of concept A. Light is the new default, dark and system stay. Rules, scoring, roles and records did not change.
- **New addresses.** The lobby is at `/lobby`, its games at `/lobby/games`. `/` and `/games` belong to the public website.
- Play on the website remembers the game through sign-in, registration and the email code. Only addresses inside the site are accepted.
- The public pages load 174 instead of 276 KB of program, because the player area's parts and the animation library are no longer in the first load. Headlines no longer jump while the font loads.
- `npm run status` shows which applications run. `start.cmd` opens the website when all of them are ready.
- Prepared for a host: `vercel.json` for website and portal (Dublin), search engines are told to stay away unless `SITE_PUBLIC=true`, the API takes its port from the host, and sample accounts never load in production. Plan: [deployment.md](deployment.md).
- Fonts are now Archivo and Alexandria. The black and gold pictures and three font packages were removed.
- **Next generation, phase 2D, characters for the website.** The owner approved the characters. All six are now movable 3D models. In concept A they breathe, blink, look at the pointer, wave, walk and cheer, and can be turned by hand. PIXEL has an own puzzle and a better coat. Only previews. The application did not change.
- **Next generation, phase 2B, approved.** The owner chose concept A. It has new colours, lettering and shapes, six new characters made in Blender, live 3D in the first screen, a button that stops permanent motion, and introduction pages in the same look for all 19 games. Only previews. The application did not change.
- **Next generation, phase 2A.** Study of Aristocrat Gaming and 1win, plan, character bible, and three concepts for a public website with six original characters and a LUX that answers by fixed rules. Only previews in `design/v0.2.0/public-website` and documents. The application did not change.
- **Phase 2F of 0.2.0, admin portal, waiting for review.** New layout for all 42 modules: a narrow side bar with nine groups, the modules of a group under the header, and "Go to a module" (Ctrl K). Neutral colours, gold only in the logo and to show where you are. All addresses, roles, reasons and audit entries stay as they were.
- Tables fit the window, with headings, first column and actions always in view. Active filters are listed and can be removed one by one. One date filter for tables and charts.
- Details of a record show all fields, the possible actions, the previous and next record, and who changed it. The last part needs the right to read the audit log. New: `GET /admin/resources/{key}/rows/{id}/history`.
- The dashboard starts with work that waits for staff and compares each period with the one before. `GET /admin/analytics/overview` also returns `waiting` and `period`. Counts are sent only for modules the person may open.
- Unsaved changes are never lost without a question. Confirmations name the records they apply to. After a failed save the cursor goes to the field.
- Tickets can be assigned, resolved and given a priority from the conversation.
- Support staff start at a page they may open, instead of a message that they can't open the dashboard.
- Two quick clicks in a filter are both kept. Before, the second could undo the first.
- Signing in to the portal works the first time. Before, the sign-in page came back once.
- Figures: "Includes demo data" only when there is some, finished matches by game, and no return rate for days that have not passed yet. `GET /admin/analytics/users` also returns how many players each rate is based on (`n1`, `n7`, `n14`).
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
