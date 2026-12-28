# Testing report

## Ready for a demo link, 29 December 2026
Checked in Edge on this PC with throwaway databases. The real data was only opened for reading, signed out. In the online rehearsal all programs run in production mode, and the live server has another address than the website, so the sign-in cookie never reaches it.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 107 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge | 41 of 41 passed |
| Online rehearsal | 5 of 5 passed |
| Two players finish a match in online mode, also after a cut connection | Works, with a new ticket |
| Guest | May watch a public room and is asked to sign in for the rest |

**Attempts that must fail, and do**

| Attempt | Result |
| --- | --- |
| Open a live connection without a ticket, with an old one, with one used before, or with only the sign-in cookie | Refused |
| Open it from another website | Refused |
| Keep playing after the session was ended on another device | Refused, and signing out closes the connection at once |
| Call the API directly in online mode | "direct", except for the page that says it is alive |
| Invent a visitor address, with or without a wrong secret | Ignored. The real address is in the security record |
| Find the shared secret in any page, answer, header or file that a browser gets | Not there |
| Open the portal with only a password in online mode | Not possible |
| Use an authenticator code twice, or guess many | Refused |
| Switch off two-step sign-in as staff, or reset your own in the portal | Refused |
| Make demo accounts in a project with real accounts, or without `.env.demo` | Stops, nothing changed |

**Found and fixed:**
- The question part of the demo command stopped after the first account when answers arrived quickly.
- The arrow key could have shown a password typed before. It can't any more.
- After signing out on another device, an open page did not come back to the live connection until it was loaded again.

**Not tested:** Vercel and the server host themselves, among them that Vercel passes the two private headers on to the API and never to a browser. This is the first check after the upload, step 11 in [deployment.md](deployment.md). Also not tested: a real authenticator app on a phone (the codes were calculated in the test), Safari, Firefox, real phones and screen readers.

## One look for website, player area, games and portal, 28 December 2026
Checked in Edge on this PC with a throwaway copy. Phone and tablet sizes were simulated. The real data was only opened for reading, signed out.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 83 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge | 41 of 41 passed, 16 of them new |
| Accessibility scan (WCAG 2.2 A and AA) and sideways scrolling at 360 px, light and dark: 14 website pages, 24 player pages, 5 signed-out pages, all 42 modules of the portal | 0 violations, no sideways scrolling |
| Headers of website and lobby at 15 widths from 360 to 768 px, both languages, visitor and player | Everything fits |
| Six games played to the end while signed in | All finished and "Checked by the server" |
| Six games on a phone size in Arabic, as a guest | Start, field and controls are right |
| Two players: private room with rematch, quick match with a reload in the middle | Work |
| Website, player area, portal and API opened at the same moment, three times | All answered |
| Production build of website and portal | Works |

**First screen of the website, 1440 px, production build on this PC**

| | Measured | Limit |
| --- | --- | --- |
| Pictures | 445 KB | 600 KB |
| Program, compressed | 174 KB (276 before) | 200 KB |
| Layout movement | 0.000 | 0.1 |
| Largest picture visible | 1.0 s | 2.5 s |

**Found and fixed:**
- Headlines jumped while the font loaded, up to 0.13. A stand-in font of the same width now holds the lines.
- The website loaded the menus, messages and data layer of the player area.
- In Arabic the player header was 5 px too wide at 390 px, and the website header at 430 px.
- A page could fail with "did not load" when the API closed a quiet connection at the moment of a request. The API now keeps connections longer than the sites do, and a broken read is repeated once.
- One hidden picture was fetched on every website page.
- Sample accounts with published passwords could have loaded on an online host. They now never do.

**Not tested:** real phones, Safari, Firefox, a real screen reader, a phone network, a match between two players on Supabase, and anything on Vercel or another host.

## Phase 2D, live characters of concept A, 28 December 2026
Checked in Edge on this PC. Phone and tablet sizes were simulated. Previews only, so the tests of the running application were not repeated.

