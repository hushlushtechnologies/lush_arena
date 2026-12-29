# Asset list

Every picture and 3D file the website and the player area have since 28 December 2026. They are in `apps/web/public/art/v1`: 208 files, 11.7 MB together. A page loads only the few it shows.

**The same for all files on this page**
- **Source:** scenes made for this project in Blender 5.3.1 by the scripts in [design/v0.2.0/art-source/blender](../design/v0.2.0/art-source/blender/README.md), rendered on this PC. LUX and some toys started as code scenes in [design/v0.2.0/art-source](../design/v0.2.0/art-source).
- **From outside:** only the bodies of the human figures and NITRO start from Blender Studio's Human Base Meshes 1.4.1 (CC0, no conditions). Faces, hair, clothes, equipment and everything else were made for this project. No outside texture, photo, logo or movement was used.
- **Author:** Hush Lush Technologies. The scenes were written with Claude Code.
- **Licence:** owned by the project, not free for others to use.
- **Version:** browsers keep these files for a year, so a changed picture goes into a new folder (`v2`) and never replaces an old file.

## Files

| What | Files | Size of one | Together | Used for |
| --- | --- | --- | --- | --- |
| The hero with LUX, `hero-760`, `hero-1200`, and its depth picture | 3 | 2.3 KB to 99 KB | 153 KB | First screen of the website |
| The world, wide and tall, `world-…`, `world-tall-…` | 4 | 20 KB to 54 KB | 141 KB | Website, welcome banner, sign-in pages |
| Worlds of HUNT, ESCAPE and CLASH, wide `p-…` and tall `pt-…` | 12 | 13 KB to 82 KB | 482 KB | Website, covers and banners of the three Nexora Originals |
| Full figures, `f-…`, 600 and 1100 px high | 12 | 25 KB to 95 KB | 526 KB | Six characters on the website, banners, covers, sign-in |
| Portraits, `h-…`, 240 and 480 px | 12 | 9.1 KB to 34 KB | 222 KB | Choice of characters, small cards |
| Toys, `i-…`, 220 and 440 px | 46 | 5.4 KB to 34 KB | 614 KB | One for each game, and for categories, plans and points |
| LUX in eleven poses, `lux-…` | 11 | 26 KB to 31 KB | 319 KB | Empty pages, errors, results, first steps |
| Each character from 16 sides, `turn/…` | 96 | 25 KB to 58 KB | 3.6 MB | Turning by hand where live 3D can't run |
| Movable characters, `models/….glb` | 6 | 659 KB to 1.3 MB | 5.6 MB | Live 3D on the website, one at a time |
| Real rounds of the six playable games, `screens/…`, 1160 × 804 | 6 | 16 KB to 39 KB | 139 KB | Introduction pages. Taken from the running games, not drawn |

The admin portal has its own copy of one picture: `apps/admin/public/art/lux-wave.webp` (31 KB).

The colour of each game and of each character, and which toy belongs to which game, are in `apps/web/src/lib/art.ts`.

## Older pictures
The black and gold covers, banners and LUSH Bot poses of phases 2C to 2E were removed from the application on 28 December 2026. They are in the Git history up to commit `d12f6a9`, and their sources are in [design/v0.2.0](../design/v0.2.0).

## Social pictures
Not part of the site. Six campaigns in three sizes, 18 JPEG files, in [design/v0.2.0/social](../design/v0.2.0/social): square 1080 × 1080, story 1080 × 1920 and link preview 1200 × 630. They have no text, so a post can carry its own in any language.

They still show the older look.

## Logo files
Made by `design/brand/build.mjs` from the owner's original in the same folder.

| File | Size | Used in |
| --- | --- | --- |
| `packages/ui/src/logo/wide-…`, `full-…`, `mark-…`, each for light and dark | 28 to 51 KB before compression | Website, player area, portal |
| `packages/ui/src/logo/name-ice.svg` | 1.5 KB | Large pale name at the foot of the website |
| `icon.svg` of website and portal, `apple-icon.png` | 28 KB, 180 × 180 | Browser tab, home screen of a phone |
| `opengraph-image.jpg` | 1200 × 630 | Picture beside a shared link |

## Drawn in code
The logo is the owner's own drawing in the colours of the website, see [design-system.md](design-system.md#logo). Avatars and playing pieces are original SVG drawings in `packages/ui` and in the package of each game. The interface icons are Lucide (ISC licence). The fonts are Archivo and Alexandria (SIL Open Font Licence, texts in `packages/ui/src/fonts/LICENSES.txt`).
