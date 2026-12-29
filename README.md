# Nexora Gaming

One Platform. Multiple Gaming Experiences. A free-play competitive gaming platform by Hush Lush Technologies. Until 29 December 2026 it was called LUSH ARENA, so names inside the code still start with `lush`.

There is no real money here: no deposits, wagers, prizes or payouts. Points are virtual and memberships run in a sandbox.

## Run it

You need [Node.js 22 or later](https://nodejs.org). Nothing else: no Docker, database or account.

**Windows:** double-click `start.cmd`. It installs what is missing, starts all three applications and opens the website when they are ready.

**Any system:**

```
npm install
npm run dev
```

| Open | Address |
| --- | --- |
| Website | http://localhost:3000 |
| Website in Arabic | http://localhost:3000/ar |
| Player area (the lobby) | http://localhost:3000/lobby |
| Admin portal | http://localhost:3001 |
| API explorer | http://localhost:4000/docs |
| Local mailbox (sign-up codes arrive here) | http://localhost:3000/mailbox |

The website and the player area are one application, so one sign-in is enough. The admin portal has its own sign-in for staff. All of them run at the same time. Check it in a second window with `npm run status`.

The first start takes about a minute. Press Ctrl+C in the window to stop.

**Sign in without registering (demo copy only):** both sign-in pages list demo accounts that work with one click. They are not in a Supabase project. Try a Free, Plus and Elite player, and a Super Admin, Finance Manager and Support Executive in the portal.

**Play against yourself:** open a second browser or a private window, sign in as a different demo player, and choose the same game under **Multiplayer**.

## Use Supabase

The app starts with a demo copy on this computer. To keep accounts and data in your own Supabase project, follow [Connect Supabase](docs/supabase-setup.md).

In development all three servers answer only on this computer, because the local mailbox shows sign-in codes.

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the API, the website with the player area, and the admin portal together |
| `npm run status` | Shows which of them are running |
| `npm run live` | Sends your committed work to GitHub, `main` included, so Vercel updates both websites. See [Updating the live sites](docs/deployment.md#updating-the-live-sites) |
| `npm run db:reset` | Deletes the local database. Stop the app first; fresh demo data loads on the next start. |
| `npm run db:rename` | Once, for a database filled under the old name: lists the old names, asks, then changes them |
| `npm run supabase:check` | Tests the Supabase connection from end to end |
| `npm run admin:grant -- email` | Makes the first Super Admin in a new project |
| `npm run admin:reset-two-step -- email` | For the only Super Admin with a lost phone |
| `npm run demo:accounts` | Makes accounts for an online demo. Uses `.env.demo`, never your real project |
| `npm run secret` | Prints a new random secret for `VISITOR_SECRET` |
| `npm test` | Unit and integration tests |
| `npm run test:e2e` | Browser tests on their own copy, using Microsoft Edge |
| `npm run test:online` | Browser tests in the way it runs online, on this computer |
| `npm run test:review` | The same with both codes optional, as during a review |
| `npm run typecheck` | Checks types everywhere |
| `npm run build`, `npm start` | Production build, then runs it |
| `npm run docs:api` | Rewrites the API, database and permissions documents from the code |

## Where things are

```
apps/web        website and player area (Next.js): (site), (app) and (auth)
apps/admin      staff portal (Next.js)
apps/api        REST, realtime rooms, sign-in (NestJS)
games/*         one package per game: rules in logic.ts, screen in client.tsx
packages/*      shared design tokens, components, game kit, types, validation
supabase        database migrations and seed data
tests           integration and browser tests, screenshot tools
docs            requirements, design, API, database, security, roadmap
```

Start with [what is done](docs/completed-work.md) and [what is pending](docs/pending-work.md). Then see [how to go online](docs/deployment.md), [the known limits](docs/known-issues.md), [the roadmap](docs/roadmap.md) and [the regulatory questions](docs/regulatory-register.md).

## If something goes wrong

| Message | Do this |
| --- | --- |
| The local database is already open in another copy | Close the other window, then start again |
| The local database did not open | Run `npm run db:reset` |
| Port 3000, 3001 or 4000 is in use | Close the program that uses it |
| `npm` is not recognised | Install Node.js, then open a new window |
