# pavanseshukumar.github.io

Personal site of Pavan Seshu Kumar, a full stack developer in Visakhapatnam, India.

**Live:** https://pavanseshukumar.github.io
**Short version:** https://pavanseshukumar.github.io/short/

The front page is fifteen glossy blocks that spell the name. They sit in front of a light that follows the pointer, and flip into every section as you scroll. The short version has the same facts on one light page, and prints on one sheet.

It is plain HTML, CSS and JavaScript with three.js. There is nothing to install and no build step.

## Files

Everything that goes online is in `public/`.

| File | What it holds |
| --- | --- |
| `index.html` | The front page: all the words, the styles and the head tags |
| `page.js` | Scrolling, the scrollbar made of blocks (`#rail`), galleries, the full-size viewer, "Put your name here", the word game (`CLUES` holds its words), and the colour of the light (`GREEN` is the default; a picked colour is kept in `localStorage`) |
| `blocks.js` | The 3D wall, lights and devices. `STATES` lists one entry per section, in page order |
| `letters.js` | Letter outlines for the blocks, cut from Mona Sans (`fonts/OFL.txt`) |
| `short/index.html` | The short version. A fact that changes on the front page changes here too |
| `404.html` | Shown for addresses that don't exist |
| `img/` | Device textures, stills for browsers without WebGL, and gallery screens in `img/s/` |
| `preview.jpg` | The picture shown when the link is shared |
| `sitemap.xml`, `robots.txt` | For search engines |

The `.story` sections in `index.html` give the problem, the decision and what changed for each main project. Each beat lights one row of its `beats` entry in `STATES`.

## Run it

```bash
python3 -m http.server -d public
```

Then open http://localhost:8000.

## Put it online

If you change `page.js`, `letters.js` or `blocks.js`, also change its `?v=` in `index.html`. Browsers keep scripts for ten minutes, and a new stamp makes them fetch the new one.

Push to `main`. The workflow in `.github/workflows/deploy.yml` copies `public/` to the `gh-pages` branch, which GitHub Pages serves.

The earlier Next.js version of this site is in the git history, up to 25 December 2026.
