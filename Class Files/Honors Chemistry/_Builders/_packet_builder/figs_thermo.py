"""Figures for the Thermochemistry packet and lab (grayscale, print friendly). Run: python3 figs_thermo.py"""
import os
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Circle, FancyBboxPatch, Polygon

OUT = os.path.join(os.path.dirname(__file__), "img")
os.makedirs(OUT, exist_ok=True)
DPI = 220
INK = "#191919"


def _mb(x, theta):
    """Shape of a Maxwell-Boltzmann energy distribution (area 1): the fraction of particles at each energy."""
    f = np.sqrt(x) * np.exp(-x / theta)
    area = (np.trapezoid if hasattr(np, 'trapezoid') else np.trapz)(f, x)
    return f / area


def _beaker(ax, x, y, w, h, fill, label=None):
    ax.add_patch(Rectangle((x, y), w, h, fc="white", ec=INK, lw=1.2))
    ax.add_patch(Rectangle((x + 0.01, y + 0.01), w - 0.02, h * fill, fc="#CFCFCF", ec="none"))
    if label:
        ax.text(x + w / 2, y - 0.03, label, ha="center", va="top", fontsize=6.5, color=INK)


def energy_curves():
    """Two panels: (a) the same temperature, twice the amount: same shape, twice the height;
    (b) the same amount, hotter: the whole curve shifts right and the average moves right."""
    fig, axs = plt.subplots(1, 2, figsize=(6.9, 2.45), dpi=DPI)
    x = np.linspace(0.001, 9, 400)
    # panel a
    ax = axs[0]
    th = 1.0
    ax.plot(x, 2 * _mb(x, th), color=INK, lw=1.8, label="100 mL at 70 °C")
    ax.plot(x, 1 * _mb(x, th), color=INK, lw=1.8, ls="--", label="50 mL at 70 °C")
    ax.axvline(1.5 * th, color="#777777", lw=1, ls=":")
    ax.text(1.5 * th + 0.1, 1.05, "average\nenergy", fontsize=6.5, color="#444444", va="top")
    ax.set_title("A.  Same temperature, different amount", fontsize=8, fontweight="bold")
    # panel b
    ax2 = axs[1]
    cold, hot = 1.0, 1.37
    ax2.plot(x, _mb(x, cold), color=INK, lw=1.8, label="0 °C")
    ax2.plot(x, _mb(x, hot), color=INK, lw=1.8, ls="--", label="100 °C")
    ax2.axvline(1.5 * cold, color="#777777", lw=1, ls=":")
    ax2.axvline(1.5 * hot, color="#777777", lw=1, ls=":")
    ax2.set_title("B.  Same amount, different temperature", fontsize=8, fontweight="bold")
    for a in (ax, ax2):
        a.set_xlim(0, 7.5)
        a.set_ylim(0, 1.15 if a is ax else 0.62)
        a.set_xticks([]); a.set_yticks([])
        a.set_xlabel("energy of a single particle  →", fontsize=7.5)
        a.set_ylabel("number of particles  →", fontsize=7.5)
        for s in ("top", "right"):
            a.spines[s].set_visible(False)
        a.legend(loc="upper right", fontsize=7, frameon=False)
    fig.tight_layout(pad=0.6)
    p = os.path.join(OUT, "thermo_energy_curves.png")
    fig.savefig(p, dpi=DPI); plt.close(fig)
    return p


