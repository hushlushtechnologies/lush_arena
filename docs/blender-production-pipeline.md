# Blender production pipeline

**State, 28 December 2026: the owner approved the six characters today. All six now exist as movable 3D models for the website and are live on the preview of concept A. There is no version for Unity yet.**

## What was made
| | |
| --- | --- |
| Scenes | Six characters and one world, and the movable figures in the subfolder `moving`, in `design/v0.2.0/art-source/blender/scenes`. 50 MB, only on this PC and not in Git |
| Scripts | Everything is written in Python and can be made again: [art-source/blender](../design/v0.2.0/art-source/blender/README.md) |
| Starting point | Bodies of the four human figures and NITRO come from the free [Human Base Meshes](https://www.blender.org/download/demo-files/) of Blender Studio (CC0, free for any use). Faces, proportions, hair, clothes and equipment were reshaped or made for this project |
| Pictures | Full figure, portrait, 16 views each, hero, three game worlds, 23 game icons |
| Movable models | Six `.glb` files in [public-website/models](../design/v0.2.0/public-website/models), see the next table |

| | File | Triangles | Bones | Movements |
| --- | --- | --- | --- | --- |
| RAIDEN | 1,290 KB | 39,935 | 59 | Idle, wave, walk, cheer |
| NOVA | 1,041 KB | 34,796 | 52 | Idle, wave, walk, cheer |
| BLAZE | 958 KB | 38,464 | 52 | Idle, wave, walk, cheer |
| PIXEL | 972 KB | 35,994 | 52 | Idle, wave, walk, cheer |
| NITRO | 817 KB | 25,518 | 51 | Idle, wave, walk, cheer |
| LUX | 659 KB | 34,847 | Solid parts, no skeleton | The same four, written in code |

All are inside the limits below. The five people also blink, smile, open the mouth and raise their eyebrows.

**Honest limit:** much stronger than the figures made in code, but not film quality. Skin, cloth folds, hands and hair of a professional character artist would still be a clear step up. The same goes for the movements: they are written as poses, not acted by a person.

## What this PC has

| Tool | State |
| --- | --- |
| Blender 5.3.1 | Installed on 28 December 2026 |
| Unity, Substance Painter, After Effects | Not installed |
| Photoshop 2026, Illustrator 2026, Figma | Installed |
| Graphics card | RTX 4050 Laptop, good enough for modelling and still pictures |
| Memory | 16 GB. Enough for one character at a time |
| Free space | 85 GB on C, 129 GB on D |

## Version
**Blender 5.3.1.** The first proposal was 5.2 LTS, which has longer support. The scenes are made by scripts, so they can be built again if we change the version. Decide this before an artist starts to work in the files.

## Who does what

| Work | Me, with scripts | A 3D artist |
| --- | --- | --- |
| Hard surfaces: LUX, props, trophies, boards, blocks | Yes | Better detail |
| Rooms and buildings from parts | Yes | Better composition |
| Faces, hair, cloth, hands of RAIDEN, NOVA, BLAZE and PIXEL | Done, see above | **Needed for film quality** |
| Skeleton and weights | Done for the website, 51 to 59 bones, made by script | Needed for close-ups of shoulders and faces |
| Movement | Done: idle, wave, walk, cheer | Needed for natural walking, talking, acting |
| Light, cameras, rendering, sizes, export, checks | Yes, repeatable | – |

For the last step in quality on the human characters I suggest one freelance character artist, with the concept pictures and the [character bible](character-bible.md) as the brief.

## Steps for one character

| # | Step | Result | Your yes? |
| --- | --- | --- | --- |
| 1–2 | Research and sketches | Three outlines | Yes |
| 3 | Turnaround | Front, back, left, right, three-quarter | Yes |
| 4 | High-detail sculpt | `.blend` | Yes |
| 5–6 | Clean low-detail mesh, unwrapped | `.blend` | – |
| 7–8 | Textures and materials | Colour, roughness, metal, normal | Yes |
| 9–10 | Skeleton and face | Test poses | – |
| 11 | Movement | Clips, see below | Yes |
| 12–13 | Light and renders | PNG with transparent background | – |
| 14–15 | Smaller versions and export | `.glb`, `.fbx`, WebP | – |
| 16 | In the site or in Unity | Checked on real devices | Yes |

Steps 1 to 14 and the website part of 15 and 16 are done for all six. Left: `.fbx` for Unity and a check on real phones.

## Two versions of each character

| | Cinematic | Real time, website | Real time, Unity |
| --- | --- | --- | --- |
| Use | Banners, posters, video | LUX, character page | HUNT, ESCAPE |
| Triangles | No fixed limit | Up to 40,000 | Up to 25,000 |
| Textures | 4K | One set as WebP: colour 2K, surface 1K, glow 512 | One set of 2K |
| Bones | Full face | Up to 60 | Up to 60 |
| File | `.blend`, PNG | `.glb` with Meshopt, up to 1.5 MB | `.fbx` |

**WebP instead of KTX2, a change to the first plan:** the files are smaller and the page needs no extra program to unpack them. The price is memory: about 35 MB on the graphics card for the one character that is shown. If real phones have trouble with that, we change to KTX2.

**Meshopt instead of Draco:** it also shrinks movement and unpacks faster. Both are never needed together.

## Movement clips
**Exist:** idle (4 seconds), wave (2.6), walk (1.1), cheer (2.4). **Planned:** all others of this list.

Idle, walk, run, greet, wave, think, talk, point, jump, celebrate, win, lose, plus one clip per game. 30 pictures a second. Loops start and end in the same pose. Names of single files: `lux_wave_v01`. Inside a `.glb` the movement is only called `wave`, so the page can use the same name for everyone.

## Views to deliver
Front, back, left, right, three-quarter, face close-up, full-body pose, material sheet. Always with the same camera and light, so characters can be compared.

## Folders and names
```
art/characters/lux/source/lux_v01.blend
art/characters/lux/textures/lux_body_color_v01.png
art/characters/lux/export/lux_web_v01.glb
art/characters/lux/export/lux_unity_v01.fbx
art/characters/lux/renders/lux_wave_front_v01.png
```
Source files are large. They stay out of normal Git and go to Git LFS or shared storage, which is a decision for you.

## Check before a file is accepted
Real size in metres, feet at zero, looking the right way, no hidden parts, limits kept, licence of every texture written down, opened once in the site or in Unity.

## The older picture tool
The covers and banners of the portal were made with the tool in [design/v0.2.0/art-source](../design/v0.2.0/art-source): shapes written in code and ray traced on this PC. Its limits are described in [3d-asset-pipeline.md](3d-asset-pipeline.md).

## Substance Painter and After Effects
Useful, not required. Blender can paint textures, and videos can be cut from rendered pictures. Buy them only if your artist asks for them.
