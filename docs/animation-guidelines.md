# Animation guidelines

**Idea: things have weight.** Characters and objects lean, land and settle. Text and buttons stay calm.

## Which tool for what

| Tool | Decision | For |
| --- | --- | --- |
| CSS | **Main tool** | Hover, reveals, scroll movement, page details. No download |
| Motion 15 (the new name of Framer Motion) | **Keep.** Already in the player site | Changing cards, dialogs, lists, results. In concept A also the scroll walk, the characters and all springs |
| Three.js | **Add, for live 3D only** | The six characters, and the first screen of concept A: hero with depth, light rings, toys |
| React Three Fiber and Drei | Not now | Useful when several live scenes exist. One robot doesn't need them |
| GSAP and ScrollTrigger | **Not needed** | CSS and Motion cover the same. Its own free licence, not an open one |
| Rive | Not now | For flat vector characters. Ours are 3D |
| Phaser | Keep | Inside the games that use it |

Three tools, no overlap. Versions checked on 26 December 2026: three 0.188, React Three Fiber 9.8, GSAP 3.15.

## Speeds

| Name | Time | For |
| --- | --- | --- |
| Tap | 120 ms | Buttons, switches |
| Move | 240 ms | Cards, menus, tabs |
| Enter | 500 to 700 ms | A section or a character appears |
| Scene | 1,200 ms at most | Once per page, the opening |

Things that enter slow down at the end: `cubic-bezier(.2, .8, .2, 1)`. Things that leave are faster than things that arrive. Only position, size, turning and transparency move, so the page stays smooth.

## The list you asked for

| Movement | How |
| --- | --- |
| Hero entrance | One prepared moment per page. The page can be used during it |
| Character reveal | Rises 40 px and settles once |
| Idle | Live 3D: the character that is shown breathes, blinks and looks at the pointer. Pictures stand still |
| Wave, walk, cheer | A character waves once when it arrives. The three buttons below it start each movement again. Changing from one to the next takes about a third of a second |
| Artwork while scrolling | Two or three layers, at most 12% movement |
| Text and picture reveal | Once, on the way in. Never letter by letter in Arabic, because the letters join |
| Between sections | Colour changes, no jumps |
| Game card | Picture grows by 4%, the title stays |
| Choosing a character | Old one out in 160 ms, new one in with 320 ms |
| Page to page | A short fade. The cover may move to its new place |
| Button | Goes down 1 px when pressed |
| LUX | See [ai-companion-architecture.md](ai-companion-architecture.md) |
| Game preview | Real recordings only. Silent, starts on request |

## Rules
1. The page scrolls normally. Nothing takes over the wheel.
2. **Reduce motion** on the device: no scroll movement, no loops, only short fades. LUX is a still picture.
3. Everything is readable without JavaScript and in browsers without scroll effects. Content is never hidden until an effect runs.
4. Loops stop outside the screen and in a hidden tab. **A visible button stops every permanent movement**, and the choice is remembered.
5. Nothing flashes more than three times a second.
6. In Arabic, sideways movement is mirrored.
7. In a match, only the game moves. Characters react between turns, never over the field.

## Sound
No sound file is planned to start by itself. Families: interface, countdown, score, win, achievement, character voice, music. Switches: everything, music, effects, voices, each with its own volume. Today the portal has everything, effects and music. Voice and volumes are missing.

## Measured before a phase ends
At least 50 pictures a second on an ordinary laptop, at least 30 on a mid-range phone, and no layout movement caused by an animation.
