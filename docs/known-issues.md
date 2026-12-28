# Known issues and limits

## Not connected
Supabase Storage, Google, Apple and phone sign-in, SMS, Resend email, browser push, a payment provider, Sentry and PostHog. The screens say so instead of pretending.

**Supabase** holds the database and accounts ([steps](supabase-setup.md)). On 25 December 2026 the full check passed on the real project, and a first player registered and confirmed by code on the site. Solo games are saved there too. Matches between two players have not been tried on it yet. Codes reach only the local mailbox until an email provider is connected.

## Partial
- Avatars are chosen from a set. There is no photo upload, and tickets take no attachments.
- Tournaments are timed events with leaderboards. There are no brackets.
- The chat filter is a short starter list in English and Arabic. It needs a proper word list and moderators.
- Age is declared by the player. A staff member can review it, but no identity service checks it.
- A player can close their account, but there is no button to download their own data yet.
- The admin portal is in English only.
- Two-step sign-in is available to staff but not required.

## Redesign in progress
- The three public website concepts are previews. They are not connected to accounts. Concept A is chosen and its characters move. B and C show the old figures.
- The movable characters are lighter than their large pictures. Very close, small spots show under raised arms, BLAZE's shirt has a slightly darker patch at the lower back, and the edges of hair strands are simpler.
- When live characters start, the page stops for up to 0.2 seconds, on a slow computer up to about 0.4.
- The movable characters were tested in Edge on this PC only, not on real phones. If a device has no 3D, saves data or asks for less motion, the still picture stays.
- The name RAIDEN is used by several well-known games and must change before anything is published.
- LUSH Bot exists as pictures only. It doesn't move.
- The side promo of LUSH HUNT and the chest in its cover are from phase 2C. The new banner shows the chest in a warmer gold.

## Technical
- Rooms are in one process's memory. Restarting the API cancels open matches.
- Starting a second solo match on the same account ends the first, including in another tab. Until then, a solo match someone walked away from stays "In progress" in the portal.
- Memory Clash and Reflex Battle seeds are on the player's device. See [ADR 4](adr/0004-replay-verification.md).
- A page that doesn't exist shows the not-found screen but answers with status 200, because the layout streams first. Fix before search engines matter.
- On a tall phone the basketball court is small, with empty space around it.
- While a filter or row menu of the portal is open, the automatic accessibility check reports hidden buttons behind it. The menu keeps the keyboard inside, so nobody can reach them. It comes from the menu library.
- The embedded database allows one API at a time. A second copy stops with a message.

## Content
- Legal documents are drafts and say so. The support email is a placeholder.
- Arabic was written with care but not reviewed by a native editor.
- The accessibility note on each game page is in English on the Arabic pages too. It comes from the game's data, which has no Arabic version of it yet.
- The open and closed countries are examples.