def heating_curve(teacher):
    """Heating curve of water, not to scale. Segments are numbered 1 to 5 (the q's). Student copy: numbers only."""
    fig = plt.figure(figsize=(4.7, 2.7), dpi=DPI)
    ax = fig.add_axes([0.15, 0.17, 0.82, 0.76])
    pts = [(0, -15), (1.0, 0), (2.4, 0), (5.4, 100), (8.4, 100), (9.4, 115)]
    xs, ys = zip(*pts)
    ax.plot(xs, ys, color=INK, lw=2.2)
    ax.set_xlim(-0.2, 10.4); ax.set_ylim(-28, 135)
    ax.set_xticks([]); ax.set_yticks([-15, 0, 100, 115]); ax.set_yticklabels(["−15", "0", "100", "115"], fontsize=7)
    ax.axhline(0, color="#AAAAAA", lw=0.6, ls=":"); ax.axhline(100, color="#AAAAAA", lw=0.6, ls=":")
    ax.set_xlabel("energy added (heat)  →", fontsize=8)
    ax.set_ylabel("temperature (°C)", fontsize=8)
    for s in ("top", "right"):
        ax.spines[s].set_visible(False)
    where = {1: (0.2, 9), 2: (1.7, 12), 3: (3.4, 72), 4: (6.9, 113), 5: (9.4, 96)}
    for k, (cx, cy) in where.items():
        ax.text(cx, cy, str(k), ha="center", va="center", fontsize=8, fontweight="bold", color=INK,
                bbox=dict(boxstyle="circle,pad=0.25", fc="white", ec=INK, lw=1.1))
    p = os.path.join(OUT, "thermo_heating_%s.png" % ("t" if teacher else "s"))
    fig.savefig(p, dpi=DPI); plt.close(fig)
    return p


def profiles(teacher):
    """Two empty axes for the student to draw on; the teacher copy shows the finished diagrams."""
    fig, axs = plt.subplots(1, 2, figsize=(6.9, 2.4), dpi=DPI)
    cases = [("Propane combustion", "exo", "C₃H₈ + 5 O₂", "3 CO₂ + 4 H₂O"),
             ("Photosynthesis", "endo", "6 CO₂ + 6 H₂O", "C₆H₁₂O₆ + 6 O₂")]
    for ax, (title, kind, rea, pro) in zip(axs, cases):
        ax.set_xlim(0, 10); ax.set_ylim(0, 10)
        ax.set_xticks([]); ax.set_yticks([])
        ax.set_xlabel("reaction progress  →", fontsize=7.5)
        ax.set_ylabel("energy", fontsize=7.5)
        ax.set_title(title, fontsize=8, fontweight="bold")
        for s in ("top", "right"):
            ax.spines[s].set_visible(False)
        if teacher:
            r_y, p_y = (5.0, 1.4) if kind == "exo" else (1.8, 5.2)
            xs = np.concatenate([np.linspace(0.6, 2.8, 20), np.linspace(2.8, 7.2, 60), np.linspace(7.2, 9.4, 20)])
            u = np.linspace(0, 1, 60)
            mid = r_y + (p_y - r_y) * (3 * u ** 2 - 2 * u ** 3) + 4.0 * np.sin(np.pi * u) ** 2
            ys = np.concatenate([np.full(20, r_y), mid, np.full(20, p_y)])
            top = ys.max()
            ax.plot(xs, ys, color=INK, lw=2)
            ax.plot([0.6, 2.8], [r_y, r_y], color=INK, lw=2.6)
            ax.plot([7.2, 9.4], [p_y, p_y], color=INK, lw=2.6)
            ax.text(1.7, r_y + 0.45, "reactants", fontsize=6.8, ha="center")
            ax.text(8.3, p_y + 0.45, "products", fontsize=6.8, ha="center")
            ax.text(1.7, r_y - 0.7, rea, fontsize=6.2, ha="center", color="#444444")
            ax.text(8.3, p_y - 0.7, pro, fontsize=6.2, ha="center", color="#444444")
            peak_x = xs[int(np.argmax(ys))]
            peak_y = np.max(ys)
            ax.annotate("", xy=(peak_x, peak_y), xytext=(peak_x, r_y),
                        arrowprops=dict(arrowstyle="<->", color=INK, lw=1.1))
            ax.text(peak_x + 0.2, (peak_y + r_y) / 2, "Eₐ", fontsize=7.5, va="center")
            ax.annotate("", xy=(9.7, p_y), xytext=(9.7, r_y),
                        arrowprops=dict(arrowstyle="<->", color=INK, lw=1.1))
            ax.text(9.55, (p_y + r_y) / 2, "ΔH %s 0" % ("<" if kind == "exo" else ">"), fontsize=7.2, ha="right", va="center",
                    bbox=dict(fc="white", ec="none", pad=0.5))
            ax.plot([7.2, 9.7], [r_y, r_y], color="#888888", lw=0.8, ls=":")
        else:
            ax.text(5, 5, "draw the profile here", fontsize=7, ha="center", va="center", color="#999999", style="italic")
    fig.tight_layout(pad=0.6)
    p = os.path.join(OUT, "thermo_profiles_%s.png" % ("t" if teacher else "s"))
    fig.savefig(p, dpi=DPI); plt.close(fig)
    return p


