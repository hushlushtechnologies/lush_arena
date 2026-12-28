# Characters, places and icons in Blender

Everything on concept A that looks three-dimensional comes from here, written in Python. **Made with Blender 5.3.1 on Windows.** It needs a graphics card. `bl.sh` runs Blender without a window (Git Bash) and expects it in the normal install folder.

**To look at a character:** open a file from `scenes` in Blender. The light, movable figures are in `scenes/moving`. That folder is 50 MB, exists only on this PC and is not in Git. The scripts can make it again.

| File | What it does |
| --- | --- |
| `slim.blend` | Heads and bodies to start from. A small selection of [Human Base Meshes](https://www.blender.org/download/demo-files/) 1.4.1 by Blender Studio, licence CC0 |
| `body.py`, `parts.py`, `rig.py`, `wear.py`, `gear.py`, `mats.py`, `hero.py` | Shared: proportions, face, hair, skeleton and pose, clothes, equipment, materials |
| `rayan.py`, `rayan2.py` | RAIDEN. "rayan" is only the working name in the files |
| `nova.py`, `blaze.py`, `pixel.py`, `nitro.py` | The others |
| `lux.py` | LUX, from the website model `lux.glb` in new colours |
| `toys.py`, `icons.py`, `places.py` | Game icons, the world, HUNT, ESCAPE, CLASH |
| `studio.py`, `art.py`, `final.py`, `depth.py` | Light, camera, full figure, portrait, 16 views, depth picture |
| `dep.mjs`, `webp.mjs` | Pictures for the website |
| `turn.py`, `live.py`, `clips.py` | From the detailed figure to a light one with a skeleton, a face that can change, and four movements |
| `coat.py` | How PIXEL's coat hangs on the legs |
| `bake.py`, `pack.py`, `mend.py`, `tex.mjs` | Paints one set of pictures for the light figure and repairs small spots |
| `export.py`, `squeeze.py` | Writes the small `.glb` file for the website |
| `lowview.py`, `clipview.py`, `zoom.py` | Quick pictures to check the light figure, a pose or a detail |

## Make a character again
```
bash bl.sh slim.blend nova.py
bash bl.sh nova2.blend art.py nova
```
RAIDEN takes two steps: `slim.blend rayan.py`, then `rayan1.blend rayan2.py`. LUX: `- lux.py`. A character takes about half a minute to build, its pictures several minutes. Pictures land in `r`, then `node webp.mjs` writes the website files.

## Make a movable model again
```
bash live.sh nova
bash all.sh nova
```
The first line takes one to two minutes, the second three to ten. The result is `../../public-website/models/nova.glb`. It needs the scene from the step before (`nova2.blend`, here or in `scenes`), because the thing in the hand comes from there. Use `rayan` for RAIDEN. LUX has no skeleton and moves in the code of the page.
