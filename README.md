# Abrorov Shahriyor — portfolio

Personal site: **https://shaha01.github.io/Shakhriyor/**

Static site without a build step: HTML, CSS and vanilla JavaScript. Three languages: RU, EN, UZ. The home page is the Studio style; the same portfolio also exists in other styles, opened with "Other styles" at the bottom of the page.

## Pages

| Page | What's on it |
| --- | --- |
| `index.html` | Home, the Studio style: a studio portrait, projects on the LED wall behind it, the Kanatabi app, about, contacts, CV, the "Write to me" form |
| `racing.html` | The same content in the Racing style (the home page until December 2026) |
| `styles/<id>/index.html` | The same content in every other style, see `styles/README.md` |
| `life.html` | Personal ("Pit stop"): Formula 1, CS2 clips, Forza garage, chess replays, anime list, photos, music |

`racing.html` and `life.html` share one stylesheet and one `assets/js/main.js` (GSAP and Lenis); every block in the script checks that its markup exists on the current page.

The Studio page has its own script and styles in `styles/studio/`: WebGL2 without libraries, photos `calm.webp` / `smile.webp` with maps of their edges (`-rim`), project films and stills in `shots/`. Without WebGL2 or with reduced motion the same file shows a plain page made with CSS.

The visitor's choice of style is kept in `localStorage` (`style.v2`); `index.html` sends them to that style. `/?style=studio` always opens the home page.

## Where to edit content

| File | Contents |
| --- | --- |
| `assets/js/config.js` | Links, projects, favourite anime, CV paths, chess user. In a project, `studio` sets its order, film, light colour and one short sentence for the home page |
| `assets/js/i18n.js` | All texts in three languages |
| `assets/js/media.js` | Photo / video lists (`media/<folder>/<id>-s.webp`, `-l.webp`) |
| `assets/js/anime.js` | Anime ratings exported from Anixart (generated) |
| `assets/js/github.js` | Stars and update dates for project cards (generated) |

## Data from outside

- **Chess.com** and **Spotify** are loaded in the browser (public APIs).
- **GitHub** stats are fetched by GitHub Actions (`.github/workflows/build.yml`) after every push and once a day, so visitors don't hit the API rate limit.
- **Anixart** ratings are exported once by hand: `python tools/anime.py . <tmp dir>`, banners for favourites: `python tools/anime_banners.py .` (needs Pillow).

## Tools

| Command | What it does |
| --- | --- |
| `python -I tools/bump-version.py .` | Adds `?v=<hash>` to css/js links in every page (also done by the workflow) |
| `python -I tools/github-data.py .` | Regenerates `assets/js/github.js` |
| `node tools/cv/build.mjs .` | Builds the CV PDFs (RU / EN / UZ) into `media/cv/` with headless Chrome |
| `node tools/studio-shots.mjs .` | Shoots the home page with headless Chrome: the link-preview card `media/og.jpg` (1200×630) and the pictures of Studio for the style menu |
| `python -I tools/og-image.py .` | Redraws the link-preview card of the personal page, `media/og-life.jpg` (1200×630, needs Pillow) |

## Self-hosted libraries

GSAP, ScrollTrigger and Lenis live in `assets/vendor/`, fonts (Unbounded, Manrope, JetBrains Mono: latin, latin-ext, cyrillic) in `assets/vendor/fonts/`, the fonts of Studio (Golos Text, Playfair) in `styles/studio/fonts/`. The site makes no requests to third-party CDNs or Google Fonts. To update a library, replace the file and keep the name. `three.min.js` is an ES module build of three.js r187 with the passes the Oasis style needs (composer, bloom, output).

The Oasis style (`styles/oasis/`) keeps its prepared island and clouds in `data/`, pictures for browsers without WebGL 2 or with reduced motion in `still/`, and asks `api.open-meteo.com` for the current weather in Tashkent (no key, no visitor data; without an answer the sky stays clear).

The Anime opening style (`styles/opening/`) draws its hero, cars and props by code on Canvas 2D (`hero.js`, `props.js`, `cast.js`), every sky is a WebGL 2 shader (`sky.js`), and `clip.js` cuts the 42 second opening to `theme.mp3`, an own composition. Without WebGL the skies become gradients, with reduced motion everything stands still.

