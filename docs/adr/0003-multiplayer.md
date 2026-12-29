# 3. Rooms live in the API process

**Context.** The brief suggests evaluating Nakama.

**Decision.** Rooms, matchmaking and the XO referee are one NestJS service held in memory. Score games are deterministic: everyone gets the same seed, sends an input log, and the server replays it to compute the score.

**Limits.** A restart cancels open matches, and rooms can't be shared between two API processes. That is fine for launch-scale testing on one server.

**Revisit when** more than one API instance is needed, or a game needs a shared physics world (NEXORA HUNT). Then compare Nakama with Redis-backed Socket.IO.
