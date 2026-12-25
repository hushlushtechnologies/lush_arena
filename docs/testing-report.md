# Testing report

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
A match between two players on Supabase. The portal signed in as the real Super Admin. Real phones, Safari, Firefox and screen readers. Many players at once. Loading speed of a production build. Unity and Blender, which are not installed.
