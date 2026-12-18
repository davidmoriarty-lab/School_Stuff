"""Thermochemistry ("Studying the Flow of Energy"): every answer in the key is computed here.

Conventions (same as the Moles and Gases packets): atomic masses to 0.01 g/mol, 22.4 L/mol at STP, unrounded values carry
through and only the final answer is rounded to the sig figs of the data.

Thermo constants (the class's reference values, stated on the packet):
  specific heat, J/(g C):  ice 2.09   liquid water 4.18   steam 2.03
  enthalpy of fusion of water        6.01 kJ/mol   (about 334 J/g)
  enthalpy of vaporization of water 40.7 kJ/mol    (about 2260 J/g)   [last year's sheet gave 2260 J/g for fusion: a typo]
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import *
from build_gases import Packet, sf, OUTDIR
from build_moles import MASS, mm_exact, sci, pretty

C_ICE, C_WATER, C_STEAM = 2.09, 4.18, 2.03
H_FUS, H_VAP = 6.01, 40.7            # kJ/mol
M_H2O = mm_exact("H2O")              # 18.02
STP = 22.4

SPECIFIC = [("Aluminum", 0.9012), ("Magnesium", 0.4686), ("Zinc", 0.3883), ("Tin", 0.2167), ("Lead", 0.1289)]


def q_J(m, c, dT):
    return m * c * dT


# ------------------------------------------------------------------ T.3 specific heat
w_q = q_J(200., C_WATER, 100.0 - 24.0)                  # worked: tea
s_wood = q_J(550.0, 2.03, 10.0 - (-15.0))
s_c = 2505 / (100.0 * (70.0 - 10.0))
s_m = 2230 / (C_WATER * (100.0 - 34.0))
s_al = 4580 / (140.0 * (98.4 - 62.2))
s_blockdT = 450 / (55 * 0.45)
s_blockTf = 15.0 + s_blockdT
s_granite = 150000 / (0.80 * 15.5)
s_tin_ok = q_J(50.0, 0.2167, 40.0 - 25.0)               # find the mistake
s_tin_bad = q_J(50.0, 0.2167, 25.0 - 40.0)

# ------------------------------------------------------------------ T.4 heating curves
def staircase(m, t0, t1):
    """Heating m grams of water from t0 to t1 (C): list of (label, kJ) in order, signs follow the direction."""
    n = m / M_H2O
    steps = []
    up = t1 > t0
    pts = [t0, t1]
    lo, hi = min(pts), max(pts)
    sign = 1 if up else -1
    cur = t0
    # build segments from low to high, then reverse for cooling
    segs = []
    if lo < 0:
        segs.append(("ice", m * C_ICE * (min(hi, 0) - lo) / 1000))
        if hi >= 0:
            segs.append(("melt", n * H_FUS))
    if hi > 0 and lo < 100:
        a, b = max(lo, 0), min(hi, 100)
        if b > a:
            segs.append(("liquid", m * C_WATER * (b - a) / 1000))
    if lo == 0 and hi > 0 and not any(s[0] == "melt" for s in segs):
        pass
    if hi > 100:
        if lo <= 100:
            segs.append(("boil", n * H_VAP))
        segs.append(("steam", m * C_STEAM * (hi - max(lo, 100)) / 1000))
    if not up:
        segs = list(reversed(segs))
    return [(name, sign * v) for name, v in segs]


ex = staircase(12.0, -15.0, 115.0)      # worked example: 12.0 g ice at -15 to steam at 115
ex_n = 12.0 / M_H2O
ex_total = sum(v for _, v in ex)
pr1 = staircase(25.0, 75.0, 115.0)      # liquid 75 -> 100, boil, steam 100 -> 115
pr1_total = sum(v for _, v in pr1)
pr2 = staircase(15.0, 105.0, 85.0)      # cooling: steam 105 -> 100, condense, liquid 100 -> 85
pr2_total = sum(v for _, v in pr2)
ice_bad = q_J(2.50, C_WATER, 10.0)
ice_ok = q_J(2.50, C_ICE, 10.0)

# ------------------------------------------------------------------ T.5 bonds, thermochemical equations
FE_DH = -1648.0                          # 4 Fe + 3 O2 -> 2 Fe2O3, kJ/mol rxn (2 x -824.2)
fe_n = 24.0 / MASS["Fe"]
fe_rxn = fe_n / 4
fe_q = fe_rxn * FE_DH                    # kJ
fe_dT = -fe_q * 1000 / (1000. * C_WATER)
PROP_DH = -2043.0                        # C3H8 + 5 O2 -> 3 CO2 + 4 H2O(g), kJ/mol rxn
pb = 0.150 / 5 * -PROP_DH                # kJ released by 0.150 mol O2
pc_rxn = 3525 / -PROP_DH
pc_g = pc_rxn * mm_exact("C3H8")
PHOTO_DH = 2814.0                        # 6 CO2 + 6 H2O -> C6H12O6 + 6 O2
ph_b_rxn = 755 / PHOTO_DH
ph_b_g = ph_b_rxn * 6 * mm_exact("CO2")
ph_c_mol = 274 / STP
ph_c_kJ = ph_c_mol / 6 * PHOTO_DH

# ------------------------------------------------------------------ T.6 calorimetry
M_CH4_G, M_CH4_WATER, M_T0, M_T1 = 3.75, 1000., 22.0, 66.8
me_rxn = M_CH4_G / mm_exact("CH4")
me_qw = q_J(M_CH4_WATER, C_WATER, M_T1 - M_T0) / 1000      # kJ gained by the water
me_dH = -me_qw / me_rxn
NH3_DH = -92.0                                              # N2 + 3 H2 -> 2 NH3  (last year's sheet said -46.0, which is per mol NH3)
am_nH2 = 5.0 / mm_exact("H2")
am_rxn = am_nH2 / 3
am_q = am_rxn * -NH3_DH                                     # kJ released
am_dT = am_q * 1000 / (250.0 * C_WATER)
am_Tf = 25.0 + am_dT
am_need = q_J(250.0, C_WATER, 75.0) / 1000                  # kJ to reach 100.0 C
am_g = am_need / -NH3_DH * 3 * mm_exact("H2")

# ------------------------------------------------------------------ extra practice
x1_melt = 30.0 / M_H2O * H_FUS
x1_warm = q_J(30.0, C_WATER, 20.0) / 1000
x1 = x1_melt + x1_warm
MG_DH = -1204.0                                             # 2 Mg + O2 -> 2 MgO
x2_rxn = 4.50 / MASS["Mg"] / 2
x2_q = x2_rxn * -MG_DH
x2_dT = x2_q * 1000 / (500. * C_WATER)
x3_steam = 10.0 / M_H2O * H_VAP                             # 10.0 g steam condenses
x3_hot = q_J(10.0, C_WATER, 100.0 - 50.0) / 1000

# ------------------------------------------------------------------ lab (dissolving), teacher key
CACL2_DH, NH4NO3_DH = -82.8, 25.7                           # kJ/mol dissolving, literature (anhydrous CaCl2)
LAB_WATER, LAB_SALT = 50.0, 5.00
lab_mm_ca, lab_mm_nh = mm_exact("CaCl2"), mm_exact("NH4NO3")
lab_n_ca, lab_n_nh = LAB_SALT / lab_mm_ca, LAB_SALT / lab_mm_nh
lab_pred_ca = lab_n_ca * -CACL2_DH * 1000 / ((LAB_WATER + LAB_SALT) * C_WATER)   # predicted rise, no losses
lab_pred_nh = -lab_n_nh * NH4NO3_DH * 1000 / ((LAB_WATER + LAB_SALT) * C_WATER)   # predicted fall
LAB_CA = (21.0, 34.2)       # sample class data (warmed): initial, final
LAB_NH = (21.0, 15.1)       # (cooled)


def lab_calc(t0, t1, n):
    dT = t1 - t0
    q_sol = (LAB_WATER + LAB_SALT) * C_WATER * dT          # J, the solution
    q_rxn = -q_sol
    return dT, q_sol, q_rxn, q_rxn / 1000 / n


lab_ca = lab_calc(*LAB_CA, lab_n_ca)
lab_nh = lab_calc(*LAB_NH, lab_n_nh)


def _check():
    assert abs(M_H2O - 18.02) < 0.006
    assert abs(sum(v for _, v in ex) - ex_total) < 1e-9 and len(ex) == 5
    assert [n for n, _ in ex] == ["ice", "melt", "liquid", "boil", "steam"]
    assert [n for n, _ in pr1] == ["liquid", "boil", "steam"]
    assert [n for n, _ in pr2] == ["steam", "boil", "liquid"] and all(v < 0 for _, v in pr2)
    assert abs(s_al - 0.9012) < 0.02, s_al                      # the corrected problem agrees with the table
    assert 400 < -me_dH < 1000 and abs(me_dH + 802) < 2, me_dH   # methane, gaseous water
    assert am_Tf < 100, am_Tf
    assert s_tin_ok > 0 > s_tin_bad
    assert 7.0 < -FE_DH / (4 * MASS["Fe"]) < 7.7                  # about 7 kJ per gram of iron
    assert 10 < lab_pred_ca < 25 and -12 < lab_pred_nh < -4, (lab_pred_ca, lab_pred_nh)


_check()

if __name__ == "__main__":
    print("T3", sci(w_q, 3), sci(s_wood, 3), sf(s_c, 3), sf(s_m, 3), sf(s_al, 3), sf(s_blockdT, 2), sf(s_blockTf, 2),
          sci(s_granite, 2), sf(s_tin_ok, 3))
    print("T4 ex", [(n, round(v, 3)) for n, v in ex], round(ex_n, 4), sf(ex_total, 3))
    print("T4 pr1", [(n, round(v, 3)) for n, v in pr1], sf(pr1_total, 3))
    print("T4 pr2", [(n, round(v, 3)) for n, v in pr2], sf(pr2_total, 3))
    print("T4 ice", sf(ice_bad, 2), sf(ice_ok, 2))
    print("T5 fe", round(fe_n, 4), round(fe_rxn, 4), sf(fe_q, 3), sf(fe_dT, 3))
    print("T5 prop", sf(pb, 3), round(pc_rxn, 4), sf(pc_g, 3), "photo", round(ph_b_rxn, 5), sf(ph_b_g, 3), round(ph_c_mol, 3), sci(ph_c_kJ, 3))
    print("T6 CH4", round(me_rxn, 5), sf(me_qw, 3), round(me_dH, 2), "NH3", round(am_rxn, 4), sf(am_q, 3), round(am_dT, 2), round(am_Tf, 2), round(am_need, 3), sf(am_g, 3))
    print("extra", sf(x1_melt, 3), sf(x1_warm, 3), sf(x1, 3), "Mg", round(x2_rxn, 5), sf(x2_q, 3), sf(x2_dT, 3), "steam", sf(x3_steam, 3), sf(x3_hot, 3))
    print("lab", round(lab_n_ca, 4), round(lab_n_nh, 4), round(lab_pred_ca, 1), round(lab_pred_nh, 1), [round(x, 2) for x in lab_ca], [round(x, 2) for x in lab_nh])
