# Changelog

## Unreleased
- Phase 2A of 0.2.0: interface audit, comparison with the reference, redesign plan, art direction, 3D and Unity plans, and three home page previews in `design/v0.2.0`. The site itself has not changed yet.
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
