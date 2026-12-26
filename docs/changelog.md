# Changelog

## Unreleased
- **Phase 2D of 0.2.0, artwork, waiting for approval.** 3D covers for the last six games, so all 19 have one. LUSH Bot in eleven poses, with a character sheet. Five campaign scenes, each as a wide, half-width and compact picture, and 18 social pictures without text.
- Between 768 and 1439 px the welcome banner has its own compact picture. At 1100 px its text ran into the artwork before.
- Banners made in the admin portal can use the new scenes. The help text of "Artwork key" names them.
- The picture tools draw in small tiles and refuse a picture that came out empty.
- **Phase 2C of 0.2.0, Direction C, waiting for approval.** New home page: banner, two side cards, category bar, upright game covers with 3D artwork, and campaign cards. New header, sidebar, phone bar and footer.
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
