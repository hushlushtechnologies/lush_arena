# Testing report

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
A match between two players on Supabase. The portal signed in as the real Super Admin. Real phones, Safari, Firefox and screen readers. Many players at once. Loading speed over the internet. Unity and Blender, which are not installed.
