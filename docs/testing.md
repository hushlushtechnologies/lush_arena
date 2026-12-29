# Testing

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | Every package in strict mode |
| `npm test` | Game rules, replay, translations, the API on an in-memory database, rooms over real sockets, and crash recovery |
| `npm run test:review` | The same copy with both codes optional, as during a review: portal with a password only, a new player straight into a room, and no staff sign-in through the website |
| `npm run test:online` | The product as it runs online, on ports 3200, 3201 and 4200: production mode, accounts from the demo command, the secret between websites and API, and a live server that never gets the sign-in cookie |
| `npm run test:e2e` | Builds both sites, starts them on ports 3100, 3101 and 4100 with a throwaway database, and drives them in Microsoft Edge |

The browser tests cover the public website (header signed out and in, Play through sign-in, practice as a guest, all 19 introductions, library, LUX, characters, phone menu, pause button, limits for pictures and program size), the lobby (categories, row arrows, phone bar), the headers at 15 widths, registration, email code, password reset, solo play with server checking, a two-player private match with chat and rematch, quick match with a reload in the middle, signing in to the portal, admin filtering, editing, points, export and audit, the module finder, record history, unsaved changes, verified results that can't be edited, role limits, and an accessibility scan of the player pages and all 42 admin modules with a 360-pixel overflow check in both themes.

The sign-in limit also applies to tests. Running them twice against the same copy ends in "Too many attempts", so use a fresh start.

Set `E2E_CHANNEL=chrome` to use Chrome. To check a copy that is already running, set `E2E_WEB`, `E2E_ADMIN` and `E2E_API`.

**Helpers** in `tests/tools`: `shots.mjs` takes screenshots at any width, theme and language and reports overflow and console errors. `play.mjs` plays each game through and reports whether the server verified it. Both use the throwaway copy on 3100 and 4100. `open-when-ready.mjs` belongs to `start.cmd` and `npm run status`.

**Real PostgreSQL.** Set `TEST_DATABASE_URL` to a throwaway server and run `npx vitest run --no-file-parallelism tests/integration`. Tests ignore `.env`, so they can never reach your Supabase project.

**Not covered by automation:** screen readers, real phones, Safari and Firefox, load, and anything that needs an outside account.