# ---- methane combustion drawn as particles with bonds -----------------------------------------------------------
SHADE = {"C": "#7A7A7A", "H": "#FFFFFF", "O": "#D2D2D2"}
RAD = {"C": 0.2, "H": 0.12, "O": 0.18}


def _atom(ax, el, x, y):
    ax.add_patch(Circle((x, y), RAD[el], fc=SHADE[el], ec=INK, lw=1.1, zorder=3))
    ax.text(x, y, el, ha="center", va="center", fontsize=6.5 if el == "H" else 7.5, zorder=4,
            color="white" if el == "C" else INK, fontweight="bold")


def _bond(ax, a, b, n=1, tick=None):
    (x1, y1), (x2, y2) = a, b
    d = np.hypot(x2 - x1, y2 - y1)
    nx, ny = -(y2 - y1) / d, (x2 - x1) / d
    offs = [0] if n == 1 else [-0.035, 0.035]
    for o in offs:
        ax.plot([x1 + nx * o, x2 + nx * o], [y1 + ny * o, y2 + ny * o], color=INK, lw=2.0, zorder=2)


def bonds():
    """CH4 + 2 O2 -> CO2 + 2 H2O with every bond drawn, so the broken and formed bonds can be counted."""
    W, H = 8.0, 1.75
    fig = plt.figure(figsize=(W, H), dpi=DPI)
    ax = fig.add_axes([0.005, 0.005, 0.99, 0.99])
    ax.set_xlim(0, W); ax.set_ylim(0, H); ax.axis("off")
    cy = 0.95
    # CH4
    cx = 0.65
    _bond(ax, (cx, cy), (cx - 0.5, cy), 1); _bond(ax, (cx, cy), (cx + 0.5, cy), 1)
    _bond(ax, (cx, cy), (cx, cy + 0.5), 1); _bond(ax, (cx, cy), (cx, cy - 0.5), 1)
    for dx, dy in ((-0.5, 0), (0.5, 0), (0, 0.5), (0, -0.5)):
        _atom(ax, "H", cx + dx, cy + dy)
    _atom(ax, "C", cx, cy)
    ax.text(cx, 0.1, "CH₄", ha="center", fontsize=8, fontweight="bold")
    ax.text(1.4, cy, "+", fontsize=14, ha="center", va="center")
    # 2 O2
    for k, ox in enumerate((1.8, 2.9)):
        _bond(ax, (ox, cy), (ox + 0.5, cy), 2)
        _atom(ax, "O", ox, cy); _atom(ax, "O", ox + 0.5, cy)
    ax.text(2.45, 0.1, "2 O₂", ha="center", fontsize=8, fontweight="bold")
    ax.annotate("", xy=(4.3, cy), xytext=(3.6, cy), arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.8))
    # CO2
    ox = 4.5
    _bond(ax, (ox, cy), (ox + 0.5, cy), 2); _bond(ax, (ox + 0.5, cy), (ox + 1.0, cy), 2)
    _atom(ax, "O", ox, cy); _atom(ax, "C", ox + 0.5, cy); _atom(ax, "O", ox + 1.0, cy)
    ax.text(ox + 0.5, 0.1, "CO₂", ha="center", fontsize=8, fontweight="bold")
    ax.text(ox + 1.4, cy, "+", fontsize=14, ha="center", va="center")
    # 2 H2O
    for ox2 in (6.0, 6.55):
        pass
    for hx in (6.5, 7.35):
        top = (hx, cy + 0.42)
        l, r = (hx - 0.28, cy - 0.15), (hx + 0.28, cy - 0.15)
        _bond(ax, top, l, 1); _bond(ax, top, r, 1)
        _atom(ax, "H", *l); _atom(ax, "H", *r); _atom(ax, "O", *top)
    ax.text(6.92, 0.1, "2 H₂O", ha="center", fontsize=8, fontweight="bold")
    p = os.path.join(OUT, "thermo_bonds.png")
    fig.savefig(p, dpi=DPI); plt.close(fig)
    return p


