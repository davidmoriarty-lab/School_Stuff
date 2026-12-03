# Interactive Notes

A notes app that runs **on your computer, in Chrome, with nothing to install**.
Build notes pages once, then write on them live with pen, highlighter and text. Each class keeps its **own writing** on the **same shared notes**. Embed simulations, import PDFs, and export PDFs/PNGs for Schoology and FigJam.

## Open it

Double-click **`index.html`** in this folder (it opens in Chrome). That one file is the whole app.
It also ships in the Classroom App zip as `library/notes-app/index.html`, next to the `simulations` folder, so your simulations show up in the picker.

**First time:** on the home screen click **Choose save folder** and pick a *new, empty* folder (for example `Interactive Notes Data`). Your notes are then ordinary files you can back up or copy.
Chrome will not let an app use *Desktop*, *Documents* or *Downloads* themselves, so make a folder inside one. Each time you reopen the app, Chrome asks once to **Reconnect folder** (a Chrome safety rule); click it.
Until you choose a folder, notes are kept inside the browser (fine to try things, but clearing browser data would erase them).

## The big idea: notes and writing are separate

| Layer | What it is | Where it is saved |
|---|---|---|
| **Shared notes** | Pages, typed text, images, equations, simulations, reveal boxes | `notes/<id>.json` |
| **Your writing for a class** | Pen, highlighter, typed annotations, which answers you revealed, simulation settings | `ink/<id>__<class>.json` |

Top bar: **Class** picks whose writing you are looking at. **✍ Annotate** writes on the selected class. **✎ Edit notes** changes the shared notes for every class (a yellow strip reminds you).
Fix a typo in Edit mode and every class's writing stays attached to the right page.

## Everyday use

- **Write:** pen `P`, highlighter `H`, eraser `E` (removes whole strokes), text `T`, shapes/arrows `S`, laser pointer `L`. Presets are saved pen settings; `+` adds one.
- **Select / lasso `V`:** drag to circle your writing, then move, resize (corner handles), recolor, duplicate or delete.
- **Zoom:** pinch, or `Ctrl`+scroll, or `+`/`-`, or `0` to fit. **Move the page:** two fingers, or hold `Space` and drag, or the Move tool.
- **Interact `I`:** use simulations and tap reveal boxes/blanks. (Pen mode ignores them so you do not change a slider by accident.)
- **Touch:** two fingers always pan/zoom. One finger draws until the app sees a pen, then fingers only pan/zoom (palm rejection). Change it in Settings.
- **Present `F`:** hides the toolbars; `Esc` exits.
- **Undo/redo:** `Ctrl+Z` / `Ctrl+Y`.
- **Text formatting:** while typing, the yellow bar has bold/italic/underline, **subscript and superscript** (for H₂O and 10²³), lists, colors, and a symbols menu (→ ⇌ Δ ° ± …).
- **Equations and reactions:** the Equation tool uses LaTeX, plus chemistry like `\ce{2H2 + O2 -> 2H2O}`.
- **Pages (Edit mode):** the strip on the left adds, duplicates, moves and deletes pages. **Background** switches blank / lined / graph paper / axes / a picture.
- **Reveal boxes and blanks (Edit mode):** hide an answer. Tap it in Interact mode to show it. Whether it is shown is remembered per class.
- **Images:** paste (`Ctrl+V`), drag onto the page, or the Image tool.

## Getting notes to students

**⤓ Export** offers three versions, as one **PDF** or as **PNG** pictures:

| Version | Contains |
|---|---|
| **Annotated** | The shared notes plus your writing for the selected class |
| **Student copy** | Shared notes only; reveal boxes and blanks hidden (print it or hand it out) |
| **Answer key** | Shared notes only; every answer shown |

Upload the PDF to Schoology, or drop it / the PNG pages onto FigJam.
**Simulations cannot run inside a PDF.** In an export each one becomes a card: a snapshot picture (built-in sims), its title, and a **link + QR code**. Your own simulations get their link automatically from the address in *Settings → where your simulations are published* (default: your GitHub Pages site). In a sim's properties (select it in Edit mode) you can set a different link. Links in the PDF are clickable.
Built-in sims can also be saved as a standalone `.html` file (**Save sim file**).

## Importing

- **Import PDF as notes…** (home screen) turns every PDF page into a page you can write on, and makes its text searchable.
- Inside notes, **Add page → Import PDF or pictures as pages**, or drop a PDF onto the page in Edit mode.
- For PowerPoint/Slides: export as PDF first, then import the PDF.

## Backup and safety

- Saving is automatic (a second after each change; top bar shows *Saved*).
- **Settings → Back up everything (.zip)** and **Restore from backup…** move everything to another computer.
- **⋯ → Version history** restores older versions (a snapshot is kept every 30 minutes you work, newest 40 per set of notes).
- **⋯ → Copy writing from another class** and **Clear this class's writing** are there too.

## How it works (for the curious)

```
index.html            <- BUILT file: all code, styles, fonts, the PDF engine, bundled together
src/
  state.js            what is open; loading and saving; assets; autosave and snapshots
  storage.js          one "file system" interface; folder on disk OR browser storage
  history.js          undo/redo: records what changed (not whole-page copies)
  stage.js            the camera: zoom/pan is one transform; canvases for ink
  input.js            pen vs finger vs mouse; the two-finger pinch maths
  tools.js            every tool: pen, eraser, lasso/move/resize, text, shapes, laser
  ink.js              strokes as lists of points; drawing; hit-testing
  render.js           turns page data into elements; safe rich text; math
  insert.js, ui.js    dialogs, toolbars, thumbnails, shortcuts
  export.js           page -> picture -> PDF/PNG; backup zip
  pdfwriter.js        a small PDF file writer (one picture per page + clickable links)
  pdfimport.js        PDF -> page pictures + searchable text
  sims.js             embedded simulations and the save-state / snapshot messages
  sims/*.html         built-in sims (Gas Laws, Function Grapher)
build.mjs             bundles src/ into index.html
tests/                browser tests (Playwright)
```

- **Ink is data, not a picture.** A stroke is `{color, size, pts:[x,y,pressure,...]}` in *page* coordinates. Zooming only changes the camera, so writing stays crisp and never moves.
- **Pinch zoom:** the page sits in one element transformed by `translate(x,y) scale(s)`. A pinch keeps the page point under your fingers' midpoint fixed while the scale follows the distance between fingers.
- **Highlighter** is drawn with a "multiply" blend so text underneath stays readable.
- **Export** photographs an off-screen copy of the page (HTML to picture), draws the strokes on top, and packs the pictures into a PDF.

### Adding a built-in simulation
Add a single self-contained `.html` file to `src/sims/` (see `gas-laws.html`) and run the build. To remember settings per class, it sends `{type:'sim:state', state}` to `parent` when something changes, and handles `sim:init` (restore) and `sim:snapshot` (send a PNG data URL of its canvas). Any simulation in `../simulations/<name>/index.html` is picked up automatically at build time (no changes needed; it just will not remember its state or show a snapshot).

### Rebuilding (developer only)
```
cd notes-app
npm install      # once
npm run build    # rewrites index.html from src/
npm test         # needs Playwright; drives the real app in Chromium
```

## Known limits

- Eraser removes whole strokes (no partial erase). No ruler/protractor, no image cropping, no PowerPoint import (use PDF), no drag-to-reorder pages (use the arrows).
- Exported PDFs are page pictures: text in them cannot be selected or searched.
- Built-in sims show a snapshot in exports; other simulations show a placeholder card with the link.
- Folder saving needs Chrome or Edge. Notes saved in a folder are not shared live between computers; copy the folder or use the zip backup.
