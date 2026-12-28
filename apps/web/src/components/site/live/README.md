# Live 3D of the public website

Plain JavaScript modules, loaded only when they are needed. Each draws one small scene with three.js and hands back a few functions; the pages work the same without them.

| File | What it draws |
| --- | --- |
| `stage.js` | First screen: RAIDEN as a picture with depth, rings of light, floating toys |
| `people-live.js` | RAIDEN, NOVA, BLAZE, PIXEL and NITRO: one model at a time, with their movements |
| `lux-live.js`, `poses.js` | LUX, moved by code from the joints of the model |
| `cast.js` | Puts a character in the place of the picture: turning, buttons, change of character |
| `warm.js` | Prepares the graphics programs in the background, so the page never stops |

Models: `public/art/v1/models`. How they were made: `design/v0.2.0/art-source`.