def calorimeter():
    """A foam-cup calorimeter: nested cups, lid, thermometer, stirring rod, water and the salt dissolving."""
    W, H = 3.2, 2.6
    fig = plt.figure(figsize=(W, H), dpi=DPI)
    ax = fig.add_axes([0.005, 0.005, 0.99, 0.99])
    ax.set_xlim(0, W); ax.set_ylim(0, H); ax.axis("off")
    # outer cup, inner cup (trapezoids)
    ax.add_patch(Polygon([[0.45, 0.2], [1.75, 0.2], [1.95, 1.75], [0.25, 1.75]], closed=True, fc="#EDEDED", ec=INK, lw=1.4))
    ax.add_patch(Polygon([[0.62, 0.32], [1.58, 0.32], [1.76, 1.7], [0.44, 1.7]], closed=True, fc="white", ec=INK, lw=1.2))
    ax.add_patch(Polygon([[0.64, 0.34], [1.56, 0.34], [1.68, 1.15], [0.52, 1.15]], closed=True, fc="#D5D5D5", ec="none"))
    # lid
    ax.add_patch(Rectangle((0.2, 1.75), 1.8, 0.09, fc="#BDBDBD", ec=INK, lw=1.2))
    # thermometer and stirring rod through the lid
    ax.add_patch(Rectangle((0.78, 0.55), 0.06, 1.85, fc="white", ec=INK, lw=1.1))
    ax.add_patch(Rectangle((0.8, 0.55), 0.02, 0.45, fc="#555555", ec="none"))
    ax.plot([1.35, 1.35], [0.5, 2.3], color=INK, lw=2.0)
    ax.add_patch(Rectangle((1.3, 2.28), 0.1, 0.1, fc="#BDBDBD", ec=INK, lw=0.8))
    # salt grains falling in
    for (gx, gy) in [(1.0, 0.45), (1.12, 0.52), (1.2, 0.4), (1.5, 0.55)]:
        ax.add_patch(Rectangle((gx, gy), 0.05, 0.05, fc="white", ec=INK, lw=0.7))
    kw = dict(fontsize=7, color=INK, va="center")
    ax.annotate("thermometer", xy=(0.81, 2.25), xytext=(2.15, 2.4), arrowprops=dict(arrowstyle="-", color=INK, lw=0.8), **kw)
    ax.annotate("stirring rod", xy=(1.36, 2.1), xytext=(2.15, 2.05), arrowprops=dict(arrowstyle="-", color=INK, lw=0.8), **kw)
    ax.annotate("lid", xy=(1.9, 1.8), xytext=(2.15, 1.7), arrowprops=dict(arrowstyle="-", color=INK, lw=0.8), **kw)
    ax.annotate("two foam cups", xy=(1.9, 1.2), xytext=(2.15, 1.3), arrowprops=dict(arrowstyle="-", color=INK, lw=0.8), **kw)
    ax.annotate("water + salt", xy=(1.5, 0.7), xytext=(2.15, 0.7), arrowprops=dict(arrowstyle="-", color=INK, lw=0.8), **kw)
    p = os.path.join(OUT, "thermo_calorimeter.png")
    fig.savefig(p, dpi=DPI); plt.close(fig)
    return p


if __name__ == "__main__":
    for f in (energy_curves, bonds, calorimeter):
        print(f())
    for t in (False, True):
        print(heating_curve(t), profiles(t))
