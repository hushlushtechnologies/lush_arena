# Public website: three concepts

Previews to choose from, made on 26 to 28 December 2026. **They are not part of the running application.** The plan behind them is in [next-generation-plan.md](../../../docs/next-generation-plan.md).

**Open them:** run `node design/v0.2.0/serve.mjs` in the project folder and open http://localhost:3300/site/. Opening the files with a double click doesn't work, because browsers block their scripts.

| Page | What it shows |
| --- | --- |
| [index.html](index.html) | Overview of the three |
| [concept-a.html](concept-a.html) | **The World.** You walk through a golden gate |
| [concept-b.html](concept-b.html) | **LUX Talks.** Live 3D LUX leads the page |
| [concept-c.html](concept-c.html) | **The Title Wall.** Games with their own lettering |
| `game.html?g=lush-hunt` | Introduction page of a game. Works with all 19 game names |

Add `&lang=ar` or use the language button for Arabic.

## What works
Language, menu, LUX's suggestions and answers, search and categories, turning a character, plans, questions. Play, Sign in and Enter the Arena lead to the local player site, which must be running.

## What is real and what isn't
- Game names, texts, rules, player numbers and prices come from the project's own game list.
- The six screenshots show the current games. All other game pictures are artwork, and the pages say so.
- LUX answers with fixed rules from the game list. There is no AI service.
- The characters are concept figures made in code. Only LUX can move.
- There are no player numbers, reviews or videos, because none exist.

## Files

| Path | Content |
| --- | --- |
| `content.js`, `catalog.js` | All texts in both languages, the game list |
| `base.js`, `base.css` | Shared parts: header, library, LUX's answers, plans |
| `titles.css` | Lettering of the games as live text |
| `src/`, `lux-live.js` | Live LUX, source and packed version |
| `models/lux.glb` | LUX for the website, 34,847 triangles |
| `art/` | Pictures, made with [art-source](../art-source) |
| `fonts/` | Eight free fonts (SIL Open Font Licence, see `LICENSES.txt`) |

To draw the pictures again, in `art-source`: `npm install`, `npm run jobs:cast`, `npm run watch:cast`, then `npm run webp:cast`. It needs a graphics card and takes about an hour.
