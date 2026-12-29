# Unity integration

**State: planned. Unity is not installed and nothing has been tested.** Unity is used only for NEXORA HUNT, NEXORA ESCAPE and later 3D games. The site, the portal and the small games stay as they are. The proposed decision is in [ADR 5](adr/0005-unity.md).

> **Checked on 26 December 2026:** the newest long-term version is [Unity 6.7 LTS](https://unity.com/blog/unity-6.7-lts-is-now-available). Version 6.0 is [no longer supported](https://unity.com/releases/unity-6/support), and 6.3 LTS is supported until December 2027. **Proposal: 6.7 LTS.** The web version should use WebGL 2, which runs on more devices. WebGPU can follow. Order: NEXORA HUNT, then NEXORA ESCAPE. NEXORA CLASH is built without Unity.

## Before starting

| Step | Who |
| --- | --- |
| Approve the install of Unity Hub and a long-term support version of Unity 6 with the Web module | You |
| Create the Unity account and accept its terms | You |
| Confirm the licence. Unity Personal is free up to US$200,000 of revenue and funding in the last 12 months. Above that, Unity Pro is required. Work for a client counts the client's figures too | You |
| Free disk space: 131 GB on D: today, which is enough | Done |

## How it fits
1. The game page opens the Unity build from our own address, only after the player presses Play.
2. The page passes a short-lived match ticket to Unity. Unity never sees a password, a session or a Supabase key.
3. Unity sends moves to the API. The API decides what is allowed, who found what and who won.
4. Results use the existing match, points and history tables.

**Live connection.** Start with the existing Socket.IO service. Four players sending 10 to 15 small updates a second is a light load. Measure it from the Gulf to Ireland first. Compare Photon, Nakama and Unity Netcode only if the test shows a real problem.

## Test scene before the real games
One room, four moving capsules, one object to find. It must show:
- Loads in under 15 seconds on a normal connection, download under 30 MB
- At least 30 frames a second on a mid-range Android phone and an iPhone
- Reconnects after 10 seconds without a network
- The server refuses impossible moves

Unity lists Safari 15 and newer on iPhone and Chrome 58 and newer on Android as supported, but says weaker phones may struggle. If the test fails on phones, these two games are offered on computers first.

## NEXORA HUNT: rules to approve
One Keeper hides the treasure in a mansion. Three Hunters look for it.

| Question | Suggested rule |
| --- | --- |
| Length | 45 seconds to hide, 4 minutes to search, 4 rounds so everyone is Keeper once |
| What does the Keeper win? | 1 point for every 4 seconds the treasure stays hidden, up to 60 |
| What do Hunters win? | 60 points for finding it. 15 for a Hunter who was in the same room at that moment |
| Nobody finds it | The round goes to the Keeper with the full 60 points |
| Two Hunters at the same moment | The server's clock decides. Within 100 ms, both get the full points |
| Impossible hiding places | The Keeper can only choose places the server knows are reachable |
| A Hunter leaves | The round goes on. If the Keeper leaves before hiding, the server hides it |
| Stuck Hunters | A warmer or colder sound every 60 seconds |

## NEXORA ESCAPE: rules to approve
Four players escape from a prison. Two ways to build it:

| | Four equal rooms (suggested) | One shared prison |
| --- | --- | --- |
| Fairness | Same puzzles, same order for everyone | One player can block or follow another |
| Building | Simpler, less live traffic | Harder: shared doors, keys and hiding |
| Excitement | A race. You see the others' progress | Meeting each other |

Suggestion: four equal rooms first, with a live progress bar for everyone. A shared mode can follow.
