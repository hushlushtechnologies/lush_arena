# 6. A one-time ticket opens the live connection

**Context.** Rooms, live matches, chat and notices use a live connection straight to the API. Online, website and API have different addresses, and a browser never sends the website's sign-in cookie to the other one. Approved by the owner on 29 December 2026.

**Decision.** Before every connection, also a reconnection, the website asks its own `/api/auth/live-ticket` for a ticket and shows it when the connection opens. The cookie is no longer read there. Sign-in, sessions and cookies did not change.

**Rules of a ticket.**
- 32 random bytes. The API keeps only the hash, in memory.
- It works once and for 20 seconds, and it is sent inside the connection, never in an address.
- It names a session, not a person. If the session ends, the ticket and the open connection are worth nothing: every step that matters asks again.
- Guests get one too. They may watch public rooms and nothing else. A staff session counts as a guest.
- Only the website's own address may open a connection. Before, another website could have tried with a visitor's cookie.

**The other way** is one own domain for both parts, for example `lusharena…` and `api.lusharena…`. It would also work, but not on `vercel.app`, and the rule about other websites would still be needed.

**Limits.** Tickets are in one process, like the rooms ([ADR 3](0003-multiplayer.md)). Both need shared storage before a second API server starts.
