# Blender production pipeline

**State, 28 December 2026: Blender 5.3.1 is installed, with the owner's yes. The six characters exist as Blender scenes and as pictures for concept A. There is no movable version for the website or Unity yet, except the earlier LUX.**

## What was made
| | |
| --- | --- |
| Scenes | Six characters and one world, in `design/v0.2.0/art-source/blender/scenes`. 42 MB, only on this PC and not in Git |
| Scripts | Everything is written in Python and can be made again: [art-source/blender](../design/v0.2.0/art-source/blender/README.md) |
| Starting point | Bodies of the four human figures and NITRO come from the free [Human Base Meshes](https://www.blender.org/download/demo-files/) of Blender Studio (CC0, free for any use). Faces, proportions, hair, clothes and equipment were reshaped or made for this project |
| Pictures | Full figure, portrait, 16 views each, hero, three game worlds, 23 game icons |

**Honest limit:** much stronger than the figures made in code, but not film quality. Skin, cloth folds, hands and hair of a professional character artist would still be a clear step up.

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
| Faces, hair, cloth, hands of RAIDEN, NOVA, BLAZE and PIXEL | Done as a first version, see above | **Needed for film quality** |
| Skeleton and weights | Simple ones with Rigify | Needed for good shoulders and faces |
| Movement | Robot, simple loops | Needed for human walking, talking, acting |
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

Order: **LUX first**, from start to finish. It proves the whole chain before money goes into five more.

## Two versions of each character

| | Cinematic | Real time, website | Real time, Unity |
| --- | --- | --- | --- |
| Use | Banners, posters, video | LUX, character page | HUNT, ESCAPE |
| Triangles | No fixed limit | Up to 40,000 | Up to 25,000 |
| Textures | 4K | One set of 1K, compressed as KTX2 | One set of 2K |
| Bones | Full face | Up to 60 | Up to 60 |
| File | `.blend`, PNG | `.glb` with Meshopt, up to 1.5 MB | `.fbx` |

**Meshopt instead of Draco:** it also shrinks movement and unpacks faster. Both are never needed together.

## Movement clips
Idle, walk, run, greet, wave, think, talk, point, jump, celebrate, win, lose, plus one clip per game. 30 pictures a second. Loops start and end in the same pose. Names: `lux_wave_v01`.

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
