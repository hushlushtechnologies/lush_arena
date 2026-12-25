# 4. The server decides every score

**Decision.** A client never sends a score. It sends `[tick, ...input]` entries. The server runs the same rules with the same seed and records what comes out. It also compares simulated time with its own clock, so a sped-up client is rejected.

**What this doesn't stop.** A bot that plays well in real time. For Memory Clash and Reflex Battle the seed is on the player's device, so a modified client could read the answers. Suspiciously perfect runs are flagged for a person to review; nobody is punished automatically.