| Check | Result |
| --- | --- |
| Overview, concepts and three game pages, English and Arabic, eight sizes from 320 to 1920 px, with the accessibility scan (WCAG 2.2 A and AA), 112 views. Concept A again at the end, 16 views | No sideways scrolling, no missing pictures, no browser errors, no accessibility fault |
| Introduction pages of all 19 games, both languages, 76 views | All open |
| All six characters on the page: standing, wave, walk, cheer, turned by hand | Clean, compared with the approved pictures from the front, the side and the back |
| Many starts of the five people, with pictures in quick succession | No broken picture after the correction below |
| Seven quick clicks from one character to the next | The last one stays, only one 3D view exists |
| Language switched six times | Two 3D views alive, none left behind |
| Pause button | Nothing changes on the page. The slider still turns a character |
| Reduced motion | The still picture stays, no 3D is loaded |
| Model file missing | The still picture stays and can be turned |
| Slow connection, simulated, about 1.6 Mbit per second | The picture is there after 2 to 3 seconds, the live character after about 12 to 15 |
| Keyboard only, both languages | All stops visible with a ring |
| Real size | 1.91 to 1.96 m with hair or helmet. Feet at most 1.3 cm under the floor, at rest 0.7 cm |
| File limits: 1.5 MB, 40,000 triangles, 60 bones | Kept: at most 1,290 KB, 39,935 triangles, 59 bones |

**Smoothness** (graphics chip in its power-saving state): 80 pictures a second at rest, about 90 while walking in, 50 to 60 in a fast scroll through the page while two characters start. With the processor slowed down four times on a phone size: 65, 43 and 25.

**Loaded at the start:** no 3D model. 1.4 MB on a computer and 1.2 MB on a phone before compression, 0.55 and 0.35 MB of it pictures. A character is loaded when its section comes near.

**Found and fixed:**
- The page stood still for almost two seconds when the first character started. Now the longest stop is about 0.2 seconds.
- Stretched triangles for a moment while a character turned in. The clock of a busy browser can step back. The page now ignores that.
- Changing the language while a character was loading left a 3D view behind and caused an error.
- PIXEL's leg came through the coat while walking, and the pens sank into the pocket.
- Torn edges on BLAZE's shirt, grey spots on RAIDEN's shoulders, shoe tips under the floor.

**Not tested:** real phones, Safari, Firefox, screen readers, weak graphics cards.

## Phase 2B, redrawn concept A, 28 December 2026
Checked in Edge on this PC. Phone and tablet sizes were simulated. Previews only, so the tests of the running application were not repeated.

| Check | Result |
| --- | --- |
| Overview, concepts and three game pages, English and Arabic, at 320, 360, 390, 768, 1024, 1440 and 1920 px (98 views). The redrawn pages also in an almost square window, 808 × 900 | No sideways scrolling, no cut text, no missing pictures, no browser errors |
| Accessibility scan (WCAG 2.2 A and AA) at 390 and 1440 px | One message: the hint "Scroll to walk in" while it fades out. It is decoration and hidden from screen readers |
| Introduction pages of all 19 games, both languages, 360 and 1440 px (76 views) | All open. Six offer Play, 13 say Coming soon |
| Text on pictures and colours, measured | Enough contrast. Outlined words are read by their dark or white outline |
| Keyboard only, both languages | 98 stops, all visible with a ring. Menu, LUX, turning a character and Escape work |
| Pause button | Hero, rings, toys and LUX stand still, also after loading the page again. Scrolling and answers still work |
| Reduced motion | The page stands still from the start and shows everything |
| Smoothness while scrolling | About 120 pictures a second. With the processor slowed down four times, 60 or more. One short stop of about 0.2 to 0.3 seconds when live LUX loads |
| Code typed into LUX's question field | Is not run |

**Loaded at the start:** 548 KB of pictures on a computer and 346 KB on a phone, both under the goal of 600 KB. Before, it was 1.3 MB and 0.7 MB. Scripts are 715 KB before compression, most of it Three.js, which loads after the page is visible.

**Found and fixed:** sideways scrolling from the big word in the footer, the character standing over the text in Arabic, grey specks on the edges of the 3D toys, a cropped team on tablets, the hero covering the text in almost square windows.

