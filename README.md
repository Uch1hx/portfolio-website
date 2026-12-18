# Balraj Singh — portfolio site

React + Vite, paper-and-pencil look (hand-drawn sketches by rough.js).

## Quick start

```bash
npm install
npm run dev      # live preview at http://localhost:5173
npm run build    # makes dist/index.html
```

`npm run build` puts the whole site into **one file, `dist/index.html`**, just like the old site.
To update the live site, upload everything in `dist/`: `index.html` and the `game/` folder next to it.

All settings live in **`src/config.js`**.

## Private visitor stats (GoatCounter)

Nothing about visitors is shown on the website. You view stats on a private dashboard.

1. Sign up free at https://www.goatcounter.com/signup and choose a code (e.g. `balraj`).
2. In `src/config.js` set `GOATCOUNTER_CODE = 'balraj'`, then `npm run build` and redeploy.
3. Log in at `https://balraj.goatcounter.com` to see:
   - when people visited (visits per hour/day),
   - where they came from (country/region, and the site that linked them, e.g. LinkedIn or Indeed),
   - which pages they viewed, their browser, OS and screen size.

It does not show names or exact addresses, and it uses no cookies, so you don't need a cookie banner.
Visits from your own computer while testing (`localhost`) aren't counted. To stop counting your own visits on the
live site, open it once with `#toggle-goatcounter` at the end of the URL.

## The playable bar game (Last Call)

`public/game/` is the browser version of the Processing sketch (`LastCall_SinghB`), ported to p5.js:
same classes, same gameplay, same models/textures in `public/game/data/`. It's turned on by
`GAME_URL = './game/index.html'` in `src/config.js`, and `npm run build` copies it to `dist/game/`.

To test just the game: `npm run dev`, then open http://localhost:5173/game/
(opening `game/index.html` straight from the file system won't load the models — browsers block that).

Differences from the Processing version: "Quit" became "Full screen" / "Menu" (a web page can't quit),
the shift report and movement log are downloaded with buttons on the end screen instead of saved to the
sketch folder, and the end screen no longer lets the server keep walking (that made the
"sorted" movement ranking go out of order).

## Files

- `src/App.jsx` — all page sections and text
- `src/drawings.js` — the pencil illustrations
- `src/Sketch.jsx` — the hand-drawn box/circle/drawing components
- `src/styles.css` — colours, fonts and layout
- `public/game/` — the Last Call game (`js/` has one file per Processing tab)
