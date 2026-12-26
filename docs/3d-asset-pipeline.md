# 3D asset pipeline

## Today
**No Blender, Unity, ffmpeg or Python is installed on this PC**, and nothing was installed for this phase. The preview pictures are real 3D renders made another way: the shapes are written in code, then ray traced in Microsoft Edge on the PC's graphics card (RTX 4050) with three.js 0.170 and three-gpu-pathtracer 0.0.23. The source is in [design/v0.2.0/art-source](../design/v0.2.0/art-source).

| Good for | Not good for |
| --- | --- |
| Covers, icons, banners, LUSH Bot, simple objects | People, faces, cloth, hair, moving characters, files an artist can edit |

It can export pictures only. It has **not** produced any `.blend`, `.fbx` or `.glb` file.

## Next: Blender
Blender is free and becomes the main tool for characters and for models used in Unity.

1. You approve the install. I use the current long-term support version from blender.org and tell you its exact name and size first.
2. LUSH Bot is rebuilt as an editable model with a skeleton, faces and three animations: idle, action, victory.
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
| Desktop hero / phone hero | 160 KB / 110 KB |
| Category icon | 16 KB |
| First screen, all pictures together | 600 KB |
| 3D model on the website | 1.5 MB and 40,000 triangles, loaded only when needed |
| Character in Unity | 25,000 triangles, 2 materials |

## 3D on the website
Pictures are the default. Live 3D (React Three Fiber) is used only where turning or moving something helps, such as LUSH Bot in the first steps and cosmetics in the shop. It loads after the page, always has a picture as a fallback, and stays still when the device asks for less motion.

## Asset list
Every file gets a line in [asset-list.md](asset-list.md) with name, version, source, licence, author, size and where it is used. The admin portal can show this list later. Nothing without a clear licence is published.

## Decision needed
**Who makes the people?** A 3D artist gives the best and most consistent result. Licensed models are faster. Image generators are quick, but the same person looks different each time, they give no 3D model, and they may cost credits. My suggestion: launch with LUSH Bot and objects, and hire an artist for characters 01 and 02 when LUSH HUNT starts.