**Not tested:** real phones, Safari, Firefox, screen readers, slow connections, weak graphics cards.

## Phase 2A, concepts for the public website, 28 December 2026
Checked in Edge on this PC. Phone and tablet sizes were simulated. These are previews, so the tests of the running application were not repeated. Its code was not changed.

| Check | Result |
| --- | --- |
| Overview, three concepts and three game pages, English and Arabic, at 320, 360, 390, 768, 1024, 1440 and 1920 px (98 views) | No sideways scrolling, no cut text, no missing pictures, no browser errors, one main heading each |
| Accessibility scan (WCAG 2.2 A and AA) of the same pages at 390 and 1440 px | No fault |
| Introduction pages of all 19 games, both languages, at 360 and 1440 px (76 views) | All open. Six offer Play, 13 say Coming soon and offer none |
| Text on pictures, measured against the picture behind it, 24 views after the fixes | Every text reaches the needed contrast |
| Keyboard only, all three concepts, both languages | Every stop is visible and has a ring. Menu, LUX, turning a character, character file and Escape work |
| Reduced motion | The gate stands still, LUX doesn't move. The Pause button stops LUX too |
| Code typed into LUX's question field | Is not run |

**Found and fixed:** white text was too weak on the orange of Basket Clash and on several pictures in concept C and the game pages. Characters disappeared under the shade on tablets. Concept C loaded 1.6 MB of pictures on a phone, now 0.3 MB.

**Loaded at the start, before scrolling:**

| | Pictures, computer | Pictures, phone | Script and LUX |
| --- | --- | --- | --- |
| Concept A | 1.3 MB | 0.7 MB | 54 KB |
| Concept B | 0.4 MB | 0.3 MB | 54 KB, then about 640 KB compressed for LUX |
| Concept C | 0.8 MB | 0.3 MB | 53 KB |

The goal in [public-website-requirements.md](public-website-requirements.md) is 600 KB of pictures. A misses it on both sizes and C on a computer. That has to be solved when the chosen concept is built.

**Not tested:** real phones, Safari, Firefox, screen readers, slow connections, weak graphics cards.

## Phase 2F, admin portal, 26 December 2026
Checked in Edge on this PC with sample data and sample staff accounts, and then with the real Super Admin account on the live data. Phone and tablet sizes were simulated, not tried on real devices. Nothing was changed in the live data.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 86 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge, both themes | 25 of 25 passed, 4 of them new. Two older ones now check more |
| All 42 modules at 360 and 430 px, 768, 1024, 1440 and 1920 px, in light or dark, 1440 in both. A walk through the main tasks also at 390 px | Every module opens, no browser errors, no sideways scrolling, one main heading on each |
| Accessibility scan (WCAG 2.2 A and AA), all 42 modules and 12 dialogs and views, both themes | No fault in the pages, forms, tickets or the module list. One message while a filter menu is open, explained in [known-issues.md](known-issues.md) |
| All 13 roles, all 42 modules | The menu shows exactly what the role may open, and the server gives the same answer for each module |
| Permissions of the 13 roles | Unchanged. The table in [roles-permissions.md](roles-permissions.md) is generated from the code and came out the same |
| Filters, dates, sorting, export, adding, editing, deleting, points with a reason, suspending several players with a reason, tickets, roles, undo | Worked |
| Closing a room with a reason | Worked, also from the keyboard. Without a reason it is refused, and the entry is in the audit log |
| Verified match results | No button edits or deletes them, and the server refuses it too |
| Chart colours, light and dark | Pass the check for colour-vision deficiency |

### With the real Super Admin account
The owner signed in, and the portal was then only read: no saving, no actions, no export. The audit log had the same entries before and after.

| Check | Result |
| --- | --- |
| Sign-in and rights | Works, all modules are open to this role. It took two sign-ins, see below |
| All 42 modules on the live data, 1440 and 390 px | Every module opens in about a second, no browser errors, no sideways scrolling |
| Details and history of a record | Right, including a decision made earlier in the portal |
| Audit logs, security events, system health | Right. Health shows Supabase, and a database reply of about 130 ms to Ireland |

