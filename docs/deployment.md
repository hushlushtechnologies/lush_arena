# Deployment

Nothing has been deployed. This is the intended path.

> **For the public website:** the plan keeps it inside the player site, so no extra host is needed. Its pages should be cached near the visitor, and character models and Unity files belong on a content network.

1. **Database and accounts.** Follow [Connect Supabase](supabase-setup.md). Migrations run at start. The project is in Ireland (`eu-west-1`), so host the API in or near Ireland: every page makes several database trips, and only the API should be close to the database.
2. **API.** Host one long-running Node.js process with WebSocket support. It can't run as serverless functions, because rooms live in memory. Set `NODE_ENV=production`, `WEB_ORIGIN` and `ADMIN_ORIGIN`.
3. **Web and admin.** Build with `API_URL` and `NEXT_PUBLIC_REALTIME_URL` set. Serve the admin portal on its own address, preferably behind a company sign-in or VPN.
4. **Cookies.** The realtime connection needs the player session, so the API and the web site must share a parent domain. The cookie is currently limited to one host. Setting its domain is a small change to make once the real addresses are known.
5. **Check.** Open System health, run the browser tests against staging, and go through the list in [security.md](security.md).

## Two environments

| | Staging | Production |
| --- | --- | --- |
| Purpose | Try every change first | Real players |
| Database | A second Supabase project, also in Ireland | The project that exists today |
| Access | Only people you invite, behind a password | Public site. Portal behind a company sign-in |
| Email | Caught in a test mailbox | Real sender |

| Part | Kind of host |
| --- | --- |
| Player site and portal | Any Next.js host with servers in Europe |
| API and live rooms | One always-on server or container in or near Ireland. Not serverless |
| Pictures and Unity files | A content network in front of the site |

More than one API server needs shared room storage first (item C3 in [pending-work.md](pending-work.md)). Error tracking, uptime alerts and a tested backup are required before production.

## Email, on hold
Nothing is set up. When you decide to start:
1. You choose the provider and the sending address, for example a `noreply` address on your domain.
2. You add the DNS records it asks for: SPF, DKIM and DMARC.
3. Supabase gets the provider's sign-in details, typed by you. Codes are then sent by email instead of the local mailbox.
4. Test with your own addresses at Gmail, Outlook and Yahoo in both languages, then watch bounces and complaints.

Each of these needs your yes first: a paid service, a production sender, any DNS change, and switching on live email.

**Backups.** Use the database host's daily backups and test a restore before launch. **Rollback.** Redeploy the previous build. Migrations only add, so the older build keeps working.
