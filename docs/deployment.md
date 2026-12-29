# GitHub, Vercel demo and deployment

**State on 29 December 2026: the code is on GitHub, nothing is online.** There is no Vercel project yet. The four parts that the demo needs are built and tested on this computer. This page is the plan for the rest. Each step says who does it, and nothing here starts without the owner's yes.

Prices and rules of other companies were read on their own pages on 28 and 29 December 2026. Check them again before paying.

## The short version

| Question | Answer |
| --- | --- |
| Can the website and the portal run on Vercel? | Yes. Both are prepared for it |
| Can everything run on Vercel? | No. The API keeps live rooms in its memory, so it needs one small server that is always on |
| What does the demo link need? | The GitHub repository, Vercel, one small server, and a separate demo database |
| What does it cost? | About 27 US dollars a month: Vercel Pro 20 for one person, the small server about 7. The database depends on your Supabase plan |
| What must be built first? | Nothing more. The four parts are listed under [Built for the demo](#built-for-the-demo) |

```
visitor -> website + player area   (Vercel, Dublin)  --/api-->  API and live rooms       ->  demo database
staff   -> admin portal            (Vercel, Dublin)  --/api-->  (one always-on server)       (Supabase, Ireland)
```

## Part 1: GitHub

The repository is `https://github.com/hushlushtechnologies/lush_arena`.

**Public for now.** The owner decided on 29 December 2026 to keep the repository public while the work goes on, and to make it private when it is complete. Until then everybody can read and copy the code and the artwork, so nothing secret may ever be committed.

**Branches.** `main` is the main branch, and Vercel and Render publish what is on it. `v0.2.0` is the branch where version 0.2.0 is worked on. Finished work goes from there into `main`.

| Who | Still to do |
| --- | --- |
| Owner | When the work is complete: Settings, General, Danger Zone, **Change visibility**, Make private. Vercel keeps working |
| Owner | Turn on secret scanning in the repository settings |
| Owner | If GitHub still shows `v0.2.0` first: Settings, General, Default branch, the two arrows, choose `main`, Update |

**Checked before the first push:** no file and no older version of a file holds a key, a token or a database address with a password. Each commit shows the address of its author, as always with Git. `.env` files are ignored by Git.

## Part 2: the demo on Vercel

### Which plan
Vercel's terms allow its free Hobby plan "only … for your personal or non-commercial use". Nexora Gaming belongs to a company, so the demo needs **Pro**, 20 US dollars a month for each person who deploys.

### Two sizes of demo

| | Full demo (suggested) | Showcase, website only |
| --- | --- | --- |
| What people see | Website, sign-in, lobby, all games, rooms, portal | Website, characters, the 19 introductions. No accounts, no portal |
| Parts | Vercel, a small server, a demo database | Only Vercel |
| Cost a month | About 27 US dollars | 20 US dollars |
| Still to build | Nothing | A fixed copy of the public game list, and a mode without Sign in and Play |

Tried on 28 December 2026: without the API the website opens, but it says that the games can't be loaded, and introduction pages fail. So the showcase needs its small change too.

### Built for the demo
Approved, built and tested on 29 December 2026.

| # | What | How it works now |
| --- | --- | --- |
| 1 | A ticket for live rooms | The website asks its own `/api` for a ticket that works once and for 20 seconds, and the live connection shows it. Cookies and sign-in stay as they were. Reasons: [ADR 6](adr/0006-live-ticket.md) |
| 2 | The visitor's real address | Website and portal pass the address on with a secret that only they and the API know. Without it the API answers nobody online, so an address can't be invented. Limits and security records count people |
| 3 | Demo accounts without email | `npm run demo:accounts`, steps under [Demo accounts](#demo-accounts) |
| 4 | Two-step sign-in for staff | At the first sign-in online the portal shows a QR code for an authenticator app. After that it asks for a code every time |

`npm run test:online` plays all of it on this computer in the way it runs online: production mode, two different addresses, a new secret and new passwords each time.

### Steps
In this order, because each part needs something from the one before.

| Step | Who | What |
| --- | --- | --- |
| 1 | Owner | Approve the costs and the kind of protection below |
| 2 | Owner | Create a second Supabase project in Ireland for the demo. The real project is never used for it. Follow [Connect Supabase](supabase-setup.md) |
| 3 | Owner | Connect GitHub to Vercel, see [Connect Vercel](#connect-vercel) |
| 4 | Both | Connect the repository to both Vercel projects and publish them once. This gives the two addresses. **Vercel Authentication** for **All Deployments** is already on in both, so only invited people can open them |
| 5 | Owner | Put the API on Render, see [The API on Render](#the-api-on-render). It asks for the two addresses and the demo database, and makes `VISITOR_SECRET` itself |
| 6 | Owner | Copy `VISITOR_SECRET` from Render into both Vercel projects. Nobody sends secrets by chat |
| 7 | Both | Put the address of the API into both Vercel projects, see [Settings](#settings) |
| 8 | Both | Deploy both projects again, because a setting counts only from the next deployment |
| 9 | Owner | Make the demo accounts on this computer, see [Demo accounts](#demo-accounts) |
| 10 | Developer | Check that a wrong password shows your own address in the portal under Security monitoring, and that the API's own address answers "direct" to a browser |
| 11 | Developer | Check: sign in, a solo game, a room with two players, the portal, both languages, and that search engines are told to stay away |

After that every push to `main` updates the demo. Pushes to other branches make previews on Vercel and leave Render alone.

### The API on Render
The file `render.yaml` holds the whole setup: Frankfurt, one machine that never sleeps, 7 US dollars a month, start commands and health check. A change that touches only the websites doesn't restart it.

1. Sign up at `render.com` with the GitHub account that owns the repository, and add a way to pay.
2. In the dashboard choose **New**, then **Blueprint**, and press **Connect** beside `lush_arena`.
3. Give it a name, choose the branch `main`, and look at the list it shows: one web service, `nexora-gaming-api`.
4. Type the values it asks for:

| Name | Value |
| --- | --- |
| `WEB_ORIGIN`, `ADMIN_ORIGIN` | The two Vercel addresses |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_PASSWORD` | From the **demo** project, never from the real one |

5. Press **Deploy Blueprint**. The first start takes a few minutes, because it also creates the tables in the demo database.
6. Open the service. Its address at the top is `API_URL` for the websites. Under **Environment** you find `VISITOR_SECRET`.

Render asks for these values only this once. Later changes are made under Environment. If the database settings are missing, the API stops and says so.

An update of the API replaces the machine, so open matches end. Update it when nobody plays.

### Connect Vercel
Two projects exist in Vercel since 29 December 2026: `nexora-gaming` for the website and `nexora-admin` for the portal. They are empty. Their folder, Next.js, Node 24, the region Dublin and the protection of all addresses are set. Don't import the repository a second time, because a new import starts with an open main address.

1. In Vercel open the picture at the top right, **Settings**, then **Authentication** (`vercel.com/account/authentication`), and add **GitHub**.
2. Open the project `nexora-gaming`, then **Settings**, then **Git**, and connect `hushlushtechnologies/lush_arena`. When GitHub asks which repositories Vercel may see, choose only this one.
3. Do the same in `nexora-admin`.
4. In both, look under Settings, **Environments**, Production, Branch Tracking. It must say `main`.
5. Publish: **Deployments**, **Create Deployment**, type `main`. Until the API is there, the website opens but games and sign-in don't work.
6. Add the settings of each application from the table below under Settings, **Environment Variables**, and publish again. A setting counts only from the next deployment.

People outside the team can ask for access on the page that stops them, and the owner says yes or no in Vercel. On the free plan that works for one outside person per account.

The repository belongs to a personal GitHub account. If it ever moves to a GitHub organisation and is private, the free Hobby plan can't deploy it.

### Settings

| Where | Name | Value |
| --- | --- | --- |
| API | `NODE_ENV` | `production`. This removes the local mailbox, the one-click demo sign-in and the API explorer, and makes cookies Secure |
| API | `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL`, `DATABASE_PASSWORD` | From the **demo** project. Secrets: typed by the owner |
| API | `WEB_ORIGIN`, `ADMIN_ORIGIN` | The two Vercel addresses |
| API | `PORT` | Set by the host. The API reads it |
| API, website and portal | `VISITOR_SECRET` | The same value in all three. Render makes it, and you copy it into both Vercel projects. Mark it as sensitive there. On another host make it with `npm run secret` |
| Website | `API_URL` | The address of the API |
| Website | `NEXT_PUBLIC_REALTIME_URL` | The address of the API |
| Website | `SITE_PUBLIC` | Leave it out. Then search engines are told to stay away |
| Portal | `API_URL` | The address of the API |
| Portal | `NEXT_PUBLIC_WEB_URL` | The address of the website |

Enter every address with `https://` and without a slash at the end.

The keys of Supabase go to the API only, never to Vercel. `VISITOR_SECRET` is not a Supabase key. Its name must never start with `NEXT_PUBLIC_`, because such settings are sent to browsers. Set it for the websites only on a host that writes the visitor's address itself, as Vercel does.

Two rules are always on when `NODE_ENV=production` and have no switch: staff need an authenticator app, and nothing that the API answers may be stored on the way. New Vercel projects would otherwise be allowed to keep copies.

### Which server for the API
None of the three has Dublin. The distance to the database costs a little time on every page.

| Host | Nearest place | Price a month | Note |
| --- | --- | --- | --- |
| Fly.io | London | About 4 for 512 MB, about 7 for 1 GB | Closest to Ireland, but set up with a command line program |
| **Render** | Frankfurt | 7 for 512 MB | **Chosen by the owner on 29 December 2026.** Connects to GitHub and is set up in the browser. The API uses about 130 MB |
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

### Demo accounts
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