**Found on the live data and fixed:**
- **Signing in took two tries.** The first one worked, but the portal still remembered that nobody was signed in and showed the sign-in page again. A new test signs in on the page. It fails on the old code and passes now.
- Pages said "Includes demo data" although this project has none.
- "Matches by game" also counted a match that was never finished, so it didn't add up to the number above it.
- The table of returning players showed 0% for days that have not passed yet. It now shows a dash.
- Points records written in the same moment were in the wrong order.
- Games nobody finished showed a score of 0, and Profit and loss advised a wider date range that this page doesn't have.
- The audit log now uses the names of the modules from the menu.

**Found and fixed before that, with sample data:**
- Two quick clicks in a filter kept only the second one.
- Support staff landed on "Your role can't open Executive dashboard" after signing in. They now start at a page they may open.
- After a failed save the cursor stayed on the button. It now goes to the field that needs attention.
- A form or a reply could be closed by accident, and the typed text was gone.
- Some records showed internal codes such as `age_declaration` instead of words.
- The red "Suspend" button had too little contrast on the bar for selected rows.

**Not tested:** changes, actions and exports on the live data, two-step sign-in in the new design, real phones, Safari, Firefox and screen readers.

## Phase 2E, player pages and match screen, 26 December 2026
Checked in Edge on this PC with sample data. Phone and tablet sizes were simulated, not tried on real devices. No account, match or banner was added to the live data.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 84 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge, both themes | 21 of 21 passed, 2 of them new. After one last correction the 10 home, match and game tests ran again and passed |
| All player pages, 304 views: 28 pages signed in and 10 as a visitor, 2 languages, 2 themes, widths 1280, 768, 390 and 360 | 0 accessibility faults (WCAG 2.2 A and AA), no sideways scrolling, one main heading on each page, no browser errors |
| 18 pages at 320 px, 2 languages | No sideways scrolling after two corrections |
| Text on pictures and coloured areas, 300 views | Two faults found and fixed. Titles need 3.0 and small text 4.5 |
| Solo rounds, all six games | Played to the result |
| Two players, all six games | Played to the result. XO Clash also with the question before leaving, a rematch and a forfeit |
| Three players in one room, one of them in Arabic on a phone size | Played to the result |
| Spectator, full screen, a player who loses the connection and comes back, a player who doesn't | Worked |
| Pictures loaded on the home page before scrolling | Phone 348 KB, desktop 401 to 420 KB. The limit is 600 KB |

**Found and fixed:**
- Game boards were taller than the window on computers.
- A draw showed places 1 and 2. Players with the same result now share a place.
- On a phone, someone writing in the chat missed the start of the match. The page now goes to the match by itself.
- On the multiplayer page, unselected games were too pale in the light theme, and the tick covered part of a title.
- A long country name was too weak on the picture of a phone-size profile.
- At 320 px the header and the friends page were wider than the screen.
- Spectators saw the number of players where the round belongs.

**Seen once:** a player who opened a room link got "The live connection dropped" for a moment and was then in the room. Twelve more tries did not show it. The page now also tries again by itself.

**Not tested:** four players in one room, matches on Supabase, real phones, Safari, Firefox and screen readers. The sound and the music were not listened to.

## Phase 2D, covers, LUSH Bot and banners, 26 December 2026
Checked in Edge on this PC, on a production build with sample data. Phone and tablet sizes were simulated, not tried on real devices. No banner was added or changed in the live data.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 84 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge, both themes | 19 of 19 passed, 1 of them new. In the full run the new one failed because of a mistake in the test itself. It passed after the correction, when the three home page tests ran again |
| All six campaigns as main banner and as strip, 120 views: 2 languages, 10 widths from 360 to 1920 | Right picture for the size and language, no text cut off, no sideways scrolling |
| Text contrast on those banners, measured on the pictures | Large titles 3.7 or better (3.0 needed), small text 5.2 or better (4.5 needed) |
| Accessibility scan with campaign banners, WCAG 2.2 A and AA, 24 views | 0 violations |
| Home page with the live content, 24 views: 2 languages, 2 themes, widths 360 to 1920 | No broken picture, no cut-off title, no sideways scrolling |
| Contrast of the titles on all 19 covers | 3.2 or better (3.0 needed) |
| Pictures loaded before scrolling | Phone 348 KB, desktop 402 to 420 KB. The limit is 600 KB |

