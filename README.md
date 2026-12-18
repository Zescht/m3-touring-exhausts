# BMW M3 Touring exhaust shortlist

A small website for comparing the G81 exhausts on the shortlist.

**Online:** https://zescht.github.io/m3-touring-exhausts/ (anyone with the link can open it; search engines are asked not to list it).

It has three pages. The exhausts are always listed A–Z:

| Page | What it does |
|---|---|
| **Shortlist** (`index.html`) | One exhaust at a time: price, a sound clip ("Hear it", the small bars move with the volume), the shop link and the YouTube video. Switch with PREV / NEXT or the ← → keys; swipe on a phone. |
| **Prices** (`prices.html`) | All exhausts in one table, each with a **Play** button for its sound clip. Click **Price** to sort cheapest first, again for most expensive first. Click **Brand** to go back to A–Z. Click a brand name to open it in the shortlist. |
| **Sound test** (`sound.html`) | All the sound clips side by side. Click a card to play it; clicking another card stops the first one. Click the waveform to jump to that point. **✕** rules an exhaust out, and the ruled-out ones wait at the bottom, where one click brings them back. The browser remembers what you ruled out. |

Keys on the sound test: ← → previous / next, Space pause, X rule out (the next one plays straight away), 1–8 play the first to eighth card on screen.

## Look at it on this PC

Double-click **`preview.cmd`**. A small window opens and the site appears in your browser at http://127.0.0.1:8000. Close the window to stop it.

Opening `index.html` directly doesn't work properly: YouTube refuses to play inside a page opened as a file, and the sound clips need a small server too.

## Change it online

The live site is built from the `site/` folder on GitHub (repository `Zescht/m3-touring-exhausts`). Commit and push a change, and it is online by itself about a minute later.

## Add an exhaust

1. **Data:** open `site/assets/data.js`, copy one block and fill it in: brand, price, shop link, YouTube id, and the seconds the sound clip should start and end. The comment at the top of the file explains each field.
2. **Photo:** save the shop's picture, then run
   `python -I tools/prep_image.py <downloaded picture> site/img/<id>.webp`
   (add `--photo` if it's a real photo rather than a product shot on white). Then set `img: 'img/<id>.webp'` in data.js.
3. **Sound:** run `python -I tools/build_audio.py`. It downloads the video's sound once, cuts the clip, sets it to the same loudness as the others and draws its waveform. If YouTube asks to confirm you're not a bot, it stops; wait a few hours before trying again.

## Folders

| Folder | Contents |
|---|---|
| `site/` | The website itself. This folder is all you need to put online (GitHub Pages, Netlify and similar). |
| `site/assets/` | `data.js` (the list of exhausts), shared styles and scripts, `peaks.js` (waveforms, generated). |
| `site/audio/`, `site/img/`, `site/fonts/` | Sound clips, product photos, fonts. |
| `tools/` | `serve.py` (preview), `build_audio.py` (sound clips), `prep_image.py` (photos). |
| `audio-src/` | The full downloaded sound of each video. Kept so clips can be re-cut without downloading again. Stays on this PC; not uploaded to GitHub. |
| `docs/research/` | Notes on how the YouTube sound clips are made. Stays on this PC; not uploaded. |
| `.github/workflows/pages.yml` | Puts `site/` online every time a change is pushed to GitHub. |
