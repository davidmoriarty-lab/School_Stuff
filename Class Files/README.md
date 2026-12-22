# Class Files

Everything for the classes, organized **Class → Unit → kind of material**.

```
Class Files/
  Honors Chemistry/
    Unit 0 - ... through Unit 8 - ...
      Notes/ Slides/ Practice/ Sample Tests/ Pre Tests/ Multiple Choice/ Free Response/ Labs/ Homework/
    Course Resources/   Midterm/   _Builders/
  AP Chemistry/
    <Unit>/  Notes/ Slides/ Sample Tests/
    _Builders/
  Organic Chemistry/
    <Unit>/  Notes/ Slides/ Worksheets/ Tests/ ...
    _shared/  Molecule Database/
```

A folder exists only when it has something in it. Folders that start with `_` hold the Python scripts that build the documents
(they are not teaching files). Each builder writes straight into the right unit folder, so rebuilding a document replaces it in place.
`Honors Chemistry/_Builders/_packet_builder/paths.py` holds the one list of unit folder names that the Honors builders share.

**Units (Honors):** 0 Measurement and Math Skills, 1 Atomic Structure, 2 Electrons and Periodic Trends, 3 Chemical Bonding,
4 Chemical Reactions, 5 Moles and Molar Quantities, 6 Stoichiometry, 7 Gases, 8 Intermolecular Forces.

## What the documents are (paths are inside the unit folder)