**Found and fixed:** On tablets and small desktop windows the banner text ran into the artwork, at 1100 px also on the welcome banner of phase 2C. All widths from 768 to 1439 px now use the compact picture. On very wide screens the top and bottom of the scenes were cut off. The title of Survival Run was too weak on its first cover.

**Not measured again:** the loading times below. The home page now loads about 100 KB more pictures than when they were taken.

## Phase 2C, home page and design system, 26 December 2026
Checked in Edge on this PC, on a production build with sample data. Phone and tablet sizes were simulated, not tried on real devices.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 84 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge, both themes | 18 of 18 passed, 2 of them new |
| Home page, 56 views: visitor and Elite player, 2 languages, 2 themes, widths 360 to 1920 | No sideways scrolling, nothing cut off, no errors |
| Accessibility scan of the home page, WCAG 2.2 A and AA, 24 views | 0 violations |
| All player pages, 310 views, widths 360 to 1440 | No sideways scrolling |
| Admin portal, two pages looked at, all scanned pages in the browser tests | No fault found |

**Found and fixed:** "Tournaments" was cut off in the phone bar at 360 px. The games and settings pages scrolled 4 px sideways on phones because of the new page margin.

### Loading speed of the home page
The middle one of five runs. The database was on this PC, so a real visitor also waits for the network and the server.

| | Desktop | Phone, slowed to 1.6 Mbit/s and a 4 times slower processor |
| --- | --- | --- |
| Main picture visible | 0.20 s | 1.6 s |
| Layout movement (good is under 0.1) | 0.0003 | 0.001 |
| Pictures loaded | 312 KB | 278 KB |
| Scripts | 287 KB | 287 KB |

### Before and after

| | 0.1.0 | Now |
| --- | --- | --- |
| Playable games on the first screen, 1440 × 900 | 0 | 6 |
| Page height, desktop | 5,895 px | 1,803 px |
| Page height, phone (390 px) | 8,275 px | 2,491 px |

## Baseline for 0.2.0, 25 December 2026
Commit `215b797`, tag `v0.1.0-baseline`. Every later phase is compared with this.

| Check | Result |
| --- | --- |
| Type checks, all packages | Clean |
| Unit and integration tests | 81 passed, 1 skipped (needs a separate PostgreSQL server) |
| Browser tests in Edge, both themes | 16 of 16 passed |
| Real Supabase connection check | All steps passed |
| Known vulnerabilities (`npm audit`, runtime packages) | 0 |

How to run them is in [testing.md](testing.md).

## Design previews
Checked in Edge on this PC on 25 December 2026. Phone and tablet sizes were simulated in the browser, not tried on real devices.

| Check | Result |
| --- | --- |
| 84 views: 3 directions, 2 languages, 2 themes, widths 360, 390, 430, 768, 1024, 1440 and 1920 | Nothing cut off, no sideways scrolling |
| Automated accessibility scan, WCAG 2.2 A and AA, 24 views | 0 violations |
| Title contrast, measured on the pictures | A: 5.1 or better. B: 4.0. C: 3.5. Large titles need 3.0, A's small ones 4.5 |
| Category filter, row arrows in both reading directions, sidebar, theme and language switches | Work |
| Playable games on the first screen at 1440 × 900 | 6 of 6 in all three (0 today) |
| All pictures of the previews together | 59 files, 1.2 MB |

After this phase, type checks were clean and 81 unit and integration tests passed (1 skipped). The browser tests were not repeated, because no application code changed.

## Not tested
A match between two players on Supabase. The portal signed in as the real Super Admin. Real phones, Safari, Firefox and screen readers. Many players at once. Loading speed over the internet. Unity and Blender, which are not installed. The new campaign scenes with a banner made in the live admin portal.
