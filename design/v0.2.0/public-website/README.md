# Public website: concept A and two earlier ideas

**Concept A is the chosen direction** and was redrawn on 28 December 2026. B and C are kept for comparison, with their old figures. All are previews. **They are not part of the running application.** The plan behind them is in [next-generation-plan.md](../../../docs/next-generation-plan.md).

**Open them:** run `node design/v0.2.0/serve.mjs` in the project folder and open http://localhost:3300/site/. Opening the files with a double click doesn't work, because browsers block their scripts.

| Page | What it shows |
| --- | --- |
| [index.html](index.html) | Overview of the three |
| [concept-a.html](concept-a.html) | **The World, chosen.** You walk past the hero into his world and meet the team |
| [concept-b.html](concept-b.html) | **LUX Talks.** Live 3D LUX leads the page |
| [concept-c.html](concept-c.html) | **The Title Wall.** Games with their own lettering |
| `game.html?g=lush-hunt` | Introduction page of a game in the look of concept A. Works with all 19 game names |

Add `&lang=ar` or use the language button for Arabic.

## What works
Language, menu, pause button for all permanent motion, LUX's suggestions and answers, search and categories, plans, questions. **The six characters are live 3D:** drag to turn them, or press Wave, Walk or Cheer. Play, Sign in and Enter the Arena lead to the local player site, which must be running.

## What is real and what isn't
- Game names, texts, rules, player numbers and prices come from the project's own game list.
- The six screenshots show the current games. All other game pictures are artwork, and the pages say so.
- LUX answers with fixed rules from the game list. There is no AI service.
- The characters of concept A are our own, made in Blender. Devices without 3D, with reduced motion or with data saving show pictures from 16 sides instead.
- There are no player numbers, reviews or videos, because none exist.

## Files

| Path | Content |
| --- | --- |
| `content.js`, `catalog.js` | All texts in both languages, the game list |
| `base.js`, `base.css` | Shared parts: header, library, LUX's answers, plans |
| `a.css`, `concept-a.css`, `game.css` | Look of concept A and the game pages |
| `src/a/` | Code of concept A and the game pages: `main.js` page and movement, `stage.js` live 3D of the first screen, `cast.js` the live characters, `game.js` game pages, `look.js` figures and pictures |
| `a/` | The packed version that the browser loads |
| `art/a/` | Pictures of concept A, from [art-source/blender](../art-source/blender/README.md) |
| `titles.css` | Lettering of the games as live text |
| `src/people-live.js`, `src/lux-live.js`, `src/poses.js` | The players for the five people and for LUX |
| `src/warm.js` | Lets a 3D view start without stopping the page |
| `lux-live.js` | Packed LUX for concepts B and C |
| `models/` | The six characters for the website. LUX 34,847 triangles, the others 25,518 to 39,935 |
| `art/` | Pictures, made with [art-source](../art-source) |
| `fonts/` | Eight free fonts (SIL Open Font Licence, see `LICENSES.txt`) |

**After a change in `src`:** run `npm install` once in `art-source`, then `node design/v0.2.0/public-website/src/build.mjs` in the project folder.

To draw the older pictures of B and C again, in `art-source`: `npm install`, `npm run jobs:cast`, `npm run watch:cast`, then `npm run webp:cast`. It needs a graphics card and takes about an hour.
