# Content guide for the Mid-Term Study Guide

The guide is a single web page (`index.html`) with no install and no internet needed. A unit's content is **plain data**
written in `js/unitN.js` and turned into pages by `js/core.js`. You only ever edit your own unit file.
Never edit `core.js`, `svg.js`, `elements.js`, `style.css`, `data.js`, `chem.js`, another unit's file, or the tests.
(If you need something small added to the shared files, say so in your final report instead of editing them.)

## Structure: unit > topics (sub-units) > sections > blocks
A student clicks a **unit tab**, then a **topic pill** (a sub-unit), then a **section pill** (Learn it / Worked examples / Practice).
Only one section is on screen at a time, so keep each section short: roughly 3 to 8 blocks, no walls of text.

```js
MG.registerUnit({
  id: 'u3', num: 3, short: 'Electrons', title: 'Electrons and the Periodic Table', color: '#7a4fb0',
  tagline: 'One sentence about the unit.',
  skills: ['Write the electron configuration of ...', '...'],          // "By the end of this unit you should be able to" (html strings)
  topics: [{
    id: 'config',                                                     // unique across the whole guide: prefix it with the unit, e.g. 'u3-config'
    title: 'Electron configurations', summary: 'One line shown on the topic card.',
    sections: [
      { title: 'Learn it',        blocks: [ ... ] },
      { title: 'Worked examples', blocks: [ ... ] },
      { title: 'Practice',        blocks: [ ... ] }                   // checks, drills, widgets
    ]
  }, ...]
});
```
Topic ids must be unique across the whole guide, so **start every topic id with your unit id** (`u3-radius`).
A topic may use two to four sections. Typical: `Learn it`, `Worked examples`, `Practice`; a topic with a big interactive may add `Explore`.

## Block types (every block is an object with `t`)
| `t` | Fields | Notes |
|---|---|---|
| `p` | `html` | a paragraph. A bare string in `blocks` is also a paragraph. |
| `h` | `html` | a small heading inside a section |
| `key` | `title?`, `items:[html]` | **Key ideas** box. These are also collected on the printable Cheat sheet page, so every topic needs at least one, with the facts and rules a student must memorize. |
| `rule` | `title?`, `html` | an equation or rule shown in an amber box |
| `warn` | `title?`, `items:[html]` or `html` | common mistakes ("Watch out") |
| `tip` | `title?`, `items` or `html` | test-taking tip |
| `vocab` | `items:[{term, def}]` | vocabulary cards |
| `table` | `caption?`, `head:[html]`, `rows:[[html]]`, `rowHead?`, `note?` | cells are html |
| `diagram` | `svg: () => string`, `caption`, `id?` | a picture drawn with `SV` (below) |
| `example` | `title`, `problem`, `steps:[{h, html, why?}]`, `answer` | **Worked example.** Revealed one step at a time. Each step has a short heading `h`, the work `html`, and optionally `why` (the reason for the step). `answer` is shown after the last step. |
| `check` | `q`, `choices:[html]`, `answer: index`, `why`, `explain?:[html per choice]` | multiple-choice **quick check**. `why` is shown after answering. Make wrong choices the real mistakes students make. 4 choices. |
| `drill` | `title?`, `make: (R) => ({ q, ans, unit?, tol?, hint?, show, choices? })` | **practice problem with new random numbers each time.** `R` is `MG.rand`. `ans` is a number (checked within 1.2% by default, `tol` overrides) or a string (or array of accepted strings) or, with `choices`, the index of the right choice. `show` is the worked solution (html). |
| `widget` | `title`, `desc?`, `build(root, MG)`, `states?:[{name, set(root)}]` | an **interactive**. `build` fills `root` (a div) with controls and a live picture. See below. |
| `cols` | `cols:[[blocks],[blocks]]` | 2 or 3 columns (stack on phones) |
| `more` | `title`, `blocks` | a collapsed "Go deeper" panel |
| `html` | `html` | raw html, last resort |

## Writing chemistry text (helpers on `MG`)
`MG.fm('Al2(SO4)3')` subscripts a formula, `MG.fm('SO4^2-')` and `MG.fm('Ca^2+')` add charges, `MG.fm('CuSO4·5H2O')` handles hydrates.
`MG.sci(6.022, 23)` gives 6.022 × 10²³. `MG.frac(top, bottom)` draws a stacked fraction (use it for dimensional-analysis setups).
`MG.cx('cm')` strikes through a canceled unit. `MG.eq(html)` centers an equation on its own line. Arrows: `→` and `⇌`.
Color roles used in worked solutions (each also has its own underline style so color is never the only signal):
`MG.g(x)` **given** (a number from the problem), `MG.f(x)` **find / final answer**, `MG.k(x)` **looked up** (a molar mass, constant or conversion factor), `MG.n(x)` **count / key idea**.
Use these consistently in worked examples. Number formatting: `MG.fmt(x, sigfigs)` returns html with correct sig figs and scientific notation; `MG.fmtText` returns plain text; `MG.round(x, n)`.
Chemistry engine (already loaded): `MG.molarMass('Ca(OH)2')` and `MG.chem` (= `MolesChem`: `parseFormula`, `composition`, `sigFigs`, `roundSig`, `fmtVal`). Periodic data and electron-configuration tools: `MGE` (see `js/elements.js`).
Random helpers: `MG.rand.int(a,b)`, `.pick(arr)`, `.num(lo,hi,sigfigs)`, `.shuffle(arr)`, `.pickN(arr,n)`. **Use `MG.rand`/`R` inside `drill.make`, never `Math.random` directly, and compute every answer from the numbers (never hard-code it).**