| File | What it is |
| --- | --- |
| `Notes/` | Units 0 to 8, each as a `STUDENT NOTES` packet (blank, to fill in) and a `TEACHER EDITION` (same pages, answers filled in, teacher notes). Unit numbers follow the course order: 0 Measurement and Math Skills, 1 Atomic Structure, 2 Electrons and Periodic Trends, 3 Chemical Bonding, 4 Chemical Reactions, 5 Moles and Molar Quantities, 6 Stoichiometry, 7 Gases, 8 Intermolecular Forces. Only Reactions (4) and Moles (5) are confirmed; Gases and IMFs may move again. |
| `Notes/Unit 6 - Stoichiometry BCA Packet - *.docx` | A 10-page BCA-table Stoichiometry packet (student notes + teacher edition): mole ratios, mass/volume stoichiometry, scaffolded BCA tables with mol rxn, percent yield, 20 warm-up MCQs, 3 lab-based FRQs. Built by `_packet_builder/make_stoich.py`. The older 16-page Unit 6 packet is kept beside it. |
| `Notes/Unit 6 - Stoichiometry BCA Packet - SLIDES.pptx` | 29-slide click-by-click deck that walks through the BCA packet (143 animation clicks: values and explanation boxes fade in and out). Built by `_stoich_slides/deck.py`, which reuses the numbers from `make_stoich.py`. |
| `Honors Chemistry/NOTES-PACKET-GUIDE.md` | The rules for building a packet: length, layout, building blocks, writing space, teacher edition, style. Includes the plan for the Gases unit. |
| `Sample Tests/` | The review test given right before a unit test: 20 multiple choice (two columns) plus 4 free-response questions, 4 pages, with a separate teacher key. Unit 4 (Reactions) is the original example; Unit 5 (Moles) is built by `_packet_builder/make_unit5_test.py`, which computes every answer. |
| `Sample Tests/Unit 6 - Stoichiometry - SAMPLE TEST*.docx` | Unit 6 (Stoichiometry) sample test and teacher key: 20 multiple choice (two columns, pages 1–2; includes a particle-diagram limiting-reactant item, a graph item, BCA-table items, percent yield and one electron-configuration item) and 3 free-response questions on pages 3–4 (44 pts: grams limiting reactant with a BCA table; a lab with a data table, a written balanced equation, theoretical and percent yield; grams and liters with an explanation). Built by `_packet_builder/make_stoich_test.py`; every answer is computed with the BCA engine from `make_stoich.py`. |
| `Unit 5 - Moles and Molar Quantities/Multiple Choice/` | Version B of the Unit 5 moles multiple-choice test (11 questions, one page) plus a teacher key. Matches the original Moles MCQs question for question: molar mass, sig figs, liters ↔ moles, particles ↔ moles, grams to moles, predicting a product, and percent composition. Built by `_packet_builder/make_unit5_mc.py`; every answer is computed and every wrong choice is a named mistake. |
| `Unit 6 - Stoichiometry/Multiple Choice/` | Four 10-question multiple-choice tests (versions A–D, one page each; same reactions and questions in every version, only the starting numbers change) plus one teacher key: 1-, 2- and 3-step stoichiometry, one particle-diagram limiting-reactant question, one electron-configuration question, limiting reactant from masses and percent yield. No BCA-table problems. Built by `_packet_builder/make_unit6_mc.py` (data in `u6_items.py`); every answer is computed and every wrong choice is a named mistake. |
| `Unit 6 - Stoichiometry/Free Response/` | Four parallel one-page free-response tests (versions A–D) plus a teacher key: a multi-part Alka-Seltzer-style lab on a NaHCO₃ tablet, with different masses in each version (CO₂ lost, moles, mass, percent by mass, gas volume, a source-of-error explanation) and a multi-part BCA-table problem (mol rxn, limiting reactant, theoretical and percent yield, excess left). Students draw their own BCA table. No percent error. Built by `_packet_builder/make_unit6_fr.py`. |
| `Sample Tests/Unit 6 - Stoichiometry - SAMPLE TEST WORKED SOLUTIONS.docx` | Worked-solution key for the Unit 6 sample test: every multiple choice and free-response problem worked step by step, with a sentence explaining each step and dimensional analysis shown as stacked fractions. Built by `_packet_builder/make_unit6_sample_key.py`, which reads its numbers from `make_stoich_test.py`. |
| `Pre Tests/` | Unit 5 (Moles) pre-test: 10 multiple choice questions on one page, spread across topics 5.1 to 5.7, modeled on the sample test but with different questions, plus a teacher key. Built by `_packet_builder/make_unit5_pretest.py`, which computes every answer. |
| `Free Response/` | Unit 5 (Moles) one-page free response test in three versions (A, B, C) plus one teacher key. Question 1: a transition metal heated in O₂ gives an oxide (masses, grams to atoms, empirical formula, balanced equation). Question 2: a hydrate lab (water lost and percent water, moles, x and name, error analysis). Each version has a different oxide (2:3, 2:5, 3:4) and hydrate (x = 2, 7, 6). Built by `_packet_builder/make_fr_tests.py`, which computes every answer. A one-page practice version (iron oxide and Na₂CO₃ · 10H₂O) with its answer key on page 2 is built by `make_fr_practice.py`. |
| `Labs/` | Lab handouts, each with a student version and a teacher edition. Unit 5: empirical formula of magnesium oxide (Mg + O₂), built for one 47-minute period with pre-massed crucibles and ribbon: pre-lab, lab write-up and extension questions. Built by `_packet_builder/make_mg_lab.py`. |
| `Practice/Unit 6 - BCA Table Practice (Theoretical and Percent Yield)*.pdf` | One-page practice (3 problems, each with a BCA table that has a mol rxn row, a limiting-reactant / theoretical-yield / percent-yield box, and a given actual yield) plus a one-page answer key. Built by `_packet_builder/make_bca_practice.py`; every answer is computed with the BCA engine. |
| `Labs/Unit 6 Lab - Percent NaHCO3 in an Alka-Seltzer Tablet - *.docx` | Unit 6 lab (student copy: 2 pages, front/back; teacher edition: 3 pages). Students drop an Alka-Seltzer tablet into 50.0 mL of vinegar, find the mass of CO₂ lost, and work back to the mass and percent of NaHCO₃ in the tablet. Includes a 4-question pre-lab, a data table, a calculations table and 2 analysis questions (percent error and sources of error; why vinegar, not water: citric acid is limiting in water). The sample key uses 1,916 mg NaHCO₃ and 1,000 mg citric acid per tablet; check the label on your box. Built by `_packet_builder/make_alka_lab.py`. |
| `Honors Chemistry/Thermochemistry/Notes/` | Thermochemistry notes, "Studying the Flow of Energy" (student and teacher edition, 6 topics T.1 to T.6: energy, heat and temperature with a particle energy graph; system and surroundings; specific heat; heating curves; bonds and thermochemical equations; calorimetry; extra practice). Free response only, every answer computed. Built by `_packet_builder/make_thermo.py` (`build_thermo.py` holds the numbers, `figs_thermo.py` the figures). The unit number is not fixed yet, so the folder has no number. |
| `Honors Chemistry/Thermochemistry/Labs/` | Calorimetry lab with thermometers: dissolving calcium chloride (hot) and ammonium nitrate (cold) in a foam-cup calorimeter; student copy 2 pages, teacher edition 3 with computed sample data. Built by `_packet_builder/make_thermo_lab.py`. |
| `Honors Chemistry/_packet_builder/` | The Python scripts that build a packet (`lib.py` helpers, `make.py` and `build_gases.py` for Gases, `make_moles.py`, `build_moles.py` and `figs_moles.py` for Moles, `figs.py` for the figures, `img/` for the images). They use the Unit 5 packet as a template and compute every answer in code. Needs python-docx, Pillow, NumPy and Matplotlib. |
| `Honors Chemistry/PDF Sources/` | The topic homework PDFs the packets follow. |
| `Honors Chemistry/Nomenclature/` | Nomenclature notes. |
| `AP Chemistry/Acids Bases and Buffers/` | Answer key with explanations for the Acid–Base and Buffer sample test (20 multiple choice, 5 free response), written the way College Board scoring guidelines expect, with suggested points, common errors and model sketches. Built by `_build/make_answer_key.py`. |
| `AP Chemistry/Thermochemistry and Free Energy/` | Condensed AP notes for the first part of thermodynamics (CED topics 6.1 to 6.9 and 9.1 to 9.6, stopping before electrochemistry): 9 sections, worked examples with work space, no fill-in-the-blank statements, and 20 warm-up multiple-choice questions at the back. Includes a teacher key with every example solved. Built by `_build/make_notes.py`, which computes every number. |
| `AP Chemistry/Thermochemistry and Free Energy/` (slides) | `AP Chem Unit 6 - ... - SLIDES.pptx`: an 84-slide animated PowerPoint that walks through the Unit 6 notes. Every example is solved step by step with one click per step (real stacked fractions), plus animated scenes (energy flow, reaction profiles, heating curve, bond breaking and forming, calorimeter, Hess's law cancellation, entropy and gas expansion, free-energy valleys, coupled reactions) and the 20 warm-ups with click-to-reveal answers. Speaker notes list every click. Built by `_slides/make_deck.py` (python-pptx plus hand-written animation XML in `_slides/anim.py`); `_slides/audit.py` rebuilds every slide in every click state and flags overlapping or overflowing text (it also writes a PPTX with one slide per click state for viewing). |
| `AP Chemistry/Equilibrium/` | Equilibrium guided notes (student and key), a notes outline, ICE tables and K, and Le Chatelier's principle. |

**This repository is public.** The teacher editions and keys are readable by anyone who finds them.

**Shared key-writing helpers:** `Class Files/_Builders/keykit.py` (paragraphs, headings and calculations written as real stacked fractions) is used by the worked-solution keys. The AP thermodynamics key is built by `AP Chemistry/_Builders/Thermochemistry and Free Energy/_build/make_sample_key.py` and is in `AP Chemistry/Thermochemistry and Free Energy/Sample Tests/`.
