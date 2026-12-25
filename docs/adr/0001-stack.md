# 1. Stack and shape of the repository

**Decision.** One npm workspace: `apps/web` (players), `apps/admin` (staff), `apps/api` (NestJS, REST and Socket.IO), `games/*` (one package for each game) and shared `packages/*`. PostgreSQL is the only store.

**Why.** Game rules must run in the browser and on the server from the same source, which a single TypeScript workspace makes simple. Admin is a separate app with its own cookie, so a fault in the player site can't open it.

**Left out on purpose.** Redis, BullMQ, Kubernetes and Nakama. One API process handles this phase; see [ADR 3](0003-multiplayer.md) for when that stops being true.