The Tunnel style (`styles/tunnel/`) turns scrolling into a throttle: `engine.js` flies through nine stretches whose walls are WebGL shaders (`walls.js`), `motor.js` synthesises the engine sound. At speed every repeating pattern melts into solid lines, so nothing large flashes more than three times a second. Without WebGL or with reduced motion it shows a plain page over the pictures in `still/`.

The Neural net style (`styles/neural/`) trains a real network of 256 neurons in a Web Worker (`brain.js`): from the coordinates of a point it learns the colour of the portrait and of every project screen; `scene.js` draws the weights and answers of that same network with WebGL 2. The hiragana reader on the Kanatabi stop is a second small network, trained beforehand (`kana.bin`). Fonts: Commissioner and Noto Sans JP (SIL Open Font License).

The Open world style (`styles/openworld/`) is a small driving game in a Tashkent built by code with three.js (`world.js`, `geo.js`, `shaders.js`, the plan of the city in `city.js`): scrolling drives along the route, "Take the wheel" gives the car to the visitor. It asks `api.open-meteo.com` for the temperature in Tashkent, like Oasis. Pictures for browsers without WebGL 2 or with reduced motion are in `still/`; after a change of the modules `engine.js` imports, update their `?v=` too.

The Summon style (`styles/summon/`) is a floor of 10,680 glazed tiles drawn with three.js: the visitor's stroke is mirrored around the circle (`floor.js`, `seals.js`), closing it starts the eclipse (`engine.js`), and the projects stand inside portal cards (`card.js`, `portals.js`). Fonts: El Messiri, Alegreya Sans, Kaisei Decol (SIL Open Font License). Pictures for browsers without WebGL 2 or with reduced motion are in `still/`; the modules carry their own `?v=`, update them after a change.

The Arsenal style (`styles/arsenal/`) is a case of orange foam drawn with three.js: headings, nests and buttons are real cuts in it (`foam.js`, `nests.js`), and each project is an object built by code (`items-a.js`, `items-b.js`) that can be taken out, turned and repainted; the same pattern number always gives the same pattern (`finish.js`). Fonts are in `fonts/` (SIL Open Font License). Pictures for browsers without WebGL 2 are in `flat/`; the modules carry their own `?v=`, update them after a change.

The Garage style (`styles/garage/`) is one car that comes apart and is rebuilt for every project, drawn with three.js. The body and the kits are packed in `car.bin`, the engine, the suspension and the wiring are built in the browser (`guts.js`); the light of the room is a formula shared by all surfaces (`shaders.js`). On built-in graphics the page uses fewer triangles and draws a smaller picture while things move (`engine.js`). Fonts: Advent Pro, Onest, Mochiy Pop One (SIL Open Font License). Pictures for browsers without WebGL 2 or with reduced motion are in `still/`; the modules carry their own `?v=`, update them after a change.

The Cybercore style (`styles/core/`) is one robot, SHA-19, that is assembled as you scroll: every project brings a part of it. The model was made in Blender and is packed in `robot.bin` with its shadows baked into the vertices; three.js draws it (`robot.js`, `engine.js`), the face is a small screen of dots (`face.js`), and `pong.js` is the ball game against the guest. The page watches how long the graphics chip needs for a frame and draws a smaller picture when it is slow. Pictures for browsers without WebGL 2 or with reduced motion are in `still/`; the modules carry their own `?v=`, update them after a change.

## Contact form → Telegram

The "Write to me" form is hidden until `contact.endpoint` is set in `assets/js/config.js`. It posts JSON to `/api/contact` of the owner's Telegram bot (a separate private project, `statsbot/contact.py`), which holds the token, rate-limits and filters spam, and forwards the message to a private channel. The bot answers `200` ok, `400` empty fields, `429` too many messages, `502` Telegram unavailable; the page shows a matching message in the visitor's language. The bot's README describes the HTTPS address (Caddy exposes only this one path).

## Run locally

```sh
python -m http.server 8000
```

Then open http://localhost:8000/.
