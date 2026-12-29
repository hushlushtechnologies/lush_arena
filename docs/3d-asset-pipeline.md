# 3D asset pipeline

> The plan for characters in Blender is in [blender-production-pipeline.md](blender-production-pipeline.md). Photoshop 2026, Illustrator 2026 and Figma are installed on this PC. The code method below also made the `.glb` file of LUX for the website (659 KB).

## Today
**New on 28 December 2026: Blender 5.3.1 is installed** and makes the characters, places and icons of concept A, now also five movable characters as `.glb` files. Unity and ffmpeg are not installed. The older pictures of the portal are real 3D renders made another way: the shapes are written in code, then ray traced in Microsoft Edge on the PC's graphics card (RTX 4050) with three.js 0.170 and three-gpu-pathtracer 0.0.23. The source is in [design/v0.2.0/art-source](../design/v0.2.0/art-source).

| Good for | Not good for |
| --- | --- |
| Covers, icons, banners, LUSH Bot, simple objects | People, faces, cloth, hair, moving characters, files an artist can edit |

**To make a picture again** (in `design/v0.2.0/art-source`, after `npm install`): `npm run watch` opens the renderer, then copy a job file such as `jobs-2d-banners.json` into `queue`. `npm run publish` turns the results into the files of the site and fails if one is empty or too large.

It draws in small tiles. A single long step makes Windows reset the graphics card, and every later picture comes out empty. That happened once in phase 2D.

Besides pictures it has produced one `.glb` file, LUX. `.blend` files and the other five `.glb` files come from Blender. No `.fbx` file exists yet.

## Next: Blender
Blender is free and becomes the main tool for characters and for models used in Unity.

1. Done: Blender is installed, the six characters exist as scenes and as movable models for the website.
2. Next: `.fbx` files for Unity, when Unity is installed. LUX has taken the place of LUSH Bot.
3. Repeated work (cameras, lights, sizes, file names, export) runs from Python scripts in the project, so every picture can be made again.
4. People are made by a 3D artist, or bought as models with a commercial licence and adapted. That is your decision, see below.

## Files

| File | Use | Kept in Git |
| --- | --- | --- |
| `.blend` | Original | Only with Git LFS, or in shared storage |
| `.fbx` | Unity | No, exported again when needed |
| `.glb` | 3D on the website | Yes, under the limits |
| PNG | Master picture | No |
| WebP and AVIF | Website | Yes |

Names: `type-name-version`, such as `cover-xo-clash-v1.webp` or `char-lush-bot-v2.glb`.

## Limits

| Item | Limit |
| --- | --- |
| Cover | 45 KB |
| Desktop banner | 160 KB |
| Phone banner, card | 60 KB |
| LUSH Bot pose | 40 KB |
| Category icon | 16 KB |
| First screen, all pictures together | 600 KB |
| 3D model on the website | 1.5 MB and 40,000 triangles, loaded only when needed |
| Character in Unity | 25,000 triangles, 2 materials |

## 3D on the website
Pictures are the default. Live 3D is used only where turning or moving something helps, such as the characters on the website and cosmetics in the shop. It loads after the page, always has a picture as a fallback, and stays still when the device asks for less motion.

## Asset list
Every file gets a line in [asset-list.md](asset-list.md) with name, version, source, licence, author, size and where it is used. The admin portal can show this list later. Nothing without a clear licence is published.

## Decision needed
**Who makes the people?** A 3D artist gives the best and most consistent result. Licensed models are faster. Image generators are quick, but the same person looks different each time, they give no 3D model, and they may cost credits. My suggestion: launch with LUSH Bot and objects, and hire an artist for characters 01 and 02 when NEXORA HUNT starts.
