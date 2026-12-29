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
- Two-step sign-in is required for staff online. A setting can make it optional [during a review](deployment.md#codes-during-a-review). On this computer it is optional, and `STAFF_TWO_STEP=true` in `.env` turns the rule on. There are no printed backup codes: a lost phone needs a Super Admin or the command on the server.

## Website and characters
- LUX still wears the round sign of the first logo on the chest, and the gate in some pictures has the same shape. Changing it means making LUX and those pictures again in Blender.
- The name RAIDEN is used by several well-known games and must change before anything is published.
- The movable characters are lighter than their large pictures. Very close, small spots show under raised arms, BLAZE's shirt has a slightly darker patch at the lower back, and the edges of hair strands are simpler.
- When live characters start, the page stops for up to 0.2 seconds, on a slow computer up to about 0.4.
- The website was tested in Edge on this PC only, not on real phones, Safari or Firefox. If a device has no 3D, saves data or asks for less motion, the still picture stays.
- LUX answers with fixed rules. It understands moods, player numbers and game names, not free conversation.
- The text of the home page banner in the real database still describes an older page (item A5 in [pending-work.md](pending-work.md)).
- The 18 social pictures still show the older black and gold look.

## Technical
- Rooms, live tickets and limits are in one process's memory. Restarting the API cancels open matches.
- Starting a second solo match on the same account ends the first, including in another tab. Until then, a solo match someone walked away from stays "In progress" in the portal.
- Memory Clash and Reflex Battle seeds are on the player's device. See [ADR 4](adr/0004-replay-verification.md).
- A page that doesn't exist shows the not-found screen but answers with status 200, because the layout streams first. The public website answers correctly with 404.
- On a tall phone the basketball court is small, with empty space around it.
- While a filter or row menu of the portal is open, the automatic accessibility check reports hidden buttons behind it. The menu keeps the keyboard inside, so nobody can reach them. It comes from the menu library.
- The embedded database allows one API at a time. A second copy stops with a message.

## Content
- Legal documents are drafts and say so. The support email is a placeholder.
- Arabic was written with care but not reviewed by a native editor.
- The accessibility note on each game page is in English on the Arabic pages too. It comes from the game's data, which has no Arabic version of it yet.
- The open and closed countries are examples.
