# GitHub, Vercel demo and deployment

**State on 28 December 2026: nothing is online.** There is no GitHub repository and no Vercel project. This page is the plan. Each step says who does it, and nothing here starts without the owner's yes.

Prices and rules of other companies were read on their own pages on 28 December 2026. Check them again before paying.

## The short version

| Question | Answer |
| --- | --- |
| Can the website and the portal run on Vercel? | Yes. Both are prepared for it |
| Can everything run on Vercel? | No. The API keeps live rooms in its memory, so it needs one small server that is always on |
| What does the demo link need? | A private GitHub repository, Vercel, one small server, and a separate demo database |
| What does it cost? | About 27 US dollars a month: Vercel Pro 20 for one person, the small server about 7. The database depends on your Supabase plan |
| What must be built first? | Four small things, listed under [Before the demo works](#before-the-demo-works) |

```
visitor -> website + player area   (Vercel, Dublin)  --/api-->  API and live rooms       ->  demo database
staff   -> admin portal            (Vercel, Dublin)  --/api-->  (one always-on server)       (Supabase, Ireland)
```

## Part 1: GitHub

The code exists on one computer only, so this part is worth doing even without a demo.

| Step | Who | What |
| --- | --- | --- |
| 1 | Owner | Sign in to GitHub, open `github.com/new`, choose a name such as `lush-arena`, choose **Private**, and add nothing else: no README, no .gitignore, no licence |
| 2 | Owner | Send the address of the empty repository |
| 3 | Developer | Search all files and the whole history for keys and private data again, then connect and push both branches |
| 4 | Owner | A GitHub window opens on this computer during the push. Sign in there. Never put a password or token in a chat |
| 5 | Owner | In the repository settings, protect `main`, and turn on secret scanning if the plan has it |

The commands of step 3:

```
git remote add origin <address from step 2>
git push -u origin main
git push -u origin v0.2.0
```

**Checked on 28 December 2026:** the whole Git history holds no key, token, database address with a password, or private email. `.env` files are ignored by Git. The history is 36 MB and its largest file 1.4 MB, so GitHub takes it as it is.

**Branches.** `main` is what is approved. Work happens on version branches such as `v0.2.0`. When a version is approved, it is merged into `main`.

## Part 2: the demo on Vercel

### Which plan
Vercel's terms allow its free Hobby plan "only … for your personal or non-commercial use". LUSH ARENA belongs to a company, so the demo needs **Pro**, 20 US dollars a month for each person who deploys.

### Two sizes of demo

| | Full demo (suggested) | Showcase, website only |
| --- | --- | --- |
| What people see | Website, sign-in, lobby, all games, rooms, portal | Website, characters, the 19 introductions. No accounts, no portal |
| Parts | Vercel, a small server, a demo database | Only Vercel |
| Cost a month | About 27 US dollars | 20 US dollars |
| Still to build | The four things below | A fixed copy of the public game list, and a mode without Sign in and Play |

Tried on 28 December 2026: without the API the website opens, but it says that the games can't be loaded, and introduction pages fail. So the showcase needs its small change too.

### Before the demo works
These are missing today. The first needs the owner's approval, because it touches how players are recognised.

| # | What | Why | Proposal |
| --- | --- | --- | --- |
| 1 | A ticket for live rooms | A `vercel.app` address can't share its sign-in cookie with the API on another address. Rooms, live matches and chat would not connect. Everything else works | The website asks its own `/api` for a ticket that works once and for a few seconds, and the live connection shows it. Cookies and sign-in stay as they are. The other way is an own domain for both parts |
| 2 | The visitor's real address | Behind Vercel all players seem to come from one address, so one person's failed sign-ins could block everybody | Vercel passes the address on with a secret that only the two sides know. Without that secret the API ignores it, so nobody can invent an address |
| 3 | Demo accounts without email | Online there is no local mailbox, so sign-up codes can't arrive | A command that makes a few named demo accounts. The owner types the passwords. Registration is closed in the portal under Settings |
| 4 | Two-step sign-in required for staff | The portal gets an address that anyone could find | Item B2 in [pending-work.md](pending-work.md) |

### Steps

| Step | Who | What |
| --- | --- | --- |
| 1 | Owner | Approve the ticket (number 1 above), the costs, and the kind of protection below |
| 2 | Developer | Build and test the four things on this computer |
| 3 | Owner | Create a second Supabase project in Ireland for the demo. The real project is never used for it. Follow [Connect Supabase](supabase-setup.md) |
| 4 | Owner | Create the account at the server host and type the secrets there. Nobody sends them by chat |
| 5 | Developer | Prepare the start of the API: `npm install`, then `npm run start -w @lush/api`. Database changes run by themselves at the start |
| 6 | Owner | In Vercel, import the repository **twice**: once with root directory `apps/web`, once with `apps/admin`. Vercel recognises Next.js by itself, and `vercel.json` in each folder chooses Dublin |
| 7 | Both | Enter the settings from the table below, then deploy |
| 8 | Owner | Switch on **Vercel Authentication for all deployments** in both projects before sharing anything |
| 9 | Developer | Put the two final addresses into `WEB_ORIGIN` and `ADMIN_ORIGIN` of the API and start it again. Otherwise it refuses every change that comes from those addresses |
| 10 | Developer | Check: sign in, a solo game, a room with two players, the portal, both languages, and that search engines are told to stay away |

After that every push to GitHub makes a new preview, and `main` makes the demo itself.

### Settings

| Where | Name | Value |
| --- | --- | --- |
| API | `NODE_ENV` | `production`. This removes the local mailbox, the one-click demo sign-in and the API explorer, and makes cookies Secure |
| API | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_PASSWORD` | From the **demo** project. Secrets: typed by the owner |
| API | `WEB_ORIGIN`, `ADMIN_ORIGIN` | The two Vercel addresses |
| API | `PORT` | Set by the host. The API reads it |
| Website | `API_URL` | The address of the API |
| Website | `NEXT_PUBLIC_REALTIME_URL` | The address of the API |
| Website | `SITE_PUBLIC` | Leave it out. Then search engines are told to stay away |
| Portal | `API_URL` | The address of the API |
| Portal | `NEXT_PUBLIC_WEB_URL` | The address of the website |

The keys of Supabase go to the API only, never to Vercel.

### Which server for the API
None of the three has Dublin. The distance to the database costs a little time on every page.

| Host | Nearest place | Price a month | Note |
| --- | --- | --- | --- |
| Fly.io | London | About 4 for 512 MB, about 7 for 1 GB | **Suggested:** closest to Ireland |
| Render | Frankfurt | 7 for 512 MB | Simplest to set up from GitHub |
| Railway | Amsterdam | From 5 | Price depends on use |

Vercel can hold live connections now, but it can put players of one room on different machines and ends a connection after some minutes. Our rooms live in one machine's memory, so this would break matches.

### Who can open the demo
| Kind | Who gets in | Cost |
| --- | --- | --- |
| **Vercel Authentication (suggested)** | People you invite to the Vercel team, or who get a share link from you | Included |
| One password for everybody | Anyone who knows it | 20 a month more for each project on Pro |
| Open to all | Everybody | Not before the points in [security.md](security.md), final legal pages and a new name for RAIDEN |

### What the demo link will show
Website in English and Arabic, sign-in with the demo accounts, the lobby, all six games, rooms with two players, and the portal for the staff accounts you create. **Not** included: open registration, emails, payments.

## Part 3: later, real players

| | Demo or staging | Production |
| --- | --- | --- |
| Purpose | Show and try every change first | Real players |
| Database | The second Supabase project | The project that exists today |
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
