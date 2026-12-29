# GitHub, Vercel demo and deployment

**State on 29 December 2026: the code is on GitHub, nothing is online.** There is no Vercel project yet. The four parts that the demo needs are built and tested on this computer. This page is the plan for the rest. Each step says who does it, and nothing here starts without the owner's yes.

Prices and rules of other companies were read on their own pages on 28 and 29 December 2026. Check them again before paying.

## The short version

| Question | Answer |
| --- | --- |
| Can the website and the portal run on Vercel? | Yes. Both are prepared for it |
| Can everything run on Vercel? | No. The API keeps live rooms in its memory, so it needs one small server of its own |
| What does the demo link need? | The GitHub repository, Vercel, one small server on Render, and the Supabase project that exists |
| What does it cost? | Nothing for now. What the free plans can't do is listed under [Free plans only](#free-plans-only) |
| What must be built first? | Nothing more. The four parts are listed under [Built for the demo](#built-for-the-demo) |

```
visitor -> website + player area   (Vercel, Dublin)  --/api-->  API and live rooms       ->  your database
staff   -> admin portal            (Vercel, Dublin)  --/api-->  (Render, Frankfurt)          (Supabase, Ireland)
```

## Part 1: GitHub

The repository is `https://github.com/hushlushtechnologies/lush_arena`.

**Public for now.** The owner decided on 29 December 2026 to keep the repository public while the work goes on, and to make it private when it is complete. Until then everybody can read and copy the code and the artwork, so nothing secret may ever be committed.

**Branches.** `main` is the default branch since 29 December 2026, and Vercel and Render publish what is on it. `v0.2.0` is the branch where version 0.2.0 is worked on. Finished work goes from there into `main`.

| Who | Still to do |
| --- | --- |
| Owner | When the work is complete: Settings, General, Danger Zone, **Change visibility**, Make private. Vercel keeps working |
| Owner | Turn on secret scanning in the repository settings |

**Checked before the first push:** no file and no older version of a file holds a key, a token or a database address with a password. Each commit shows the address of its author, as always with Git. `.env` files are ignored by Git.

## Part 2: the demo on Vercel

### Free plans only
The owner decided on 29 December 2026: everything stays on free plans for now, with the one Supabase project that exists. Paid plans can follow later.

| Part | Free plan | What that means |
| --- | --- | --- |
| Website and portal | Vercel Hobby | 100 GB of traffic a month. Vercel allows it "only … for your personal or non-commercial use". Nexora Gaming belongs to a company, so before it is used for business it needs Pro, 20 US dollars a month for each person who deploys |
| API and live rooms | Render Free | Rests after 15 minutes without a visitor. The next visitor waits about a minute. Render can restart it at any time, and that ends open matches. Render says not to use it for a real launch. Always on costs 7 US dollars a month: change `plan` in `render.yaml` |
| Database and sign-in | Supabase Free | 500 MB. Paused after a week without use: open the project in the dashboard and choose **Resume project**. **No automatic backups** |

While the API is starting, visitors see a small notice in their language, and the page opens by itself afterwards.

### One database for the website and this computer
The website online and the copy on your computer use the same Supabase project. So:

- **What you do on this computer is live.** An account, a text or a setting changed at `localhost` changes on the website too. To try something out, set `LUSH_DB=local` in `.env` first. Then the copy uses its own data.
- **Matches online are safe.** The API online marks the database as its own while it runs. A copy that starts on your computer sees that and leaves the rooms alone.
- **New database files run at the next start,** on whichever side starts first.
- Before the first visitor comes, run `npm run db:rename` once. It shows what it changes from the old product name and asks before it does anything.

### Built for the demo
Approved, built and tested on 29 December 2026.

| # | What | How it works now |
| --- | --- | --- |
| 1 | A ticket for live rooms | The website asks its own `/api` for a ticket that works once and for 20 seconds, and the live connection shows it. Cookies and sign-in stay as they were. Reasons: [ADR 6](adr/0006-live-ticket.md) |
| 2 | The visitor's real address | Website and portal pass the address on with a secret that only they and the API know. Without it the API answers nobody online, so an address can't be invented. Limits and security records count people |
| 3 | Demo accounts without email | `npm run demo:accounts`, for a second project. With one project see [Accounts for your visitors](#accounts-for-your-visitors) |
| 4 | Two-step sign-in for staff | At the first sign-in online the portal shows a QR code for an authenticator app. After that it asks for a code every time. [Optional during a review](#codes-during-a-review) |

`npm run test:online` plays all of it on this computer in the way it runs online: production mode, two different addresses, a new secret and new passwords each time.

### Steps
In this order, because each part needs something from the one before.

| Step | Who | What |
| --- | --- | --- |
| 1 | Owner | Run `npm run db:rename` on this computer |
| 2 | Both | Sign in to Vercel (owner) and publish both projects once, see [Connect Vercel](#connect-vercel). This gives the two addresses |
| 3 | Owner | Put the API on Render, see [The API on Render](#the-api-on-render). It asks for the two addresses and the Supabase values, and makes `VISITOR_SECRET` itself |
| 4 | Owner | Copy `VISITOR_SECRET` from Render into Vercel, once for both projects: team page, Environment Variables, **Shared**, type Secret, Production, linked to both. Nobody sends secrets by chat |
| 5 | Both | Put the address of the API into both Vercel projects, see [Settings](#settings), and publish both again. A setting counts only from the next deployment |
| 6 | Owner | Sign in to the portal online with the Super Admin account and connect an authenticator app. During a review that can wait, see [Codes during a review](#codes-during-a-review) |
| 7 | Developer | Check that a wrong password shows your own address in the portal under Security monitoring, and that the API's own address answers "direct" to a browser |
| 8 | Developer | Check: sign in, a solo game, a room with two players, the portal, both languages, and that search engines are told to stay away |

After that every push to `main` updates the two websites. Render updates the API as well when files of the API changed, see `buildFilter` in `render.yaml`. The restart ends open matches, so send such changes when nobody plays. Pushes to other branches make previews on Vercel, which ask for a login and have no settings of their own.

### Updating the live sites

Work on `v0.2.0`. In VS Code:

1. Save, open **Source Control**, write a short message, press **Commit**.
2. Open the menu **Terminal**, **Run Task**, **Go live**. In a terminal it is `npm run live`.

It stops when something is not committed, when the code has a mistake, or when GitHub has work that this computer lacks. Otherwise it sends `v0.2.0` and moves `main` to the same commit, and Vercel builds both websites. When files of the API changed too, it waits until Render runs the new version and says so.

**Sync Changes** or **Push** alone sends only `v0.2.0`. That is a safe copy on GitHub and a preview on Vercel, but the live sites stay as they are.

### The API on Render
The file `render.yaml` holds the whole setup: the free plan, Frankfurt, one machine, start commands and health check. A change that touches only the websites doesn't restart it.

1. Sign up at `render.com` with the GitHub account that owns the repository, and stay on the free Hobby workspace.
2. In the dashboard choose **New**, then **Blueprint**, and connect GitHub and give Render access to `lush_arena` only. Without this access Render can read a public repository, but it can't notice a push, and it can't read a private one. The access is changed in Render under Account settings, **Git Deployment Credentials**, **Configure on GitHub**.
3. Give it a name, choose the branch `main`, and look at the list it shows: one web service, `nexora-gaming-api`, on the plan **Free**. If it shows a price, stop there.
4. Type the values it asks for:

| Name | Value |
| --- | --- |
| `WEB_ORIGIN`, `ADMIN_ORIGIN` | The two Vercel addresses |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_PASSWORD` | The same values as in the file `.env` on your computer, without quotes |

5. Press **Deploy Blueprint**. The first start takes a few minutes.
6. Open the service. Its address at the top is `API_URL` for the websites. Under **Environment** you find `VISITOR_SECRET`.

Render asks for these values only this once. Later changes are made under Environment. If the database settings are missing, the API stops and says so.

An update of the API replaces the machine, so open matches end. Update it when nobody plays.

### Connect Vercel
Two projects, both from the repository `lush_arena` and the branch `main`. They belong in the Vercel account that is connected to the GitHub account of the repository, because Vercel allows each GitHub account in one place only.

| Project | Root Directory | Set in the code |
| --- | --- | --- |
| `nexora-gaming-web` | `apps/web` | Next.js, region Dublin, Node 24 |
| `nexora-gaming-admin` | `apps/admin` | Next.js, region Dublin, Node 24 |

For each one: **Add New**, **Project**, **Import** beside `lush_arena`, choose the root directory, **Deploy**. A new project leaves its main address open to everybody. So go to Settings, **Deployment Protection** at once and choose Vercel Authentication for **All Deployments**.

Until the API is there, the website opens but games and sign-in don't work. Add the settings from the table below under Settings, **Environment Variables**, and publish again. A setting counts only from the next deployment.

People outside the team can ask for access on the page that stops them, and the owner says yes or no in Vercel. The free plan allows one such person for each account. For more, see [Who can open the demo](#who-can-open-the-demo).

The repository belongs to a personal GitHub account. If it ever moves to a GitHub organisation and is private, the free Hobby plan can't deploy it.

### Settings

| Where | Name | Value |
| --- | --- | --- |
| API | `NODE_ENV` | `production`. This removes the local mailbox, the one-click demo sign-in and the API explorer, and makes cookies Secure |
| API | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_PASSWORD` | The same as in `.env` on the owner's computer. Secrets: typed by the owner |
| API | `WEB_ORIGIN`, `ADMIN_ORIGIN` | The two Vercel addresses |
| API | `PORT` | Where the host looks for the API. For Render it is in `render.yaml` |
| API, website and portal | `VISITOR_SECRET` | The same value in all three. Render makes it, and you copy it into Vercel as one shared setting of the type Secret, linked to both projects. On another host make it with `npm run secret` |
| Website | `API_URL` | The address of the API |
| Website | `NEXT_PUBLIC_REALTIME_URL` | The address of the API |
| Website | `SITE_PUBLIC` | Leave it out. Then search engines are told to stay away |
| Portal | `API_URL` | The address of the API |
| Portal | `NEXT_PUBLIC_WEB_URL` | The address of the website |

Enter every address with `https://` and without a slash at the end.

The keys of Supabase go to the API only, never to Vercel. `VISITOR_SECRET` is not a Supabase key. Its name must never start with `NEXT_PUBLIC_`, because such settings are sent to browsers. Set it for the websites only on a host that writes the visitor's address itself, as Vercel does.

One rule is always on when `NODE_ENV=production` and has no switch: nothing that the API answers may be stored on the way. New Vercel projects would otherwise be allowed to keep copies.

### Codes during a review
Online two codes are asked for: staff need one from an authenticator app to open the portal, and players need the one from their email before they play with others in rooms. For a review without real emails both can be made optional. In Render open the service, **Environment**, and add:

| Name | Value | What it does |
| --- | --- | --- |
| `STAFF_TWO_STEP` | `optional` | Staff can open the portal with email and password. Whoever has an authenticator app connected is still asked for its code |
| `EMAIL_CODE` | `optional` | New players go straight to the lobby and can use rooms. Their address is still shown as not confirmed. A forgotten password still needs a code |

The portal shows under System health whether each code is required or optional at the moment. Only the owner decides this. What it costs: with a stolen staff password only Vercel's own lock still protects the portal, if it is on, and nobody checks that a player's email is real. So use a long password that is used nowhere else, give each reviewer a staff account of their own with few rights, and connect an authenticator app at least to the Super Admin account.

**After the review** delete both settings in Render and save. Every other value, also a typing mistake, counts as "required". Portal sessions that were opened without a code end at once, and players who never confirmed their address need the code for rooms again.

### Which server for the API
None of the three has Dublin. The distance to the database costs a little time on every page.

| Host | Nearest place | Price a month | Note |
| --- | --- | --- | --- |
| Fly.io | London | About 4 for 512 MB, about 7 for 1 GB | Closest to Ireland, but set up with a command line program |
| **Render** | Frankfurt | Free, or 7 for a machine that never rests | **Chosen by the owner on 29 December 2026.** Connects to GitHub and is set up in the browser. The API uses about 130 MB of 512 |
| Railway | Amsterdam | From 5 | Price depends on use |

Vercel can hold live connections now, but it can put players of one room on different machines and ends a connection after some minutes. Our rooms live in one machine's memory, so this would break matches.

### Who can open the demo
| Kind | Who gets in | Cost |
| --- | --- | --- |
| **Vercel Authentication** | You, people you give access, and people who get a share link from you | Free, with the limit above |
| One password for everybody | Anyone who knows it | Needs Pro and 20 US dollars a month more for each project |
| Open to all | Everybody | Not before the points in [security.md](security.md), final legal pages and a new name for RAIDEN |

**The share link.** In Vercel open `nexora-gaming-web`, the live deployment, **Share**, and choose **Anyone with the link**. Choose it for the address `nexora-gaming-web.vercel.app`, then the link stays the same after updates. The free plan has one such link for the whole Vercel account: a new one, for any project, switches off the old one. To end it: team settings, Deployment Protection, **External Access**, **Revoke**. Don't write the link into the repository. The portal gets no share link.

**The portal and Vercel's login.** The owner sets it for `nexora-gaming-admin` in Vercel under Settings, **Deployment Protection**. **All Deployments** asks everybody for a Vercel login. **Standard Protection** opens the main address, so staff see the portal's own sign-in at once, and only previews stay locked. Nothing but the staff sign-in then protects the portal. Before real players come: both codes required, or All Deployments.

### What the demo link will show
Website in English and Arabic, sign-in, the lobby, all six games, rooms with two players, and the portal for your staff accounts. **Not** included: emails and payments.

### Accounts for your visitors
While the email code is [optional](#codes-during-a-review), a guest registers on the website alone and needs no code.

Otherwise: real emails are not connected, so the code for a new account goes to the mailbox on your computer.

1. Start the app on your computer and open `http://localhost:3000/register`.
2. Make an account for the guest. The email doesn't have to exist, for example `guest1@example.com`.
3. Open `http://localhost:3000/mailbox`, copy the code and confirm the account.
4. Give the guest the email and the password. The account works online at once, because both sides use one database.

If a guest registers online alone, the code also lands in your mailbox, and you can pass it on.

### Demo accounts
For later, with a second Supabase project. With the one real project the command stops, because that project holds real accounts.

Online there is no local mailbox, so codes for a new account or a forgotten password can't arrive. The owner makes the accounts here instead:

1. Copy `.env.example` to a new file `.env.demo` and fill in the four Supabase lines of the **demo** project. Git ignores this file.
2. Run `npm run supabase:check -- --demo`. Every line should say OK.
3. Run `npm run demo:accounts`. It asks for a username, a shown name, an email that does not have to exist, and a password. The password is not shown while you type and is saved nowhere in readable form.
4. At the end choose the Super Admin, and let it close registration.
5. Sign in to the portal with that account and connect an authenticator app. More staff are added there under Employees.

The command stops without changing anything if `.env.demo` is missing or if the project holds a real account. Run it again to give an account a new password.

**Lost phone:** another Super Admin resets it under Employees. If there is no other one, run `npm run admin:reset-two-step -- --demo name@example.com` on this computer.

## Part 3: later, real players

| | Demo or staging | Production |
| --- | --- | --- |
| Purpose | Show and try every change first | Real players |
| Database | For now the project that exists today. Before real players come, a second project for tests | The project that exists today |
| Access | Only people you invite | Public website. Portal behind a company sign-in |
| Email | None, or caught in a test mailbox | Real sender |
| Address | `vercel.app` | Your own domain |

Before this step: the list in [security.md](security.md), group C in [pending-work.md](pending-work.md), error tracking, uptime alerts, and a backup that was restored once as a test. More than one API server needs shared room storage first (item C3).

## Email, on hold
Nothing is set up. When you decide to start:
1. You choose the provider and the sending address, for example a `noreply` address on your domain.
2. You add the DNS records it asks for: SPF, DKIM and DMARC.
3. Supabase gets the provider's sign-in details, typed by you. Codes are then sent by email instead of the local mailbox.
4. Test with your own addresses at Gmail, Outlook and Yahoo in both languages, then watch bounces and complaints.

Each of these needs your yes first: a paid service, a production sender, any DNS change, and switching on live email.

**Backups.** Use the database host's daily backups and test a restore before launch. **Rollback.** Redeploy the previous build. Migrations only add, so the older build keeps working.
