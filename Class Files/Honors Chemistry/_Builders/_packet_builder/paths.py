"""Where the finished documents go.  The honors files are organized as

    Class Files/Honors Chemistry/<Unit N - name>/<Notes | Slides | Practice | Sample Tests | Free Response | Multiple Choice | Labs | Pre Tests | Homework>/

``out(unit, kind)`` returns (and creates) that folder, so every build script writes to the right place.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
HONORS = os.path.abspath(os.path.join(HERE, "..", ".."))            # .../Class Files/Honors Chemistry
UNITS = {0: "Unit 0 - Measurement and Math Skills", 1: "Unit 1 - Atomic Structure", 2: "Unit 2 - Electrons and Periodic Trends",
         3: "Unit 3 - Chemical Bonding", 4: "Unit 4 - Chemical Reactions", 5: "Unit 5 - Moles and Molar Quantities",
         6: "Unit 6 - Stoichiometry", 7: "Unit 7 - Gases", 8: "Unit 8 - Intermolecular Forces",
         "thermo": "Thermochemistry"}   # unit number not fixed yet


def out(unit, kind, make=True):
    p = os.path.join(HONORS, UNITS[unit], kind)
    if make:
        os.makedirs(p, exist_ok=True)
    return p
