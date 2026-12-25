# Deployment

Nothing has been deployed. This is the intended path.

1. **Database and accounts.** Follow [Connect Supabase](supabase-setup.md). Migrations run at start. The project is in Ireland (`eu-west-1`), so host the API in or near Ireland: every page makes several database trips, and only the API should be close to the database.
2. **API.** Host one long-running Node.js process with WebSocket support. It can't run as serverless functions, because rooms live in memory. Set `NODE_ENV=production`, `WEB_ORIGIN` and `ADMIN_ORIGIN`.
3. **Web and admin.** Build with `API_URL` and `NEXT_PUBLIC_REALTIME_URL` set. Serve the admin portal on its own address, preferably behind a company sign-in or VPN.
4. **Cookies.** The realtime connection needs the player session, so the API and the web site must share a parent domain. The cookie is currently limited to one host. Setting its domain is a small change to make once the real addresses are known.
5. **Check.** Open System health, run the browser tests against staging, and go through the list in [security.md](security.md).

**Backups.** Use the database host's daily backups and test a restore before launch. **Rollback.** Redeploy the previous build. Migrations only add, so the older build keeps working.
