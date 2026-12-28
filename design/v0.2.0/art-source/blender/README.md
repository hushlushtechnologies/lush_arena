# Characters, places and icons in Blender

Everything on concept A that looks three-dimensional comes from here, written in Python. **Made with Blender 5.3.1 on Windows.** It needs a graphics card. `bl.sh` runs Blender without a window (Git Bash) and expects it in the normal install folder.

**To look at a character:** open a file from `scenes` in Blender. That folder is 42 MB, exists only on this PC and is not in Git. The scripts can make it again.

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

## Make a character again
```
bash bl.sh slim.blend nova.py
bash bl.sh nova2.blend art.py nova
```
RAIDEN takes two steps: `slim.blend rayan.py`, then `rayan1.blend rayan2.py`. LUX: `- lux.py`. A character takes about half a minute to build, its pictures several minutes. Pictures land in `r`, then `node webp.mjs` writes the website files.