## Diagrams: draw with `SV` (read the header comment of `js/svg.js`)
```js
{ t: 'diagram', caption: '...', svg: () => {
    const b = SV.make(640, 260, { title: 'Short title', desc: 'what it shows' });
    b.box(20, 20, 140, 60, 'Reactants');            // labeled rectangle (warns in the console if the label is too wide)
    b.line(160, 50, 240, 50, { arrow: 'end' });     // arrows end exactly on the edge of the thing they point to
    b.text(200, 40, 'heat', { size: 13 });          // x, y = text baseline point. Markup: H_{2}O and Ca^{2+}
    return b.html();
} }
```
Use `SV.tw('label', size)` to measure text before placing it. Draw with the theme colors in `SV.C` (they switch for dark mode).
**Every diagram must pass the automatic overlap test.** The test fails the build on: text over text; a line, arrow or outline running through text;
two shapes partly overlapping; lines crossing each other or cutting through a filled shape; anything outside the drawing area.
Things that are fine: a label fully inside a box, a shape fully inside another shape, arrows or lines that *end* on an edge or share an endpoint, concentric circles.
How to lay out cleanly: plan the grid first, leave at least 6px between a label and any line, put labels beside or above arrows (never on them), use leader lines only when needed
and route them so they never cross another line, size boxes from `SV.tw`, and keep the viewBox width at 640 to 720 so text stays readable on a phone (min font size 12).
For things that *must* overlap on purpose (grid lines behind a graph, electrons sitting on an orbit ring, a molecular model), wrap them in `b.group(fn, { ok: 'shape' })`;
to let a line pass behind a text label deliberately use `ok: 'text'`. Use this rarely and never to hide a real collision.
For a graph: axes with tick labels outside the plot area, the curve inside, labels placed in empty space (not on the curve), legend in a corner that the curve does not enter.
**Check your pictures by eye too:** use Playwright (`require('/opt/node22/lib/node_modules/playwright')`) to screenshot your pages (`file://.../index.html#/u3/<topic>/<section>`) into your scratchpad and look at them.

## Widgets (interactives)
```js
{ t: 'widget', title: 'Fill the orbitals', desc: 'Pick an element ...',
  build(root, MG) {
    const { h, ctl } = MG;                        // h(tag, attrs, ...children) builds DOM. ctl.slider/select/number/button/row build controls
    const out = h('div', { class: 'dg' });         // put drawings in a div via innerHTML = svg string
    const redraw = (z) => { out.innerHTML = drawIt(z); };
    root.appendChild(ctl.row(ctl.select('Element', [...], 'Fe', (v) => redraw(v))));
    root.appendChild(out); redraw('Fe');
  },
  states: [{ name: 'Fe', set(root) { /* put the widget in a state, e.g. set a select's value and dispatch 'change' */ } }, ...] }
```
`states` lets the automated test put the widget through several settings and re-run the overlap check on the pictures each time (give 2 to 5 states that cover the extremes).
Make widgets teach: show the *reasoning* (steps, a table, the rule that applies), not only an answer. Widgets must never show NaN or undefined; validate inputs and show a friendly message.

## Content quality bar
* **Accuracy first.** This is for honors chemistry students studying for a mid-term. Check every number, formula, name and rule. Compute worked-example answers with code (`node -e`) before writing them. Use the sig-fig rules of the guide (round only at the end; show a final answer with correct sig figs).
* **Cover everything listed for your unit** (the topic list is in your instructions) and the vocabulary a student needs. Explain *why*, not just *how*: the reasoning behind each rule (for example Coulomb's law for trends), since students are expected to justify answers.
* **Do not reuse** the numbers or problems from the teacher's review sheet or from the practice test (listed in your instructions). Invent fresh worked examples.
* Each topic: at least one `key` box, at least two `example` blocks (with different problem styles), at least two `check` blocks, at least one `drill` where numbers make sense, and a `diagram` or `widget` wherever a picture or interaction helps. Each unit: at least 3 widgets and 6 diagrams overall.
* Voice: a friendly, clear teacher talking to a high-school student. Short sentences. Define every term the first time.
* Mobile friendly: no fixed pixel widths in html; diagrams scale, so keep text >= 12px at viewBox size.

## Testing your unit
```bash
node simulations/honors-midterm-guide/tests/ui.test.js --unit u3
```
It opens every topic and section of your unit on desktop and phone sizes, clicks through every example, check, practice problem and widget state, runs the overlap check on every diagram, and fails on NaN/undefined text, console errors or sideways scrolling. **Fix every problem it reports** (do not whitelist real collisions). It must finish with `All checks passed.`
Also run `node --check js/unitN.js`.
