# Honors Chemistry Mid-Term Study Guide

A one-stop, interactive study guide for the honors chemistry mid-term. Open `index.html` in a browser. Nothing to install, no internet needed.

## What students see
- **Unit tabs** across the top: Units 1 to 7, a Reference tab and a printable Cheat sheet.
- **Sub-units:** each unit has topic pills, and each topic is split into short sections (Learn it, Worked examples, Explore, Practice) so only a small piece is on screen at a time.
- **Worked examples** are revealed one step at a time, with the reason for each step and the same color roles everywhere (given, find, looked up, count).
- **Quick checks** (multiple choice with an explanation for each mistake), **practice problems with new random numbers each time**, a **unit quiz** that mixes every quick check in the unit, and about 50 **interactive explorers** (Bohr model builder, orbital diagrams, ion builder, Lewis structure builder, VSEPR picker, balancing equations, solution mixer, conversion chain builder, limiting-reactant lab, and more).
- **Reference tab:** interactive periodic table with trend coloring, solubility rules and lookup, activity series and reaction predictor, polyatomic ions with flash cards, naming and acid rules, formula sheet and a test-taking guide.
- Search (press `/`), light/dark theme, text size, saved progress (this device only).

## Units
| Tab | Topics |
|---|---|
| 1 Measurement | significant figures, rounding and calculations, metric prefixes, dimensional analysis, reading instruments, accuracy/precision/error |
| 2 Atoms | history of the atom, subatomic particles and nuclear symbols, ions, isotopes, average atomic mass, density |
| 3 Electrons | Bohr model, electron configurations, orbital diagrams, ion configurations, Coulomb's law, atomic radius, ionization energy, ionic radius and electronegativity |
| 4 Bonding | ionic vs covalent, properties, Lewis structures (ionic and molecular), VSEPR shapes and polarity, naming ionic and molecular compounds and acids |
| 5 Reactions | writing equations, balancing, reaction types, activity series, solubility and double replacement, net ionic equations, predicting products |
| 6 The mole | the mole, molar mass, mole conversions, percent composition, empirical and molecular formulas |
| 7 Stoichiometry | mole ratios, mass-to-mass, limiting reactant, excess, percent yield |

## How it is built
Each unit is plain data in `js/unitN.js` (`js/reference.js` for the Reference tab). `js/core.js` turns it into pages, `js/svg.js` is the diagram-drawing library, `js/elements.js` has periodic data and an electron-configuration engine, and `js/chem.js` / `js/data.js` are the shared chemistry engine (formulas, molar mass, sig figs). See `CONTENT-GUIDE.md` for the content format.

## Tests
```bash
node tests/ui.test.js              # everything (needs Playwright)
node tests/ui.test.js --unit u3    # one unit
```
It opens every topic and section at desktop and phone width, uses every worked example, quick check, practice problem and widget state, and fails on NaN/undefined text, console errors, or sideways scrolling. **It also checks every diagram for overlaps** (text over text, lines or arrows through text, shapes partly overlapping, lines crossing, anything outside the picture), including each widget's pictures in several states.
