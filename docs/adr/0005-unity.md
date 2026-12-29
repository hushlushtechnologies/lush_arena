# 5. Unity runs beside the site, not inside it

**Status.** Proposed on 25 December 2026. Not accepted, not built, not tested.

**Context.** NEXORA HUNT and NEXORA ESCAPE need 3D worlds with four live players. The other games run well on Phaser and React.

**Proposal.** Unity 6 with URP and C#, built for the web, for these two games only. Each game is a separate download opened by its game page. The API stays in charge of rooms, tickets, allowed moves and results, over the existing Socket.IO service.

**Not chosen.** Moving all games to Unity: larger downloads and a rewrite of tested games. React Three Fiber for these games: possible, but tools for levels, lighting and characters are weaker.

**Risks.** Download size, weak phones, licence limits, and rooms that end when the API restarts ([ADR 3](0003-multiplayer.md)).

**Decide after** the test scene in [unity-integration.md](../unity-integration.md) has been measured on real phones.
